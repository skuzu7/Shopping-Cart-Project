# Checkout configuration and regression checks

Use restricted Stripe test keys for development. For production set CHECKOUT_ORIGIN to the exact HTTPS storefront origin, without any path. The local default is http://localhost:3000 only outside production.

The API accepts at most 20 unique Stripe Price IDs, checks that each is an active one-time default price on an active catalog product and never accepts a client-supplied amount or currency. The success page displays no customer PII and checks payment status. It is not a fulfillment mechanism: use authenticated, verified Stripe webhooks for fulfillment.

Run: `node --test tests/checkout-validation.test.cjs`

The tests cover input and origin validation; integration in Stripe test mode and durable rate limiting remain necessary before any production deployment.
