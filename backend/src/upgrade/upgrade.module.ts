import { Module, forwardRef, OnModuleInit } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Upgrade } from '../entities/upgrade.entity';
import { GameUpgrade } from '../entities/game-upgrade.entity';
import { Game } from '../entities/game.entity';
import { UpgradeService } from './upgrade.service';
import { UpgradeController } from './upgrade.controller';
import { GameModule } from '../game/game.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Upgrade, GameUpgrade, Game]),
    AuthModule,
    forwardRef(() => GameModule),
  ],
  controllers: [UpgradeController],
  providers: [UpgradeService],
  exports: [UpgradeService],
})
export class UpgradeModule implements OnModuleInit {
  constructor(private readonly upgradeService: UpgradeService) {}

  async onModuleInit() {
    await this.upgradeService.seedUpgrades();
  }
}
