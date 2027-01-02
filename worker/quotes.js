import featuredData from "../data/featured.json";
import liveData from "../data/live.json";
import scheduleData from "../data/schedule.json";
import catalogData from "../data/catalog.json";
import siteData from "../data/site.json";
import { handleSubscribe } from "./subscribe.js";
import { handleInboundEmail } from "./support-reply.js";
import { heroShowsResponse, refreshHeroShows } from "./hero.js";
import { leaderboardResponse, refreshLeaderboard } from "./leaderboard.js";
import { handleReviewSubmit, handleReviewsAdmin, handleReviewsGet, handleReviewsSummary } from "./reviews.js";
import {
  handleCheckout,
  handleShippingQuote,
  handleNotifyTest,
  handleOrderStatus,
  handlePrintfulWebhook,
  handleShopGetWithEnv,
  handleShopStatus,
  handleStripeWebhook,
  handleThanks,
  retryFailedOrders
} from "./fulfillment.js";
import { handleExpressConfig, handleExpressIntent, handleExpressShipping } from "./express.js";

var QUOTES = [
  ["SPCX", "SPCX"],
  ["DJT", "DJT"],
  ["NVDA", "NVDA"],
  ["^IXIC", "NASDAQ"],
  ["^GSPC", "S&P"],
  ["GC=F", "GOLD"],
  ["SI=F", "SILVER"],
  ["^DJI", "DOW"],
  ["^RUT", "RUT"],
  ["^TNX", "TNX"],
  ["CL=F", "WTI"],
  ["^VIX", "VIX"],
  ["^TYX", "TYX"],
  ["BZ=F", "BRENT"],
  ["NG=F", "NG"],
  ["HG=F", "COPPER"],
  ["PL=F", "PLAT"]
];

var MARKETS = [
  ["SPCX", "SpaceX", "SPCX"],
  ["DJT", "DJT", "DJT"],
  ["NVDA", "NVIDIA", "NVDA"],
  ["^IXIC", "NASDAQ", "^IXIC"],
  ["^GSPC", "S&P 500", "^GSPC"],
  ["GC=F", "Gold", "GC=F"],
  ["SI=F", "Silver", "SI=F"],
  ["^DJI", "Dow Jones", "^DJI"],
  ["^RUT", "Russell 2000", "^RUT"],
  ["^TNX", "10-Year Treasury", "^TNX"],
  ["CL=F", "WTI Crude Oil", "CL=F"],
  ["^VIX", "VIX · CBOE Volatility Index", "^VIX"],
  ["^TYX", "30-Year Treasury", "^TYX"],
  ["BZ=F", "Brent Crude", "BZ=F"],
  ["NG=F", "Natural Gas", "NG=F"],
  ["HG=F", "Copper", "HG=F"],
  ["PL=F", "Platinum", "PL=F"]
];

var SIZES = ["S", "M", "L", "XL", "2XL", "3XL"];

var FEATURED_CACHE = "https://belushi.live/api/featured";

export default {
  async email(message, env, ctx) {
    await handleInboundEmail(message, env, ctx);
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(Promise.all([refreshFeatured(env), refreshHeroShows(), refreshLeaderboard(), retryFailedOrders(env, undefined, ctx)]));
  },
  async fetch(request, env, ctx) {
    var url = new URL(request.url);
    if (!bootcampEnabled(env)) {
      if (url.pathname === "/bootcamp" || url.pathname.startsWith("/bootcamp/")) {
        return notFoundPage(request, env);
      }
      if (url.pathname === "/api/booking") {
        return new Response("Not found", { status: 404, headers: cors() });
      }
    }
    if (url.pathname === "/shop/hat" || url.pathname === "/shop/hat/") {
      return Response.redirect(new URL("/shop/house-of-belushi-hat/", request.url).toString(), 301);
    }
    if (!watchEnabled(env) && (url.pathname === "/watch" || url.pathname.startsWith("/watch/"))) {
      return new Response(null, {
        status: 302,
        headers: {
          location: new URL("/", request.url).toString(),
          "cache-control": "no-store"
        }
      });
    }
    if (url.pathname === "/api/featured" && request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors() });
    }
    if (url.pathname === "/api/featured" && request.method === "GET") {
      return featuredResponse(request, env, ctx);
    }
    if (url.pathname === "/api/hero-shows" && request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors() });
    }
    if (url.pathname === "/api/hero-shows" && request.method === "GET") {
      return heroShowsResponse(ctx);
    }
    if (url.pathname === "/bootcamp/enroll" || url.pathname === "/bootcamp/enroll/") {
      return Response.redirect("https://buy.stripe.com/00waEW5QceXC8ccbuyaMU02", 302);
    }
    if (url.pathname === "/api/order" && request.method === "POST") {
      return handleOrder(request, env);
    }
    if (url.pathname === "/api/waitlist" && request.method === "POST") {
      return handleWaitlist(request, env);
    }
    if (url.pathname === "/api/booking" && request.method === "POST") {
      return handleBooking(request, env);
    }
    if ((url.pathname === "/api/order" || url.pathname === "/api/waitlist" || url.pathname === "/api/booking") && request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors() });
    }
    if (url.pathname === "/api/subscribe") {
      if (request.method === "OPTIONS") {
        return new Response(null, { status: 204, headers: cors() });
      }
      return handleSubscribe(request, env);
    }
    if (url.pathname === "/api/shop" && request.method === "GET") {
      return handleShopGetWithEnv(env);
    }
    if (url.pathname === "/api/reviews" && request.method === "GET") {
      return handleReviewsGet(request, env);
    }
    if (url.pathname === "/api/reviews/summary" && request.method === "GET") {
      return handleReviewsSummary(env);
    }
    if (url.pathname === "/api/reviews" && request.method === "POST") {
      return handleReviewSubmit(request, env);
    }
    if (url.pathname === "/api/reviews/admin" && (request.method === "GET" || request.method === "POST")) {
      return handleReviewsAdmin(request, env);
    }
    if (url.pathname === "/api/shop-status" && request.method === "GET") {
      return handleShopStatus(env);
    }
    if (url.pathname === "/api/shipping-quote" && request.method === "POST") {
      return handleShippingQuote(request, env);
    }
    if (url.pathname === "/api/checkout" && request.method === "POST") {
      return handleCheckout(request, env);
    }
    if (url.pathname === "/api/express/config" && request.method === "GET") {
      return handleExpressConfig(env);
    }
    if (url.pathname === "/api/express/shipping" && request.method === "POST") {
      return handleExpressShipping(request, env);
    }
    if (url.pathname === "/api/express/intent" && request.method === "POST") {
      return handleExpressIntent(request, env);
    }
    if (url.pathname === "/api/stripe-webhook" && request.method === "POST") {
      return handleStripeWebhook(request, env, undefined, undefined, ctx);
    }
    if (url.pathname === "/api/printful-webhook" && request.method === "POST") {
      return handlePrintfulWebhook(request, env, undefined, ctx);
    }
    if (url.pathname === "/api/notify-test") {
      return handleNotifyTest(request, env);
    }
    if (url.pathname === "/api/shop/thanks" && request.method === "GET") {
      return handleThanks(request, env, undefined, ctx);
    }
    if (url.pathname === "/api/order-status" && request.method === "POST") {
      return handleOrderStatus(request, env);
    }
    if (url.pathname === "/api/markets") {
      if (request.method === "OPTIONS") {
        return new Response(null, { status: 204, headers: cors() });
      }
      if (request.method !== "GET") {
        return new Response("Not found", { status: 404, headers: cors() });
      }
      return marketsResponse(url, ctx);
    }
    if (url.pathname === "/api/fear-greed") {
      if (request.method === "OPTIONS") {
        return new Response(null, { status: 204, headers: cors() });
      }
      if (request.method !== "GET") {
        return new Response("Not found", { status: 404, headers: cors() });
      }
      return fearGreedResponse(url, ctx);
    }
    if (url.pathname === "/api/trending") {
      if (request.method === "OPTIONS") {
        return new Response(null, { status: 204, headers: cors() });
      }
      if (request.method !== "GET") {
        return new Response("Not found", { status: 404, headers: cors() });
      }
      return trendingResponse(url, ctx);
    }
    if (url.pathname === "/api/leaderboard") {
      if (request.method === "OPTIONS") {
        return new Response(null, { status: 204, headers: cors() });
      }
      if (request.method !== "GET") {
        return new Response("Not found", { status: 404, headers: cors() });
      }
      return leaderboardResponse(url, ctx);
    }
    if (url.pathname !== "/api/quotes") {
      if (env.ASSETS) return env.ASSETS.fetch(request);
      return new Response("Not found", { status: 404 });
    }
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors() });
    }

    var cacheKey = new Request(url.origin + "/api/quotes", { method: "GET" });
    var hit = await caches.default.match(cacheKey);
    if (hit) return hit;

    var quotes = await Promise.all(QUOTES.map(loadQuote));
    var body = JSON.stringify({ quotes: quotes.filter(Boolean) });
    var response = new Response(body, {
      headers: Object.assign(cors(), {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "public, max-age=60"
      })
    });
    ctx.waitUntil(caches.default.put(cacheKey, response.clone()));
    return response;
  }
};

function bootcampEnabled(env) {
  var flag = String(env && env.BOOTCAMP_ENABLED || "").toLowerCase() === "true";
  return flag && siteData && siteData.bootcampEnabled === true;
}

function watchEnabled(env) {
  var flag = String(env && env.WATCH_ENABLED || "").toLowerCase() === "true";
  return flag && siteData && siteData.watchEnabled === true;
}

async function notFoundPage(request, env) {
  try {
    if (env.ASSETS) {
      var assetUrl = new URL("/404.html", request.url);
      var res = await env.ASSETS.fetch(new Request(assetUrl, { method: "GET" }));
      if (res.ok) {
        var headers = new Headers(res.headers);
        headers.set("content-type", "text/html; charset=utf-8");
        headers.set("cache-control", "no-store");
        return new Response(res.body, { status: 404, headers: headers });
      }
    }
  } catch (e) {}
  return new Response("Not found", { status: 404 });
}

async function marketsResponse(url, ctx) {
  var cacheKey = new Request(url.origin + "/api/markets", { method: "GET" });
  try {
    var hit = await caches.default.match(cacheKey);
    if (hit) return hit;
  } catch (e) {}
  var quotes = await Promise.all(MARKETS.map(loadMarket));
  var response = new Response(JSON.stringify({ quotes: quotes.filter(Boolean) }), {
    headers: Object.assign(cors(), {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=60"
    })
  });
  try {
    ctx.waitUntil(caches.default.put(cacheKey, response.clone()));
  } catch (e) {}
  return response;
}

var FEAR_GREED_URL = "https://pro-api.coinmarketcap.com/public-api/v3/fear-and-greed/latest";

async function fearGreedResponse(url, ctx) {
  var freshKey = new Request(url.origin + "/api/fear-greed", { method: "GET" });
  var lastKey = new Request(url.origin + "/api/fear-greed-last", { method: "GET" });
  var hit = await matchCache(freshKey);
  if (hit) return withClientCache(hit);

  var fresh = null;
  try {
    fresh = await readFearGreed();
  } catch (e) {
    fresh = null;
  }

  if (fresh) {
    var payload = JSON.stringify({
      value: fresh.value,
      classification: fresh.classification,
      updated: fresh.updated,
      stale: false
    });
    var headers = Object.assign(cors(), {
      "content-type": "application/json; charset=utf-8"
    });
    try {
      var job = Promise.all([
        caches.default.put(freshKey, new Response(payload, {
          headers: Object.assign({}, headers, { "cache-control": "public, max-age=300" })
        })),
        caches.default.put(lastKey, new Response(payload, {
          headers: Object.assign({}, headers, { "cache-control": "public, max-age=86400" })
        }))
      ]).catch(function () {});
      if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(job);
    } catch (e) {}
    return new Response(payload, {
      headers: Object.assign({}, headers, { "cache-control": "public, max-age=60" })
    });
  }

  var saved = await matchCache(lastKey);
  if (saved) {
    try {
      var body = await saved.json();
      if (body && typeof body.value === "number") {
        return new Response(JSON.stringify({
          value: body.value,
          classification: body.classification || "",
          updated: body.updated || null,
          stale: true
        }), {
          headers: Object.assign(cors(), {
            "content-type": "application/json; charset=utf-8",
            "cache-control": "public, max-age=30"
          })
        });
      }
    } catch (e) {}
  }

  return new Response(JSON.stringify({
    value: null,
    classification: "",
    updated: null,
    stale: true
  }), {
    status: 503,
    headers: Object.assign(cors(), {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    })
  });
}

async function matchCache(key) {
  try {
    if (typeof caches === "undefined" || !caches.default) return null;
    return await caches.default.match(key);
  } catch (e) {
    return null;
  }
}

function withClientCache(hit) {
  var headers = new Headers(hit.headers);
  headers.set("cache-control", "public, max-age=60");
  Object.keys(cors()).forEach(function (name) { headers.set(name, cors()[name]); });
  return new Response(hit.body, { status: hit.status, headers: headers });
}

async function readFearGreed() {
  var res = await fetch(FEAR_GREED_URL, {
    headers: {
      accept: "application/json",
      "user-agent": "BelushiLive/1.0"
    },
    signal: AbortSignal.timeout(5000)
  });
  if (!res.ok) return null;
  var data = await res.json();
  var code = data && data.status ? data.status.error_code : null;
  if (code != null && String(code) !== "0") return null;
  var row = data && data.data;
  if (!row || typeof row.value !== "number" || !isFinite(row.value)) return null;
  var value = Math.round(row.value);
  if (value < 0 || value > 100) return null;
  var classification = classifyFearGreed(row.value_classification);
  if (!classification) return null;
  var updated = null;
  if (row.update_time) {
    var parsed = Date.parse(row.update_time);
    if (!isNaN(parsed)) updated = new Date(parsed).toISOString();
  }
  return { value: value, classification: classification, updated: updated };
}

function classifyFearGreed(raw) {
  var key = String(raw || "").trim().toLowerCase().replace(/\s+/g, " ");
  var names = {
    "extreme fear": "Extreme Fear",
    fear: "Fear",
    neutral: "Neutral",
    greed: "Greed",
    "extreme greed": "Extreme Greed"
  };
  return names[key] || "";
}

var TRENDING_URL = "https://query1.finance.yahoo.com/v1/finance/trending/US?count=10";
var TRENDING_COINS_URL = "https://api.coingecko.com/api/v3/search/trending";
var TRENDING_FALLBACK = ["NVDA", "TSLA", "AAPL", "AMD", "PLTR", "MSTR"];

async function trendingResponse(url, ctx) {
  var cacheKey = new Request(url.origin + "/api/trending", { method: "GET" });
  var hit = await matchCache(cacheKey);
  if (hit) return withClientCache(hit);

  var quotes = [];
  try {
    quotes = await buildTrending();
  } catch (e) {
    quotes = [];
  }
  var payload = JSON.stringify({ quotes: quotes });
  var headers = Object.assign(cors(), {
    "content-type": "application/json; charset=utf-8"
  });
  if (quotes.length) {
    try {
      var job = caches.default.put(cacheKey, new Response(payload, {
        headers: Object.assign({}, headers, { "cache-control": "public, max-age=300" })
      })).catch(function () {});
      if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(job);
    } catch (e) {}
  }
  return new Response(payload, {
    status: quotes.length ? 200 : 503,
    headers: Object.assign({}, headers, {
      "cache-control": quotes.length ? "public, max-age=60" : "no-store"
    })
  });
}

async function buildTrending() {
  var listed = await fetchTrendingSymbols();
  var symbols = listed ? trimTrendingSymbols(listed) : TRENDING_FALLBACK.slice();
  var rows = await Promise.all(symbols.map(loadTrendingQuote));
  var quotes = rows.filter(Boolean);
  var coins = await fetchTrendingCoins(symbols);
  return quotes.concat(coins);
}

function trimTrendingSymbols(symbols) {
  var kept = [];
  for (var i = 0; i < symbols.length; i++) {
    var symbol = String(symbols[i] || "").trim();
    if (!symbol || symbol.indexOf("=") !== -1 || symbol.indexOf("^") !== -1) continue;
    if (kept.indexOf(symbol) !== -1) continue;
    kept.push(symbol);
    if (kept.length === 8) break;
  }
  for (var j = 0; j < TRENDING_FALLBACK.length && kept.length < 6; j++) {
    if (kept.indexOf(TRENDING_FALLBACK[j]) === -1) kept.push(TRENDING_FALLBACK[j]);
  }
  return kept;
}

async function fetchTrendingSymbols() {
  try {
    var res = await fetch(TRENDING_URL, {
      headers: { accept: "application/json", "user-agent": "BelushiLive/1.0" },
      signal: AbortSignal.timeout(5000)
    });
    if (!res.ok) return null;
    var data = await res.json();
    var list = data && data.finance && data.finance.result && data.finance.result[0] && data.finance.result[0].quotes;
    if (!Array.isArray(list)) return null;
    return list.map(function (row) { return row && row.symbol; });
  } catch (e) {
    return null;
  }
}

async function loadTrendingQuote(symbol) {
  try {
    var endpoint = "https://query1.finance.yahoo.com/v8/finance/chart/" +
      encodeURIComponent(symbol) + "?range=1d&interval=5m";
    var res = await fetch(endpoint, {
      headers: { "user-agent": "BelushiLive/1.0" },
      signal: AbortSignal.timeout(5000)
    });
    if (!res.ok) return null;
    var data = await res.json();
    var result = data && data.chart && data.chart.result && data.chart.result[0];
    var meta = result && result.meta;
    if (!meta || typeof meta.regularMarketPrice !== "number") return null;
    var previous = typeof meta.chartPreviousClose === "number" ? meta.chartPreviousClose
      : (typeof meta.previousClose === "number" ? meta.previousClose : null);
    var change = typeof meta.regularMarketChange === "number" ? meta.regularMarketChange : null;
    if (change == null && typeof previous === "number") change = meta.regularMarketPrice - previous;
    var changePercent = typeof meta.regularMarketChangePercent === "number" ? meta.regularMarketChangePercent : null;
    if (changePercent == null && typeof previous === "number" && previous !== 0 && typeof change === "number") {
      changePercent = (change / previous) * 100;
    }
    var closes = result.indicators && result.indicators.quote && result.indicators.quote[0] && result.indicators.quote[0].close;
    var points = [];
    if (Array.isArray(closes)) {
      for (var i = 0; i < closes.length; i++) {
        if (typeof closes[i] === "number") points.push(Math.round(closes[i] * 10000) / 10000);
      }
    }
    var name = typeof meta.longName === "string" && meta.longName.trim() ? meta.longName.trim()
      : (typeof meta.shortName === "string" && meta.shortName.trim() ? meta.shortName.trim() : symbol);
    return {
      symbol: symbol,
      name: name,
      price: meta.regularMarketPrice,
      change: change,
      changePercent: changePercent,
      marketState: typeof meta.marketState === "string" ? meta.marketState : "",
      points: points,
      asOf: typeof meta.regularMarketTime === "number" ? meta.regularMarketTime * 1000 : null
    };
  } catch (e) {
    return null;
  }
}

async function fetchTrendingCoins(equitySymbols) {
  try {
    var res = await fetch(TRENDING_COINS_URL, {
      headers: { accept: "application/json", "user-agent": "BelushiLive/1.0" },
      signal: AbortSignal.timeout(4000)
    });
    if (!res.ok) return [];
    var data = await res.json();
    var list = data && data.coins;
    if (!Array.isArray(list)) return [];
    var taken = equitySymbols.map(function (symbol) { return String(symbol).toUpperCase(); });
    var out = [];
    for (var i = 0; i < list.length && out.length < 3; i++) {
      var item = list[i] && list[i].item;
      if (!item) continue;
      var symbol = String(item.symbol || "").trim().toUpperCase();
      if (!symbol || symbol.indexOf("=") !== -1 || symbol.indexOf("^") !== -1) continue;
      if (taken.indexOf(symbol) !== -1) continue;
      var info = item.data || {};
      var price = Number(info.price);
      if (!isFinite(price)) continue;
      var pct = info.price_change_percentage_24h ? Number(info.price_change_percentage_24h.usd) : NaN;
      var change = null;
      if (isFinite(pct)) {
        var previous = price / (1 + pct / 100);
        if (isFinite(previous)) change = price - previous;
      }
      taken.push(symbol);
      out.push({
        symbol: symbol,
        name: item.name || symbol,
        price: price,
        change: change,
        changePercent: isFinite(pct) ? pct : null,
        marketState: "REGULAR",
        points: [],
        asOf: Date.now()
      });
    }
    return out;
  } catch (e) {
    return [];
  }
}

async function loadMarket(row) {
  var symbol = row[0];
  var name = row[1];
  var label = row[2];
  try {
    var endpoint = "https://query1.finance.yahoo.com/v8/finance/chart/" +
      encodeURIComponent(symbol) + "?range=1d&interval=5m";
    var res = await fetch(endpoint, {
      headers: { "user-agent": "BelushiLive/1.0" }
    });
    if (!res.ok) return null;
    var data = await res.json();
    var result = data && data.chart && data.chart.result && data.chart.result[0];
    var meta = result && result.meta;
    if (!meta || typeof meta.regularMarketPrice !== "number") return null;
    var previous = typeof meta.chartPreviousClose === "number" ? meta.chartPreviousClose
      : (typeof meta.previousClose === "number" ? meta.previousClose : null);
    var change = typeof meta.regularMarketChange === "number" ? meta.regularMarketChange : null;
    if (change == null && typeof previous === "number") change = meta.regularMarketPrice - previous;
    var changePercent = typeof meta.regularMarketChangePercent === "number" ? meta.regularMarketChangePercent : null;
    if (changePercent == null && typeof previous === "number" && previous !== 0 && typeof change === "number") {
      changePercent = (change / previous) * 100;
    }
    var closes = result.indicators && result.indicators.quote && result.indicators.quote[0] && result.indicators.quote[0].close;
    var points = [];
    if (Array.isArray(closes)) {
      for (var i = 0; i < closes.length; i++) {
        if (typeof closes[i] === "number") points.push(Math.round(closes[i] * 10000) / 10000);
      }
    }
    return {
      symbol: label,
      name: name,
      price: meta.regularMarketPrice,
      previousClose: previous,
      change: change,
      changePercent: changePercent,
      marketState: typeof meta.marketState === "string" ? meta.marketState : "",
      points: points,
      asOf: typeof meta.regularMarketTime === "number" ? meta.regularMarketTime * 1000 : null
    };
  } catch (e) {
    return null;
  }
}

async function loadQuote(pair) {
  var symbol = pair[0];
  var label = pair[1];
  try {
    var endpoint = "https://query1.finance.yahoo.com/v8/finance/chart/" +
      encodeURIComponent(symbol) + "?interval=1d&range=1d";
    var res = await fetch(endpoint, {
      headers: { "user-agent": "BelushiLive/1.0" }
    });
    if (!res.ok) return null;
    var data = await res.json();
    var meta = data && data.chart && data.chart.result && data.chart.result[0] && data.chart.result[0].meta;
    if (!meta || typeof meta.regularMarketPrice !== "number") return null;
    var change = typeof meta.regularMarketChangePercent === "number" ? meta.regularMarketChangePercent : null;
    return { symbol: label, price: meta.regularMarketPrice, change: change };
  } catch (e) {
    return null;
  }
}

function cors() {
  return {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, POST, OPTIONS"
  };
}

async function handleOrder(request, env) {
  var data = await readJson(request);
  if (!data) return json({ ok: false, error: "Send the order as JSON." }, 400);
  if (filled(data.company)) return json({ ok: true });
  var name = clean(data.name, 120);
  var email = clean(data.email, 160);
  var size = clean(data.size, 8);
  var quantity = Number(data.quantity);
  var state = clean(data.state, 80);
  var notes = clean(data.notes, 1000);
  if (!name || !isEmail(email) || SIZES.indexOf(size) === -1 || !Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
    return json({ ok: false, error: "Check your name, email, size, and quantity." }, 400);
  }
  await save(env, "order", {
    name: name,
    email: email,
    size: size,
    quantity: quantity,
    state: state,
    notes: notes,
    at: new Date().toISOString()
  });
  return json({ ok: true });
}

async function handleBooking(request, env) {
  var data = await readJson(request);
  if (!data) return json({ ok: false, error: "Send the request as JSON." }, 400);
  if (filled(data.company)) return json({ ok: true });
  var name = clean(data.name, 120);
  var email = clean(data.email, 160);
  var timezone = clean(data.timezone, 80);
  var choice1 = clean(data.choice1, 120);
  var choice2 = clean(data.choice2, 120);
  var choice3 = clean(data.choice3, 120);
  var topics = clean(data.topics, 1000);
  if (!name || !isEmail(email) || !timezone || !choice1 || !choice2 || !choice3) {
    return json({ ok: false, error: "Check your name, checkout email, time zone, and three preferred times." }, 400);
  }
  await save(env, "booking", {
    name: name,
    email: email,
    timezone: timezone,
    choice1: choice1,
    choice2: choice2,
    choice3: choice3,
    topics: topics,
    at: new Date().toISOString()
  });
  return json({ ok: true });
}

async function handleWaitlist(request, env) {
  var data = await readJson(request);
  if (!data) return json({ ok: false, error: "Send the request as JSON." }, 400);
  if (filled(data.company)) return json({ ok: true });
  var email = clean(data.email, 160);
  if (!isEmail(email)) return json({ ok: false, error: "Enter a valid email." }, 400);
  await save(env, "waitlist", { email: email, at: new Date().toISOString() });
  return json({ ok: true });
}

async function save(env, kind, record) {
  if (env.SHOP_KV && typeof env.SHOP_KV.put === "function") {
    var id = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
    await env.SHOP_KV.put(kind + ":" + id, JSON.stringify(record));
    return;
  }
  console.log(JSON.stringify({ kind: kind, record: record, note: "SHOP_KV binding missing" }));
}

async function readJson(request) {
  try {
    return await request.json();
  } catch (e) {
    return null;
  }
}

function clean(value, max) {
  return String(value || "").trim().slice(0, max);
}

function filled(value) {
  return String(value || "").trim() !== "";
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: Object.assign(cors(), { "content-type": "application/json; charset=utf-8" })
  });
}

async function featuredResponse(request, env, ctx) {
  var cacheKey = new Request(FEATURED_CACHE);
  var hit = await caches.default.match(cacheKey);
  if (hit) {
    var headers = new Headers(hit.headers);
    Object.keys(cors()).forEach(function (name) { headers.set(name, cors()[name]); });
    return new Response(hit.body, { status: hit.status, headers: headers });
  }
  var payload = await buildFeatured(env, request);
  var response = new Response(JSON.stringify(payload), {
    headers: Object.assign(cors(), {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=180"
    })
  });
  ctx.waitUntil(caches.default.put(cacheKey, response.clone()));
  return response;
}

async function refreshFeatured(env) {
  var payload = await buildFeatured(env);
  var response = new Response(JSON.stringify(payload), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=180"
    }
  });
  await caches.default.put(new Request(FEATURED_CACHE), response);
}

async function buildFeatured(env, request) {
  var featured = await readAsset(env, request, "/data/featured.json") || featuredData;
  var live = await readAsset(env, request, "/data/live.json") || liveData;
  var schedule = await readAsset(env, request, "/data/schedule.json") || scheduleData;
  var catalog = await readAsset(env, request, "/data/catalog.json") || catalogData;
  var rumble = await scrapeRumble();
  var forceOff = !!(live && live.forceOff);

  if (featured && isRumbleVideo(featured.url) && !expired(featured.until)) {
    var pinned = await videoItem(featured.url, featured.label || "FEATURED", "manual", "featured.json");
    if (pinned) return Object.assign(pinned, { rumble: rumble.status });
  }

  if (!forceOff && live && live.isLive && live.rumbleUrl) {
    var fromSwitch = await liveItem(live.rumbleUrl, live.show, catalog, "live.json");
    if (fromSwitch) return Object.assign(fromSwitch, { rumble: rumble.status });
  }

  if (!forceOff && rumble.live) {
    var fromRumble = await videoItem(rumble.live.url, "LIVE NOW", "live", "rumble", rumble.live.title);
    if (fromRumble) return Object.assign(fromRumble, { rumble: rumble.status });
  }

  var now = new Date();
  var windows = slotWindows(schedule, now);
  if (!forceOff) {
    var onAir = windows.filter(function (item) { return item.start <= now && now < item.end; })[0];
    if (onAir) {
      var liveShow = await scheduleItem(onAir, catalog, "live", "LIVE NOW");
      return Object.assign(liveShow, { rumble: rumble.status });
    }
  }

  if (rumble.upcoming) {
    var upcomingVideo = await videoItem(rumble.upcoming.url, "UPCOMING", "upcoming", "rumble", rumble.upcoming.title);
    if (upcomingVideo) {
      upcomingVideo.startsAt = rumble.upcoming.startsAt || null;
      upcomingVideo.rumble = rumble.status;
      return upcomingVideo;
    }
  }

  var next = windows.filter(function (item) { return item.start > now; })[0];
  if (next) {
    var upcoming = await scheduleItem(next, catalog, "upcoming", "UPCOMING");
    upcoming.startsAt = next.start.toISOString();
    upcoming.rumble = rumble.status;
    return upcoming;
  }

  var newest = newestEpisode(catalog);
  if (newest) {
    var latest = await videoItem(newest.episode.url, "LATEST", "latest", "catalog", newest.episode.title);
    if (latest) {
      if (!latest.thumbnail) latest.thumbnail = newest.thumb || "";
      latest.show = newest.show;
      latest.rumble = rumble.status;
      return latest;
    }
  }

  return {
    status: "latest",
    label: "LATEST",
    title: "House of Belushi",
    url: "https://rumble.com/c/Belushi",
    thumbnail: "",
    show: "",
    startsAt: null,
    source: "catalog",
    rumble: rumble.status
  };
}

async function liveItem(url, showName, catalog, source) {
  if (isRumbleVideo(url)) {
    var item = await videoItem(url, "LIVE NOW", "live", source);
    if (item) {
      item.show = showName || item.show;
      return item;
    }
  }
  var known = newestForShow(catalog, showName);
  return {
    status: "live",
    label: "LIVE NOW",
    title: (known && known.episode.title) || showName || "Live now",
    url: url,
    thumbnail: (known && (known.episode.thumbnail || known.thumb)) || "",
    show: showName || "",
    startsAt: null,
    source: source
  };
}

async function scheduleItem(window, catalog, status, label) {
  var known = newestForShow(catalog, window.show);
  var url = (known && known.episode.url) || window.rumbleUrl;
  var fallbackThumb = (known && (known.episode.thumbnail || known.thumb)) || "";
  var fallbackTitle = (known && known.episode.title) || window.show;
  if (isRumbleVideo(url)) {
    var item = await videoItem(url, label, status, "schedule", fallbackTitle);
    if (item) {
      if (!item.thumbnail) item.thumbnail = fallbackThumb;
      item.show = window.show;
      item.title = window.show;
      return item;
    }
  }
  return {
    status: status,
    label: label,
    title: window.show,
    url: url,
    thumbnail: fallbackThumb,
    show: window.show,
    startsAt: null,
    source: "schedule"
  };
}

async function videoItem(url, label, status, source, fallbackTitle) {
  var embed = await oembed(url);
  var title = (embed && embed.title) || fallbackTitle || "";
  if (!title) return null;
  return {
    status: status,
    label: label,
    title: title,
    url: String(url).trim(),
    thumbnail: (embed && embed.thumbnail_url) || "",
    show: "",
    startsAt: null,
    source: source
  };
}

async function oembed(videoUrl) {
  try {
    var endpoint = "https://rumble.com/api/Media/oembed.json?url=" + encodeURIComponent(String(videoUrl).split("?")[0]);
    var res = await fetch(endpoint, {
      headers: { "user-agent": "BelushiLive/1.0", "accept": "application/json" },
      signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) return null;
    var data = await res.json();
    if (!data || !data.title) return null;
    return data;
  } catch (e) {
    return null;
  }
}

async function scrapeRumble() {
  var pages = [
    "https://rumble.com/c/Belushi/livestreams",
    "https://rumble.com/c/Belushi",
    "https://rumble.com/c/Belushi/videos"
  ];
  var results = await Promise.all(pages.map(function (page) {
    return fetch(page, {
      headers: {
        "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
        "accept": "text/html"
      },
      signal: AbortSignal.timeout(4000)
    }).then(async function (res) {
      if (!res.ok) return { blocked: true, parsed: null };
      var html = await res.text();
      if (html.indexOf("Just a moment") !== -1 || html.indexOf("cf-browser-verification") !== -1) {
        return { blocked: true, parsed: null };
      }
      return { blocked: false, parsed: parseRumble(html) };
    }).catch(function () {
      return { blocked: true, parsed: null };
    });
  }));
  var blocked = results.filter(function (item) { return item.blocked; }).length;
  for (var i = 0; i < results.length; i++) {
    var parsed = results[i].parsed;
    if (parsed && (parsed.live || parsed.upcoming)) return Object.assign(parsed, { status: "ok" });
  }
  return { live: null, upcoming: null, status: blocked ? "blocked" : "empty" };
}

function parseRumble(html) {
  var liveUrl = matchNear(html, /LIVE/i, /https:\/\/rumble\.com\/v[0-9a-z]+[^"'<\s]*/i);
  var upcomingUrl = matchNear(html, /Upcoming|Scheduled/i, /https:\/\/rumble\.com\/v[0-9a-z]+[^"'<\s]*/i);
  var starts = html.match(/datetime="([^"]+)"/i);
  return {
    live: liveUrl ? { url: cleanVideoUrl(liveUrl), title: "" } : null,
    upcoming: upcomingUrl ? { url: cleanVideoUrl(upcomingUrl), title: "", startsAt: starts ? starts[1] : null } : null
  };
}

function matchNear(html, marker, urlPattern) {
  var at = html.search(marker);
  if (at < 0) return "";
  var slice = html.slice(Math.max(0, at - 800), at + 800);
  var found = slice.match(urlPattern);
  return found ? found[0] : "";
}

function cleanVideoUrl(url) {
  return String(url || "").replace(/&amp;/g, "&").split("?")[0];
}

function isRumbleVideo(url) {
  return /^https:\/\/rumble\.com\/v[0-9a-z]+/i.test(String(url || "").trim());
}

function expired(until) {
  if (!until) return false;
  var time = Date.parse(until);
  if (isNaN(time)) return false;
  return Date.now() > time;
}

async function readAsset(env, request, path) {
  try {
    if (!env || !env.ASSETS || !request) return null;
    var assetUrl = new URL(path, request.url);
    var res = await env.ASSETS.fetch(new Request(assetUrl, { method: "GET" }));
    if (!res.ok) return null;
    return await res.json();
  } catch (e) {
    return null;
  }
}

function episodesOf(catalog) {
  var list = [];
  if (!catalog || !Array.isArray(catalog.shows)) return list;
  catalog.shows.forEach(function (show) {
    (show.episodes || []).forEach(function (episode) {
      list.push({ show: show.name, episode: episode, thumb: episode.thumbnail || show.thumbnail || "" });
    });
  });
  return list;
}

function newestEpisode(catalog) {
  return episodesOf(catalog).sort(function (a, b) {
    return (b.episode.seq || 0) - (a.episode.seq || 0);
  })[0] || null;
}

function newestForShow(catalog, name) {
  return episodesOf(catalog).filter(function (item) {
    return item.show === name;
  }).sort(function (a, b) {
    return (b.episode.seq || 0) - (a.episode.seq || 0);
  })[0] || null;
}

function slotWindows(schedule, now) {
  var tz = (schedule && schedule.timezone) || "America/New_York";
  var slots = (schedule && schedule.slots) || [];
  var today = wallParts(now, tz);
  var windows = [];
  slots.forEach(function (slot) {
    if (!slot || !slot.show || !slot.day || !slot.start || !slot.end) return;
    var startMin = clockMinutes(slot.start);
    var endMin = clockMinutes(slot.end);
    if (startMin == null || endMin == null) return;
    for (var i = 0; i < 8; i++) {
      var date = addDays(+today.year, +today.month, +today.day, i);
      if (weekdayName(date.y, date.mo, date.d, tz) !== String(slot.day).toLowerCase()) continue;
      var start = zonedToUtc(date.y, date.mo, date.d, Math.floor(startMin / 60), startMin % 60, tz);
      var end = zonedToUtc(date.y, date.mo, date.d, Math.floor(endMin / 60), endMin % 60, tz);
      if (end <= start) end = new Date(end.getTime() + 86400000);
      windows.push({
        show: slot.show,
        rumbleUrl: slot.rumbleUrl || "https://rumble.com/c/Belushi",
        start: start,
        end: end
      });
    }
  });
  windows.sort(function (a, b) { return a.start - b.start; });
  return windows;
}

function wallParts(date, tz) {
  var parts = {};
  new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    weekday: "long",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  }).formatToParts(date).forEach(function (part) { parts[part.type] = part.value; });
  if (parts.hour === "24") parts.hour = "00";
  return parts;
}

function tzOffsetMs(date, tz) {
  var parts = wallParts(date, tz);
  var asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return asUtc - date.getTime();
}

function zonedToUtc(y, mo, d, h, mi, tz) {
  var guess = new Date(Date.UTC(y, mo - 1, d, h, mi, 0));
  var utc = new Date(guess.getTime() - tzOffsetMs(guess, tz));
  return new Date(guess.getTime() - tzOffsetMs(utc, tz));
}

function addDays(y, mo, d, n) {
  var dt = new Date(Date.UTC(y, mo - 1, d + n));
  return { y: dt.getUTCFullYear(), mo: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}

function weekdayName(y, mo, d, tz) {
  return wallParts(zonedToUtc(y, mo, d, 12, 0, tz), tz).weekday.toLowerCase();
}

function clockMinutes(value) {
  var bits = String(value || "").split(":");
  if (bits.length < 2) return null;
  var h = parseInt(bits[0], 10);
  var m = parseInt(bits[1], 10);
  if (isNaN(h) || isNaN(m)) return null;
  return h * 60 + m;
}
