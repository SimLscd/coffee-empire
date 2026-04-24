import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Game } from '../entities/game.entity';
import { Barista } from '../entities/barista.entity';
import { MarketTick } from '../entities/market-tick.entity';
import { GameService } from './game.service';
import { GameController } from './game.controller';
import { GameGateway } from './game.gateway';
import { TickService } from './tick.service';
import { AuthModule } from '../auth/auth.module';
import { MarketModule } from '../market/market.module';
import { EventModule } from '../event/event.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Game, Barista, MarketTick]),
    AuthModule,
    forwardRef(() => MarketModule),
    forwardRef(() => EventModule),
  ],
  controllers: [GameController],
  providers: [GameService, GameGateway, TickService],
  exports: [GameService, GameGateway],
})
export class GameModule {}
