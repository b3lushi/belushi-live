# Shop print fulfillment

The shop sells four products from `data/shop.json`. Prices are final: tee $29.99, hoodie $69.99, hats $24.99. Shipping is quoted from Printful for the address the customer enters. Nothing on the page names Printful.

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

The sync script creates or updates House of Belushi Tee, House of Belushi Hoodie, Belushi Live Hat, and House of Belushi Hat in store 19241893. The webhook script registers `https://belushi.live/api/printful-webhook` for `package_shipped`, `order_failed`, `order_canceled`, and `order_updated`.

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

Graham and the customer both get mail through Cloudflare Email Routing. No other email provider is used. `wrangler.jsonc` binds `ORDER_MAIL` with no destination restriction, so the Worker can write to the customer as well as to Graham. It sets `ORDER_NOTIFY_EMAIL` (`belushi1@protonmail.com`), `ORDER_MAIL_FROM` (`orders@belushi.live`), `SUPPORT_EMAIL` (`support@belushi.live`), and `CUSTOMER_EMAILS_ENABLED` (`"true"`). Owner alerts still go to `ORDER_NOTIFY_EMAIL`. Customer replies use `SUPPORT_EMAIL`, which a Cloudflare Email Routing rule forwards to Proton. The binding is valid before Email Routing is turned on. If a send throws, the Worker logs a redacted error and still returns the webhook response. Order creation is unchanged.

Messages are multipart: a plain-text part and an HTML part. The HTML is a centered 600px card in ivory `#F5F1E8`, card `#FBF9F4`, charcoal `#2B2B2B`, and a navy `#16202F` header. The only accent is live red `#8D2C3A`. The header is a charcoal square with an ivory BL monogram and the words Belushi Live. The footer is exactly "House of Belushi" and a link to https://belushi.live. The product picture is the shop mockup for that product and color:

| Product | Color | File |
| --- | --- | --- |
| Tee | Black | `img/shop/tee-black.webp` |
| Tee | French Navy | `img/shop/tee-navy.webp` |
| Tee | Anthracite | `img/shop/tee-grey.webp` |
| Hoodie | Black | `img/shop/hoodie-black.webp` |
| Hoodie | French Navy | `img/shop/hoodie-navy.webp` |
| Hoodie | India Ink Grey | `img/shop/hoodie-india-ink-grey.webp` |
| Hat | Black | `img/shop/hat-black.webp` |
| Hat | Charcoal | `img/shop/hat-grey.webp` |
| Hat | Pacific | `img/shop/hat-pacific.webp` |
| House of Belushi Hat | Black | `img/shop/house-of-belushi-hat-black.webp` |
| House of Belushi Hat | Charcoal | `img/shop/house-of-belushi-hat-charcoal.webp` |
| House of Belushi Hat | Pacific | `img/shop/house-of-belushi-hat-pacific.webp` |

A color without a file uses that product's first mockup. The public URL is `https://belushi.live` plus the file path.

Graham's mail:

- New draft: subject `New order: pay it in Printful`, with a button to `https://www.printful.com/dashboard?order_id=<id>`.
- Draft not created: subject `ACTION NEEDED: Belushi Live order not sent to Printful`, with the error.
- The order has left draft (`order_updated` with status `pending`, `inprocess`, or `fulfilled`): subject `Paid, now in production`. D1 records that this mail already went out, so a retry does not send it again.
- Fulfilled, with a tracking number: subject `Shipped: Belushi Live order <code>`, with the carrier, the tracking link, and https://belushi.live/shop/order/. If `package_shipped` arrives without a tracking number, that mail waits for the next shipment update that has one.

The customer receives exactly two messages, and never Graham's mail. `CUSTOMER_EMAILS_ENABLED` must be `"true"`. Set it to `"false"` to stop both customer messages.

1. Confirmation, as soon as Stripe reports `checkout.session.completed`. It goes to `customer_details.email`. It shows the order code, product, color, size, the amount paid (Stripe `amount_total`, item plus shipping), the shipping name and city, and a "Track your order" link to https://belushi.live/shop/order/. Reply-To and the questions line are `support@belushi.live`.
2. Shipped, only after the order is fulfilled and a real tracking number exists. A `package_shipped` event without a tracking number does not send. The next shipment update that includes a tracking number does. The message includes the carrier, the tracking number and link, and https://belushi.live/shop/order/. It is not sent while the order is draft, pending, or in process.

Customer mail never names Printful, a draft, a dashboard, or a wholesale cost. Each customer send is claimed in D1 (`customer_confirmation_at`, `customer_shipped_at`) before it is attempted, so a webhook retry cannot send it twice. If the send throws, the webhook still succeeds, the error is logged with secrets redacted, and Graham gets a short "Customer email failed" note with the error code (for example `E_RECIPIENT_NOT_ALLOWED` when the Workers plan cannot mail arbitrary recipients).

One-time setup in the Cloudflare dashboard:

1. Open the **belushi.live** zone, then **Email**, then **Email Routing**, then **Enable** (accept the DNS records).
2. **Destination addresses**: add `belushi1@protonmail.com` and click the verification link in ProtonMail.

To exercise the pipe, set the `NOTIFY_TEST_TOKEN` secret. `POST /api/notify-test` with header `X-Admin-Token` returns 404 until that secret exists. A request with no JSON body sends Graham the branded test message and returns `{ "ok": true, "sent": ["test"], "error": "" }`.

Resend a real order by code or fulfillment id. Without `to`, only Graham's types are sent. Customer previews require `to`, and they are delivered only to that address.

```bash
curl -sS -X POST https://belushi.live/api/notify-test \
  -H "content-type: application/json" \
  -H "X-Admin-Token: $NOTIFY_TEST_TOKEN" \
  -d '{"order":"ABCD1234","type":"new"}'

curl -sS -X POST https://belushi.live/api/notify-test \
  -H "content-type: application/json" \
  -H "X-Admin-Token: $NOTIFY_TEST_TOKEN" \
  -d '{"order":"ABCD1234","type":"customer-confirmation","to":"belushi1@protonmail.com"}'
```

`type` is `new`, `paid`, `shipped`, `failed`, `all`, `customer-confirmation`, or `customer-shipped`. `all` without `to` sends the four owner messages. `all` with `to` also sends the two customer previews to that address. If there is no tracking number yet, `shipped` and `customer-shipped` are skipped and `error` says so.

## Print files

Print files match the live `GET /mockup-generator/printfiles/{id}` areas, exported at 300 DPI so the ratio maps onto the 150 DPI template. Orders do not set a file position; Printful fits the file to the area.

| Product | Placement | File |
| --- | --- | --- |
| Tee, catalog 824, Stanley/Stella SATU007 | `front`, 1800 × 2400 at 150 DPI | `img/print/house-of-belushi-tee-front.png` (1800 × 2400) |
| Hoodie, catalog 834, Stanley/Stella SASU003 | `front`, 2100 × 2100 at 150 DPI | `img/print/house-of-belushi-hoodie-front.png` (2100 × 2100) |
| Hat, catalog 491, Econscious EC7000 | `embroidery_front_large`, 1650 × 600 at 300 DPI | `img/print/belushi-live-hat-front.png` (1650 × 600) |
| House of Belushi Hat, catalog 491, Econscious EC7000 | `embroidery_front_large`, 1650 × 600 at 300 DPI | `img/print/house-of-belushi-hat-front.png` (1650 × 600) |

Every tee and hoodie variant sold in the shop was verified through the Printful API as in stock and fulfilled from the US. The tee is Stanley/Stella SATU007, catalog 824, 100% organic cotton (155 g/m²), in Black, French Navy, and Anthracite, S through 2XL. The hoodie is Stanley/Stella SASU003, catalog 834, 80% organic cotton and 20% recycled polyester (350 g/m²), in Black and French Navy, S through 5XL, and India Ink Grey, S through 2XL. Light colors are not offered because the ivory front artwork would be hard to read on them. The BL hat is the Econscious EC7000, catalog 491, in Black (12689), Charcoal (12690), and Pacific (12693). The BL hat file is a gold BL square, single thread color, no gradients. The BL hat order sets `thread_colors_front_large` to `#A67843` (Printful 1672 Old Gold). The House of Belushi Hat uses the same blank, colors, and price. Its file is white HOUSE and BELUSHI with gold OF and rules. That order sets `thread_colors_front_large` to `#FFFFFF` and `#A67843`.

Paid checkouts and retries that carry a previous tee (456) or hoodie (479) variant are fulfilled with the matching US replacement in the same color and size. The previous 3XL tee, which catalog 824 does not offer, uses the US-fulfilled 100% organic cotton catalog 818 only for those earlier checkouts. Fulfillment keeps the price recorded when checkout started.
