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

@Entity('narrative_events')
export class NarrativeEvent {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 10, default: 'system' })
  category: string;

  @Column({ name: 'trigger_type', type: 'varchar', length: 50 })
  triggerType: string;

  @Column({ name: 'trigger_value', type: 'varchar', length: 100, nullable: true })
  triggerValue: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  title: string | null;

  @Column({ type: 'text' })
  content: string;

  @Column({ name: 'price_multiplier', type: 'decimal', precision: 4, scale: 2, nullable: true, transformer: numericTransformer })
  priceMultiplier: number | null;

  @Column({ type: 'int', default: 45 })
  duration: number;

  @Column({ name: 'expires_at', type: 'timestamp' })
  expiresAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => Game, (game) => game.narrativeEvents, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'game_id' })
  game: Game;

  @Column({ name: 'game_id' })
  gameId: number;
}
