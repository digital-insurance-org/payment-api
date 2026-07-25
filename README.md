# Payment API

Payment orchestration service for the Digital Insurance platform. It creates and
refunds premium charges and attaches customer payment methods. This is a leaf
service: it has no internal downstream dependencies.

## External dependency

- **Stripe** (`https://api.stripe.com`) — the payment processor and the only
  external service this API talks to. Charges (PaymentIntents), refunds, and
  customer payment methods are created through the Stripe SDK. Configure
  `STRIPE_SECRET_KEY` with your Stripe secret key.

## Configuration

Copy `.env.example` to `.env` and fill in the values:

| Variable            | Description        | Default |
| ------------------- | ------------------ | ------- |
| `PORT`              | HTTP port          | `3000`  |
| `STRIPE_SECRET_KEY` | Stripe secret key  | —       |

## Run

```bash
npm install
npm run build
npm start
```

## Endpoints

| Method | Path                              | Description                                   |
| ------ | --------------------------------- | --------------------------------------------- |
| POST   | `/v1/payments/charge`             | Create a premium charge through Stripe        |
| GET    | `/v1/payments/:paymentId`         | Fetch a payment by id                         |
| POST   | `/v1/payments/:paymentId/refund`  | Refund a payment through Stripe               |
| GET    | `/v1/payments/:paymentId/receipt` | Get a plain templated payment receipt         |
| POST   | `/v1/payment-methods`             | Attach a customer payment method through Stripe |

See [`openapi.yaml`](./openapi.yaml) for the full API contract.
