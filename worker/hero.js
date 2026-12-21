import catalogData from "../data/catalog.json";

var CHANNEL_PAGES = [
  "https://rumble.com/c/Belushi/livestreams",
  "https://rumble.com/c/Belushi",
  "https://rumble.com/c/Belushi/videos"
];

var EMBED_HEADERS = {
  "user-agent": "BelushiLive/1.0",
  "accept": "application/json"
};

var HERO_COUNT = 4;
var SEED_LIMIT = 5;

var HERO_CACHE = "https://belushi.live/api/hero-shows";
var HERO_TTL = 480;

var SHOW_NAMES = [
  ["Fireside Lounge", /fireside\s+lounge/i],
  ["Off the Rails", /off\s+the\s+rails/i],
  ["Open Lines", /open\s+lines/i],
  ["Saturday Grab Bag", /grab\s+bag/i]
];

export function showName(title) {
  var text = String(title || "");
  for (var i = 0; i < SHOW_NAMES.length; i++) {
    if (SHOW_NAMES[i][1].test(text)) return SHOW_NAMES[i][0];
  }
  return "";
}

export function parseRumbleListing(html, now) {
  var text = String(html || "");
  if (!text) return [];
  var videos = [];
  var pattern = /<script type="application\/json">\s*([\s\S]*?)\s*<\/script>/gi;
  var match;
  while ((match = pattern.exec(text))) {
    var data = safeJson(match[1]);
    var items = data && Array.isArray(data.items) ? data.items : [];
    items.forEach(function (item) {
      var video = videoFromItem(item, videos.length, now);
      if (video) videos.push(video);
    });
  }
  videosFromCards(text).forEach(function (video) {
    videos.push(video);
  });
  return videos;
}

export function selectHeroShows(videos, now) {
  var list = dedupe(Array.isArray(videos) ? videos : []);
  var nowMs = now instanceof Date ? now.getTime() : Date.now();
  var live = list.filter(function (video) { return video.status === "live"; })
    .sort(function (a, b) { return a.order - b.order; })[0] || null;
  var upcoming = nextUpcoming(list.filter(function (video) { return video.status === "upcoming"; }), nowMs);
  var past = list.filter(function (video) { return video.status === "past"; });
  var lead = live || upcoming;
  if (!lead) return past.slice().sort(newestFirst).slice(0, HERO_COUNT).map(toPublic);
  var before = past.filter(function (video) {
    if (video.url === lead.url) return false;
    if (lead.sortTime == null || video.sortTime == null) return true;
    return video.sortTime < lead.sortTime;
  }).sort(newestFirst);
  return [lead].concat(before.slice(0, HERO_COUNT - 1)).map(toPublic);
}

export async function fetchHeroShows(fetchImpl, now, seeds) {
  var fetcher = fetchImpl || fetch;
  var when = now || new Date();
  var videos = await videosFromChannel(fetcher, when);
  if (!videos.length) {
    videos = await videosFromEmbeds(fetcher, seeds == null ? catalogSeeds() : seeds);
  }
  return selectHeroShows(videos, when);
}

async function videosFromChannel(fetcher, now) {
  var pages = await Promise.all(CHANNEL_PAGES.map(function (page) {
    return fetcher(page, {
      headers: {
        "user-agent": "BelushiLive/1.0",
        "accept": "text/html"
      },
      signal: AbortSignal.timeout(8000)
    }).then(async function (res) {
      if (!res || !res.ok) return "";
      var html = await res.text();
      if (isChallenge(html)) return "";
      return html;
    }).catch(function () {
      return "";
    });
  }));
  var videos = [];
  pages.forEach(function (html) {
    parseRumbleListing(html, now).forEach(function (video) { videos.push(video); });
  });
  return videos;
}

async function videosFromEmbeds(fetcher, seeds) {
  var rows = await Promise.all((seeds || []).map(function (seed, index) {
    return loadEmbed(fetcher, seed, index).catch(function () { return null; });
  }));
  return rows.filter(Boolean);
}

async function loadEmbed(fetcher, seed, index) {
  var pageUrl = canonicalVideoUrl(seed && seed.url);
  if (!pageUrl) return null;
  var listed = await getJson(fetcher, "https://rumble.com/api/Media/oembed.json?url=" + encodeURIComponent(pageUrl));
  if (!listed || !listed.title) return null;
  var embedId = embedIdFrom(listed.html || "");
  var detail = embedId
    ? await getJson(fetcher, "https://rumble.com/embedJS/u3/?request=video&ver=2&v=" + encodeURIComponent(embedId))
    : null;
  var title = decodeHtml((detail && detail.title) || listed.title);
  var thumbnail = httpsResource((detail && detail.i) || listed.thumbnail_url || "");
  var url = canonicalVideoUrl(detail && detail.l ? "https://rumble.com" + detail.l : pageUrl);
  if (!title || !url || !thumbnail) return null;
  var status = detail ? statusFromEmbed(detail) : (Number(listed.duration) > 0 ? "past" : "upcoming");
  var times = detail ? embedTiming(detail, status) : { startsAt: null, sortTime: null };
  return {
    title: title,
    url: url,
    thumbnail: thumbnail,
    status: status,
    startsAt: times.startsAt,
    sortTime: times.sortTime,
    show: showName(title),
    order: index
  };
}

function catalogSeeds() {
  var list = [];
  var shows = catalogData && catalogData.shows || [];
  shows.forEach(function (show) {
    (show.episodes || []).forEach(function (episode) {
      var url = canonicalVideoUrl(episode && episode.url);
      if (url) list.push({ url: url, seq: episode.seq || 0 });
    });
  });
  var seen = {};
  return list.filter(function (item) {
    if (seen[item.url]) return false;
    seen[item.url] = true;
    return true;
  }).sort(function (a, b) { return b.seq - a.seq; }).slice(0, SEED_LIMIT);
}

function statusFromEmbed(data) {
  var live = Number(data.live);
  var placeholder = truthy(data.live_placeholder);
  var duration = Number(data.duration);
  if (!isFinite(duration)) duration = 0;
  if (live === 2) return "live";
  if (live === 1 && (placeholder || duration === 0)) return "upcoming";
  if (duration === 0 && placeholder) return "upcoming";
  return "past";
}

function embedTiming(data, status) {
  var published = millis(data.pubDate);
  var scheduled = millis(data.live_datetime);
  if (status === "upcoming") return { startsAt: scheduled, sortTime: scheduled };
  if (status === "live") {
    var liveAt = scheduled || published;
    return { startsAt: liveAt, sortTime: liveAt == null ? Date.now() : liveAt };
  }
  return { startsAt: published, sortTime: published };
}

function embedIdFrom(html) {
  var found = String(html || "").match(/embed\/(v[0-9a-z]+)/i);
  return found ? found[1] : "";
}

async function getJson(fetcher, url) {
  var res = await fetcher(url, {
    headers: EMBED_HEADERS,
    signal: AbortSignal.timeout(8000)
  });
  if (!res || !res.ok) return null;
  var text = await res.text();
  if (!text || text.trim() === "false") return null;
  try {
    return JSON.parse(text);
  } catch (e) {
    return null;
  }
}

export async function heroShowsResponse(ctx, fetchImpl, now) {
  var cacheKey = new Request(HERO_CACHE);
  var hit = await cacheMatch(cacheKey);
  if (hit) return withCors(hit);
  var shows = [];
  try {
    shows = await fetchHeroShows(fetchImpl, now);
  } catch (e) {
    shows = [];
  }
  var response = jsonResponse(shows);
  var store = cacheStore();
  if (store && ctx && ctx.waitUntil) ctx.waitUntil(store.put(cacheKey, response.clone()));
  else if (store) await store.put(cacheKey, response.clone());
  return response;
}

export async function refreshHeroShows() {
  try {
    var shows = await fetchHeroShows();
    var store = cacheStore();
    if (!store) return;
    await store.put(new Request(HERO_CACHE), jsonResponse(shows));
  } catch (e) {}
}

function jsonResponse(shows) {
  var ttl = shows.length ? HERO_TTL : 60;
  return new Response(JSON.stringify(shows), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=" + ttl,
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET, POST, OPTIONS"
    }
  });
}

function videoFromItem(item, order, now) {
  if (!item || typeof item !== "object") return null;
  if (item.object_type && item.object_type !== "video") return null;
  if (item.is_short === true) return null;
  var title = decodeHtml(item.title || "");
  var url = canonicalVideoUrl(item.url || item.relative_url || "");
  var thumbnail = httpsResource(item.thumb || item.thumbnail || "");
  if (!title || !url || !thumbnail) return null;
  var status = statusOf(item, now);
  var times = timing(item, status);
  return {
    title: title,
    url: url,
    thumbnail: thumbnail,
    status: status,
    startsAt: times.startsAt,
    sortTime: times.sortTime,
    show: showName(title),
    order: order
  };
}

function videosFromCards(html) {
  var parts = String(html || "").split(/class="videostream\b/);
  var videos = [];
  for (var i = 1; i < parts.length; i++) {
    var chunk = parts[i].slice(0, 8000);
    var titleMatch = chunk.match(/<h3[^>]*class="[^"]*thumbnail__title[^"]*"[^>]*>([\s\S]*?)<\/h3>/i);
    var urlMatch = chunk.match(/href="([^"]+)"/i);
    var imgMatch = chunk.match(/<img[^>]+src="([^"]+)"/i);
    var title = decodeHtml(titleMatch ? titleMatch[1] : "");
    var url = canonicalVideoUrl(urlMatch ? urlMatch[1] : "");
    var thumbnail = httpsResource(imgMatch ? imgMatch[1] : "");
    if (!title || !url || !thumbnail) continue;
    var status = "past";
    if (/videostream__status--live\b|thumbnail__thumb--live\b/.test(chunk)) status = "live";
    else if (/videostream__status--upcoming\b|thumbnail__thumb--upcoming\b/.test(chunk)) status = "upcoming";
    videos.push({
      title: title,
      url: url,
      thumbnail: thumbnail,
      status: status,
      startsAt: null,
      sortTime: null,
      show: showName(title),
      order: videos.length + 1000
    });
  }
  return videos;
}

function statusOf(item, now) {
  var live = truthy(item.live);
  var placeholder = truthy(item.live_placeholder);
  var duration = Number(item.duration);
  if (!isFinite(duration)) duration = 0;
  var streamed = millis(item.live_streamed_on);
  var scheduled = millis(item.live_datetime);
  var nowMs = now instanceof Date ? now.getTime() : Date.now();
  if (!live && streamed != null && streamed <= nowMs && duration > 0) return "past";
  if (live && !placeholder) return "live";
  if ((placeholder || live) && duration === 0) return "upcoming";
  if (scheduled != null && scheduled > nowMs && duration === 0) return "upcoming";
  return "past";
}

function timing(item, status) {
  var scheduled = millis(item.live_datetime);
  var streamed = millis(item.live_streamed_on);
  var uploaded = millis(item.upload_date);
  if (status === "upcoming") return { startsAt: scheduled, sortTime: scheduled };
  if (status === "live") {
    var liveAt = streamed || scheduled;
    return { startsAt: liveAt, sortTime: liveAt == null ? Date.now() : liveAt };
  }
  var pastAt = streamed || uploaded;
  return { startsAt: pastAt, sortTime: pastAt };
}

function nextUpcoming(list, nowMs) {
  var pool = list.filter(function (video) {
    return video.sortTime == null || video.sortTime >= nowMs - 60000;
  });
  if (!pool.length) pool = list.slice();
  pool.sort(function (a, b) {
    if (a.sortTime != null && b.sortTime != null) return a.sortTime - b.sortTime;
    if (a.sortTime != null) return -1;
    if (b.sortTime != null) return 1;
    return a.order - b.order;
  });
  return pool[0] || null;
}

function newestFirst(a, b) {
  if (a.sortTime != null && b.sortTime != null && a.sortTime !== b.sortTime) return b.sortTime - a.sortTime;
  if (a.sortTime != null && b.sortTime == null) return -1;
  if (b.sortTime != null && a.sortTime == null) return 1;
  return a.order - b.order;
}

function dedupe(videos) {
  var map = new Map();
  videos.forEach(function (video) {
    if (!video || !video.url) return;
    var prev = map.get(video.url);
    if (!prev) {
      map.set(video.url, video);
      return;
    }
    map.set(video.url, prefer(prev, video));
  });
  return Array.from(map.values());
}

function prefer(a, b) {
  var rank = { live: 3, upcoming: 2, past: 1 };
  if ((rank[b.status] || 0) !== (rank[a.status] || 0)) {
    return (rank[b.status] || 0) > (rank[a.status] || 0) ? b : a;
  }
  if (b.startsAt && !a.startsAt) return b;
  if (a.startsAt && !b.startsAt) return a;
  return a.order <= b.order ? a : b;
}

function toPublic(video) {
  return {
    title: video.title,
    url: video.url,
    thumbnail: video.thumbnail,
    status: video.status,
    startsAt: video.startsAt == null ? null : new Date(video.startsAt).toISOString(),
    show: video.show || ""
  };
}

function canonicalVideoUrl(value) {
  var url = unwrapUrl(value).split("#")[0].split("?")[0];
  if (!/^https:\/\/rumble\.com\/v[0-9a-z]/i.test(url)) return "";
  return url;
}

function httpsResource(value) {
  var url = unwrapUrl(value).split("#")[0];
  if (!/^https:\/\//i.test(url)) return "";
  return url;
}

function unwrapUrl(value) {
  var url = decodeHtml(String(value || "")).trim();
  var archived = url.match(/https?:\/\/web\.archive\.org\/web\/\d+[a-z_]*\/(https?:\/\/.+)/i);
  if (archived) url = archived[1];
  if (url.indexOf("//") === 0) url = "https:" + url;
  if (url.charAt(0) === "/") url = "https://rumble.com" + url;
  return url;
}

function decodeHtml(value) {
  return String(value || "")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "\"")
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, function (_, n) {
      var code = parseInt(n, 10);
      return code ? String.fromCharCode(code) : _;
    })
    .replace(/\s+/g, " ")
    .trim();
}

function millis(value) {
  if (!value) return null;
  var ms = Date.parse(value);
  return isNaN(ms) ? null : ms;
}

function truthy(value) {
  return value === true || value === 1 || value === "1" || value === "true";
}

function safeJson(text) {
  try {
    return JSON.parse(text);
  } catch (e) {
    return null;
  }
}

function isChallenge(html) {
  if (!html) return true;
  if (/rum-videos-grid|thumbnail__title|application\/json/i.test(html)) return false;
  return /Just a moment|cf-browser-verification|Attention Required|cf-turnstile/i.test(html);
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

function withCors(response) {
  var headers = new Headers(response.headers);
  headers.set("access-control-allow-origin", "*");
  headers.set("access-control-allow-methods", "GET, POST, OPTIONS");
  return new Response(response.body, { status: response.status, headers: headers });
}
