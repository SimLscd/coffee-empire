import { Controller, Get, UseGuards, Req } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { EventService } from './event.service';
import { GameService } from '../game/game.service';

@Controller('events')
@UseGuards(JwtAuthGuard)
export class EventController {
  constructor(
    private readonly eventService: EventService,
    private readonly gameService: GameService,
  ) {}

  @Get()
  async getEvents(@Req() req: any) {
    const game = await this.gameService.getOrCreateGame(req.user.id);
    return this.eventService.getEvents(game.id);
  }
}
