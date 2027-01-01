# Shop reviews

Every shop product page has a review form. The shop grid shows a star average only after a product has at least one published review. Until then the product page says "No reviews yet. Be the first to review."

Reviews are stored in D1 table `reviews` (`migrations/0005_reviews.sql`). The Worker also creates that table on the first review request. Email addresses are stored for moderation and verified-buyer checks. They are never returned by the public review API.

## Submit

`POST /api/reviews` accepts `product`, `rating` (1 to 5), `name`, `email`, optional `title`, and `body` (required, up to 1000 characters). A filled honeypot field named `company` is ignored. Each IP may send 5 reviews in 10 minutes.

If the email matches a paid order for that same product (`orders.status` other than `unpaid`), the review is marked verified and published immediately. Any other review stays `pending`.

`GET /api/reviews?product=<slug>` returns published reviews only, newest first. `GET /api/reviews/summary` returns published averages for the shop grid.

## Moderation

Pending reviews are approved or rejected at https://belushi.live/shop/reviews/.

The page asks for the admin token. Use the existing Worker secret `NOTIFY_TEST_TOKEN`, or set a separate encrypted secret named `REVIEWS_ADMIN_TOKEN` in **Workers & Pages → belushi-live → Settings → Variables and Secrets**. If both are set, `REVIEWS_ADMIN_TOKEN` is the one the page accepts.

The admin API is `GET /api/reviews/admin` and `POST /api/reviews/admin` with header `X-Admin-Token`. If neither secret is set, the admin API returns 404.

When a pending review arrives, the Worker tries to email `contact@belushi.live`. A mail failure does not reject the review.
