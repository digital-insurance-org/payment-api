import { Injectable } from '@nestjs/common';
import { AttachPaymentMethodDto } from './dto/attach-payment-method.dto';
import { createCustomerPaymentMethod } from '../integrations/stripe';

@Injectable()
export class PaymentMethodsService {
  async attach(dto: AttachPaymentMethodDto) {
    const { customer, paymentMethod } = await createCustomerPaymentMethod({
      email: dto.email,
      paymentMethodId: dto.paymentMethodId,
    });

    return {
      customerId: customer.id,
      paymentMethodId: paymentMethod.id,
      email: dto.email,
      attachedAt: new Date().toISOString(),
    };
  }
}
