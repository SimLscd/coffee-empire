import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MarketTick } from '../entities/market-tick.entity';
import { GAME } from '../game/game.constants';

const MAX_TICKS_PER_GAME = 300;

@Injectable()
export class MarketService {
  private readonly logger = new Logger(MarketService.name);
  private cleanupCounters = new Map<number, number>();

  constructor(
    @InjectRepository(MarketTick)
    private readonly marketTickRepo: Repository<MarketTick>,
  ) {}

  async fluctuatePrice(gameId: number, activeEventMultiplier: number | null) {
    const latest = await this.marketTickRepo.findOne({
      where: { gameId },
      order: { createdAt: 'DESC' },
    });

    let newPrice: number;

    if (activeEventMultiplier !== null) {
      // Market event active: price driven by event, with small random noise
      const baseEventPrice = GAME.BEAN_BASE_PRICE * activeEventMultiplier;
      const noise = (Math.random() - 0.5) * 0.06 * baseEventPrice; // ±3%
      newPrice = baseEventPrice + noise;
    } else {
      // No event: random walk with mean reversion
      // Stronger reversion (15%) when price is far from base (post-event recovery)
      const currentPrice = latest ? latest.beanPrice : GAME.BEAN_BASE_PRICE;
      const deviation = Math.abs(currentPrice - GAME.BEAN_BASE_PRICE) / GAME.BEAN_BASE_PRICE;
      const reversionStrength = deviation > 0.2 ? 0.15 : 0.02;
      const randomChange = (Math.random() - 0.5) * 2 * GAME.BEAN_PRICE_VOLATILITY;
      const meanReversion = (GAME.BEAN_BASE_PRICE - currentPrice) * reversionStrength;
      const change = currentPrice * randomChange + meanReversion;
      newPrice = currentPrice + change;
    }

    newPrice = Math.max(GAME.BEAN_PRICE_MIN, Math.min(GAME.BEAN_PRICE_MAX, newPrice));

    const tick = this.marketTickRepo.create({
      gameId,
      beanPrice: Math.round(newPrice * 100) / 100,
    });
    await this.marketTickRepo.save(tick);

    const counter = (this.cleanupCounters.get(gameId) ?? 0) + 1;
    if (counter >= 60) {
      this.cleanupCounters.set(gameId, 0);
      await this.cleanupOldTicks(gameId);
    } else {
      this.cleanupCounters.set(gameId, counter);
    }

    return tick.beanPrice;
  }

  async getHistory(gameId: number, limit = 60) {
    const ticks = await this.marketTickRepo.find({
      where: { gameId },
      order: { createdAt: 'DESC' },
      take: limit,
    });

    return ticks.reverse().map((t) => ({
      price: t.beanPrice,
      time: t.createdAt,
    }));
  }

  private async cleanupOldTicks(gameId: number) {
    const recent = await this.marketTickRepo.find({
      where: { gameId },
      order: { createdAt: 'DESC' },
      take: MAX_TICKS_PER_GAME,
    });

    if (recent.length >= MAX_TICKS_PER_GAME) {
      const cutoff = recent[recent.length - 1].createdAt;
      await this.marketTickRepo
        .createQueryBuilder()
        .delete()
        .where('game_id = :gameId AND created_at < :cutoff', { gameId, cutoff })
        .execute();
    }
  }
}
