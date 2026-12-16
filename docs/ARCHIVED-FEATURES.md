# Archived features

These features stay in the repo. They are hidden on the public site until the steps in each section are done. Do not delete the markup, pages, or Worker code.

## Crypto Bootcamp

`data/site.json` has `"bootcampEnabled": false`. `wrangler.jsonc` has `"BOOTCAMP_ENABLED": "false"`. While either flag is false, public pages keep Bootcamp links inside `<!-- BOOTCAMP:START -->` … `<!-- BOOTCAMP:END -->` comments, `/bootcamp` and `/bootcamp/*` return the 404 page, and `POST /api/booking` returns 404.

To turn it back on:

1. In `data/site.json`, set `"bootcampEnabled"` to `true`.
2. In `wrangler.jsonc`, set `BOOTCAMP_ENABLED` to `"true"`.
3. On every public HTML page, in `sitemap.xml`, and in `robots.txt`, each hidden block is marked `BOOTCAMP:START` … `BOOTCAMP:END`. Delete those markers and leave the markup between them. In `robots.txt`, remove the `# ` from the two `Disallow` lines.
4. Commit and deploy. Both flags must be true. If either one stays false, the Worker still hides the pages and the booking endpoint.

## Watch

`data/site.json` has `"watchEnabled": false`. `wrangler.jsonc` has `"WATCH_ENABLED": "false"`. While either flag is false:

- The Watch item in the header nav (desktop and the mobile menu) and in the footer Site list stays inside `<!-- WATCH:START` … `WATCH:END -->` comments.
- The homepage Watch strip (the YouTube films and the “All videos” link) and the Latest episodes block stay inside the same kind of comment.
- `/watch` and `/watch/*` redirect to `/`.
- `sitemap.xml` omits `/watch/`.
- `robots.txt` disallows `/watch/`.

`watch/index.html`, `js/watch.js`, and the Watch styles stay in the repo. The header Live button still opens `https://rumble.com/c/Belushi`. “Watch on Rumble” buttons, the live-now banner, each show’s episode list, and the footer “Watch and follow” social links stay. Those are not the Watch page.

To turn it back on:

1. In `data/site.json`, set `"watchEnabled"` to `true`.
2. In `wrangler.jsonc`, set `WATCH_ENABLED` to `"true"`.
3. Delete every `WATCH:START` / `WATCH:END` marker and leave the markup between them. That includes the HTML pages, `sitemap.xml`, and the `Disallow: /watch/` block in `robots.txt`. Delete that disallow when Watch is public again.
4. Commit and deploy. Both flags must be true. If either one stays false, the Worker still redirects `/watch` and `/watch/*` to `/`.

## External merch link

`data/site.json` has `"merchExternalLinkEnabled": false`. There is no Worker var. The buttons are static HTML on `/shop/`, and the Worker does not render them.

While the flag is false, `/shop/` keeps two Rise Intl links (`https://riseattireusa.com/intl/belushi/`) inside `<!-- MERCH:START` … `MERCH:END -->` comments:

- Product grid: “More Belushi merch”
- Legacy request page: “Shop Current Merch”

The footer Site list includes “Belushi merch · Rise Intl”. `/links` and `/links/` redirect to `/support/`. Shop checkout, Printful, and Stripe are unchanged.

To turn the shop buttons back on:

1. In `data/site.json`, set `"merchExternalLinkEnabled"` to `true`.
2. In `shop/index.html`, delete the `MERCH:START` / `MERCH:END` markers and leave the buttons.
3. Commit and deploy.

The flag records the intended state. The comments are what hide the buttons. Change both.
