# Billing + payment audit

## Source-of-truth pricing
Server `pricing`,`buildQuote`,`validateSelection`. Client estimates not trusted. `plan_snapshot`. `order.total`. `discount`,`tax`. `currency`. `product`. `Free`. `only Free` migration + admin-defined. `ALLOW_CUSTOM_PLANS`. No invented prices. **[V.]** 

## Payment lifecycle
Order + checkout session + `markOrderPaid` + `provisionOrder`. **Idempotency** order `idempotency_key`, Stripe webhook `payment_webhooks`, checkout `instance_id`. Stripe `checkout.session.completed`, payment_status `paid`, `amount_total`,currency checks. Failed/cancelled/pending. `markOrderFailed`. `refund`. `cancel`. 

## Paths
**Free** total 0 provision no payment recorded. **Manual** `total===0` only; admin `APPROVE_MANUAL`. **Credits** uses `spend`; insufficient branch references **unimported `markOrderFailed`.** **Crypto** `createPayment kind=order`, `CRYPTO_*`, wallet, explorer, exact amount, confirmations; **`/api/crypto/subscribe` separate broken `id`,`now`.** **Stripe** `STRIPE_SECRET_KEY`+`STRIPE_WEBHOOK_SECRET`. **Stripe Connect** partial `TODO(dev)`. **Invoices** provider + manual; no invented paid. 

## Conditional
`configuration_required` honest when unset. **`.env` local has `STRIPE_SECRET_KEY`, not webhook**; production `STRIPE_WEBHOOK_SECRET`. Not tested live.