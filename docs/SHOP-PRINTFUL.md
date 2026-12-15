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
| `NOTIFY_TEST_TOKEN` | Optional. If set, `POST /api/notify-test` with header `X-Admin-Token` sends a test order alert. If unset, that path returns 404. |

Stripe webhook: `https://belushi.live/api/stripe-webhook`, event `checkout.session.completed`.

After the secrets exist, redeploy if the dashboard asks. `GET /api/shop-status` should then show the matching booleans.

If /api/shop-status stays false after adding secrets in the dashboard, open Deployments and deploy the latest version (dashboard secret edits can create a version without deploying it).

## What Graham runs locally

The token stays in the shell, not in a file in this repo.

```
PRINTFUL_API_TOKEN=... node scripts/printful-sync-product.mjs
PRINTFUL_API_TOKEN=... node scripts/printful-webhook-setup.mjs
```

The sync script creates or updates Belushi Live Tee, Belushi Live Hoodie, and Belushi Live Hat in store 19241893. The webhook script registers `https://belushi.live/api/printful-webhook` for `package_shipped`, `order_failed`, `order_canceled`, and `order_updated`.

## Orders

A paid Checkout Session is stored in the same D1 database as the mailing list (`belushi-live-subscribers`), table `orders`, keyed by the Stripe session id. The shipping address is written there when checkout starts. The paid webhook uses that row, and falls back to the session shipping address if the row has none.

The customer pays the retail price plus the quoted shipping through Stripe. Printful does not charge or start production until the order is confirmed. `wrangler.jsonc` sets `PRINTFUL_AUTO_CONFIRM` to `"false"`. With that value, the paid webhook creates a draft: `POST https://api.printful.com/orders` with no `confirm` parameter. The body still sets `external_id` to the Stripe session id, plus the same recipient and `retail_costs`. The D1 row stores Printful’s returned status (draft) and the Printful order id. Graham confirms and pays each draft in the Printful dashboard. A Stripe webhook retry does not create another draft once that order id is stored.

Set `PRINTFUL_AUTO_CONFIRM` to `"true"` only when a card on the Printful account should be charged and production should start immediately. That uses `POST /orders?confirm=true`. Any other value, including missing, stays on drafts.

After Graham confirms a draft, the existing Printful webhook still updates the D1 row. `package_shipped`, `order_updated`, `order_failed`, and `order_canceled` load the order from Printful and write the new status, carrier, and tracking number.

`/shop/order/` shows a draft as “Order received, preparing for production.” The page does not name Printful or say the order is a draft.

In the dashboard: **Storage & Databases → D1 → belushi-live-subscribers → Console**.

```sql
SELECT short_id, email, product, color, size, quantity, status,
       printful_order_id, carrier, tracking_number, error, created_at
FROM orders
ORDER BY created_at DESC;
```

`status = failed` with an empty `printful_order_id` is retried up to three times by the existing 10-minute cron. Stripe is not asked to retry a Printful failure.

Customers look up one order at `/shop/order/` with the email and the 8-character order number from `/shop/thanks/`. There is no public list.

## Order alerts

Graham gets order mail through Cloudflare Email Routing. No other email provider is used. `wrangler.jsonc` binds `ORDER_MAIL` with destination `belushi1@protonmail.com`, and sets `ORDER_NOTIFY_EMAIL` and `ORDER_MAIL_FROM` (`orders@belushi.live`). The binding is valid before Email Routing is turned on. If a send throws, the Worker logs a redacted error and still returns the webhook response. Order creation is unchanged.

A paid Checkout Session emails `belushi1@protonmail.com` after the Printful draft is stored. The subject is `New Belushi Live order: <product> <color>/<size>`. The body has the order code, item, amount paid, shipping charged, customer name and city/state, the Printful order id and status, and `Confirm and pay: https://www.printful.com/dashboard?order_id=<id>`. If the draft is not created, the subject is `ACTION NEEDED: Belushi Live order not sent to Printful` and the body includes the error. A Stripe retry does not send another message once the Printful order id is stored. A `package_shipped` webhook emails `Shipped: Belushi Live order <code>` with the carrier and tracking number.

One-time setup in the Cloudflare dashboard:

1. Open the **belushi.live** zone → **Email** → **Email Routing** → **Enable** (accept the DNS records).
2. **Destination addresses** → add `belushi1@protonmail.com` and click the verification link in ProtonMail.

To try the pipe before a real order, set the `NOTIFY_TEST_TOKEN` secret, then `POST /api/notify-test` with header `X-Admin-Token` set to that secret. The response is `{ ok: true }` or `{ ok: false, error }`.

## Print files

Print files match the live `GET /mockup-generator/printfiles/{id}` areas, exported at 300 DPI so the ratio maps onto the 150 DPI template. Orders do not set a file position; Printful fits the file to the area.

| Product | Placement | File |
| --- | --- | --- |
| Tee, catalog 456 | `front`, 1800 × 2400 at 150 DPI | `img/print/belushi-live-tee-front.png` (3600 × 4800) |
| Hoodie, catalog 479, Stanley/Stella STSU177 | `front`, 2100 × 2100 at 150 DPI | `img/print/belushi-live-hoodie-front.png` (4200 × 4200) |
| Hat, catalog 491, Econscious EC7000 | `embroidery_front_large`, 1650 × 600 at 300 DPI | `img/print/belushi-live-hat-front.png` (1650 × 600) |

All three blanks are 100% organic cotton. The tee is catalog 456. The hoodie is Stanley/Stella STSU177, catalog 479, in Black and French Navy, S through 2XL. The hat is the Econscious EC7000, catalog 491, in Black (12689) and Charcoal (12690). The hat file is flat ivory, no gradients. LIVE is 0.29 in tall, above Printful’s 0.25 in embroidery minimum. The hat order sets `thread_colors_front_large` to `#FFFFFF`.
