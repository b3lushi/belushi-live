var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// data/featured.json
var featured_default = {
  url: "",
  label: "",
  until: ""
};

// data/live.json
var live_default = {
  isLive: false,
  forceOff: false,
  show: "",
  rumbleUrl: ""
};

// data/schedule.json
var schedule_default = {
  timezone: "America/New_York",
  slots: [
    {
      day: "tuesday",
      start: "18:00",
      end: "20:00",
      show: "Fireside Lounge",
      rumbleUrl: "https://rumble.com/c/Belushi"
    },
    {
      day: "thursday",
      start: "20:00",
      end: "23:00",
      show: "Off the Rails",
      rumbleUrl: "https://rumble.com/c/Belushi"
    },
    {
      day: "friday",
      start: "19:00",
      end: "23:00",
      show: "Open Lines",
      rumbleUrl: "https://rumble.com/c/Belushi"
    },
    {
      day: "saturday",
      start: "17:00",
      end: "19:30",
      show: "Saturday Grab Bag",
      rumbleUrl: "https://rumble.com/c/Belushi"
    }
  ]
};

// data/catalog.json
var catalog_default = {
  shows: [
    {
      id: "fireside-lounge",
      name: "Fireside Lounge",
      thumbnail: "https://hugh.cdn.rumble.cloud/video/fwe2/56/s8/1/Y/z/s/o/YzsoB.qR4e-small-FIRESIDE-LOUNGE-LIVE-Panel-..jpg",
      episodes: [
        {
          title: "FIRESIDE LOUNGE LIVE! Panel Show: Dave, Delta & Belushi | 6PM EDT",
          url: "https://rumble.com/v7jxbaq-fireside-lounge-live-panel-show-dave-delta-and-belushi-6pm-edt.html",
          thumbnail: "https://hugh.cdn.rumble.cloud/video/fwe2/56/s8/1/Y/z/s/o/YzsoB.qR4e-small-FIRESIDE-LOUNGE-LIVE-Panel-..jpg",
          meta: "Rumble",
          latest: true,
          seq: 50
        },
        {
          title: "FIRESIDE LOUNGE LIVE! Panel Show: Dave, Delta & Belushi | 6PM EDT",
          url: "https://rumble.com/v7jlgik-fireside-lounge-live-panel-show-dave-delta-and-belushi-6pm-edt.html",
          thumbnail: "https://hugh.cdn.rumble.cloud/video/fwe2/bb/s8/1/C/x/l/m/CxlmB.qR4e-small-FIRESIDE-LOUNGE-LIVE-Panel-..jpg",
          meta: "Dec 8, 2026 \xB7 1:54:22 \xB7 Rumble",
          seq: 30
        },
        {
          title: "FIRESIDE LOUNGE LIVE! Panel Show: Dave, Delta & Belushi | 6PM EDT",
          url: "https://rumble.com/v7i5n0g-fireside-lounge-live-panel-show-dave-delta-and-belushi-6pm-edt.html",
          thumbnail: "https://hugh.cdn.rumble.cloud/video/fww1/10/s8/1/a/h/9/c/ah9cB.qR4e-small-FIRESIDE-LOUNGE-LIVE-Panel-..jpg",
          meta: "Nov 10, 2026 \xB7 2:05:39 \xB7 Rumble",
          seq: 14
        },
        {
          title: "FIRESIDE LOUNGE LIVE! Panel Show: Dave, Delta & Belushi | 6pm EDT",
          url: "https://rumble.com/v7gt3v8-fireside-lounge-live-panel-show-dave-delta-and-belushi-6pm-edt.html",
          thumbnail: "https://hugh.cdn.rumble.cloud/video/fwe2/8b/s8/1/u/t/u/6/utu6A.qR4e-small-FIRESIDE-LOUNGE-LIVE-Panel-..jpg",
          meta: "Oct 13, 2026 \xB7 2:18:57 \xB7 Rumble",
          seq: 12
        }
      ]
    },
    {
      id: "off-the-rails",
      name: "Off the Rails",
      thumbnail: "https://hugh.cdn.rumble.cloud/video/fww1/e4/s8/1/k/y/F/k/kyFkB.qR4e-small-OFF-THE-RAILS-LIVE-PANEL-SH..jpg",
      episodes: [
        {
          title: "OFF THE RAILS LIVE! PANEL SHOW: TN, Duppy & Belushi | 8PM EDT",
          url: "https://rumble.com/v7jbz7u-off-the-rails-live-panel-show-tn-duppy-and-belushi-8pm-edt.html",
          thumbnail: "https://hugh.cdn.rumble.cloud/video/fww1/e4/s8/1/k/y/F/k/kyFkB.qR4e-small-OFF-THE-RAILS-LIVE-PANEL-SH..jpg",
          meta: "Dec 3 \xB7 2:34:47 \xB7 Rumble",
          latest: true,
          seq: 20
        },
        {
          title: "OFF THE RAILS LIVE! PANEL SHOW: TN, Duppy & Belushi | 8PM EDT",
          url: "https://rumble.com/v7ilakw-off-the-rails-live-panel-show-tn-duppy-and-belushi-8pm-edt.html",
          thumbnail: "https://hugh.cdn.rumble.cloud/video/fwe2/2d/s8/1/q/B/V/f/qBVfB.qR4e.1-small-OFF-THE-RAILS-LIVE-PANEL-SH..jpg",
          meta: "Nov 19 \xB7 2:53:42 \xB7 Rumble",
          seq: 16
        }
      ]
    },
    {
      id: "open-lines",
      name: "Open Lines",
      thumbnail: "https://hugh.cdn.rumble.cloud/video/fww1/45/s8/1/c/A/m/n/cAmnB.qR4e-small-OPEN-LINES-LIVE-CALL-IN-SHO..jpg",
      episodes: [
        {
          title: "OPEN LINES LIVE! CALL-IN SHOW: w/ Dave, Rambo, Spaceshot & Belushi | 7PM EDT",
          url: "https://rumble.com/v7jr62q-open-lines-live-call-in-show-w-dave-rambo-spaceshot-and-belushi-7pm-edt.html?e9s=src_v1_ucp_a",
          thumbnail: "https://hugh.cdn.rumble.cloud/video/fww1/45/s8/1/c/A/m/n/cAmnB.qR4e-small-OPEN-LINES-LIVE-CALL-IN-SHO..jpg",
          meta: "3:43:16 \xB7 Rumble",
          latest: true,
          seq: 35
        }
      ]
    },
    {
      id: "saturday-grab-bag",
      name: "Saturday Grab Bag",
      thumbnail: "https://hugh.cdn.rumble.cloud/video/fwe2/56/s8/1/q/X/I/n/qXInB.qR4e-small-SATURDAY-GRAB-BAG-LIVE-5PM-..jpg",
      episodes: [
        {
          title: "SATURDAY GRAB BAG LIVE! 5PM EST",
          url: "https://rumble.com/v7jt4r4-saturday-grab-bag-live-5pm-est.html",
          thumbnail: "https://hugh.cdn.rumble.cloud/video/fwe2/56/s8/1/q/X/I/n/qXInB.qR4e-small-SATURDAY-GRAB-BAG-LIVE-5PM-..jpg",
          meta: "Dec 12, 2026 \xB7 2:02:45 \xB7 Rumble",
          latest: true,
          seq: 40
        },
        {
          title: "SATURDAY GRAB BAG LIVE! 5PM EST",
          url: "https://rumble.com/v7hc7h6-saturday-grab-bag-live-5pm-est.html",
          thumbnail: "https://hugh.cdn.rumble.cloud/video/fww1/d7/s8/1/A/3/T/9/A3T9A.qR4e-small-SATURDAY-GRAB-BAG-LIVE-5PM-..jpg",
          meta: "Oct 24 \xB7 2:12:37 \xB7 Rumble",
          seq: 13
        }
      ]
    }
  ]
};

// worker/quotes.js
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
var FEATURED_CACHE = "https://belushi.live/api/featured";
var quotes_default = {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(refreshFeatured(env));
  },
  async fetch(request, env, ctx) {
    var url = new URL(request.url);
    if (url.pathname === "/api/featured" && request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors() });
    }
    if (url.pathname === "/api/featured" && request.method === "GET") {
      return featuredResponse(request, env, ctx);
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
    var endpoint = "https://query1.finance.yahoo.com/v8/finance/chart/" + encodeURIComponent(symbol) + "?interval=1d&range=1d";
    var res = await fetch(endpoint, {
      headers: { "user-agent": "BelushiLive/1.0" }
    });
    if (!res.ok) return null;
    var data = await res.json();
    var meta = data && data.chart && data.chart.result && data.chart.result[0] && data.chart.result[0].meta;
    if (!meta || typeof meta.regularMarketPrice !== "number") return null;
    var change = typeof meta.regularMarketChangePercent === "number" ? meta.regularMarketChangePercent : null;
    return { symbol: label, price: meta.regularMarketPrice, change };
  } catch (e) {
    return null;
  }
}
__name(loadQuote, "loadQuote");
function cors() {
  return {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, POST, OPTIONS"
  };
}
__name(cors, "cors");
async function handleOrder(request, env) {
  var data = await readJson(request);
  if (!data) return json({ ok: false, error: "Send the order as JSON." }, 400);
  if (filled(data.company)) return json({ ok: true });
  var name = clean(data.name, 120);
  var email = clean(data.email, 160);
  var size = clean(data.size, 8);
  var quantity = Number(data.quantity);
  var country = clean(data.country, 80);
  var notes = clean(data.notes, 1e3);
  if (!name || !isEmail(email) || SIZES.indexOf(size) === -1 || !Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
    return json({ ok: false, error: "Check your name, email, size, and quantity." }, 400);
  }
  await save(env, "order", {
    name,
    email,
    size,
    quantity,
    country,
    notes,
    at: (/* @__PURE__ */ new Date()).toISOString()
  });
  return json({ ok: true });
}
__name(handleOrder, "handleOrder");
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
  var topics = clean(data.topics, 1e3);
  if (!name || !isEmail(email) || !timezone || !choice1 || !choice2 || !choice3) {
    return json({ ok: false, error: "Check your name, checkout email, time zone, and three preferred times." }, 400);
  }
  await save(env, "booking", {
    name,
    email,
    timezone,
    choice1,
    choice2,
    choice3,
    topics,
    at: (/* @__PURE__ */ new Date()).toISOString()
  });
  return json({ ok: true });
}
__name(handleBooking, "handleBooking");
async function handleWaitlist(request, env) {
  var data = await readJson(request);
  if (!data) return json({ ok: false, error: "Send the request as JSON." }, 400);
  if (filled(data.company)) return json({ ok: true });
  var email = clean(data.email, 160);
  if (!isEmail(email)) return json({ ok: false, error: "Enter a valid email." }, 400);
  await save(env, "waitlist", { email, at: (/* @__PURE__ */ new Date()).toISOString() });
  return json({ ok: true });
}
__name(handleWaitlist, "handleWaitlist");
async function save(env, kind, record) {
  if (env.SHOP_KV && typeof env.SHOP_KV.put === "function") {
    var id = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
    await env.SHOP_KV.put(kind + ":" + id, JSON.stringify(record));
    return;
  }
  console.log(JSON.stringify({ kind, record, note: "SHOP_KV binding missing" }));
}
__name(save, "save");
async function readJson(request) {
  try {
    return await request.json();
  } catch (e) {
    return null;
  }
}
__name(readJson, "readJson");
function clean(value, max) {
  return String(value || "").trim().slice(0, max);
}
__name(clean, "clean");
function filled(value) {
  return String(value || "").trim() !== "";
}
__name(filled, "filled");
function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
__name(isEmail, "isEmail");
function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: Object.assign(cors(), { "content-type": "application/json; charset=utf-8" })
  });
}
__name(json, "json");
async function featuredResponse(request, env, ctx) {
  var cacheKey = new Request(FEATURED_CACHE);
  var hit = await caches.default.match(cacheKey);
  if (hit) {
    var headers = new Headers(hit.headers);
    Object.keys(cors()).forEach(function(name) {
      headers.set(name, cors()[name]);
    });
    return new Response(hit.body, { status: hit.status, headers });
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
__name(featuredResponse, "featuredResponse");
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
__name(refreshFeatured, "refreshFeatured");
async function buildFeatured(env, request) {
  var featured = await readAsset(env, request, "/data/featured.json") || featured_default;
  var live = await readAsset(env, request, "/data/live.json") || live_default;
  var schedule = await readAsset(env, request, "/data/schedule.json") || schedule_default;
  var catalog = await readAsset(env, request, "/data/catalog.json") || catalog_default;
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
  var now = /* @__PURE__ */ new Date();
  var windows = slotWindows(schedule, now);
  if (!forceOff) {
    var onAir = windows.filter(function(item) {
      return item.start <= now && now < item.end;
    })[0];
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
  var next = windows.filter(function(item) {
    return item.start > now;
  })[0];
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
    title: "Belushi on Rumble",
    url: "https://rumble.com/c/Belushi",
    thumbnail: "",
    show: "",
    startsAt: null,
    source: "catalog",
    rumble: rumble.status
  };
}
__name(buildFeatured, "buildFeatured");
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
    title: known && known.episode.title || showName || "Live now",
    url,
    thumbnail: known && (known.episode.thumbnail || known.thumb) || "",
    show: showName || "",
    startsAt: null,
    source
  };
}
__name(liveItem, "liveItem");
async function scheduleItem(window, catalog, status, label) {
  var known = newestForShow(catalog, window.show);
  var url = known && known.episode.url || window.rumbleUrl;
  var fallbackThumb = known && (known.episode.thumbnail || known.thumb) || "";
  var fallbackTitle = known && known.episode.title || window.show;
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
    status,
    label,
    title: window.show,
    url,
    thumbnail: fallbackThumb,
    show: window.show,
    startsAt: null,
    source: "schedule"
  };
}
__name(scheduleItem, "scheduleItem");
async function videoItem(url, label, status, source, fallbackTitle) {
  var embed = await oembed(url);
  var title = embed && embed.title || fallbackTitle || "";
  if (!title) return null;
  return {
    status,
    label,
    title,
    url: String(url).trim(),
    thumbnail: embed && embed.thumbnail_url || "",
    show: "",
    startsAt: null,
    source
  };
}
__name(videoItem, "videoItem");
async function oembed(videoUrl) {
  try {
    var endpoint = "https://rumble.com/api/Media/oembed.json?url=" + encodeURIComponent(String(videoUrl).split("?")[0]);
    var res = await fetch(endpoint, {
      headers: { "user-agent": "BelushiLive/1.0", "accept": "application/json" },
      signal: AbortSignal.timeout(8e3)
    });
    if (!res.ok) return null;
    var data = await res.json();
    if (!data || !data.title) return null;
    return data;
  } catch (e) {
    return null;
  }
}
__name(oembed, "oembed");
async function scrapeRumble() {
  var pages = [
    "https://rumble.com/c/Belushi/livestreams",
    "https://rumble.com/c/Belushi",
    "https://rumble.com/c/Belushi/videos"
  ];
  var results = await Promise.all(pages.map(function(page) {
    return fetch(page, {
      headers: {
        "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
        "accept": "text/html"
      },
      signal: AbortSignal.timeout(4e3)
    }).then(async function(res) {
      if (!res.ok) return { blocked: true, parsed: null };
      var html = await res.text();
      if (html.indexOf("Just a moment") !== -1 || html.indexOf("cf-browser-verification") !== -1) {
        return { blocked: true, parsed: null };
      }
      return { blocked: false, parsed: parseRumble(html) };
    }).catch(function() {
      return { blocked: true, parsed: null };
    });
  }));
  var blocked = results.filter(function(item) {
    return item.blocked;
  }).length;
  for (var i = 0; i < results.length; i++) {
    var parsed = results[i].parsed;
    if (parsed && (parsed.live || parsed.upcoming)) return Object.assign(parsed, { status: "ok" });
  }
  return { live: null, upcoming: null, status: blocked ? "blocked" : "empty" };
}
__name(scrapeRumble, "scrapeRumble");
function parseRumble(html) {
  var liveUrl = matchNear(html, /LIVE/i, /https:\/\/rumble\.com\/v[0-9a-z]+[^"'<\s]*/i);
  var upcomingUrl = matchNear(html, /Upcoming|Scheduled/i, /https:\/\/rumble\.com\/v[0-9a-z]+[^"'<\s]*/i);
  var starts = html.match(/datetime="([^"]+)"/i);
  return {
    live: liveUrl ? { url: cleanVideoUrl(liveUrl), title: "" } : null,
    upcoming: upcomingUrl ? { url: cleanVideoUrl(upcomingUrl), title: "", startsAt: starts ? starts[1] : null } : null
  };
}
__name(parseRumble, "parseRumble");
function matchNear(html, marker, urlPattern) {
  var at = html.search(marker);
  if (at < 0) return "";
  var slice = html.slice(Math.max(0, at - 800), at + 800);
  var found = slice.match(urlPattern);
  return found ? found[0] : "";
}
__name(matchNear, "matchNear");
function cleanVideoUrl(url) {
  return String(url || "").replace(/&amp;/g, "&").split("?")[0];
}
__name(cleanVideoUrl, "cleanVideoUrl");
function isRumbleVideo(url) {
  return /^https:\/\/rumble\.com\/v[0-9a-z]+/i.test(String(url || "").trim());
}
__name(isRumbleVideo, "isRumbleVideo");
function expired(until) {
  if (!until) return false;
  var time = Date.parse(until);
  if (isNaN(time)) return false;
  return Date.now() > time;
}
__name(expired, "expired");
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
__name(readAsset, "readAsset");
function episodesOf(catalog) {
  var list = [];
  if (!catalog || !Array.isArray(catalog.shows)) return list;
  catalog.shows.forEach(function(show) {
    (show.episodes || []).forEach(function(episode) {
      list.push({ show: show.name, episode, thumb: episode.thumbnail || show.thumbnail || "" });
    });
  });
  return list;
}
__name(episodesOf, "episodesOf");
function newestEpisode(catalog) {
  return episodesOf(catalog).sort(function(a, b) {
    return (b.episode.seq || 0) - (a.episode.seq || 0);
  })[0] || null;
}
__name(newestEpisode, "newestEpisode");
function newestForShow(catalog, name) {
  return episodesOf(catalog).filter(function(item) {
    return item.show === name;
  }).sort(function(a, b) {
    return (b.episode.seq || 0) - (a.episode.seq || 0);
  })[0] || null;
}
__name(newestForShow, "newestForShow");
function slotWindows(schedule, now) {
  var tz = schedule && schedule.timezone || "America/New_York";
  var slots = schedule && schedule.slots || [];
  var today = wallParts(now, tz);
  var windows = [];
  slots.forEach(function(slot) {
    if (!slot || !slot.show || !slot.day || !slot.start || !slot.end) return;
    var startMin = clockMinutes(slot.start);
    var endMin = clockMinutes(slot.end);
    if (startMin == null || endMin == null) return;
    for (var i = 0; i < 8; i++) {
      var date = addDays(+today.year, +today.month, +today.day, i);
      if (weekdayName(date.y, date.mo, date.d, tz) !== String(slot.day).toLowerCase()) continue;
      var start = zonedToUtc(date.y, date.mo, date.d, Math.floor(startMin / 60), startMin % 60, tz);
      var end = zonedToUtc(date.y, date.mo, date.d, Math.floor(endMin / 60), endMin % 60, tz);
      if (end <= start) end = new Date(end.getTime() + 864e5);
      windows.push({
        show: slot.show,
        rumbleUrl: slot.rumbleUrl || "https://rumble.com/c/Belushi",
        start,
        end
      });
    }
  });
  windows.sort(function(a, b) {
    return a.start - b.start;
  });
  return windows;
}
__name(slotWindows, "slotWindows");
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
  }).formatToParts(date).forEach(function(part) {
    parts[part.type] = part.value;
  });
  if (parts.hour === "24") parts.hour = "00";
  return parts;
}
__name(wallParts, "wallParts");
function tzOffsetMs(date, tz) {
  var parts = wallParts(date, tz);
  var asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return asUtc - date.getTime();
}
__name(tzOffsetMs, "tzOffsetMs");
function zonedToUtc(y, mo, d, h, mi, tz) {
  var guess = new Date(Date.UTC(y, mo - 1, d, h, mi, 0));
  var utc = new Date(guess.getTime() - tzOffsetMs(guess, tz));
  return new Date(guess.getTime() - tzOffsetMs(utc, tz));
}
__name(zonedToUtc, "zonedToUtc");
function addDays(y, mo, d, n) {
  var dt = new Date(Date.UTC(y, mo - 1, d + n));
  return { y: dt.getUTCFullYear(), mo: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}
__name(addDays, "addDays");
function weekdayName(y, mo, d, tz) {
  return wallParts(zonedToUtc(y, mo, d, 12, 0, tz), tz).weekday.toLowerCase();
}
__name(weekdayName, "weekdayName");
function clockMinutes(value) {
  var bits = String(value || "").split(":");
  if (bits.length < 2) return null;
  var h = parseInt(bits[0], 10);
  var m = parseInt(bits[1], 10);
  if (isNaN(h) || isNaN(m)) return null;
  return h * 60 + m;
}
__name(clockMinutes, "clockMinutes");

// ../home/ubuntu/.npm/_npx/c943b712072b77c4/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// ../home/ubuntu/.npm/_npx/c943b712072b77c4/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-16Tjyz/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = quotes_default;

// ../home/ubuntu/.npm/_npx/c943b712072b77c4/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-16Tjyz/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=quotes.js.map
