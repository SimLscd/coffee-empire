import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Game } from '../entities/game.entity';
import { GameService } from './game.service';
import { MarketService } from '../market/market.service';
import { EventService } from '../event/event.service';
import { MarketEventService } from '../event/market-event.service';
import { GameGateway } from './game.gateway';
import { GAME } from './game.constants';

@Injectable()
export class TickService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TickService.name);
  private interval: ReturnType<typeof setInterval> | null = null;

  constructor(
    @InjectRepository(Game)
    private readonly gameRepo: Repository<Game>,
    private readonly gameService: GameService,
    private readonly marketService: MarketService,
    private readonly eventService: EventService,
    private readonly marketEventService: MarketEventService,
    private readonly gateway: GameGateway,
  ) {}

  onModuleInit() {
    this.interval = setInterval(() => this.tick(), GAME.TICK_INTERVAL_MS);
    this.logger.log('Tick engine started');
  }

  onModuleDestroy() {
    if (this.interval) {
      clearInterval(this.interval);
    }
  }

  private async tick() {
    const connectedPlayerIds = this.gateway.getConnectedPlayerIds();
    if (connectedPlayerIds.length === 0) return;

    const games = await this.gameRepo.find({
      where: connectedPlayerIds.map((id) => ({ playerId: id })),
    });

    for (const game of games) {
      try {
        const previousSold = game.totalCoffeesSold;
        const previousPhase = game.phase;

        const updated = await this.gameService.processTick(game.id);
        if (!updated) continue;

        // Maybe generate a market event (Ollama) — fire-and-forget so a slow
        // LLM call never blocks the 1s tick loop. The service guards against
        // concurrent runs, catches its own errors, and broadcasts on success.
        void this.marketEventService.maybeGenerateMarketEvent(updated);

        // Get active market event multiplier for price calculation
        const activeEvent = await this.marketEventService.getActiveMarketEvent(game.id);
        const multiplier = activeEvent?.priceMultiplier ?? null;

        // Fluctuate bean price (impacted by active market event)
        await this.marketService.fluctuatePrice(game.id, multiplier);

        // Check system event triggers (milestones, phase change, shortage)
        await this.eventService.checkTriggers(updated, previousSold, previousPhase);

        // Broadcast updated state
        const state = await this.gameService.getGameState(updated.playerId);
        const beanPrice = await this.gameService.getLatestBeanPrice(game.id);
        this.gateway.sendStateToPlayer(updated.playerId, { ...state, beanPrice });
      } catch (err) {
        this.logger.error(`Tick error for game ${game.id}:`, (err as Error).stack);
      }
    }
  }
}
