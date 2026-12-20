import assert from "node:assert/strict";
import { register } from "node:module";

register("./json-import-hook.mjs", { parentURL: import.meta.url });

var leaderboard = await import("./leaderboard.js");
var worker = (await import("./quotes.js")).default;

function entry(rank, fields) {
  var item = Object.assign({
    href: "/v7k5qqo-the-singularity-ep-1284.html",
    title: "The Singularity | Ep. 1284 The Daily Dose",
    channel: "Redpill Project",
    thumb: "https://hugh.cdn.rumble.cloud/video/example-small.jpg",
    when: "1 day ago",
    duration: "1:19:33"
  }, fields);
  return '<li class="video-listing-entry"><article class="video-item "><a class=video-item--a href="' +
    item.href + '"><div class="video-item--img-wrapper"><img class="video-item--img" src="' +
    item.thumb + '" alt=""><div class=video-item--overlay-rank>' + rank +
    '</div></div><span class="video-item--duration" data-value="' + item.duration +
    '"></span></a><div class="video-item--info"><time class="video-item--meta video-item--time">' +
    item.when + '</time><h3 class=video-item--title>' + item.title +
    '</h3><address class=video-item--by><a rel=author class="video-item--by-a" href="/c/example"><div class=ellipsis-1>' +
    item.channel + "</div></a></address></div></article></li>";
}

function listing(count) {
  var html = "<title>Leaderboard</title><ol>";
  for (var i = 1; i <= count; i++) {
    html += entry(i, {
      href: "/v7k500" + i + "-ranked-video-" + i + ".html",
      title: "Ranked video " + i,
      channel: "Channel " + i
    });
  }
  return html + "</ol>";
}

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
      store.set(request.url, {
        expires: Date.now() + seconds * 1000,
        response: response.clone()
      });
    },
    expire: function (url) {
      var row = store.get(url);
      if (row) row.expires = 0;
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

var parsed = leaderboard.parseLeaderboard(listing(12));
assert.equal(parsed.length, 12);
assert.equal(parsed[0].rank, 1);
assert.equal(parsed[0].title, "Ranked video 1");
assert.equal(parsed[0].channel, "Channel 1");
assert.equal(parsed[0].url, "https://rumble.com/v7k5001-ranked-video-1.html");
assert.equal(parsed[7].rank, 8);
assert.equal(parsed[11].rank, 12);

assert.deepEqual(leaderboard.parseLeaderboard("<title>Just a moment...</title>"), []);
assert.deepEqual(leaderboard.parseLeaderboard(listing(3)), []);
assert.deepEqual(leaderboard.parseLeaderboard("<ol>" + entry(2, {}) + "</ol>"), []);

var encoded = listing(10).replace("Ranked video 1", "Dave &amp; Belushi");
assert.equal(leaderboard.parseLeaderboard(encoded)[0].title, "Dave & Belushi");

var withShort = listing(10).replace(
  'href="/v7k5002-ranked-video-2.html"',
  'href="/shorts/v7k766y"'
).replace(
  '<div class=ellipsis-1>Channel 1</div>',
  '<div class=ellipsis-1>Channel 1<svg class="video-item--by-verified"><title>Verified</title></svg></div>'
);
var shortParsed = leaderboard.parseLeaderboard(withShort);
assert.equal(shortParsed.length, 10);
assert.equal(shortParsed[0].channel, "Channel 1");
assert.equal(shortParsed[1].url, "https://rumble.com/shorts/v7k766y");

var origin = "https://belushi.live";
var freshUrl = origin + "/api/leaderboard";
var lastUrl = origin + "/api/leaderboard-last";
var cache = memoryCache();
globalThis.caches = { default: cache };
var mode = "ok";
var calls = 0;

globalThis.fetch = async function (url) {
  var href = String(url);
  if (href.indexOf("/battle-leaderboard") === -1) return new Response("no", { status: 404 });
  calls += 1;
  if (mode === "block") return new Response("<title>Just a moment...</title>", { status: 403 });
  return new Response(listing(10), { status: 200 });
};

async function getBoard() {
  var ctx = makeCtx();
  var res = await worker.fetch(new Request(freshUrl), {}, ctx);
  await ctx.flush();
  return res;
}

var first = await getBoard();
assert.equal(first.status, 200);
assert.equal(first.headers.get("cache-control"), "public, max-age=60");
var body = await first.json();
assert.equal(body.source, "https://rumble.com/battle-leaderboard");
assert.equal(body.stale, false);
assert.equal(body.items.length, 10);
assert.equal(body.items[0].title, "Ranked video 1");
assert.equal(calls, 1);

var cached = await getBoard();
assert.equal(cached.status, 200);
assert.equal((await cached.json()).items[0].rank, 1);
assert.equal(calls, 1);

cache.expire(freshUrl);
mode = "block";
var stale = await getBoard();
assert.equal(stale.status, 200);
var staleBody = await stale.json();
assert.equal(staleBody.stale, true);
assert.equal(staleBody.items.length, 10);
assert.equal(staleBody.items[0].title, "Ranked video 1");
assert.equal(stale.headers.get("cache-control"), "public, max-age=30");

cache.expire(freshUrl);
cache.expire(lastUrl);
var empty = await getBoard();
assert.equal(empty.status, 503);
var emptyBody = await empty.json();
assert.deepEqual(emptyBody.items, []);
assert.equal(emptyBody.stale, true);

var options = await worker.fetch(new Request(freshUrl, { method: "OPTIONS" }), {}, makeCtx());
assert.equal(options.status, 204);

console.log("leaderboard tests passed");
