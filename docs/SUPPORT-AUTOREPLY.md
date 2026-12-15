# Support auto-replies

Mail sent to `support@belushi.live` is handled by the Worker `email()` function. Every message is forwarded to `ORDER_NOTIFY_EMAIL` (`belushi1@protonmail.com`) first. Forwarding does not wait on the reply, and a reply error does not stop the forward. The forward address has to stay a verified Email Routing destination. Proton already is.

After the forward, common order questions get one branded auto-reply from `Belushi Live Support <support@belushi.live>`. The live path uses `message.reply()`. That keeps the answer on the customer's thread and sets `In-Reply-To` from the original Message-ID. The preview path uses the `ORDER_MAIL` binding, because a preview is not an inbound message and there is nothing to call `reply()` on. Both paths send the same MIME: plain text plus HTML, `Reply-To: support@belushi.live`, and `Auto-Submitted: auto-replied`.

`SUPPORT_AUTOREPLY_ENABLED` in `wrangler.jsonc` defaults to `"true"`. Set it to `"false"` and deploy to forward only.

## What Graham changes in the dashboard

After this is on `main` and the production deploy has finished:

1. Cloudflare dashboard → **belushi.live** → **Email** → **Email Routing** → **Routing rules**.
2. Edit the rule for `support@belushi.live`.
3. Change the action from **Send to an email** to **Send to a Worker**, and choose **belushi-live**.
4. Leave `belushi1@protonmail.com` as a verified destination. The Worker forwards there. It no longer needs the old "Send to an email" action.
5. `support@belushi.live` is still forwarded to Proton by the Worker, not by that old rule. Add an Email Routing rule only if you also want a copy that does not go through the Worker. Do not run both, or Graham will get two copies.

## Topics

The first matching topic wins. The check is case-insensitive against the subject and the body.

| Topic | Keywords |
| --- | --- |
| Order status | `can't find`, `cant find`, `cannot find`, `where is my order`, `where's my order`, `order status`, `order number`, `confirmation` |
| Tracking | `tracking`, `shipped`, `delivery`, `when will it arrive`, `when will my order arrive` |
| Return | `return`, `refund`, `exchange`, `damaged`, `wrong item`, `defect` |
| Change | `cancel`, `change`, `modify`, `address`, `size` |
| Anything else | A short note that a person will reply. No time window. |

An 8-character order code is looked up with the sender's email, the same pair `/api/order-status` uses. A match adds the customer-safe status, and a tracking link only when a tracking number exists. A code that does not match that email is ignored. The reply does not say it was missing.

Replies never name a fulfillment partner, a draft, a wholesale cost, or the host.

## When there is no auto-reply

The message is still forwarded. No reply is sent when any of these are true:

- `SUPPORT_AUTOREPLY_ENABLED` is not `"true"`.
- The envelope recipient is not `support@belushi.live`.
- The sender is any `@belushi.live` address, including `support@` and `orders@`.
- The sender contains `noreply`, `no-reply`, `mailer-daemon`, `postmaster`, or `bounce`.
- `Auto-Submitted` is present and is not `no`.
- `Precedence` is `bulk`, `junk`, or `list`.
- `List-Id`, `List-Unsubscribe`, or `X-Auto-Response-Suppress` is present.
- That sender already received an auto-reply in the last hour, or five in the last day. The counts are in D1 table `support_autoreplies`.

## Preview

`POST /api/notify-test` with `X-Admin-Token` set to `NOTIFY_TEST_TOKEN`. This skips the rate limit and sends the reply the handler would build. `to` is required so the preview never goes to a customer by accident.

```bash
curl -sS -X POST https://belushi.live/api/notify-test \
  -H "content-type: application/json" \
  -H "X-Admin-Token: $NOTIFY_TEST_TOKEN" \
  -d '{"type":"support-autoreply","to":"belushi1@protonmail.com","subject":"Where is my order","text":"I cannot find the confirmation"}'
```
