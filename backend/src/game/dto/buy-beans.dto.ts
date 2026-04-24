import { IsNumber, Min } from 'class-validator';

export class BuyBeansDto {
  @IsNumber()
  @Min(1)
  amount: number;
}
