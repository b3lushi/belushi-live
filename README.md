# Belushi.live

Static site for [belushi.live](https://belushi.live). There is no build step and no bundler. Do not add one.

`wrangler.jsonc` is an assets-only Worker config so Cloudflare Workers Builds can deploy this repository with `npx wrangler deploy`. The `name` must stay `belushi-live`, matching the Worker. The asset directory is the repository root, so `index.html` stays at the root. `.assetsignore` keeps git metadata, this README, and the Wrangler file out of the upload. `_headers` is still applied.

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

A small BTC, ETH, SOL, XRP, and DOGE line loads from the public CoinGecko price API and refreshes about once a minute. If the request fails, the line stays hidden.

## Thumbnails and episodes

[`data/catalog.json`](data/catalog.json) lists each show, an optional `thumbnail` URL, and `episodes` (`title`, `url`, `thumbnail`, `meta`). With JavaScript on, episode grids rebuild from that file, and a non-empty show `thumbnail` fills the show image.

Leave `thumbnail` as `""` to keep the text frame. Use your own image or a real Rumble thumbnail (oEmbed `thumbnail_url` or `og:image` for an episode you actually published). Do not invent episode titles.

The HTML also includes the episodes that were known at publish time, so the links still exist if JavaScript is off. Open Lines and Saturday Grab Bag use thumbnails returned by Rumble’s oEmbed endpoint for those two uploads. Fireside Lounge and Off the Rails have no episode links yet.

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

- Paste the SoFi referral link. It is marked TODO on the public disclosure and in Stage 1, lesson 1.3. SoFi uses a link, not a code.
- Confirm the After Blooms URL. It was not on allmylinks (checked 15 Dec 2026). The page uses `https://afterblooms.com/` from your Rumble descriptions, with code BELUSHI only.
- Confirm merch should stay on Rise Intl (`https://riseattireusa.com/intl/belushi/`), which is the merch link on allmylinks.
- Replace the “Graham: edit this” show descriptions.
- Add Rumble episode links for Fireside Lounge and Off the Rails in `data/catalog.json`. No titles were invented.
- Add a booking link for the 60-minute Zoom session. Quiz pages mention the session and mark the missing URL.
- Confirm the enroll button should stay on `https://donate.stripe.com/5kA4ike6l5zO1Y46oo`.
