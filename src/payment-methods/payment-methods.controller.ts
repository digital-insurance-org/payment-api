import { Body, Controller, Post } from '@nestjs/common';
import { PaymentMethodsService } from './payment-methods.service';
import { AttachPaymentMethodDto } from './dto/attach-payment-method.dto';

@Controller('v1/payment-methods')
export class PaymentMethodsController {
  constructor(private readonly paymentMethodsService: PaymentMethodsService) {}

  @Post()
  attach(@Body() dto: AttachPaymentMethodDto) {
    return this.paymentMethodsService.attach(dto);
  }
}
