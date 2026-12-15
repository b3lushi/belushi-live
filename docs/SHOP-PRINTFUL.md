# Shop print fulfillment

The shop sells three products from `data/shop.json`. Prices are final: tee $39.99, hoodie $69.99, hat $29.99. Shipping is quoted from Printful for the address the customer enters. Nothing on the page names Printful.

Checkout stays off until `PRINTFUL_API_TOKEN` and `STRIPE_SECRET_KEY` are both set and Printful accepts the token. `GET /api/shop-status` returns only `{ printful, stripe, stripeWebhook, db }`. It never returns a secret or an error string. `printful` is true only when the token is set and `GET https://api.printful.com/oauth/scopes` returns 200. That result is cached for five minutes.

## Secrets

In Cloudflare: **Workers & Pages → belushi-live → Settings → Variables and Secrets**. Add these as encrypted secrets. Do not commit them.

| Name | What it is |
| --- | --- |
| `PRINTFUL_API_TOKEN` | Store token for Belushi Live (store id 19241893). Scopes: orders, sync_products, file_library, webhooks. |
| `STRIPE_SECRET_KEY` | A restricted key that can write and read Checkout Sessions. Start in test mode. |
| `STRIPE_WEBHOOK_SECRET` | Signing secret for the endpoint below. |

Stripe webhook: `https://belushi.live/api/stripe-webhook`, event `checkout.session.completed`.

After the secrets exist, redeploy if the dashboard asks. `GET /api/shop-status` should then show the matching booleans.

## What Graham runs locally

The token stays in the shell, not in a file in this repo.

```
PRINTFUL_API_TOKEN=... node scripts/printful-sync-product.mjs
PRINTFUL_API_TOKEN=... node scripts/printful-webhook-setup.mjs
```

The sync script creates or updates Belushi Live Tee, Belushi Live Hoodie, and Belushi Live Hat in store 19241893. The webhook script registers `https://belushi.live/api/printful-webhook` for `package_shipped`, `order_failed`, `order_canceled`, and `order_updated`.

## Orders

A paid Checkout Session is stored in the same D1 database as the mailing list (`belushi-live-subscribers`), table `orders`, keyed by the Stripe session id. The shipping address is written there when checkout starts. The paid webhook uses that row, and falls back to the session shipping address if the row has none.

Printful charges the card on the Printful account for each confirmed order. The customer pays the retail price plus the quoted shipping through Stripe.

In the dashboard: **Storage & Databases → D1 → belushi-live-subscribers → Console**.

```sql
SELECT short_id, email, product, color, size, quantity, status,
       printful_order_id, carrier, tracking_number, error, created_at
FROM orders
ORDER BY created_at DESC;
```

`status = failed` with an empty `printful_order_id` is retried up to three times by the existing 10-minute cron. Stripe is not asked to retry a Printful failure.

Customers look up one order at `/shop/order/` with the email and the 8-character order number from `/shop/thanks/`. There is no public list.

## Print files

`GET /mockup-generator/printfiles/{id}` returned 401 without the store token, so the files use Printful’s published print areas at 300 DPI:

| Product | Area | File |
| --- | --- | --- |
| Tee, catalog 456, DTG `front` | 14 × 16 in | `img/print/belushi-live-tee-front.png` (4200 × 4800) |
| Hoodie, catalog 834, DTG `front` | 12 × 16 in | `img/print/belushi-live-hoodie-front.png` (3600 × 4800) |
| Hat, catalog 206, `embroidery_front` | 5.5 × 2 in | `img/print/belushi-live-hat-front.png` (1650 × 600) |

The hat file is flat ivory, no gradients. LIVE is 0.29 in tall, above Printful’s 0.25 in embroidery minimum. The order sets `thread_colors` to `#FFFFFF`, the closest guaranteed Printful thread to ivory `#F5F1E8`. After the token is available, confirm the three printfile pixel sizes. If one differs, replace the PNG at the same URL.
