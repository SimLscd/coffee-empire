import { Controller, Get, Post, Param, ParseIntPipe, UseGuards, Req } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UpgradeService } from './upgrade.service';
import { GameService } from '../game/game.service';

@Controller('upgrades')
@UseGuards(JwtAuthGuard)
export class UpgradeController {
  constructor(
    private readonly upgradeService: UpgradeService,
    private readonly gameService: GameService,
  ) {}

  @Get()
  async getUpgrades(@Req() req: any) {
    const game = await this.gameService.getOrCreateGame(req.user.id);
    return this.upgradeService.getAvailableUpgrades(game.id);
  }

  @Post(':id/buy')
  async buy(@Req() req: any, @Param('id', ParseIntPipe) upgradeId: number) {
    return this.upgradeService.purchaseUpgrade(req.user.id, upgradeId);
  }
}
