var QUOTES = [
  ["SPCX", "SPCX"],
  ["DJT", "DJT"],
  ["NVDA", "NVDA"],
  ["^IXIC", "NASDAQ"],
  ["^GSPC", "S&P"],
  ["GC=F", "GOLD"],
  ["SI=F", "SILVER"]
];

var SIZES = ["S", "M", "L", "XL", "2XL", "3XL"];

export default {
  async fetch(request, env, ctx) {
    var url = new URL(request.url);
    if (url.pathname === "/api/order" && request.method === "POST") {
      return handleOrder(request, env);
    }
    if (url.pathname === "/api/waitlist" && request.method === "POST") {
      return handleWaitlist(request, env);
    }
    if ((url.pathname === "/api/order" || url.pathname === "/api/waitlist") && request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors() });
    }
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
  var country = clean(data.country, 80);
  var notes = clean(data.notes, 1000);
  if (!name || !isEmail(email) || SIZES.indexOf(size) === -1 || !Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
    return json({ ok: false, error: "Check your name, email, size, and quantity." }, 400);
  }
  await save(env, "order", {
    name: name,
    email: email,
    size: size,
    quantity: quantity,
    country: country,
    notes: notes,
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
