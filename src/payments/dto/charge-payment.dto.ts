import { IsInt, IsString, Min, IsNotEmpty } from 'class-validator';

export class ChargePaymentDto {
  @IsString()
  @IsNotEmpty()
  policyId: string;

  @IsString()
  @IsNotEmpty()
  customerId: string;

  @IsInt()
  @Min(1)
  amountCents: number;

  @IsString()
  @IsNotEmpty()
  currency: string;

  @IsString()
  @IsNotEmpty()
  paymentMethodId: string;
}
