import { Controller, Get, UseGuards, Req } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { MarketService } from './market.service';
import { GameService } from '../game/game.service';

@Controller('market')
@UseGuards(JwtAuthGuard)
export class MarketController {
  constructor(
    private readonly marketService: MarketService,
    private readonly gameService: GameService,
  ) {}

  @Get('history')
  async getHistory(@Req() req: any) {
    const game = await this.gameService.getOrCreateGame(req.user.id);
    return this.marketService.getHistory(game.id);
  }
}
