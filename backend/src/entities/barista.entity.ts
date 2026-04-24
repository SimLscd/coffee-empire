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

@Entity('baristas')
export class Barista {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'decimal', precision: 6, scale: 2, default: 1, transformer: numericTransformer })
  speed: number;

  @CreateDateColumn({ name: 'hired_at' })
  hiredAt: Date;

  @ManyToOne(() => Game, (game) => game.baristas, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'game_id' })
  game: Game;

  @Column({ name: 'game_id' })
  gameId: number;
}
