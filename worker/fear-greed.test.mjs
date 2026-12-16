import assert from "node:assert/strict";
import { register } from "node:module";

register("./json-import-hook.mjs", { parentURL: import.meta.url });
var worker = (await import("./quotes.js")).default;

var origin = "https://belushi.live";
var freshUrl = origin + "/api/fear-greed";
var lastUrl = origin + "/api/fear-greed-last";
var calls = 0;
var mode = "ok";
var classification = "Extreme fear";
var value = 5;

function memoryCache() {
  var store = new Map();
  return {
    match: async function (request) {
      var row = store.get(request.url);
      if (!row) return undefined;
      if (Date.now() >= row.expires) return undefined;
      return row.response.clone();
    },
    put: async function (request, response) {
      var cc = response.headers.get("cache-control") || "";
      var match = /max-age=(\d+)/.exec(cc);
      var seconds = match ? Number(match[1]) : 0;
      if (!seconds) return;
      store.set(request.url, {
        expires: Date.now() + seconds * 1000,
        response: response.clone(),
        cacheControl: cc
      });
    },
    expire: function (url) {
      var row = store.get(url);
      if (row) row.expires = 0;
    },
    cacheControl: function (url) {
      var row = store.get(url);
      return row ? row.cacheControl : "";
    }
  };
}

function makeCtx() {
  var jobs = [];
  return {
    waitUntil: function (promise) { jobs.push(Promise.resolve(promise)); },
    flush: function () { return Promise.all(jobs.splice(0, jobs.length)); }
  };
}

var cache = memoryCache();
globalThis.caches = { default: cache };
globalThis.fetch = async function (input, init) {
  var url = String(input && input.url ? input.url : input);
  if (url.indexOf("query1.finance.yahoo.com") !== -1) {
    return new Response("no", { status: 503 });
  }
  if (url.indexOf("fear-and-greed") === -1) throw new Error("unexpected " + url);
  calls += 1;
  if (init && init.signal && init.signal.aborted) throw init.signal.reason || new Error("aborted");
  if (mode === "hang") {
    return await new Promise(function (_resolve, reject) {
      var signal = init && init.signal;
      if (!signal) {
        reject(new Error("missing timeout signal"));
        return;
      }
      signal.addEventListener("abort", function () {
        reject(signal.reason || new Error("aborted"));
      });
    });
  }
  if (mode === "429") {
    return new Response(JSON.stringify({
      status: { error_code: "1022", error_message: "You've reached the limit for anonymous access" }
    }), { status: 429, headers: { "content-type": "application/json" } });
  }
  if (mode === "soft") {
    return new Response(JSON.stringify({
      data: { value: 80, update_time: "2026-12-16T03:38:10.027Z", value_classification: "Greed" },
      status: { error_code: "1022" }
    }), { status: 200, headers: { "content-type": "application/json" } });
  }
  if (mode === "boom") throw new Error("network");
  return new Response(JSON.stringify({
    data: {
      value: value,
      update_time: "2026-12-16T03:38:10.027Z",
      value_classification: classification
    },
    status: { error_code: "0" }
  }), { status: 200, headers: { "content-type": "application/json" } });
};

async function getFear() {
  var ctx = makeCtx();
  var res = await worker.fetch(new Request(freshUrl), {}, ctx);
  await ctx.flush();
  return res;
}

var first = await getFear();
assert.equal(first.status, 200);
assert.equal(first.headers.get("cache-control"), "public, max-age=60");
var body = await first.json();
assert.deepEqual(body, {
  value: 5,
  classification: "Extreme Fear",
  updated: "2026-12-16T03:38:10.027Z",
  stale: false
});
assert.equal(calls, 1);
assert.match(cache.cacheControl(freshUrl), /max-age=300/);
assert.match(cache.cacheControl(lastUrl), /max-age=86400/);

var cached = await getFear();
assert.equal(cached.status, 200);
assert.equal((await cached.json()).classification, "Extreme Fear");
assert.equal(calls, 1);

var names = [
  ["Fear", "Fear", 24],
  ["neutral", "Neutral", 50],
  ["GREED", "Greed", 70],
  ["extreme greed", "Extreme Greed", 91]
];
for (var i = 0; i < names.length; i++) {
  classification = names[i][0];
  value = names[i][2];
  cache.expire(freshUrl);
  var next = await getFear();
  var nextBody = await next.json();
  assert.equal(nextBody.classification, names[i][1]);
  assert.equal(nextBody.value, names[i][2]);
  assert.equal(nextBody.stale, false);
}

mode = "429";
cache.expire(freshUrl);
var limited = await getFear();
var limitedBody = await limited.json();
assert.equal(limited.status, 200);
assert.equal(limitedBody.stale, true);
assert.equal(limitedBody.value, 91);
assert.equal(limitedBody.classification, "Extreme Greed");
assert.equal(limited.headers.get("cache-control"), "public, max-age=30");

mode = "soft";
cache.expire(freshUrl);
var soft = await getFear();
var softBody = await soft.json();
assert.equal(soft.status, 200);
assert.equal(softBody.stale, true);
assert.equal(softBody.value, 91);

mode = "boom";
cache.expire(freshUrl);
cache.expire(lastUrl);
var down = await getFear();
assert.equal(down.status, 503);
assert.equal((await down.json()).stale, true);
assert.equal(down.headers.get("cache-control"), "no-store");

mode = "ok";
classification = "Extreme fear";
value = 5;
var restored = await getFear();
assert.equal((await restored.json()).stale, false);
assert.equal(calls > 1, true);
var callsBeforeHang = calls;
mode = "hang";
cache.expire(freshUrl);
var started = Date.now();
var hung = await Promise.race([
  getFear(),
  new Promise(function (_resolve, reject) {
    setTimeout(function () { reject(new Error("timeout did not fire")); }, 7000);
  })
]);
var elapsed = Date.now() - started;
assert.equal(hung.status, 200);
var hungBody = await hung.json();
assert.equal(hungBody.stale, true);
assert.equal(hungBody.value, 5);
assert.equal(hungBody.classification, "Extreme Fear");
assert.ok(elapsed >= 4500 && elapsed < 7000);
assert.equal(calls, callsBeforeHang + 1);

var quoteCtx = makeCtx();
var quotes = await worker.fetch(new Request(origin + "/api/quotes"), {}, quoteCtx);
await quoteCtx.flush();
assert.equal(quotes.status, 200);
assert.deepEqual(await quotes.json(), { quotes: [] });

var options = await worker.fetch(new Request(freshUrl, { method: "OPTIONS" }), {}, makeCtx());
assert.equal(options.status, 204);

var posted = await worker.fetch(new Request(freshUrl, { method: "POST" }), {}, makeCtx());
assert.equal(posted.status, 404);

console.log("fear-greed tests passed");
