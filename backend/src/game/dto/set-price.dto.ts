import { IsNumber, Min, Max } from 'class-validator';

export class SetPriceDto {
  @IsNumber()
  @Min(0.1)
  @Max(50)
  price: number;
}
