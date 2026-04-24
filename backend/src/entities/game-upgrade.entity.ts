import {
  Entity,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  PrimaryColumn,
} from 'typeorm';
import { Game } from './game.entity';
import { Upgrade } from './upgrade.entity';

@Entity('games_unlock_upgrades')
export class GameUpgrade {
  @PrimaryColumn({ name: 'game_id' })
  gameId: number;

  @PrimaryColumn({ name: 'upgrade_id' })
  upgradeId: number;

  @CreateDateColumn({ name: 'purchased_at' })
  purchasedAt: Date;

  @ManyToOne(() => Game, (game) => game.gameUpgrades, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'game_id' })
  game: Game;

  @ManyToOne(() => Upgrade, (upgrade) => upgrade.gameUpgrades, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'upgrade_id' })
  upgrade: Upgrade;
}
