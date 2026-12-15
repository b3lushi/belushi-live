# Belushi.live

Static site for [belushi.live](https://belushi.live). There is no build step and no bundler. Do not add one.

`wrangler.jsonc` deploys this repository with `npx wrangler deploy` and no npm build. The `name` must stay `belushi-live`, matching the Worker. Static files stay at the repository root. `worker/quotes.js` answers `GET /api/quotes` only; every other path is a static file. `.assetsignore` keeps git metadata, this README, the Wrangler file, and the worker source out of the public upload. `_headers` is still applied.

Colors, type, and spacing live in [`css/theme.css`](css/theme.css). Playfair Display and Montserrat are self-hosted under `fonts/` (SIL Open Font License; see the OFL files in that folder).

## Live banner

The slim “Live now” bar is hidden until a show is actually on.

1. Edit [`data/live.json`](data/live.json).
2. Set `isLive` to `true`, and set `show` and `rumbleUrl` (a Rumble link).
3. Save and deploy. The banner reads that file in the browser.

To hide the banner even during a scheduled slot, set `forceOff` to `true`.

### Weekly schedule fallback

[`data/schedule.json`](data/schedule.json) can turn the same banner on when `isLive` is false and `forceOff` is false. `timezone` is an IANA name (`America/New_York` by default). Each slot needs `day` (lowercase English weekday), `start` and `end` as 24-hour `HH:MM` in that timezone, `show`, and `rumbleUrl`. The end minute is not included.

```json
{
  "timezone": "America/New_York",
  "slots": [
    {
      "day": "saturday",
      "start": "17:00",
      "end": "19:00",
      "show": "Saturday Grab Bag",
      "rumbleUrl": "https://rumble.com/c/Belushi"
    }
  ]
}
```

The committed file has an empty `slots` array, so nothing is marked live until you add a slot or flip `isLive`. Only add a slot for a window when the show really is on.

## Price ticker

Crypto prices (BTC, ETH, SOL, XRP, DOGE, XLM, HBAR) load in the browser from CoinGecko. Stocks and metals load from `GET /api/quotes`, which the Worker fills from Yahoo Finance’s public chart endpoint. No API key is required. Each symbol is omitted if its quote fails. The whole line stays hidden only when nothing loads. It refreshes about once a minute.

SpaceX trades on Nasdaq as SPCX (Class A common stock, listed 12 June 2026). The ticker shows that symbol.

## Shop requests

`POST /api/order` and `POST /api/waitlist` accept the shop forms. They validate the fields and ignore a filled honeypot named `company`. To keep the submissions, create a KV namespace in the Cloudflare dashboard (Workers & Pages → KV → Create), then add this to `wrangler.jsonc` and redeploy:

```jsonc
"kv_namespaces": [
  { "binding": "SHOP_KV", "id": "YOUR_NAMESPACE_ID" }
]
```

Until that binding exists, both endpoints still return success and write the submission to the Worker logs. Nothing on the shop page takes a card payment.

## Thumbnails and episodes

[`data/catalog.json`](data/catalog.json) lists each show, an optional `thumbnail` URL, and `episodes` (`title`, `url`, `thumbnail`, `meta`). With JavaScript on, episode grids rebuild from that file, and a non-empty show `thumbnail` fills the show image.

Leave `thumbnail` as `""` to keep the text frame. Use your own image or a real Rumble thumbnail (oEmbed `thumbnail_url` or `og:image` for an episode you actually published). Do not invent episode titles.

The HTML also includes those episodes, so the links still exist if JavaScript is off. Thumbnails are the `thumbnail_url` values from Rumble’s oEmbed endpoint for uploads on https://rumble.com/c/Belushi. Episodes marked `latest` are the ones on the homepage grid, newest `seq` first.

## Course pages are not gated

Pages under `/bootcamp/course/` are the member course (lessons and quizzes). A static site cannot truly restrict them.

- They are not linked from any public page.
- Each course page sends `noindex, nofollow`.
- `robots.txt` disallows `/bootcamp/course/`.
- `_headers` sets `X-Robots-Tag: noindex, nofollow` for that path.

This is obscurity, not access control. Anyone with the URL can open the pages.

**Real gating should use Cloudflare Access (planned).** Put `/bootcamp/course/*` behind Cloudflare Access (Zero Trust) with an email one-time PIN allowlist, and add a buyer’s email after payment. Do not treat the unlisted URLs as private.

Quizzes score in the browser: 6 of 7 to pass, a reshuffled order on retake, and a 24-hour wait in that browser after three attempts under the mark. That wait is not enforced on the server.

## TODOs for Graham

- Paste the SoFi referral link. It was not on the Rumble channel About page or the episode descriptions checked in December 2026. It is still marked TODO on the public disclosure and in Stage 1, lesson 1.3.
- After Blooms is already `https://afterblooms.com/` with code BELUSHI, which matches the link written on recent Rumble descriptions.
- Merch stays on Rise Intl (`https://riseattireusa.com/intl/belushi/`) from allmylinks. A merch store URL was not in the Rumble About text or the episode descriptions checked.
- Add a booking link for the 60-minute Zoom session. None was found on Rumble. Quiz pages mention the session and mark the missing URL.
- Confirm the enroll button should stay on `https://donate.stripe.com/5kA4ike6l5zO1Y46oo`.
