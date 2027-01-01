import assert from "node:assert/strict";
import { handleReviewSubmit, handleReviewsAdmin, handleReviewsGet, handleReviewsSummary } from "./reviews.js";

function memoryDb() {
  var reviews = [];
  var orders = [];
  var nextId = 1;
  return {
    reviews: reviews,
    orders: orders,
    prepare(sql) {
      var args = [];
      var api = {
        bind() { args = Array.prototype.slice.call(arguments); return api; },
        async first() {
          if (sql.indexOf("FROM orders") !== -1) {
            return orders.filter(function (row) {
              return row.email === args[0] && row.product === args[1] && row.status !== "unpaid";
            })[0] || null;
          }
          return null;
        },
        async all() {
          if (sql.indexOf("GROUP BY product") !== -1) {
            var grouped = {};
            reviews.filter(function (row) { return row.status === "published"; }).forEach(function (row) {
              grouped[row.product] = grouped[row.product] || { product: row.product, count: 0, total: 0 };
              grouped[row.product].count += 1;
              grouped[row.product].total += row.rating;
            });
            return { results: Object.keys(grouped).map(function (key) {
              var row = grouped[key];
              return { product: row.product, count: row.count, average: row.total / row.count };
            }) };
          }
          var status = sql.indexOf("pending") !== -1 ? "pending" : "published";
          var product = args[0];
          return { results: reviews.filter(function (row) {
            return row.status === status && (!product || row.product === product);
          }).slice().reverse() };
        },
        async run() {
          if (sql.indexOf("INSERT INTO reviews") === 0) {
            reviews.push({
              id: nextId++,
              product: args[0],
              rating: args[1],
              title: args[2],
              body: args[3],
              display_name: args[4],
              email: args[5],
              verified_buyer: args[6],
              status: args[7],
              created_at: args[8]
            });
          }
          if (sql.indexOf("UPDATE reviews SET status") === 0) {
            reviews.forEach(function (row) { if (row.id === args[1]) row.status = args[0]; });
          }
          if (sql.indexOf("DELETE FROM reviews") === 0) {
            for (var i = reviews.length - 1; i >= 0; i--) if (reviews[i].id === args[0]) reviews.splice(i, 1);
          }
          return { meta: { changes: 1 } };
        }
      };
      return api;
    }
  };
}

function envFor(db) {
  return { SUBSCRIBERS_DB: db, REVIEWS_ADMIN_TOKEN: "review-secret" };
}

function post(body, ip) {
  return new Request("https://belushi.live/api/reviews", {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": ip || "203.0.113.8" },
    body: JSON.stringify(body)
  });
}

var db = memoryDb();
var env = envFor(db);

var bad = await handleReviewSubmit(post({ product: "tee", rating: 9, body: "Nice", name: "Ada", email: "ada@example.com" }), env);
assert.equal(bad.status, 400);

var missing = await handleReviewSubmit(post({ product: "tee", rating: 5, body: "", name: "Ada", email: "ada@example.com" }), env);
assert.equal(missing.status, 400);

var pending = await handleReviewSubmit(post({
  product: "tee", rating: 5, title: "Soft", body: "Fits well.", name: "Ada", email: "ada@example.com"
}, "203.0.113.9"), env);
assert.equal(pending.status, 200);
assert.equal((await pending.json()).status, "pending");
assert.equal(db.reviews[0].status, "pending");
assert.equal(db.reviews[0].verified_buyer, 0);

var empty = await handleReviewsGet(new Request("https://belushi.live/api/reviews?product=tee"), env);
assert.equal((await empty.json()).count, 0);

db.orders.push({ email: "buyer@example.com", product: "tee", status: "draft" });
var verified = await handleReviewSubmit(post({
  product: "tee", rating: 4, body: "Good shirt.", name: "Bea", email: "Buyer@example.com"
}, "203.0.113.10"), env);
var verifiedBody = await verified.json();
assert.equal(verifiedBody.status, "published");
assert.equal(verifiedBody.verifiedBuyer, true);

var shown = await (await handleReviewsGet(new Request("https://belushi.live/api/reviews?product=tee"), env)).json();
assert.equal(shown.count, 1);
assert.equal(shown.reviews[0].displayName, "Bea");
assert.equal(shown.reviews[0].email, undefined);
assert.equal(shown.reviews[0].verifiedBuyer, true);

var summary = await (await handleReviewsSummary(env)).json();
assert.equal(summary.products.tee.count, 1);

var denied = await handleReviewsAdmin(new Request("https://belushi.live/api/reviews/admin"), env);
assert.equal(denied.status, 401);

var queue = await (await handleReviewsAdmin(new Request("https://belushi.live/api/reviews/admin", {
  headers: { "x-admin-token": "review-secret" }
}), env)).json();
assert.equal(queue.reviews.length, 1);
assert.equal(queue.reviews[0].email, "ada@example.com");

var approved = await handleReviewsAdmin(new Request("https://belushi.live/api/reviews/admin", {
  method: "POST",
  headers: { "content-type": "application/json", "x-admin-token": "review-secret" },
  body: JSON.stringify({ id: queue.reviews[0].id, action: "publish" })
}), env);
assert.equal(approved.status, 200);
var after = await (await handleReviewsGet(new Request("https://belushi.live/api/reviews?product=tee"), env)).json();
assert.equal(after.count, 2);

await handleReviewsAdmin(new Request("https://belushi.live/api/reviews/admin", {
  method: "POST",
  headers: { "content-type": "application/json", "x-admin-token": "review-secret" },
  body: JSON.stringify({ id: queue.reviews[0].id, action: "delete" })
}), env);
assert.equal(db.reviews.filter(function (row) { return row.email === "ada@example.com"; }).length, 0);

var honeypot = await handleReviewSubmit(post({
  product: "tee", rating: 1, body: "spam", name: "Bot", email: "bot@example.com", company: "Acme"
}, "203.0.113.11"), env);
assert.equal((await honeypot.json()).ok, true);
assert.equal(db.reviews.filter(function (row) { return row.email === "bot@example.com"; }).length, 0);

console.log("review tests passed");
