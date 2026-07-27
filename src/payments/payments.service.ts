import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { ChargePaymentDto } from './dto/charge-payment.dto';
import { RefundDto } from './dto/refund.dto';
import { createCharge, refundCharge } from '../integrations/stripe';

export interface Payment {
  id: string;
  policyId: string;
  customerId: string;
  status: 'succeeded' | 'requires_action' | 'refunded';
  amountCents: number;
  currency: string;
  stripePaymentIntentId: string;
  createdAt: string;
  // Present only when status === 'requires_action'; client must redirect here
  // to complete 3DS/SCA authentication before the payment is confirmed.
  redirectUrl?: string;
}

@Injectable()
export class PaymentsService {
  private readonly store = new Map<string, Payment>();

  async charge(dto: ChargePaymentDto): Promise<Payment> {
    const result = await createCharge({
      amountCents: dto.amountCents,
      currency: dto.currency,
      paymentMethodId: dto.paymentMethodId,
    });

    // Finding 3: honour the discriminated result from createCharge instead of
    // blindly recording every intent as 'succeeded'.  When 3DS is required the
    // payment is stored as 'requires_action' and the redirect URL is surfaced
    // to the caller so the client can complete authentication.
    const payment: Payment = {
      id: randomUUID(),
      policyId: dto.policyId,
      customerId: dto.customerId,
      status: result.status,
      amountCents: dto.amountCents,
      currency: dto.currency,
      stripePaymentIntentId: result.intent.id,
      createdAt: new Date().toISOString(),
      ...(result.status === 'requires_action' ? { redirectUrl: result.redirectUrl } : {}),
    };

    this.store.set(payment.id, payment);
    return payment;
  }

  get(paymentId: string): Payment {
    const payment = this.store.get(paymentId);
    if (!payment) {
      throw new NotFoundException(`Payment ${paymentId} not found`);
    }
    return payment;
  }

  async refund(paymentId: string, _dto: RefundDto) {
    const payment = this.get(paymentId);
    await refundCharge(payment.stripePaymentIntentId);
    payment.status = 'refunded';
    this.store.set(payment.id, payment);
    return {
      paymentId: payment.id,
      status: payment.status,
      refundedAt: new Date().toISOString(),
    };
  }

  getReceipt(paymentId: string): { paymentId: string; text: string } {
    const payment = this.get(paymentId);
    const amount = (payment.amountCents / 100).toFixed(2);
    const text = [
      'Digital Insurance — Payment Receipt',
      `Payment ID: ${payment.id}`,
      `Policy: ${payment.policyId}`,
      `Customer: ${payment.customerId}`,
      `Amount: ${amount} ${payment.currency.toUpperCase()}`,
      `Status: ${payment.status}`,
      `Stripe PaymentIntent: ${payment.stripePaymentIntentId}`,
      `Date: ${payment.createdAt}`,
    ].join('\n');
    return { paymentId: payment.id, text };
  }
}
