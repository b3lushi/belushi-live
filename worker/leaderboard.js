var LEADERBOARD_URL = "https://rumble.com/battle-leaderboard";
var FRESH_TTL = 180;
var LAST_TTL = 86400;
var MIN_ITEMS = 10;

export function parseLeaderboard(html) {
  var text = String(html || "");
  if (!text || isChallenge(text)) return [];
  var items = [];
  var seen = {};
  var pattern = /<li class="video-listing-entry">([\s\S]*?)<\/li>/gi;
  var match;
  while ((match = pattern.exec(text))) {
    var item = itemFromEntry(match[1]);
    if (!item || seen[item.url]) continue;
    seen[item.url] = true;
    items.push(item);
  }
  items.sort(function (a, b) { return a.rank - b.rank; });
  return reliable(items) ? items : [];
}

export async function fetchLeaderboard(fetchImpl) {
  var fetcher = fetchImpl || fetch;
  try {
    var res = await fetcher(LEADERBOARD_URL, {
      headers: {
        "user-agent": "BelushiLive/1.0",
        "accept": "text/html"
      },
      signal: AbortSignal.timeout(8000)
    });
    if (!res || !res.ok) return [];
    var html = await res.text();
    return parseLeaderboard(html);
  } catch (e) {
    return [];
  }
}

export async function leaderboardResponse(url, ctx, fetchImpl) {
  var origin = url && url.origin ? url.origin : "https://belushi.live";
  var freshKey = new Request(origin + "/api/leaderboard", { method: "GET" });
  var lastKey = new Request(origin + "/api/leaderboard-last", { method: "GET" });
  var hit = await cacheMatch(freshKey);
  if (hit) return withClientCache(hit);

  var items = [];
  try {
    items = await fetchLeaderboard(fetchImpl);
  } catch (e) {
    items = [];
  }

  if (items.length) {
    var fresh = payload(items, false);
    await storePair(ctx, freshKey, lastKey, fresh);
    return jsonResponse(fresh, 60);
  }

  var saved = await cacheMatch(lastKey);
  if (saved) {
    try {
      var body = await saved.json();
      if (body && Array.isArray(body.items) && body.items.length) {
        return jsonResponse(payload(body.items, true, body.updated), 30);
      }
    } catch (e) {}
  }

  return jsonResponse(payload([], true), 0, 503);
}

export async function refreshLeaderboard() {
  var items = await fetchLeaderboard();
  if (!items.length) return;
  var origin = "https://belushi.live";
  var freshKey = new Request(origin + "/api/leaderboard", { method: "GET" });
  var lastKey = new Request(origin + "/api/leaderboard-last", { method: "GET" });
  await storePair(null, freshKey, lastKey, payload(items, false));
}

function payload(items, stale, updated) {
  return {
    source: LEADERBOARD_URL,
    updated: updated || new Date().toISOString(),
    stale: !!stale,
    items: items
  };
}

async function storePair(ctx, freshKey, lastKey, body) {
  var store = cacheStore();
  if (!store) return;
  var text = JSON.stringify(body);
  var job = Promise.all([
    store.put(freshKey, jsonResponse(body, FRESH_TTL)),
    store.put(lastKey, new Response(text, {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "public, max-age=" + LAST_TTL
      }
    }))
  ]).catch(function () {});
  if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(job);
  else await job;
}

function jsonResponse(body, clientTtl, status) {
  var headers = {
    "content-type": "application/json; charset=utf-8",
    "cache-control": clientTtl ? "public, max-age=" + clientTtl : "no-store",
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, POST, OPTIONS"
  };
  return new Response(JSON.stringify(body), { status: status || 200, headers: headers });
}

function withClientCache(hit) {
  var headers = new Headers(hit.headers);
  headers.set("cache-control", "public, max-age=60");
  headers.set("access-control-allow-origin", "*");
  headers.set("access-control-allow-methods", "GET, POST, OPTIONS");
  return new Response(hit.body, { status: hit.status, headers: headers });
}

function itemFromEntry(entry) {
  var html = String(entry || "");
  var rankMatch = /video-item--overlay-rank>(\d+)</.exec(html);
  var hrefMatch = /class=video-item--a href="([^"]+)"/.exec(html);
  var titleMatch = /class=video-item--title>([\s\S]*?)<\/h3>/.exec(html);
  var channelMatch = /video-item--by-a[^>]*>\s*<div class=ellipsis-1>([\s\S]*?)<\/div>/.exec(html);
  var timeMatch = /video-item--time"[^>]*>([\s\S]*?)<\/time>/.exec(html);
  var durationMatch = /video-item--duration" data-value="([^"]+)"/.exec(html);
  var thumbMatch = /class="video-item--img"\s+src="([^"]+)"/.exec(html);
  var rank = rankMatch ? Number(rankMatch[1]) : 0;
  var url = canonicalVideoUrl(hrefMatch && hrefMatch[1]);
  var title = decodeHtml(stripTags(titleMatch && titleMatch[1]));
  var channel = decodeHtml(stripTags(stripSvg(channelMatch && channelMatch[1])));
  if (!rank || rank > 100 || !url || !title) return null;
  return {
    rank: rank,
    title: title,
    channel: channel,
    url: url,
    thumbnail: httpsThumb(thumbMatch && thumbMatch[1]),
    when: decodeHtml(stripTags(timeMatch && timeMatch[1])),
    duration: String((durationMatch && durationMatch[1]) || "").trim()
  };
}

function reliable(items) {
  if (!items.length || items.length < MIN_ITEMS) return false;
  if (items[0].rank !== 1) return false;
  var ranks = {};
  for (var i = 0; i < items.length; i++) {
    if (ranks[items[i].rank]) return false;
    ranks[items[i].rank] = true;
  }
  return true;
}

function canonicalVideoUrl(value) {
  var raw = String(value || "").trim();
  if (!raw) return "";
  if (raw.indexOf("//") === 0) raw = "https:" + raw;
  if (raw.charAt(0) === "/") raw = "https://rumble.com" + raw;
  var video = /^https:\/\/(?:www\.)?rumble\.com(\/v[a-z0-9]+-[^?#]*\.html)/i.exec(raw);
  if (video) return "https://rumble.com" + video[1];
  var shorts = /^https:\/\/(?:www\.)?rumble\.com(\/shorts\/v[a-z0-9]+)/i.exec(raw);
  return shorts ? "https://rumble.com" + shorts[1] : "";
}

function httpsThumb(value) {
  var raw = String(value || "").trim();
  if (!/^https:\/\//i.test(raw)) return "";
  if (!/^https:\/\/(?:hugh\.cdn\.rumble\.cloud|[\w.-]*rumble\.com)\//i.test(raw)) return "";
  return raw;
}

function isChallenge(html) {
  if (/video-listing-entry|video-item--overlay-rank/i.test(html)) return false;
  return /Just a moment|cf-browser-verification|Attention Required|cf-turnstile/i.test(html);
}

function stripSvg(value) {
  return String(value || "").replace(/<svg[\s\S]*?<\/svg>/gi, " ");
}

function stripTags(value) {
  return String(value || "").replace(/<[^>]+>/g, " ");
}

function decodeHtml(value) {
  return String(value || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, function (_, n) {
      var code = parseInt(n, 10);
      return code ? String.fromCharCode(code) : _;
    })
    .replace(/\s+/g, " ")
    .trim();
}

function cacheStore() {
  try {
    if (typeof caches === "undefined" || !caches || !caches.default) return null;
    return caches.default;
  } catch (e) {
    return null;
  }
}

async function cacheMatch(request) {
  var store = cacheStore();
  if (!store) return null;
  try {
    return await store.match(request);
  } catch (e) {
    return null;
  }
}
