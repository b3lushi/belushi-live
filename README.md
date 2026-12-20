# Belushi Live

Static site for [belushi.live](https://belushi.live). There is no build step and no bundler. Do not add one.

`wrangler.jsonc` deploys this repository with `npx wrangler deploy` and no npm build. The `name` must stay `belushi-live`, matching the Worker. Static files stay at the repository root. `worker/quotes.js` answers `GET /api/quotes`, `GET /api/markets`, `GET /api/featured`, `GET /api/hero-shows`, the shop and booking posts, and the `/bootcamp/enroll/` redirect. A cron trigger refreshes the featured show and the hero slides every 10 minutes. Every other path is a static file. `.assetsignore` keeps git metadata, this README, the Wrangler file, and the worker source out of the public upload. `_headers` is still applied.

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

The committed slots are the recurring windows used when Rumble does not list a live or upcoming video: Fireside Lounge Tuesday 6:00–8:00pm, Off the Rails Thursday 8:00–11:00pm, Open Lines Friday 7:00–11:00pm, Saturday Grab Bag Saturday 5:00–7:30pm, all in `America/New_York`. Days come from recent episode dates (Open Lines is Friday because the 22 May 2026 episode fell on a Friday; the newer upload has no date on the page). End times follow the length of recent episodes. `forceOff: true` in `data/live.json` hides the banner. The homepage hero does not use these windows.

## Homepage hero

The homepage hero rotates three shows from `GET /api/hero-shows`. The Worker first tries the public channel pages (`/c/Belushi/livestreams`, `/c/Belushi`, and `/c/Belushi/videos`) and the `rum-videos-grid` listing. Those pages currently answer with a Cloudflare challenge from the Worker, so the route then asks Rumble’s oEmbed and embedJS endpoints — both of which respond — for the episode URLs already published in `data/catalog.json`. Titles, thumbnails, canonical URLs, and live or upcoming status come from those responses. `pubDate` orders past shows. A placeholder’s upload time is not shown as the air time. The first slide is a stream that is live now, or else the next upcoming placeholder. The next two are the most recent past shows before it. With no upcoming or live stream, the three most recent past shows are used. Show names (Fireside Lounge, Off the Rails, Open Lines, Saturday Grab Bag) are matched from the title. A live slide uses the red LIVE badge on the thumbnail. The homepage hero does not show the episode title; that stays on the show pages. A successful response is cached at the edge for 8 minutes. If neither source returns videos, the response is `[]` and the hero stays on the static slide in `index.html`.

In the browser the thumbnail is followed by House of Belushi, the slide dots, and the pause control. The thumbnail scales down on a short window so that cluster stays above the fold. Slides crossfade and advance every 7 seconds. Hover, focus, and a hidden tab pause that timer. `prefers-reduced-motion` turns the timer and the fade off; the dots still change slides.

## How to feature a video

`GET /api/featured` still picks one video in this order: a pin in `data/featured.json`, a show that is live, the next scheduled show, then the newest episode in `data/catalog.json`. That response does not drive the homepage hero.

To pin a video, edit [`data/featured.json`](data/featured.json) on GitHub:

1. Open [data/featured.json](https://github.com/b3lushi/belushi-live/blob/main/data/featured.json).
2. Click the pencil icon.
3. Paste the Rumble video URL into `url`. `label` is optional (`LIVE NOW`, `TONIGHT`). `until` is optional, an ISO time after which the pin is ignored.
4. Click **Commit changes**. Cloudflare deploys that commit on its own.

```json
{
  "url": "https://rumble.com/v7jxbaq-fireside-lounge-live-panel-show-dave-delta-and-belushi-6pm-edt.html",
  "label": "TONIGHT",
  "until": "2026-12-16T23:00:00-05:00"
}
```

Leave `url` as `""` for automatic mode. The Worker bundles `data/featured.json`, `data/live.json`, `data/schedule.json`, and `data/catalog.json` when it deploys, so a commit is what publishes a pin. It reads the title and thumbnail from Rumble’s oEmbed endpoint, caches the result for about three minutes, and a cron job refreshes it every 10 minutes. Channel pages are only a best-effort check. If Rumble blocks them, the schedule and the episode list are the fallback.

`data/live.json` still controls the slim “Live now” bar. Set `isLive` to `true` and fill `show` and `rumbleUrl` while a show is on. `GET /api/featured` includes a `rumble` field (`ok`, `blocked`, or `empty`) so you can see whether the channel pages responded. The homepage LIVE badge comes from `/api/hero-shows` when Rumble marks a stream live.

## Leaderboard

`/leaderboard/` shows the Rumble battle leaderboard in the site layout. The Worker fetches `https://rumble.com/battle-leaderboard` on the server, parses the ranked videos, and caches a good result for 3 minutes. The page asks `GET /api/leaderboard` on each visit and again every 3 minutes while it stays open. Visitors’ browsers do not request the Rumble leaderboard page. A cron refresh also runs every 10 minutes. If Rumble blocks or the parse fails, the Worker returns the last good rankings for up to 24 hours. If none are stored, the page keeps the Rumble button and does not invent ranks. The page’s social preview is `/img/brand/og-leaderboard-belushi-live.png`, not Rumble’s leaderboard preview image.

## Markets

`/markets/` shows crypto and the session for stocks, indexes, and metals. Crypto (BTC, ETH, SOL, XRP, DOGE, XLM, HBAR) streams from the Coinbase Exchange public ticker socket and falls back to CoinGecko every 30 seconds. Sparklines come from CoinGecko. Stocks, indexes, and metals come from `GET /api/markets`, which the Worker fills from Yahoo Finance’s public chart endpoint (`range=1d&interval=5m`), cached at the edge for about 30 seconds. The page polls that route every 30 seconds. A symbol that fails shows Unavailable. No API key is required.

`GET /api/quotes` is still there for the same Yahoo symbols, without the intraday series.

SpaceX trades on Nasdaq as SPCX (Class A common stock, listed 12 June 2026).

## Shop requests

`POST /api/order` and `POST /api/waitlist` accept the shop forms. They validate the fields and ignore a filled honeypot named `company`. To keep the submissions, create a KV namespace in the Cloudflare dashboard (Workers & Pages → KV → Create), then add this to `wrangler.jsonc` and redeploy:

```jsonc
"kv_namespaces": [
  { "binding": "SHOP_KV", "id": "YOUR_NAMESPACE_ID" }
]
```

Until that binding exists, the request endpoints still return success and write the submission to the Worker logs. Card checkout is separate and stays off until the Printful and Stripe secrets exist. See [`docs/SHOP-PRINTFUL.md`](docs/SHOP-PRINTFUL.md). `POST /api/booking` uses the same `SHOP_KV` binding.

## Crypto wallet button

The homepage hero does not include a Tip on Rumble button. `loadWallet()` in `js/site.js` only rewrites an element that is already on the page with `id="wallet-button"`. If that element is missing, the script returns immediately: it does not read `data/site.json`, and it does not insert a button from `cryptoWalletUrl` or `cryptoWalletLabel`. Support options, including Tip on Rumble, stay on `/support/`.

## Re-enabling Bootcamp

Watch and the Rise Intl buttons on `/shop/` are archived the same way. Steps for Bootcamp, Watch, and that merch link are in [`docs/ARCHIVED-FEATURES.md`](docs/ARCHIVED-FEATURES.md).

Crypto Bootcamp is unpublished. `data/site.json` has `"bootcampEnabled": false`, and `wrangler.jsonc` has `"BOOTCAMP_ENABLED": "false"`. While both are false, public pages keep the Bootcamp links inside `<!-- BOOTCAMP:START -->` … `<!-- BOOTCAMP:END -->` comments, `/bootcamp` and `/bootcamp/*` return the 404 page, and `POST /api/booking` returns 404. The Bootcamp HTML, styles, and Worker code stay in the repo.

To turn it back on:

1. In `data/site.json`, set `"bootcampEnabled"` to `true`.
2. In `wrangler.jsonc`, set the `BOOTCAMP_ENABLED` var to `"true"`.
3. On every public HTML page and in `sitemap.xml`, each hidden block is one comment: `<!-- BOOTCAMP:START` … `BOOTCAMP:END -->`. Delete those two markers and leave the markup between them. In `robots.txt`, remove the `# ` from the two `Disallow` lines inside the Bootcamp note.
4. Commit and deploy. Both flags must be true. If either one stays false, the Worker still hides the pages and the booking endpoint.

## Crypto Bootcamp

The public price is $500 once. That includes the full first course and one 60-minute live session with Belushi.

Enroll buttons on the rest of the site go to `/bootcamp/enroll/`, which redirects to `https://buy.stripe.com/00waEW5QceXC8ccbuyaMU02`. The sales page also embeds Stripe’s Buy Button. If that script does not load, “Enroll for $500” still links to `/bootcamp/enroll/`.

In the Stripe Payment Link dashboard, set the after-payment redirect to:

`https://belushi.live/bootcamp/book/?paid=1`

`/bootcamp/book/` is noindex. The form posts to `POST /api/booking`. To replace the form with a calendar later, set `data-booking-url` on `#booking` in `bootcamp/book/index.html` to an `https://` calendar link. The page then shows “Pick a time” instead of the form.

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

## Mailing list

`/join/` posts to `POST /api/subscribe` and stores each signup in the D1 database `belushi-live-subscribers`. Kit confirmation is optional. Setup is in [`docs/MAILING-LIST.md`](docs/MAILING-LIST.md).

## TODOs for Graham

- Paste the SoFi referral link. It was not on the Rumble channel About page or the episode descriptions checked in December 2026. It is still marked TODO on the public disclosure and in Stage 1, lesson 1.3.
- After Blooms is already `https://afterblooms.com/` with code BELUSHI, which matches the link written on recent Rumble descriptions.
- Merch stays on Rise Intl (`https://riseattireusa.com/intl/belushi/`) from allmylinks. A merch store URL was not in the Rumble About text or the episode descriptions checked.
- Paste a calendar URL into `data-booking-url` on `/bootcamp/book/` when a scheduling tool is ready. Until then the page collects three preferred times.
