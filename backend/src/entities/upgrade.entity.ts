import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { GameUpgrade } from './game-upgrade.entity';
import { numericTransformer } from './numeric.transformer';

@Entity('upgrades')
export class Upgrade {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'varchar', length: 100, unique: true })
  slug: string;

  @Column({ type: 'varchar', length: 30 })
  category: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ name: 'effect_type', type: 'varchar', length: 50 })
  effectType: string;

  @Column({ name: 'effect_value', type: 'decimal', precision: 10, scale: 2, transformer: numericTransformer })
  effectValue: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, transformer: numericTransformer })
  cost: number;

  @Column({ name: 'unlock_condition_type', type: 'varchar', length: 50, nullable: true })
  unlockConditionType: string | null;

  @Column({ name: 'unlock_condition_value', type: 'decimal', precision: 12, scale: 2, nullable: true, transformer: numericTransformer })
  unlockConditionValue: number | null;

  @Column({ name: 'is_hidden', type: 'boolean', default: false })
  isHidden: boolean;

  @Column({ type: 'int', default: 2 })
  phase: number;

  @OneToMany(() => GameUpgrade, (gu) => gu.upgrade)
  gameUpgrades: GameUpgrade[];
}
