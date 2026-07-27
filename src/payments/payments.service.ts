import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { ChargePaymentDto } from './dto/charge-payment.dto';
import { RefundDto } from './dto/refund.dto';
import { createCharge, refundCharge } from '../integrations/stripe';

export interface Payment {
  id: string;
  policyId: string;
  customerId: string;
  status: 'succeeded' | 'pending_action' | 'failed' | 'refunded';
  amountCents: number;
  currency: string;
  stripePaymentIntentId: string;
  createdAt: string;
}

@Injectable()
export class PaymentsService {
  private readonly store = new Map<string, Payment>();

  async charge(dto: ChargePaymentDto): Promise<Payment> {
    const intent = await createCharge({
      amountCents: dto.amountCents,
      currency: dto.currency,
      paymentMethodId: dto.paymentMethodId,
    });

    // Map the Stripe PaymentIntent status to an internal status rather than
    // blindly assuming the charge succeeded (Finding 1).
    //
    // - 'succeeded'       → terminal success; record as succeeded.
    // - 'requires_action' → 3DS/SCA challenge needed; record as pending_action
    //                       so the caller can present next_action to the user.
    //                       The final outcome will be delivered via webhook.
    // - anything else     → treat as failed; do not credit the policy.
    let internalStatus: Payment['status'];
    if (intent.status === 'succeeded') {
      internalStatus = 'succeeded';
    } else if (intent.status === 'requires_action') {
      internalStatus = 'pending_action';
    } else {
      // Covers 'requires_payment_method', 'canceled', and any other
      // non-terminal / failure states returned by Stripe.
      throw new BadRequestException(
        `Payment could not be completed. Stripe PaymentIntent status: ${intent.status}`,
      );
    }

    const payment: Payment = {
      id: randomUUID(),
      policyId: dto.policyId,
      customerId: dto.customerId,
      status: internalStatus,
      amountCents: dto.amountCents,
      currency: dto.currency,
      stripePaymentIntentId: intent.id,
      createdAt: new Date().toISOString(),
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
