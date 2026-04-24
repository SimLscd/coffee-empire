import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Player } from './player.entity';
import { Barista } from './barista.entity';
import { GameUpgrade } from './game-upgrade.entity';
import { MarketTick } from './market-tick.entity';
import { NarrativeEvent } from './narrative-event.entity';
import { numericTransformer, bigintTransformer } from './numeric.transformer';

@Entity('games')
export class Game {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 10, transformer: numericTransformer })
  money: number;

  @Column({ name: 'total_coffees_produced', type: 'bigint', default: 0, transformer: bigintTransformer })
  totalCoffeesProduced: number;

  @Column({ name: 'coffees_in_stock', type: 'int', default: 0 })
  coffeesInStock: number;

  @Column({ name: 'total_coffees_sold', type: 'bigint', default: 0, transformer: bigintTransformer })
  totalCoffeesSold: number;

  @Column({ name: 'beans_stock', type: 'decimal', precision: 10, scale: 2, default: 500, transformer: numericTransformer })
  beansStock: number;

  @Column({ name: 'beans_capacity', type: 'decimal', precision: 10, scale: 2, default: 500, transformer: numericTransformer })
  beansCapacity: number;

  @Column({ name: 'beans_per_coffee', type: 'decimal', precision: 6, scale: 2, default: 10, transformer: numericTransformer })
  beansPerCoffee: number;

  @Column({ name: 'cup_price', type: 'decimal', precision: 6, scale: 2, default: 2.5, transformer: numericTransformer })
  cupPrice: number;

  @Column({ name: 'demand_base', type: 'decimal', precision: 5, scale: 2, default: 50, transformer: numericTransformer })
  demandBase: number;

  @Column({ name: 'marketing_level', type: 'int', default: 1 })
  marketingLevel: number;

  @Column({ name: 'click_power', type: 'int', default: 1 })
  clickPower: number;

  @Column({ name: 'production_per_sec', type: 'decimal', precision: 8, scale: 2, default: 0, transformer: numericTransformer })
  productionPerSec: number;

  @Column({ type: 'int', default: 1 })
  phase: number;

  @Column({ name: 'shops_count', type: 'int', default: 1 })
  shopsCount: number;

  @Column({ name: 'auto_buy_enabled', type: 'boolean', default: false })
  autoBuyEnabled: boolean;

  @Column({ name: 'auto_buy_threshold', type: 'decimal', precision: 10, scale: 2, default: 100, transformer: numericTransformer })
  autoBuyThreshold: number;

  @Column({ name: 'last_tick_at', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  lastTickAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @ManyToOne(() => Player, (player) => player.games, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'player_id' })
  player: Player;

  @Column({ name: 'player_id' })
  playerId: number;

  @OneToMany(() => Barista, (barista) => barista.game)
  baristas: Barista[];

  @OneToMany(() => GameUpgrade, (gu) => gu.game)
  gameUpgrades: GameUpgrade[];

  @OneToMany(() => MarketTick, (mt) => mt.game)
  marketTicks: MarketTick[];

  @OneToMany(() => NarrativeEvent, (ne) => ne.game)
  narrativeEvents: NarrativeEvent[];
}
