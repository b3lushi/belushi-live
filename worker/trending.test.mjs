import assert from "node:assert/strict";
import { register } from "node:module";

register("./json-import-hook.mjs", { parentURL: import.meta.url });
var worker = (await import("./quotes.js")).default;

var mode = "list";
var calls = [];

function memoryCache() {
  var store = new Map();
  return {
    match: async function (request) {
      var row = store.get(request.url);
      if (!row || Date.now() >= row.expires) return undefined;
      return row.response.clone();
    },
    put: async function (request, response) {
      var match = /max-age=(\d+)/.exec(response.headers.get("cache-control") || "");
      var seconds = match ? Number(match[1]) : 0;
      if (!seconds) return;
      store.set(request.url, {
        expires: Date.now() + seconds * 1000,
        response: response.clone()
      });
    },
    control: function (url) {
      var row = store.get(url);
      return row ? row.response.headers.get("cache-control") : "";
    }
  };
}

function ctx() {
  var jobs = [];
  return {
    waitUntil: function (promise) { jobs.push(Promise.resolve(promise)); },
    flush: function () { return Promise.all(jobs.splice(0, jobs.length)); }
  };
}

var cache = memoryCache();
globalThis.caches = { default: cache };
globalThis.fetch = async function (input) {
  var url = String(input && input.url ? input.url : input);
  calls.push(url);
  if (url.indexOf("/v1/finance/trending/") !== -1) {
    if (mode === "down") return new Response("no", { status: 500 });
    var symbols = mode === "short"
      ? ["NVDA", "YM=F", "^VIX"]
      : ["NVDA", "BYND", "PFE", "GRAL", "YM=F", "ES=F", "BZAI", "NQ=F", "PRAX", "UNH"];
    return new Response(JSON.stringify({
      finance: { result: [{ quotes: symbols.map(function (symbol) { return { symbol: symbol }; }) }] }
    }), { status: 200, headers: { "content-type": "application/json" } });
  }
  if (url.indexOf("query1.finance.yahoo.com/v8/finance/chart/") !== -1) {
    var symbol = decodeURIComponent(new URL(url).pathname.split("/").pop());
    assert.equal(symbol.indexOf("="), -1);
    assert.equal(symbol.indexOf("^"), -1);
    return new Response(JSON.stringify({
      chart: {
        result: [{
          meta: {
            longName: symbol + " Inc",
            shortName: symbol,
            regularMarketPrice: 20,
            regularMarketChange: 1,
            regularMarketChangePercent: 5,
            regularMarketTime: 1765850000,
            marketState: "REGULAR"
          },
          indicators: { quote: [{ close: [19, 20] }] }
        }]
      }
    }), { status: 200, headers: { "content-type": "application/json" } });
  }
  if (url.indexOf("api.coingecko.com/api/v3/search/trending") !== -1) {
    if (mode !== "list") return new Response("no", { status: 503 });
    return new Response(JSON.stringify({
      coins: [
        { item: { symbol: "hype", name: "Hyperliquid", data: { price: 63.2, price_change_percentage_24h: { usd: 4.3 } } } },
        { item: { symbol: "NVDA", name: "Not a coin", data: { price: 1, price_change_percentage_24h: { usd: 1 } } } },
        { item: { symbol: "btc", name: "Bitcoin", data: { price: 44000, price_change_percentage_24h: { usd: -0.8 } } } }
      ]
    }), { status: 200, headers: { "content-type": "application/json" } });
  }
  throw new Error("unexpected " + url);
};

async function trending(origin) {
  var ran = ctx();
  var res = await worker.fetch(new Request(origin + "/api/trending"), {}, ran);
  await ran.flush();
  return res;
}

var first = await trending("https://belushi.live");
assert.equal(first.status, 200);
assert.equal(first.headers.get("cache-control"), "public, max-age=60");
var body = await first.json();
assert.deepEqual(body.quotes.map(function (quote) { return quote.symbol; }), [
  "NVDA", "BYND", "PFE", "GRAL", "BZAI", "PRAX", "UNH", "HYPE", "BTC"
]);
body.quotes.forEach(function (quote) {
  assert.equal(quote.symbol.indexOf("="), -1);
  assert.equal(quote.symbol.indexOf("^"), -1);
});
assert.equal(body.quotes[0].name, "NVDA Inc");
assert.equal(body.quotes[0].price, 20);
assert.equal(body.quotes[0].changePercent, 5);
assert.equal(body.quotes[0].points.length, 2);
assert.equal(body.quotes[7].name, "Hyperliquid");
assert.equal(body.quotes[7].price, 63.2);
assert.equal(body.quotes[7].changePercent, 4.3);
assert.match(cache.control("https://belushi.live/api/trending"), /max-age=300/);

var before = calls.length;
var cached = await trending("https://belushi.live");
assert.equal(cached.status, 200);
assert.equal(calls.length, before);
assert.equal((await cached.json()).quotes[0].symbol, "NVDA");

mode = "down";
var fallback = await trending("https://fallback.belushi.live");
assert.equal(fallback.status, 200);
assert.deepEqual((await fallback.json()).quotes.map(function (quote) { return quote.symbol; }), [
  "NVDA", "TSLA", "AAPL", "AMD", "PLTR", "MSTR"
]);

mode = "short";
var padded = await trending("https://short.belushi.live");
assert.deepEqual((await padded.json()).quotes.map(function (quote) { return quote.symbol; }), [
  "NVDA", "TSLA", "AAPL", "AMD", "PLTR", "MSTR"
]);

mode = "down";
globalThis.fetch = async function () { return new Response("no", { status: 503 }); };
var empty = await trending("https://empty.belushi.live");
assert.equal(empty.status, 503);
assert.deepEqual(await empty.json(), { quotes: [] });
assert.equal(empty.headers.get("cache-control"), "no-store");

var options = await worker.fetch(new Request("https://belushi.live/api/trending", { method: "OPTIONS" }), {}, ctx());
assert.equal(options.status, 204);
var posted = await worker.fetch(new Request("https://belushi.live/api/trending", { method: "POST" }), {}, ctx());
assert.equal(posted.status, 404);

console.log("trending tests passed");
