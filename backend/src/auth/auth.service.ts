import { Injectable, ConflictException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Player } from '../entities/player.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Player)
    private readonly playerRepo: Repository<Player>,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const exists = await this.playerRepo.findOne({
      where: [{ username: dto.username }, { email: dto.email }],
    });
    if (exists) {
      throw new ConflictException('Username or email already taken');
    }

    const hashed = await bcrypt.hash(dto.password, 10);
    const player = this.playerRepo.create({
      username: dto.username,
      email: dto.email,
      password: hashed,
    });
    await this.playerRepo.save(player);

    return this.buildToken(player);
  }

  async login(dto: LoginDto) {
    const player = await this.playerRepo.findOne({
      where: { username: dto.username },
    });
    if (!player) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const valid = await bcrypt.compare(dto.password, player.password);
    if (!valid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.buildToken(player);
  }

  private buildToken(player: Player) {
    const payload = { sub: player.id, username: player.username };
    return {
      access_token: this.jwtService.sign(payload),
      player: { id: player.id, username: player.username },
    };
  }
}
