# Belushi Live mailing list

The public page is [https://belushi.live/join/](https://belushi.live/join/). It posts to the Worker at `POST /api/subscribe`. Signups are stored immediately in the D1 database `belushi-live-subscribers`. Kit is optional: when `KIT_API_KEY` and `KIT_FORM_ID` are set, the Worker also sends the person to Kit for double opt-in. When they are not set, the signup still succeeds and the page says they are on the list. There is no public export. The API key never goes in the browser.

Kit’s current v4 API (checked on [developers.kit.com](https://developers.kit.com/api-reference/subscribers/create-a-subscriber)) is what the Worker uses. Subscribers created through the API are confirmed by default, so a form’s double opt-in email would be skipped. The Worker therefore creates the person as `inactive`, then adds that email to the form. Kit’s help article [The all-important double opt-in](https://help.kit.com/en/articles/2971364-the-all-important-double-opt-in) says that pair of calls is what sends the confirmation email. After they click it, Kit marks them confirmed and the form subscription becomes active.

## 1. Create the Kit account

1. Go to [https://kit.com](https://kit.com) and create a free account.
2. Finish the account setup with the sending address you want people to see.

## 2. Create the form and turn on double opt-in

1. In Kit, create a **Form** and choose the **Inline** display.
2. You do not need to embed Kit’s form on the site. Belushi Live has its own page. The form exists so Kit can send the confirmation email and so you can filter subscribers later.
3. Open the form’s settings and turn **Send incentive email** on. That is Kit’s double opt-in. Leave **Auto-confirm new subscribers** off.
4. Confirmation copy you can paste:

   Subject: `Confirm your email for Belushi Live`

   Body:

   ```
   Confirm your email and you’re on the Belushi Live list. You’ll be the first to hear about live shows, events, and announcements.
   ```

   Use Kit’s confirmation button. The button text can stay “Confirm”.

## 3. Add the Screen name field

1. In Kit, open **Subscribers** settings (or **Grow** / custom fields, depending on the current menu) and add a custom field.
2. Label: `Screen name`
3. Key: `screen_name`

   The key must be exactly `screen_name`. The Worker sends that key. If the field does not exist, Kit rejects the signup.

## 4. Onboarding email

Create a **Visual Automation** or a **Sequence** with the trigger **When a subscriber joins this form**, then **send email**. Use the form from step 2 so the email waits until they confirm.

Subject:

```
Welcome to Belushi Live
```

Body:

```
Hi,

You're on the list. You'll be the first to hear about live shows, events, and announcements from Belushi Live.

Watch on Rumble
https://rumble.com/c/Belushi

X
https://x.com/Belushi117

Pilled
https://pilled.net/Belushi

Graham (Belushi)
```

## 5. Find the API key and the form ID

1. API key: Kit **Settings → Developer** (or **Account settings → API**). Create a v4 API key. Copy it once. It starts as a secret and should not be pasted into the website or this file.
2. Form ID: open the form. The ID is the number in the browser address, or the `id` on the form in **Settings**. It is the `{form_id}` in `https://api.kit.com/v4/forms/{form_id}/subscribers`.

## 6. Optional: store the Kit secrets on the Worker

The Worker name is `belushi-live`. From this repository:

```
npx wrangler secret put KIT_API_KEY
npx wrangler secret put KIT_FORM_ID
```

Paste the key and the form ID when prompted. Do not commit them.

Or in the Cloudflare dashboard: **Workers & Pages → belushi-live → Settings → Variables and Secrets**. Add both names as **encrypted** secrets, then redeploy if the dashboard asks you to.

After they are saved, open `/join/` and submit a test address you control. You should get Kit’s confirmation email, and only after you confirm should the welcome email from step 4 send.

## 7. See and export subscribers

The list lives in Cloudflare D1. There is no public page or API for it, because this repository is public.

The database is created on the next production deploy. `wrangler.jsonc` names the binding `SUBSCRIBERS_DB` and the database `belushi-live-subscribers`, and it leaves out `database_id` on purpose. Wrangler 4.45.0 and later creates that database during `wrangler deploy`. Workers Builds runs that command. See [Automatic resource provisioning](https://developers.cloudflare.com/changelog/post/2025-10-24-automatic-resource-provisioning/) and [Wrangler automatic provisioning](https://developers.cloudflare.com/workers/wrangler/configuration/#automatic-provisioning). Git deploys do not write the new id back into the repository. Later deploys stay linked without it. `wrangler deploy` does not run D1 migration files, so the Worker creates the `subscribers` table on the first signup if it is missing. The same statement is in `migrations/0001_subscribers.sql`.

1. Open the [Cloudflare dashboard](https://dash.cloudflare.com/).
2. Go to **Storage & Databases → D1**.
3. Open **belushi-live-subscribers**.
4. Open **Console**.
5. Paste this query and run it. The columns are already in an order you can copy into a spreadsheet:

```sql
SELECT
  id,
  email,
  first_name,
  screen_name,
  created_at,
  source,
  ip_country,
  kit_status
FROM subscribers
ORDER BY created_at DESC;
```

6. Use **Export** on that database for a full download. `kit_status` is `skipped` when Kit is not configured, `pending` after Kit accepts the signup, and `error` if Kit was configured and the call failed. The row is still saved in those cases.

If Kit is also configured, Kit’s own **Subscribers** list and **Export CSV** still show the people who were sent there. Unconfirmed people in Kit have not clicked the confirmation email yet.
