# Belushi Live mailing list

The public page is [https://belushi.live/join/](https://belushi.live/join/). It posts to the Worker at `POST /api/subscribe`. The API key never goes in the browser. Until `KIT_API_KEY` and `KIT_FORM_ID` are set, the page says “Signups open soon” and the Worker returns `503` with `{ "ok": false, "reason": "not_configured" }`.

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

## 6. Store the secrets on the Worker

The Worker name is `belushi-live`. From this repository:

```
npx wrangler secret put KIT_API_KEY
npx wrangler secret put KIT_FORM_ID
```

Paste the key and the form ID when prompted. Do not commit them.

Or in the Cloudflare dashboard: **Workers & Pages → belushi-live → Settings → Variables and Secrets**. Add both names as **encrypted** secrets, then redeploy if the dashboard asks you to.

After they are saved, open `/join/` and submit a test address you control. You should get Kit’s confirmation email, and only after you confirm should the welcome email from step 4 send.

## 7. See and export subscribers

1. In Kit, open **Subscribers**.
2. Filter by the form you created.
3. Choose **Export CSV**.

Unconfirmed people are the ones who have not clicked the confirmation email yet.
