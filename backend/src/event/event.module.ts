import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NarrativeEvent } from '../entities/narrative-event.entity';
import { EventService } from './event.service';
import { MarketEventService } from './market-event.service';
import { EventController } from './event.controller';
import { GameModule } from '../game/game.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([NarrativeEvent]),
    AuthModule,
    forwardRef(() => GameModule),
  ],
  controllers: [EventController],
  providers: [EventService, MarketEventService],
  exports: [EventService, MarketEventService],
})
export class EventModule {}
