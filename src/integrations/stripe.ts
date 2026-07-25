import Stripe from 'stripe';

// This service depends on the Stripe API. All calls below hit the Stripe REST
// API at the base host https://api.stripe.com, and Stripe delivers asynchronous
// events (charge succeeded, refund updated) back to our webhook endpoint.
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
  apiVersion: '2024-04-10',
});

export interface CreateChargeInput {
  amountCents: number;
  currency: string;
  paymentMethodId: string;
}

export interface CreatePaymentMethodInput {
  email: string;
  paymentMethodId: string;
}

/**
 * Create and confirm a PaymentIntent through Stripe for an insurance premium.
 */
export async function createCharge(input: CreateChargeInput) {
  return stripe.paymentIntents.create({
    amount: input.amountCents,
    currency: input.currency,
    payment_method: input.paymentMethodId,
    confirm: true,
  });
}

/**
 * Refund a previously created charge through Stripe.
 */
export async function refundCharge(paymentIntentId: string) {
  return stripe.refunds.create({
    payment_intent: paymentIntentId,
  });
}

/**
 * Create a Stripe customer and attach a payment method to it.
 */
export async function createCustomerPaymentMethod(input: CreatePaymentMethodInput) {
  const customer = await stripe.customers.create({ email: input.email });
  const paymentMethod = await stripe.paymentMethods.attach(input.paymentMethodId, {
    customer: customer.id,
  });
  return { customer, paymentMethod };
}
