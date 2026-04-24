import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { NarrativeEvent } from '../entities/narrative-event.entity';
import { Game } from '../entities/game.entity';
import { GameGateway } from '../game/game.gateway';
import { GAME } from '../game/game.constants';

@Injectable()
export class EventService {
  private readonly logger = new Logger(EventService.name);
  private readonly MILESTONES = [100, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];

  constructor(
    @InjectRepository(NarrativeEvent)
    private readonly eventRepo: Repository<NarrativeEvent>,
    private readonly gateway: GameGateway,
  ) {}

  async checkTriggers(game: Game, previousSold: number, previousPhase: number) {
    const currentSold = game.totalCoffeesSold;

    for (const milestone of this.MILESTONES) {
      if (previousSold < milestone && currentSold >= milestone) {
        await this.createSystemEvent(game, 'milestone', String(milestone),
          `${milestone} cafés vendus !`);
      }
    }

    if (game.phase > previousPhase) {
      const msg = game.phase === 2
        ? 'Les projets d\'amélioration sont disponibles !'
        : 'L\'expansion est débloquée ! Ouvrez de nouvelles boutiques.';
      await this.createSystemEvent(game, 'phase_change', String(game.phase), msg);
    }

    if (game.beansStock < 20 && game.beansStock > 0) {
      const recentShortage = await this.eventRepo.findOne({
        where: { gameId: game.id, triggerType: 'bean_shortage' },
        order: { createdAt: 'DESC' },
      });

      const cooldown = 120_000;
      if (!recentShortage || Date.now() - recentShortage.createdAt.getTime() > cooldown) {
        await this.createSystemEvent(game, 'bean_shortage',
          String(Math.round(game.beansStock)),
          `Stock critique : ${Math.round(game.beansStock)}g de grains restants.`);
      }
    }
  }

  private async createSystemEvent(game: Game, triggerType: string, triggerValue: string, content: string) {
    const duration = GAME.SYSTEM_EVENT_DURATION;
    const expiresAt = new Date(Date.now() + duration * 1000);

    const event = this.eventRepo.create({
      gameId: game.id,
      category: 'system',
      triggerType,
      triggerValue,
      title: null,
      content,
      priceMultiplier: null,
      duration,
      expiresAt,
    });
    await this.eventRepo.save(event);

    this.gateway.sendEventToPlayer(game.playerId, {
      id: event.id,
      category: 'system',
      triggerType,
      title: null,
      content,
      priceMultiplier: null,
      duration,
      expiresAt,
      createdAt: event.createdAt,
    });
  }

  async getEvents(gameId: number, limit = 20) {
    const events = await this.eventRepo.find({
      where: { gameId, expiresAt: MoreThan(new Date()) },
      order: { createdAt: 'DESC' },
      take: limit,
    });

    return events.map((e) => ({
      id: e.id,
      category: e.category,
      triggerType: e.triggerType,
      title: e.title,
      content: e.content,
      priceMultiplier: e.priceMultiplier,
      duration: e.duration,
      expiresAt: e.expiresAt,
      createdAt: e.createdAt,
    }));
  }
}
