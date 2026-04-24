import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Upgrade } from '../entities/upgrade.entity';
import { GameUpgrade } from '../entities/game-upgrade.entity';
import { Game } from '../entities/game.entity';

@Injectable()
export class UpgradeService {
  private readonly logger = new Logger(UpgradeService.name);

  constructor(
    @InjectRepository(Upgrade)
    private readonly upgradeRepo: Repository<Upgrade>,
    @InjectRepository(GameUpgrade)
    private readonly gameUpgradeRepo: Repository<GameUpgrade>,
    @InjectRepository(Game)
    private readonly gameRepo: Repository<Game>,
    private readonly dataSource: DataSource,
  ) {}

  async getAvailableUpgrades(gameId: number) {
    const game = await this.gameRepo.findOne({
      where: { id: gameId },
      relations: ['gameUpgrades'],
    });
    if (!game) return [];

    const purchased = (game.gameUpgrades ?? []).map((gu) => gu.upgradeId);

    const upgrades = await this.upgradeRepo.find({
      order: { phase: 'ASC', cost: 'ASC' },
    });

    return upgrades
      .filter((u) => u.phase <= game.phase)
      .map((u) => ({
        id: u.id,
        name: u.name,
        slug: u.slug,
        category: u.category,
        description: u.description,
        cost: Number(u.cost),
        isHidden: u.isHidden,
        phase: u.phase,
        purchased: purchased.includes(u.id),
        unlockable: this.checkUnlockCondition(u, game),
      }));
  }

  async purchaseUpgrade(playerId: number, upgradeId: number) {
    const game = await this.gameRepo.findOne({
      where: { playerId },
      relations: ['gameUpgrades', 'baristas'],
    });
    if (!game) throw new BadRequestException('No game found');

    const upgrade = await this.upgradeRepo.findOne({ where: { id: upgradeId } });
    if (!upgrade) throw new BadRequestException('Upgrade not found');

    if (upgrade.phase > game.phase) {
      throw new BadRequestException('Upgrade not available in current phase');
    }

    const alreadyPurchased = (game.gameUpgrades ?? []).some((gu) => gu.upgradeId === upgradeId);
    if (alreadyPurchased) {
      throw new BadRequestException('Upgrade already purchased');
    }

    if (!this.checkUnlockCondition(upgrade, game)) {
      throw new BadRequestException('Unlock condition not met');
    }

    if (Number(game.money) < Number(upgrade.cost)) {
      throw new BadRequestException('Not enough money');
    }

    // Use transaction to ensure atomicity
    await this.dataSource.transaction(async (manager) => {
      const updateFields: Record<string, any> = {
        money: () => `money - ${Number(upgrade.cost)}`,
      };

      if (upgrade.effectType === 'auto_buy') {
        updateFields.autoBuyEnabled = true;
      }

      await manager.update(Game, game.id, updateFields as any);

      const gameUpgrade = manager.create(GameUpgrade, {
        gameId: game.id,
        upgradeId: upgrade.id,
      });
      await manager.save(gameUpgrade);
    });

    return { success: true, upgradeId };
  }

  private checkUnlockCondition(upgrade: Upgrade, game: Game): boolean {
    if (!upgrade.unlockConditionType) return true;

    const value = Number(upgrade.unlockConditionValue);
    switch (upgrade.unlockConditionType) {
      case 'coffees_sold':
        return Number(game.totalCoffeesSold) >= value;
      case 'coffees_produced':
        return Number(game.totalCoffeesProduced) >= value;
      case 'money':
        return Number(game.money) >= value;
      case 'baristas':
        return (game.baristas?.length ?? 0) >= value;
      case 'marketing_level':
        return game.marketingLevel >= value;
      default:
        return true;
    }
  }

  async seedUpgrades() {
    const count = await this.upgradeRepo.count();
    if (count > 0) return;

    const upgrades: Partial<Upgrade>[] = [
      // Phase 2 upgrades
      {
        name: 'Baristas efficaces',
        slug: 'efficient-baristas',
        category: 'production',
        description: '+25% vitesse des baristas',
        effectType: 'barista_speed',
        effectValue: 1.25,
        cost: 500,
        phase: 2,
        unlockConditionType: 'coffees_sold',
        unlockConditionValue: 500,
      },
      {
        name: 'Torréfaction optimisée',
        slug: 'optimized-roasting',
        category: 'production',
        description: '-30% consommation de grains par café',
        effectType: 'beans_reduction',
        effectValue: 0.7,
        cost: 800,
        phase: 2,
        unlockConditionType: 'coffees_sold',
        unlockConditionValue: 500,
      },
      {
        name: 'Achat auto de grains',
        slug: 'auto-buy-beans',
        category: 'market',
        description: 'Achat automatique quand le stock est bas',
        effectType: 'auto_buy',
        effectValue: 1,
        cost: 1000,
        phase: 2,
        unlockConditionType: 'coffees_sold',
        unlockConditionValue: 750,
      },
      {
        name: 'Baristas experts',
        slug: 'expert-baristas',
        category: 'production',
        description: '+50% vitesse des baristas',
        effectType: 'barista_speed',
        effectValue: 1.5,
        cost: 2000,
        phase: 2,
        unlockConditionType: 'coffees_sold',
        unlockConditionValue: 1500,
      },
      {
        name: 'Grains en gros',
        slug: 'bulk-beans',
        category: 'market',
        description: '-25% prix des grains',
        effectType: 'bean_discount',
        effectValue: 0.75,
        cost: 1500,
        phase: 2,
        unlockConditionType: 'coffees_sold',
        unlockConditionValue: 1000,
      },
      {
        name: 'Slogan accrocheur',
        slug: 'catchy-slogan',
        category: 'sales',
        description: '+50% demande publique',
        effectType: 'demand_bonus',
        effectValue: 1.5,
        cost: 1200,
        phase: 2,
        unlockConditionType: 'coffees_sold',
        unlockConditionValue: 800,
      },
      {
        name: 'Suivi des revenus',
        slug: 'revenue-tracker',
        category: 'sales',
        description: 'Affiche les €/sec en temps réel',
        effectType: 'ui_revenue_tracker',
        effectValue: 1,
        cost: 300,
        phase: 2,
        unlockConditionType: 'coffees_sold',
        unlockConditionValue: 500,
      },
      // Phase 3 upgrades
      {
        name: "Baristas d'élite",
        slug: 'elite-baristas',
        category: 'production',
        description: '×2 vitesse des baristas',
        effectType: 'barista_speed',
        effectValue: 2,
        cost: 10000,
        phase: 3,
        unlockConditionType: 'coffees_sold',
        unlockConditionValue: 10000,
      },
      {
        name: 'Grains gratuits',
        slug: 'free-beans',
        category: 'market',
        description: '-50% prix des grains',
        effectType: 'bean_discount',
        effectValue: 0.5,
        cost: 8000,
        phase: 3,
        unlockConditionType: 'coffees_sold',
        unlockConditionValue: 10000,
      },
      {
        name: 'Demande virale',
        slug: 'viral-demand',
        category: 'sales',
        description: '×3 demande publique',
        effectType: 'demand_bonus',
        effectValue: 3,
        cost: 15000,
        phase: 3,
        unlockConditionType: 'coffees_sold',
        unlockConditionValue: 15000,
      },
      {
        name: 'Automatisation totale',
        slug: 'full-automation',
        category: 'production',
        description: '×2 production globale',
        effectType: 'barista_speed',
        effectValue: 2,
        cost: 30000,
        phase: 3,
        unlockConditionType: 'coffees_sold',
        unlockConditionValue: 25000,
      },
    ];

    await this.upgradeRepo.save(upgrades);
    this.logger.log(`Seeded ${upgrades.length} upgrades`);
  }
}
