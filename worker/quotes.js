var QUOTES = [
  ["SPCX", "SPCX"],
  ["DJT", "DJT"],
  ["NVDA", "NVDA"],
  ["^IXIC", "NASDAQ"],
  ["^GSPC", "S&P"],
  ["GC=F", "GOLD"],
  ["SI=F", "SILVER"]
];

export default {
  async fetch(request, env, ctx) {
    var url = new URL(request.url);
    if (url.pathname !== "/api/quotes") {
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
    "access-control-allow-methods": "GET, OPTIONS"
  };
}
