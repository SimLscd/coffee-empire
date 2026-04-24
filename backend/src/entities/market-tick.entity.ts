import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Game } from './game.entity';
import { numericTransformer } from './numeric.transformer';

@Entity('market_ticks')
export class MarketTick {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'bean_price', type: 'decimal', precision: 6, scale: 2, transformer: numericTransformer })
  beanPrice: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => Game, (game) => game.marketTicks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'game_id' })
  game: Game;

  @Column({ name: 'game_id' })
  gameId: number;
}
