import assert from "node:assert/strict";
import { register } from "node:module";

register("./json-import-hook.mjs", { parentURL: import.meta.url });
var worker = (await import("./quotes.js")).default;

var PRICES = {
  "SPCX": 149.25,
  "DJT": 2.93,
  "NVDA": 119.22,
  "^IXIC": 23106.428,
  "^GSPC": 6893.46,
  "GC=F": 3712,
  "SI=F": 42.9,
  "^DJI": 47713.51,
  "^RUT": 2585.55,
  "^TNX": 4.839,
  "CL=F": 76.65,
  "^VIX": 25.4,
  "^TYX": 5.243,
  "BZ=F": 82.47,
  "NG=F": 3.883,
  "HG=F": 5.3515,
  "PL=F": 1287.6
};

var LABELS = {
  "SPCX": "SPCX",
  "DJT": "DJT",
  "NVDA": "NVDA",
  "^IXIC": "NASDAQ",
  "^GSPC": "S&P",
  "GC=F": "GOLD",
  "SI=F": "SILVER",
  "^DJI": "DOW",
  "^RUT": "RUT",
  "^TNX": "TNX",
  "CL=F": "WTI",
  "^VIX": "VIX",
  "^TYX": "TYX",
  "BZ=F": "BRENT",
  "NG=F": "NG",
  "HG=F": "COPPER",
  "PL=F": "PLAT"
};

var omit = "";

function memoryCache() {
  var store = new Map();
  return {
    match: async function (request) {
      var row = store.get(request.url);
      return row ? row.clone() : undefined;
    },
    put: async function (request, response) {
      store.set(request.url, response.clone());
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

globalThis.caches = { default: memoryCache() };
globalThis.fetch = async function (input) {
  var url = String(input && input.url ? input.url : input);
  if (url.indexOf("query1.finance.yahoo.com") === -1) throw new Error("unexpected " + url);
  var symbol = decodeURIComponent(new URL(url).pathname.split("/").pop());
  if (symbol === omit || !Object.prototype.hasOwnProperty.call(PRICES, symbol)) {
    return new Response("no", { status: 404 });
  }
  var price = PRICES[symbol];
  return new Response(JSON.stringify({
    chart: {
      result: [{
        meta: {
          regularMarketPrice: price,
          regularMarketChange: 1.5,
          regularMarketChangePercent: 1.25,
          chartPreviousClose: price - 1.5,
          regularMarketTime: 1765850000,
          marketState: "REGULAR"
        },
        indicators: { quote: [{ close: [price - 1, price] }] }
      }]
    }
  }), { status: 200, headers: { "content-type": "application/json" } });
};

async function call(path, origin) {
  var ran = ctx();
  var res = await worker.fetch(new Request(origin + path), {}, ran);
  await ran.flush();
  assert.equal(res.status, 200);
  return res.json();
}

var quotes = await call("/api/quotes", "https://belushi.live");
assert.deepEqual(quotes.quotes.map(function (quote) { return quote.symbol; }), [
  "SPCX", "DJT", "NVDA", "NASDAQ", "S&P", "GOLD", "SILVER", "DOW", "RUT", "TNX", "WTI", "VIX",
  "TYX", "BRENT", "NG", "COPPER", "PLAT"
]);
assert.equal(quotes.quotes.some(function (quote) { return quote.symbol === "2YY=F" || quote.symbol === "2Y"; }), false);
quotes.quotes.forEach(function (quote) {
  assert.deepEqual(Object.keys(quote), ["symbol", "price", "change"]);
  assert.equal(typeof quote.price, "number");
  assert.equal(quote.change, 1.25);
});
assert.equal(quotes.quotes[0].price, PRICES.SPCX);
assert.equal(quotes.quotes[5].symbol, "GOLD");
assert.equal(quotes.quotes[6].symbol, "SILVER");
assert.equal(quotes.quotes.filter(function (quote) { return quote.symbol === "TNX"; })[0].price, 4.839);
assert.equal(quotes.quotes.filter(function (quote) { return quote.symbol === "VIX"; })[0].price, 25.4);

var markets = await call("/api/markets", "https://belushi.live");
var bySymbol = {};
markets.quotes.forEach(function (quote) { bySymbol[quote.symbol] = quote; });
["SPCX", "DJT", "NVDA", "^IXIC", "^GSPC", "GC=F", "SI=F", "^DJI", "^RUT", "^TNX", "CL=F", "^VIX", "^TYX", "BZ=F", "NG=F", "HG=F", "PL=F"].forEach(function (symbol) {
  var quote = bySymbol[symbol];
  assert.ok(quote, symbol);
  assert.equal(quote.price, PRICES[symbol]);
  assert.equal(quote.change, 1.5);
  assert.equal(quote.changePercent, 1.25);
  assert.ok(Array.isArray(quote.points) && quote.points.length >= 2);
});
assert.equal(bySymbol["^TNX"].name, "10-Year Treasury");
assert.equal(bySymbol["^TYX"].name, "30-Year Treasury");
assert.equal(bySymbol["BZ=F"].name, "Brent Crude");
assert.equal(bySymbol["NG=F"].name, "Natural Gas");
assert.equal(bySymbol["HG=F"].name, "Copper");
assert.equal(bySymbol["PL=F"].name, "Platinum");
assert.equal(bySymbol["2YY=F"], undefined);
assert.equal(bySymbol["^VIX"].name, "VIX · CBOE Volatility Index");
assert.equal(bySymbol["GC=F"].name, "Gold");
assert.equal(bySymbol["SI=F"].name, "Silver");

omit = "^RUT";
var partial = await call("/api/markets", "https://preview.belushi.live");
var symbols = partial.quotes.map(function (quote) { return quote.symbol; });
assert.equal(symbols.indexOf("^RUT"), -1);
assert.ok(symbols.indexOf("^DJI") !== -1);
assert.ok(symbols.indexOf("^VIX") !== -1);
assert.ok(symbols.indexOf("SPCX") !== -1);

var partialQuotes = await call("/api/quotes", "https://preview.belushi.live");
assert.equal(partialQuotes.quotes.some(function (quote) { return quote.symbol === "RUT"; }), false);
assert.equal(partialQuotes.quotes[0].symbol, "SPCX");
assert.equal(partialQuotes.quotes.filter(function (quote) { return quote.symbol === "NASDAQ"; }).length, 1);

console.log("markets quotes tests passed");
