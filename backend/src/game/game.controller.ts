import { Controller, Get, Post, Body, UseGuards, Req } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { GameService } from './game.service';
import { SetPriceDto } from './dto/set-price.dto';
import { BuyBeansDto } from './dto/buy-beans.dto';

@Controller('game')
@UseGuards(JwtAuthGuard)
export class GameController {
  constructor(private readonly gameService: GameService) {}

  @Get('state')
  getState(@Req() req: any) {
    return this.gameService.getGameState(req.user.id);
  }

  @Post('click')
  click(@Req() req: any) {
    return this.gameService.click(req.user.id);
  }

  @Post('set-price')
  setPrice(@Req() req: any, @Body() dto: SetPriceDto) {
    return this.gameService.setPrice(req.user.id, dto);
  }

  @Post('buy-beans')
  buyBeans(@Req() req: any, @Body() dto: BuyBeansDto) {
    return this.gameService.buyBeans(req.user.id, dto);
  }

  @Post('hire-barista')
  hireBarista(@Req() req: any) {
    return this.gameService.hireBarista(req.user.id);
  }

  @Post('invest-marketing')
  investMarketing(@Req() req: any) {
    return this.gameService.investMarketing(req.user.id);
  }

  @Post('buy-shop')
  buyShop(@Req() req: any) {
    return this.gameService.buyShop(req.user.id);
  }

  @Post('toggle-autobuy')
  toggleAutoBuy(@Req() req: any) {
    return this.gameService.toggleAutoBuy(req.user.id);
  }
}
