import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Game } from '../entities/game.entity';
import { Barista } from '../entities/barista.entity';
import { MarketTick } from '../entities/market-tick.entity';
import { GAME } from './game.constants';
import { SetPriceDto } from './dto/set-price.dto';
import { BuyBeansDto } from './dto/buy-beans.dto';

@Injectable()
export class GameService {
  private readonly logger = new Logger(GameService.name);

  constructor(
    @InjectRepository(Game)
    private readonly gameRepo: Repository<Game>,
    @InjectRepository(Barista)
    private readonly baristaRepo: Repository<Barista>,
    @InjectRepository(MarketTick)
    private readonly marketTickRepo: Repository<MarketTick>,
    private readonly dataSource: DataSource,
  ) {}

  async getOrCreateGame(playerId: number): Promise<Game> {
    let game = await this.gameRepo.findOne({
      where: { playerId },
      relations: ['baristas', 'gameUpgrades', 'gameUpgrades.upgrade'],
    });

    if (!game) {
      game = this.gameRepo.create({ playerId });
      game = await this.gameRepo.save(game);

      const tick = this.marketTickRepo.create({
        gameId: game.id,
        beanPrice: GAME.BEAN_BASE_PRICE,
      });
      await this.marketTickRepo.save(tick);

      game = await this.gameRepo.findOne({
        where: { id: game.id },
        relations: ['baristas', 'gameUpgrades', 'gameUpgrades.upgrade'],
      });
    }

    return game!;
  }

  async getGameState(playerId: number) {
    const game = await this.getOrCreateGame(playerId);
    const beanPrice = await this.getLatestBeanPrice(game.id);

    return {
      ...this.serializeGame(game),
      beanPrice,
    };
  }

  async click(playerId: number) {
    const game = await this.getOrCreateGame(playerId);
    const beansNeeded = game.beansPerCoffee * game.clickPower;

    if (game.beansStock < beansNeeded) {
      throw new BadRequestException('Not enough beans');
    }

    await this.gameRepo.update(game.id, {
      beansStock: () => `beans_stock - ${beansNeeded}`,
      coffeesInStock: () => `coffees_in_stock + ${game.clickPower}`,
      totalCoffeesProduced: () => `total_coffees_produced + ${game.clickPower}`,
    } as any);

    // Refresh and return
    const updated = await this.getOrCreateGame(playerId);
    return this.serializeGame(updated);
  }

  async setPrice(playerId: number, dto: SetPriceDto) {
    const game = await this.getOrCreateGame(playerId);
    await this.gameRepo.update(game.id, { cupPrice: dto.price });
    game.cupPrice = dto.price;
    return this.serializeGame(game);
  }

  async buyBeans(playerId: number, dto: BuyBeansDto) {
    const game = await this.getOrCreateGame(playerId);
    const beanPrice = await this.getLatestBeanPrice(game.id);

    // Apply bean_discount upgrades
    const discountMultiplier = this.getBeanDiscountMultiplier(game);
    const effectivePrice = beanPrice * discountMultiplier;

    const actualCost = (dto.amount / GAME.BEAN_LOT_SIZE) * effectivePrice;
    if (game.money < actualCost) {
      throw new BadRequestException('Not enough money');
    }

    await this.gameRepo.update(game.id, {
      money: () => `money - ${actualCost}`,
      beansStock: () => `beans_stock + ${dto.amount}`,
    } as any);

    const updated = await this.getOrCreateGame(playerId);
    return this.serializeGame(updated);
  }

  async hireBarista(playerId: number) {
    return this.dataSource.transaction(async (manager) => {
      const game = await manager.findOne(Game, {
        where: { playerId },
        relations: ['baristas'],
      });
      if (!game) throw new BadRequestException('No game found');

      const baristaCount = game.baristas?.length ?? 0;
      const cost = GAME.BARISTA_BASE_COST * Math.pow(GAME.BARISTA_COST_MULTIPLIER, baristaCount);

      if (game.money < cost) {
        throw new BadRequestException('Not enough money');
      }

      const nameIndex = baristaCount % GAME.BARISTA_NAMES.length;
      const barista = manager.create(Barista, {
        gameId: game.id,
        name: GAME.BARISTA_NAMES[nameIndex],
        speed: GAME.BARISTA_SPEED,
      });
      await manager.save(barista);

      const newProductionPerSec = (baristaCount + 1) * GAME.BARISTA_SPEED;
      await manager.update(Game, game.id, {
        money: () => `money - ${cost}`,
        productionPerSec: newProductionPerSec,
      } as any);

      return true;
    }).then(async () => {
      const updated = await this.getOrCreateGame(playerId);
      return this.serializeGame(updated);
    });
  }

  async investMarketing(playerId: number) {
    const game = await this.getOrCreateGame(playerId);
    const cost = GAME.MARKETING_BASE_COST * Math.pow(GAME.MARKETING_COST_MULTIPLIER, game.marketingLevel - 1);

    if (game.money < cost) {
      throw new BadRequestException('Not enough money');
    }

    await this.gameRepo.update(game.id, {
      money: () => `money - ${cost}`,
      marketingLevel: () => 'marketing_level + 1',
    } as any);

    const updated = await this.getOrCreateGame(playerId);
    return this.serializeGame(updated);
  }

  async buyShop(playerId: number) {
    const game = await this.getOrCreateGame(playerId);
    if (game.phase < 3) {
      throw new BadRequestException('Shops not unlocked yet');
    }

    const cost = GAME.SHOP_BASE_COST * Math.pow(GAME.SHOP_COST_MULTIPLIER, game.shopsCount - 1);
    if (game.money < cost) {
      throw new BadRequestException('Not enough money');
    }

    await this.gameRepo.update(game.id, {
      money: () => `money - ${cost}`,
      shopsCount: () => 'shops_count + 1',
    } as any);

    const updated = await this.getOrCreateGame(playerId);
    return this.serializeGame(updated);
  }

  async toggleAutoBuy(playerId: number) {
    const game = await this.getOrCreateGame(playerId);
    await this.gameRepo.update(game.id, { autoBuyEnabled: !game.autoBuyEnabled });
    game.autoBuyEnabled = !game.autoBuyEnabled;
    return this.serializeGame(game);
  }

  // --- Tick Engine ---

  async processTick(gameId: number): Promise<Game | null> {
    const game = await this.gameRepo.findOne({
      where: { id: gameId },
      relations: ['baristas', 'gameUpgrades', 'gameUpgrades.upgrade'],
    });
    if (!game) return null;

    const now = new Date();
    const elapsed = (now.getTime() - new Date(game.lastTickAt).getTime()) / 1000;
    if (elapsed < 0.5) return game;

    // 1. Barista production
    const baristaCount = game.baristas?.length ?? 0;
    const speedMultiplier = this.getBaristaSpeedMultiplier(game);
    const beansConsumedPerCoffee = game.beansPerCoffee * this.getBeansReductionMultiplier(game);

    const totalProduction = baristaCount * GAME.BARISTA_SPEED * speedMultiplier * elapsed;
    const maxCoffeesByBeans = beansConsumedPerCoffee > 0
      ? Math.floor(game.beansStock / beansConsumedPerCoffee)
      : 0;
    const actualProduction = Math.min(Math.floor(totalProduction), maxCoffeesByBeans);

    let beansConsumed = 0;
    if (actualProduction > 0) {
      beansConsumed = actualProduction * beansConsumedPerCoffee;
    }

    // 2. Sales
    const demand = this.calculateDemand(game);
    const salesMultiplier = this.getSalesMultiplier(game);
    const salesPerSec = (demand / 100) * GAME.SALES_BASE_RATE * game.shopsCount * salesMultiplier;
    const rawSales = salesPerSec * elapsed;
    const wholeSales = Math.floor(rawSales);
    const bonusSale = Math.random() < (rawSales - wholeSales) ? 1 : 0;
    const availableStock = game.coffeesInStock + actualProduction;
    const totalSales = Math.min(wholeSales + bonusSale, availableStock);

    const revenue = totalSales * game.cupPrice;

    // 3. Auto-buy beans
    let autoBuyCost = 0;
    let autoBuyAmount = 0;
    const newBeansStock = game.beansStock - beansConsumed;
    if (game.autoBuyEnabled && newBeansStock < game.autoBuyThreshold) {
      const beanPrice = await this.getLatestBeanPrice(game.id);
      const discountMultiplier = this.getBeanDiscountMultiplier(game);
      const lotCost = beanPrice * discountMultiplier;
      const currentMoney = game.money + revenue;

      if (currentMoney >= lotCost) {
        autoBuyCost = lotCost;
        autoBuyAmount = GAME.BEAN_LOT_SIZE;
      }
    }

    // 4. Check phase
    const newTotalSold = game.totalCoffeesSold + totalSales;
    let newPhase = game.phase;
    if (newPhase === 1 && newTotalSold >= GAME.PHASE_2_THRESHOLD) newPhase = 2;
    if (newPhase === 2 && newTotalSold >= GAME.PHASE_3_THRESHOLD) newPhase = 3;

    // 5. Atomic update with SQL expressions to prevent race conditions
    await this.gameRepo
      .createQueryBuilder()
      .update(Game)
      .set({
        beansStock: () => `beans_stock - ${beansConsumed} + ${autoBuyAmount}`,
        coffeesInStock: () => `coffees_in_stock + ${actualProduction} - ${totalSales}`,
        totalCoffeesProduced: () => `total_coffees_produced + ${actualProduction}`,
        totalCoffeesSold: () => `total_coffees_sold + ${totalSales}`,
        money: () => `money + ${revenue} - ${autoBuyCost}`,
        productionPerSec: baristaCount * GAME.BARISTA_SPEED * speedMultiplier,
        phase: newPhase,
        lastTickAt: now,
      } as any)
      .where('id = :id', { id: gameId })
      .execute();

    // Return updated values for event checking
    game.totalCoffeesSold = newTotalSold;
    game.totalCoffeesProduced = game.totalCoffeesProduced + actualProduction;
    game.money = game.money + revenue - autoBuyCost;
    game.beansStock = newBeansStock + autoBuyAmount;
    game.phase = newPhase;
    game.productionPerSec = baristaCount * GAME.BARISTA_SPEED * speedMultiplier;
    game.lastTickAt = now;

    return game;
  }

  // --- Helpers ---

  calculateDemand(game: Game): number {
    const price = game.cupPrice;
    const marketingBonus = (game.marketingLevel - 1) * GAME.MARKETING_DEMAND_BONUS;

    let demandBonus = 0;
    for (const gu of game.gameUpgrades ?? []) {
      if (gu.upgrade?.effectType === 'demand_bonus') {
        demandBonus += (gu.upgrade.effectValue - 1) * 100;
      }
    }

    // priceFactor > 1 when price is below optimal (demand can exceed 100%)
    const priceFactor = Math.max(0, 1 - (price - GAME.DEMAND_OPTIMAL_PRICE) / GAME.DEMAND_PRICE_SENSITIVITY);
    const baseDemand = game.demandBase + marketingBonus + demandBonus;
    return Math.max(0, baseDemand * priceFactor);
  }

  private getBaristaSpeedMultiplier(game: Game): number {
    let multiplier = 1;
    for (const gu of game.gameUpgrades ?? []) {
      if (gu.upgrade?.effectType === 'barista_speed') {
        multiplier *= gu.upgrade.effectValue;
      }
    }
    return multiplier;
  }

  private getBeansReductionMultiplier(game: Game): number {
    let multiplier = 1;
    for (const gu of game.gameUpgrades ?? []) {
      if (gu.upgrade?.effectType === 'beans_reduction') {
        multiplier *= gu.upgrade.effectValue;
      }
    }
    return multiplier;
  }

  private getBeanDiscountMultiplier(game: Game): number {
    let multiplier = 1;
    for (const gu of game.gameUpgrades ?? []) {
      if (gu.upgrade?.effectType === 'bean_discount') {
        multiplier *= gu.upgrade.effectValue;
      }
    }
    return multiplier;
  }

  private getSalesMultiplier(game: Game): number {
    let multiplier = 1;
    for (const gu of game.gameUpgrades ?? []) {
      if (gu.upgrade?.effectType === 'demand_bonus') {
        multiplier *= gu.upgrade.effectValue;
      }
    }
    return multiplier;
  }

  async getLatestBeanPrice(gameId: number): Promise<number> {
    const tick = await this.marketTickRepo.findOne({
      where: { gameId },
      order: { createdAt: 'DESC' },
    });
    return tick ? tick.beanPrice : GAME.BEAN_BASE_PRICE;
  }

  serializeGame(game: Game) {
    const baristaCount = game.baristas?.length ?? 0;
    const nextBaristaCost = GAME.BARISTA_BASE_COST * Math.pow(GAME.BARISTA_COST_MULTIPLIER, baristaCount);
    const nextMarketingCost = GAME.MARKETING_BASE_COST * Math.pow(GAME.MARKETING_COST_MULTIPLIER, game.marketingLevel - 1);
    const nextShopCost = game.phase >= 3
      ? GAME.SHOP_BASE_COST * Math.pow(GAME.SHOP_COST_MULTIPLIER, game.shopsCount - 1)
      : null;

    return {
      id: game.id,
      money: game.money,
      totalCoffeesProduced: game.totalCoffeesProduced,
      coffeesInStock: game.coffeesInStock,
      totalCoffeesSold: game.totalCoffeesSold,
      beansStock: game.beansStock,
      beansCapacity: game.beansCapacity,
      beansPerCoffee: game.beansPerCoffee,
      cupPrice: game.cupPrice,
      demandBase: game.demandBase,
      demand: this.calculateDemand(game),
      marketingLevel: game.marketingLevel,
      clickPower: game.clickPower,
      productionPerSec: game.productionPerSec,
      phase: game.phase,
      shopsCount: game.shopsCount,
      autoBuyEnabled: game.autoBuyEnabled,
      autoBuyThreshold: game.autoBuyThreshold,
      baristaCount,
      nextBaristaCost: Math.round(nextBaristaCost * 100) / 100,
      nextMarketingCost: Math.round(nextMarketingCost * 100) / 100,
      nextShopCost: nextShopCost ? Math.round(nextShopCost * 100) / 100 : null,
      purchasedUpgrades: (game.gameUpgrades ?? []).map((gu) => gu.upgradeId),
      victory: game.shopsCount >= GAME.VICTORY_SHOPS,
    };
  }
}
