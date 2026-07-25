import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class AttachPaymentMethodDto {
  @IsEmail()
  email: string;

  @IsString()
  @IsNotEmpty()
  paymentMethodId: string;
}
