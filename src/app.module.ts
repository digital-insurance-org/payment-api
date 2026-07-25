import { Module } from '@nestjs/common';
import { PaymentsModule } from './payments/payments.module';
import { PaymentMethodsModule } from './payment-methods/payment-methods.module';

@Module({
  imports: [PaymentsModule, PaymentMethodsModule],
})
export class AppModule {}
