import Stripe from 'stripe';

// This service depends on the Stripe API. All calls below hit the Stripe REST
// API at the base host https://api.stripe.com, and Stripe delivers asynchronous
// events (charge succeeded, refund updated) back to our webhook endpoint.
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
  apiVersion: '2026-06-30',
});

// Finding 1: validate required env vars at startup so a missing value causes an
// immediate, descriptive error rather than a silent `undefined` sent to Stripe.
const STRIPE_RETURN_URL = process.env.STRIPE_RETURN_URL;
if (!STRIPE_RETURN_URL) {
  throw new Error(
    'Missing required environment variable: STRIPE_RETURN_URL. ' +
      'This URL is required for 3DS/SCA redirect flows when confirm: true is used.',
  );
}

export interface CreateChargeInput {
  amountCents: number;
  currency: string;
  paymentMethodId: string;
}

export interface CreatePaymentMethodInput {
  email: string;
  paymentMethodId: string;
}

// Finding 3: typed result so callers are forced to handle `requires_action`.
export type CreateChargeResult =
  | { status: 'succeeded'; intent: Stripe.PaymentIntent }
  | { status: 'requires_action'; redirectUrl: string; intent: Stripe.PaymentIntent };

/**
 * Create and confirm a PaymentIntent through Stripe for an insurance premium.
 *
 * `return_url` is required when `confirm: true` so that Stripe can redirect
 * the customer back after a 3DS / SCA challenge (Finding 1).  The URL is
 * read from the STRIPE_RETURN_URL environment variable so it can differ
 * between environments (staging vs. production).
 *
 * Returns a discriminated union so callers must handle the `requires_action`
 * case (Finding 3) rather than assuming the payment immediately succeeded.
 */
export async function createCharge(input: CreateChargeInput): Promise<CreateChargeResult> {
  // Finding 2: `automatic_payment_methods` and an explicit `payment_method`
  // are mutually exclusive in Stripe's API.  Use only the explicit method here.
  const intent = await stripe.paymentIntents.create({
    amount: input.amountCents,
    currency: input.currency,
    payment_method: input.paymentMethodId,
    confirm: true,
    return_url: STRIPE_RETURN_URL,
  });

  // Finding 3: `confirm: true` does NOT guarantee `status === 'succeeded'`.
  // Cards requiring 3DS return `requires_action`; surface the redirect URL.
  if (intent.status === 'requires_action') {
    const redirectUrl =
      intent.next_action?.type === 'redirect_to_url'
        ? intent.next_action.redirect_to_url?.url ?? STRIPE_RETURN_URL
        : STRIPE_RETURN_URL;
    return { status: 'requires_action', redirectUrl, intent };
  }

  return { status: 'succeeded', intent };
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
