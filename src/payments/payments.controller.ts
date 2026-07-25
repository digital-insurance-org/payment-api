import { Body, Controller, Get, Param, Post, HttpCode } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { ChargePaymentDto } from './dto/charge-payment.dto';
import { RefundDto } from './dto/refund.dto';

@Controller('v1/payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('charge')
  charge(@Body() dto: ChargePaymentDto) {
    return this.paymentsService.charge(dto);
  }

  @Get(':paymentId')
  getPayment(@Param('paymentId') paymentId: string) {
    return this.paymentsService.get(paymentId);
  }

  @Post(':paymentId/refund')
  @HttpCode(200)
  refund(@Param('paymentId') paymentId: string, @Body() dto: RefundDto) {
    return this.paymentsService.refund(paymentId, dto);
  }

  @Get(':paymentId/receipt')
  getReceipt(@Param('paymentId') paymentId: string) {
    return this.paymentsService.getReceipt(paymentId);
  }
}
