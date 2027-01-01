import shop from "../data/shop.json" with { type: "json" };
import { sendOrderMail } from "./order-mail.js";

var BODY_MAX = 1000;
var TITLE_MAX = 80;
var NAME_MAX = 60;
var WINDOW_MS = 10 * 60 * 1000;
var MAX_SUBMITS = 5;
var submits = new Map();
var schemaReady = null;

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}

function secret(env, name) {
  return String((env && env[name]) || "").trim();
}

function productIds() {
  return (shop.products || []).map(function (product) { return product.id; });
}

function clientIp(request) {
  return request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "unknown";
}

function tooMany(ip) {
  var now = Date.now();
  var row = submits.get(ip);
  if (!row || now - row.at > WINDOW_MS) {
    submits.set(ip, { at: now, count: 1 });
    return false;
  }
  row.count += 1;
  return row.count > MAX_SUBMITS;
}

async function readJson(request) {
  try {
    return await request.json();
  } catch (e) {
    return null;
  }
}

async function openReviews(env) {
  var db = env && env.SUBSCRIBERS_DB;
  if (!db || typeof db.prepare !== "function") return null;
  if (!schemaReady) {
    schemaReady = db.prepare(
      "CREATE TABLE IF NOT EXISTS reviews (" +
      "id INTEGER PRIMARY KEY AUTOINCREMENT, product TEXT NOT NULL, rating INTEGER NOT NULL, " +
      "title TEXT, body TEXT NOT NULL, display_name TEXT NOT NULL, email TEXT NOT NULL, " +
      "verified_buyer INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL, created_at TEXT NOT NULL)"
    ).run().then(function () {
      return db.prepare("CREATE INDEX IF NOT EXISTS reviews_product_status ON reviews (product, status, created_at)").run();
    }).catch(function () {
      schemaReady = null;
      return Promise.reject();
    });
  }
  try {
    await schemaReady;
  } catch (e) {
    return null;
  }
  return db;
}

function cleanText(value, max) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
}

function publicReview(row) {
  return {
    id: row.id,
    product: row.product,
    rating: row.rating,
    title: row.title || "",
    body: row.body,
    displayName: row.display_name,
    verifiedBuyer: !!row.verified_buyer,
    createdAt: row.created_at
  };
}

async function paidBuyer(db, email, product) {
  try {
    var row = await db.prepare(
      "SELECT 1 AS ok FROM orders WHERE lower(email) = ? AND product = ? AND status != 'unpaid' LIMIT 1"
    ).bind(email, product).first();
    return !!row;
  } catch (e) {
    return false;
  }
}

export async function handleReviewsGet(request, env) {
  var url = new URL(request.url);
  var product = String(url.searchParams.get("product") || "").trim();
  if (productIds().indexOf(product) === -1) return json({ ok: false, error: "Unknown product." }, 400);
  var db = await openReviews(env);
  if (!db) return json({ ok: false, error: "Reviews are unavailable." }, 503);
  var rows = await db.prepare(
    "SELECT id, product, rating, title, body, display_name, verified_buyer, created_at FROM reviews WHERE product = ? AND status = 'published' ORDER BY created_at DESC, id DESC"
  ).bind(product).all();
  var list = ((rows && rows.results) || []).map(publicReview);
  var count = list.length;
  var average = count ? list.reduce(function (sum, item) { return sum + item.rating; }, 0) / count : 0;
  return json({ ok: true, product: product, count: count, average: count ? Math.round(average * 10) / 10 : 0, reviews: list });
}

export async function handleReviewsSummary(env) {
  var db = await openReviews(env);
  if (!db) return json({ ok: true, products: {} });
  var rows = await db.prepare(
    "SELECT product, COUNT(*) AS count, AVG(rating) AS average FROM reviews WHERE status = 'published' GROUP BY product"
  ).all();
  var products = {};
  ((rows && rows.results) || []).forEach(function (row) {
    products[row.product] = { count: Number(row.count) || 0, average: Math.round((Number(row.average) || 0) * 10) / 10 };
  });
  return json({ ok: true, products: products });
}

export async function handleReviewSubmit(request, env) {
  var data = await readJson(request);
  if (!data) return json({ ok: false, error: "Check the review and try again." }, 400);
  if (String(data.company || "").trim()) return json({ ok: true, status: "pending" });
  var product = String(data.product || "").trim();
  var rating = Number(data.rating);
  var title = cleanText(data.title, TITLE_MAX);
  var body = String(data.body || "").trim();
  var name = cleanText(data.name, NAME_MAX);
  var email = String(data.email || "").trim().toLowerCase();
  if (productIds().indexOf(product) === -1) return json({ ok: false, error: "Unknown product." }, 400);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return json({ ok: false, error: "Choose a rating from 1 to 5." }, 400);
  if (!body || body.length > BODY_MAX) return json({ ok: false, error: "Write a review of up to 1000 characters." }, 400);
  if (!name) return json({ ok: false, error: "Enter the name to show with the review." }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return json({ ok: false, error: "Enter a valid email." }, 400);
  if (tooMany(clientIp(request))) return json({ ok: false, error: "Please wait a few minutes and try again." }, 429);
  var db = await openReviews(env);
  if (!db) return json({ ok: false, error: "Reviews are unavailable." }, 503);
  var verified = await paidBuyer(db, email, product);
  var status = verified ? "published" : "pending";
  var created = new Date().toISOString();
  await db.prepare(
    "INSERT INTO reviews (product, rating, title, body, display_name, email, verified_buyer, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
  ).bind(product, rating, title || null, body, name, email, verified ? 1 : 0, status, created).run();
  if (!verified) {
    try {
      await sendOrderMail(env, {
        to: "contact@belushi.live",
        subject: "Review waiting for approval",
        text: "A review for " + product + " is waiting at https://belushi.live/shop/reviews/.",
        html: "<p>A review for " + product + " is waiting at <a href=\"https://belushi.live/shop/reviews/\">https://belushi.live/shop/reviews/</a>.</p>"
      });
    } catch (e) {}
  }
  return json({ ok: true, status: status, verifiedBuyer: verified });
}

function adminToken(env) {
  return secret(env, "REVIEWS_ADMIN_TOKEN") || secret(env, "NOTIFY_TEST_TOKEN");
}

function adminOk(request, env) {
  var token = adminToken(env);
  if (!token) return false;
  var given = request.headers.get("x-admin-token") || "";
  return given === token;
}

export async function handleReviewsAdmin(request, env) {
  if (!adminToken(env)) return json({ ok: false }, 404);
  if (!adminOk(request, env)) return json({ ok: false, error: "Not allowed." }, 401);
  var db = await openReviews(env);
  if (!db) return json({ ok: false, error: "Reviews are unavailable." }, 503);
  if (request.method === "GET") {
    var rows = await db.prepare(
      "SELECT id, product, rating, title, body, display_name, email, verified_buyer, status, created_at FROM reviews WHERE status = 'pending' ORDER BY created_at DESC, id DESC"
    ).all();
    return json({
      ok: true,
      reviews: ((rows && rows.results) || []).map(function (row) {
        return Object.assign(publicReview(row), { email: row.email, status: row.status });
      })
    });
  }
  var data = await readJson(request);
  var id = Number(data && data.id);
  var action = String((data && data.action) || "");
  if (!Number.isInteger(id) || id < 1) return json({ ok: false, error: "Choose a review." }, 400);
  if (action === "delete") {
    await db.prepare("DELETE FROM reviews WHERE id = ?").bind(id).run();
    return json({ ok: true });
  }
  if (action !== "publish" && action !== "reject") return json({ ok: false, error: "Choose approve or reject." }, 400);
  await db.prepare("UPDATE reviews SET status = ? WHERE id = ?").bind(action === "publish" ? "published" : "rejected", id).run();
  return json({ ok: true });
}
