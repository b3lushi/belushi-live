import assert from "node:assert/strict";
import { register } from "node:module";

register("./json-import-hook.mjs", { parentURL: import.meta.url });

var hero = await import("./hero.js");
var worker = (await import("./quotes.js")).default;

var NOW = new Date("2026-12-15T18:00:00Z");

function item(fields) {
  return Object.assign({
    object_type: "video",
    title: "SATURDAY GRAB BAG LIVE! 5PM EST",
    url: "https://rumble.com/v7i0k2u-saturday-grab-bag-live-5pm-est.html",
    thumb: "https://hugh.cdn.rumble.cloud/video/fwe2/15/s8/1/M/o/d/c/ModcB.OvCc-small-SATURDAY-GRAB-BAG-LIVE-5PM-..jpg",
    duration: 7801,
    live: false,
    live_placeholder: false,
    live_datetime: null,
    live_streamed_on: "2026-11-07T22:02:00+00:00",
    upload_date: "2026-11-07T22:17:18+00:00",
    livestream_status: 0
  }, fields);
}

function grid(items) {
  return "<rum-videos-grid><script type=\"application/json\">" +
    JSON.stringify({ items: items }) +
    "</script></rum-videos-grid>";
}

function ctx() {
  return { waitUntil: function () {} };
}

var archived = grid([item({
  url: "https://web.archive.org/web/20261108191408/https://rumble.com/v7i0k2u-saturday-grab-bag-live-5pm-est.html?e9s=src_v1_ucp_f",
  thumb: "https://web.archive.org/web/20261108191408im_/https://hugh.cdn.rumble.cloud/video/fwe2/15/s8/1/M/o/d/c/ModcB.OvCc-small-SATURDAY-GRAB-BAG-LIVE-5PM-..jpg"
})]);
var parsedArchive = hero.parseRumbleListing(archived, NOW);
assert.equal(parsedArchive.length, 1);
assert.equal(parsedArchive[0].url, "https://rumble.com/v7i0k2u-saturday-grab-bag-live-5pm-est.html");
assert.equal(parsedArchive[0].thumbnail, "https://hugh.cdn.rumble.cloud/video/fwe2/15/s8/1/M/o/d/c/ModcB.OvCc-small-SATURDAY-GRAB-BAG-LIVE-5PM-..jpg");
assert.equal(parsedArchive[0].status, "past");
assert.equal(parsedArchive[0].show, "Saturday Grab Bag");
assert.equal(parsedArchive[0].startsAt, Date.parse("2026-11-07T22:02:00+00:00"));

var shows = hero.selectHeroShows(hero.parseRumbleListing(grid([
  item({
    title: "FIRESIDE LOUNGE LIVE! Panel Show: Dave, Delta &amp; Belushi | 6PM EDT",
    url: "https://rumble.com/v7jxbaq-fireside-lounge-live-panel-show-dave-delta-and-belushi-6pm-edt.html",
    thumb: "https://hugh.cdn.rumble.cloud/video/fwe2/56/s8/1/Y/z/s/o/YzsoB.qR4e-small-FIRESIDE-LOUNGE-LIVE-Panel-..jpg",
    duration: 0,
    live: 1,
    live_placeholder: true,
    live_datetime: "2026-12-16T23:00:00Z",
    live_streamed_on: null,
    upload_date: "2026-12-14T22:23:13+00:00"
  }),
  item({
    title: "SATURDAY GRAB BAG LIVE! 5PM EST",
    url: "https://rumble.com/v7jt4r4-saturday-grab-bag-live-5pm-est.html",
    live_streamed_on: "2026-12-12T22:04:00Z"
  }),
  item({
    title: "OPEN LINES LIVE! CALL-IN SHOW: w/ Dave, Rambo, Spaceshot & Belushi | 7PM EDT",
    url: "https://rumble.com/v7jr62q-open-lines-live-call-in-show-w-dave-rambo-spaceshot-and-belushi-7pm-edt.html",
    thumb: "https://hugh.cdn.rumble.cloud/video/fww1/45/s8/1/c/A/m/n/cAmnB.qR4e-small-OPEN-LINES-LIVE-CALL-IN-SHO..jpg",
    live_streamed_on: "2026-12-11T00:00:00Z"
  }),
  item({
    title: "OFF THE RAILS LIVE! PANEL SHOW: TN, Duppy & Belushi | 8PM EDT",
    url: "https://rumble.com/v7jbz7u-off-the-rails-live-panel-show-tn-duppy-and-belushi-8pm-edt.html",
    thumb: "https://hugh.cdn.rumble.cloud/video/fww1/e4/s8/1/k/y/F/k/kyFkB.qR4e-small-OFF-THE-RAILS-LIVE-PANEL-SH..jpg",
    live_streamed_on: "2026-12-04T01:00:00Z"
  }),
  item({
    title: "Sunday Rasta | 2-7PM EDT | Premium Commercial Free Radio",
    url: "https://rumble.com/v7hdooc-sunday-rasta-2-7pm-edt-premium-commercial-free-radio.html",
    thumb: "https://hugh.cdn.rumble.cloud/video/fwe2/15/s8/1/S/S/-/9/SS-9A.OvCc-small-Sunday-Rasta.jpg",
    duration: 18542,
    live_placeholder: true,
    live_streamed_on: "2026-10-25T18:10:08+00:00"
  }),
  item({
    title: "A short",
    url: "https://rumble.com/vshort-clip.html",
    is_short: true
  }),
  item({
    title: "Missing art",
    url: "https://rumble.com/vmissing-art.html",
    thumb: ""
  })
]), NOW), NOW);

assert.deepEqual(shows.map(function (show) { return show.status; }), ["upcoming", "past", "past", "past"]);
assert.equal(shows[0].title, "FIRESIDE LOUNGE LIVE! Panel Show: Dave, Delta & Belushi | 6PM EDT");
assert.equal(shows[0].show, "Fireside Lounge");
assert.equal(shows[0].startsAt, "2026-12-16T23:00:00.000Z");
assert.equal(shows[1].show, "Saturday Grab Bag");
assert.equal(shows[1].url, "https://rumble.com/v7jt4r4-saturday-grab-bag-live-5pm-est.html");
assert.equal(shows[2].show, "Open Lines");
assert.equal(shows[3].show, "Off the Rails");
assert.equal(shows.some(function (show) { return /short|Missing art|Sunday Rasta/.test(show.title); }), false);

var recent = hero.selectHeroShows(hero.parseRumbleListing(grid([
  item({ url: "https://rumble.com/v7jt4r4-saturday-grab-bag-live-5pm-est.html", live_streamed_on: "2026-12-12T22:04:00Z" }),
  item({
    title: "OPEN LINES LIVE! CALL-IN SHOW: w/ Dave, Rambo & Belushi | 7PM EDT",
    url: "https://rumble.com/v7jr62q-open-lines.html",
    thumb: "https://hugh.cdn.rumble.cloud/open.jpg",
    live_streamed_on: "2026-12-11T00:00:00Z"
  }),
  item({
    title: "OFF THE RAILS LIVE! PANEL SHOW: TN, Duppy & Belushi | 8PM EDT",
    url: "https://rumble.com/v7jbz7u-off-the-rails.html",
    thumb: "https://hugh.cdn.rumble.cloud/rails.jpg",
    live_streamed_on: "2026-12-04T01:00:00Z"
  }),
  item({
    title: "FIRESIDE LOUNGE LIVE! Panel Show: Dave, Delta & Belushi | 6pm EDT",
    url: "https://rumble.com/v7gt3v8-fireside.html",
    thumb: "https://hugh.cdn.rumble.cloud/fire.jpg",
    live_streamed_on: "2026-10-13T22:04:12+00:00"
  })
]), NOW), NOW);
assert.deepEqual(recent.map(function (show) { return show.show; }), ["Saturday Grab Bag", "Open Lines", "Off the Rails", "Fireside Lounge"]);

var withLive = hero.parseRumbleListing(grid([
  item({
    title: "OFF THE RAILS LIVE! PANEL SHOW: TN, Duppy & Belushi | 8PM EDT",
    url: "https://rumble.com/vlive-rails.html",
    thumb: "https://hugh.cdn.rumble.cloud/live.jpg",
    duration: 0,
    live: true,
    live_placeholder: false,
    live_datetime: "2026-12-15T17:00:00Z",
    live_streamed_on: "2026-12-15T17:00:00Z"
  }),
  item({
    title: "FIRESIDE LOUNGE LIVE! Panel Show: Dave & Delta | 6PM EDT",
    url: "https://rumble.com/vupcoming-fire.html",
    thumb: "https://hugh.cdn.rumble.cloud/up.jpg",
    duration: 0,
    live: 1,
    live_placeholder: true,
    live_datetime: "2026-12-16T23:00:00Z",
    live_streamed_on: null
  }),
  item({ url: "https://rumble.com/v7jt4r4-saturday-grab-bag-live-5pm-est.html", live_streamed_on: "2026-12-12T22:04:00Z" }),
  item({
    title: "OPEN LINES LIVE! CALL-IN SHOW",
    url: "https://rumble.com/vopen.html",
    thumb: "https://hugh.cdn.rumble.cloud/open.jpg",
    live_streamed_on: "2026-12-11T00:00:00Z"
  }),
  item({
    title: "FIRESIDE LOUNGE LIVE! Panel Show: Dave, Delta & Belushi | 6PM EDT",
    url: "https://rumble.com/vfire-past.html",
    thumb: "https://hugh.cdn.rumble.cloud/fire.jpg",
    live_streamed_on: "2026-12-09T23:00:00Z"
  })
]), NOW);
var liveFirst = hero.selectHeroShows(withLive, NOW);
assert.equal(liveFirst[0].status, "live");
assert.equal(liveFirst[0].show, "Off the Rails");
assert.deepEqual(liveFirst.map(function (show) { return show.status; }), ["live", "past", "past", "past"]);
assert.deepEqual(liveFirst.map(function (show) { return show.show; }), ["Off the Rails", "Saturday Grab Bag", "Open Lines", "Fireside Lounge"]);

var placeholder = hero.parseRumbleListing(grid([item({
  title: "FIRESIDE LOUNGE LIVE! Panel Show: Dave, Delta & Belushi | 6PM EDT",
  url: "https://rumble.com/v7jxbaq-fireside-lounge-live-panel-show-dave-delta-and-belushi-6pm-edt.html",
  thumb: "https://hugh.cdn.rumble.cloud/video/fwe2/56/s8/1/Y/z/s/o/YzsoB.qR4e-small-FIRESIDE-LOUNGE-LIVE-Panel-..jpg",
  duration: 0,
  live: 1,
  live_placeholder: true,
  live_datetime: null,
  live_streamed_on: null,
  upload_date: "2026-12-14T22:23:13+00:00"
})]), NOW);
assert.equal(placeholder[0].status, "upcoming");
assert.equal(placeholder[0].startsAt, null);

var cards = hero.parseRumbleListing(
  '<div class="videostream thumbnail__grid--item">' +
    '<img src="https://hugh.cdn.rumble.cloud/card.jpg" alt="">' +
    '<div class="videostream__status videostream__status--upcoming">Upcoming</div>' +
    '<a class="videostream__link" href="/v7card-open-lines-live.html"></a>' +
    '<h3 class="thumbnail__title">OPEN LINES LIVE! CALL-IN SHOW</h3>' +
  "</div>",
  NOW
);
assert.equal(cards.length, 1);
assert.equal(cards[0].status, "upcoming");
assert.equal(cards[0].show, "Open Lines");
assert.equal(cards[0].url, "https://rumble.com/v7card-open-lines-live.html");

assert.deepEqual(hero.parseRumbleListing("<title>Just a moment...</title>", NOW), []);

function pages(html, status) {
  globalThis.fetch = async function () {
    return new Response(html, { status: status || 200, headers: { "content-type": "text/html" } });
  };
}

pages(grid([
  item({ url: "https://rumble.com/v7jt4r4-saturday-grab-bag-live-5pm-est.html", live_streamed_on: "2026-12-12T22:04:00Z" }),
  item({
    title: "OPEN LINES LIVE! CALL-IN SHOW: w/ Dave & Belushi | 7PM EDT",
    url: "https://rumble.com/v7jr62q-open-lines.html",
    thumb: "https://hugh.cdn.rumble.cloud/open.jpg",
    live_streamed_on: "2026-12-11T00:00:00Z"
  }),
  item({
    title: "OFF THE RAILS LIVE! PANEL SHOW",
    url: "https://rumble.com/v7jbz7u-rails.html",
    thumb: "https://hugh.cdn.rumble.cloud/rails.jpg",
    live_streamed_on: "2026-12-04T01:00:00Z"
  }),
  item({
    title: "FIRESIDE LOUNGE LIVE! Panel Show: Dave, Delta & Belushi | 6PM EDT",
    url: "https://rumble.com/v7jxbaq-fireside.html",
    thumb: "https://hugh.cdn.rumble.cloud/fire.jpg",
    live_streamed_on: "2026-12-02T23:00:00Z"
  })
]), 200);

var ok = await worker.fetch(new Request("https://belushi.live/api/hero-shows"), {}, ctx());
assert.equal(ok.status, 200);
assert.equal(ok.headers.get("cache-control"), "public, max-age=480");
assert.equal(ok.headers.get("content-type"), "application/json; charset=utf-8");
var body = await ok.json();
assert.equal(body.length, 4);
assert.equal(body[0].title, "SATURDAY GRAB BAG LIVE! 5PM EST");
assert.equal(body[0].status, "past");
assert.equal(body[1].show, "Open Lines");
assert.equal(body[2].show, "Off the Rails");
assert.equal(body[3].show, "Fireside Lounge");
assert.equal(body.some(function (show) { return !show.title || !show.url || !show.thumbnail; }), false);

pages("<title>Just a moment...</title>", 403);
var blocked = await worker.fetch(new Request("https://belushi.live/api/hero-shows"), {}, ctx());
assert.equal(blocked.status, 200);
assert.equal(blocked.headers.get("cache-control"), "public, max-age=60");
assert.deepEqual(await blocked.json(), []);

globalThis.fetch = async function (url) {
  var href = String(url);
  if (href.indexOf("/c/Belushi") !== -1) {
    return new Response("<title>Just a moment...</title>", { status: 403 });
  }
  if (href.indexOf("oembed.json") !== -1) {
    var page = decodeURIComponent(href.split("url=")[1] || "");
    var embed = page.indexOf("v7jxbaq") !== -1 ? "v7hqyd8" : "v7hmrtm";
    var upcoming = page.indexOf("v7jxbaq") !== -1;
    return Response.json({
      title: upcoming
        ? "FIRESIDE LOUNGE LIVE! Panel Show: Dave, Delta & Belushi | 6PM EDT"
        : "SATURDAY GRAB BAG LIVE! 5PM EST",
      thumbnail_url: upcoming
        ? "https://hugh.cdn.rumble.cloud/video/fwe2/56/s8/1/Y/z/s/o/YzsoB.qR4e-small-FIRESIDE-LOUNGE-LIVE-Panel-..jpg"
        : "https://hugh.cdn.rumble.cloud/video/fwe2/56/s8/1/q/X/I/n/qXInB.qR4e-small-SATURDAY-GRAB-BAG-LIVE-5PM-..jpg",
      duration: upcoming ? 0 : 7365,
      html: "<iframe src=\"https://rumble.com/embed/" + embed + "/\"></iframe>"
    });
  }
  if (href.indexOf("embedJS") !== -1) {
    var upcomingEmbed = href.indexOf("v7hqyd8") !== -1;
    return Response.json({
      title: upcomingEmbed
        ? "FIRESIDE LOUNGE LIVE! Panel Show: Dave, Delta &amp; Belushi | 6PM EDT"
        : "SATURDAY GRAB BAG LIVE! 5PM EST",
      i: upcomingEmbed
        ? "https://hugh.cdn.rumble.cloud/video/fwe2/56/s8/1/Y/z/s/o/YzsoB.qR4e-small-FIRESIDE-LOUNGE-LIVE-Panel-..jpg"
        : "https://hugh.cdn.rumble.cloud/video/fwe2/56/s8/1/q/X/I/n/qXInB.qR4e-small-SATURDAY-GRAB-BAG-LIVE-5PM-..jpg",
      l: upcomingEmbed
        ? "/v7jxbaq-fireside-lounge-live-panel-show-dave-delta-and-belushi-6pm-edt.html"
        : "/v7jt4r4-saturday-grab-bag-live-5pm-est.html",
      live: upcomingEmbed ? 1 : 0,
      live_placeholder: upcomingEmbed,
      duration: upcomingEmbed ? 0 : 7365,
      pubDate: upcomingEmbed ? "2026-12-14T22:23:13+00:00" : "2026-12-12T22:04:00+00:00",
      livestream_has_dvr: true
    });
  }
  return new Response("no", { status: 404 });
};

var fromEmbed = await hero.fetchHeroShows(globalThis.fetch, NOW, [
  { url: "https://rumble.com/v7jxbaq-fireside-lounge-live-panel-show-dave-delta-and-belushi-6pm-edt.html", seq: 50 },
  { url: "https://rumble.com/v7jt4r4-saturday-grab-bag-live-5pm-est.html", seq: 40 },
  { url: "https://rumble.com/v7jt4r4-saturday-grab-bag-live-5pm-est.html?e9s=1", seq: 39 }
]);
assert.equal(fromEmbed.length, 2);
assert.equal(fromEmbed[0].status, "upcoming");
assert.equal(fromEmbed[0].show, "Fireside Lounge");
assert.equal(fromEmbed[0].startsAt, null);
assert.equal(fromEmbed[0].title, "FIRESIDE LOUNGE LIVE! Panel Show: Dave, Delta & Belushi | 6PM EDT");
assert.equal(fromEmbed[1].status, "past");
assert.equal(fromEmbed[1].show, "Saturday Grab Bag");
assert.equal(fromEmbed[1].url, "https://rumble.com/v7jt4r4-saturday-grab-bag-live-5pm-est.html");

var catalogEpisodes = {
  v7k6r6a: {
    title: "SATURDAY GRAB BAG LIVE! 5PM EST",
    thumb: "https://hugh.cdn.rumble.cloud/video/fwe2/63/s8/1/s/8/9/p/s89pB.qR4e.1-small-SATURDAY-GRAB-BAG-LIVE-5PM-..jpg",
    path: "/v7k6r6a-saturday-grab-bag-live-5pm-est.html",
    embed: "vgrab4th",
    pubDate: "2026-12-19T22:22:22+00:00"
  },
  v7k58wc: {
    title: "OPEN LINES LIVE! CALL-IN SHOW: w/ Dave, Rambo, Spaceshot76 & Belushi | 7PM EDT",
    thumb: "https://hugh.cdn.rumble.cloud/video/fwe2/78/s8/1/m/X/S/p/mXSpB.qR4e.1-small-OPEN-LINES-LIVE-CALL-IN-SHO..jpg",
    path: "/v7k58wc-open-lines-live-call-in-show-w-dave-rambo-and-belushi-7pm-edt.html",
    embed: "vopen4th",
    pubDate: "2026-12-19T00:15:27+00:00"
  },
  v7k3esy: {
    title: "OFF THE RAILS LIVE! PANEL SHOW: TN, Duppy & Belushi | 8PM EDT",
    thumb: "https://hugh.cdn.rumble.cloud/video/fww1/d5/s8/1/Y/2/x/p/Y2xpB.qR4e.2-small-OFF-THE-RAILS-LIVE-PANEL-SH..jpg",
    path: "/v7k3esy-off-the-rails-live-panel-show-tn-duppy-and-belushi-8pm-edt.html",
    embed: "vrails4th",
    pubDate: "2026-12-18T01:21:07+00:00"
  },
  v7jxbaq: {
    title: "FIRESIDE LOUNGE LIVE! Panel Show: Dave, Delta & Belushi | 6PM EDT",
    thumb: "https://hugh.cdn.rumble.cloud/video/fwe2/56/s8/1/Y/z/s/o/YzsoB.qR4e-small-FIRESIDE-LOUNGE-LIVE-Panel-..jpg",
    path: "/v7jxbaq-fireside-lounge-live-panel-show-dave-delta-and-belushi-6pm-edt.html",
    embed: "vfire4th",
    pubDate: "2026-12-15T23:37:23+00:00"
  },
  v7jt4r4: {
    title: "SATURDAY GRAB BAG LIVE! 5PM EST",
    thumb: "https://hugh.cdn.rumble.cloud/video/fwe2/56/s8/1/q/X/I/n/qXInB.qR4e-small-SATURDAY-GRAB-BAG-LIVE-5PM-..jpg",
    path: "/v7jt4r4-saturday-grab-bag-live-5pm-est.html",
    embed: "vgrabold",
    pubDate: "2026-12-12T22:04:00+00:00"
  }
};

function catalogEpisode(href) {
  var ids = Object.keys(catalogEpisodes);
  for (var i = 0; i < ids.length; i++) {
    if (href.indexOf(ids[i]) !== -1) return catalogEpisodes[ids[i]];
  }
  return null;
}

globalThis.fetch = async function (url) {
  var href = String(url);
  if (href.indexOf("/c/Belushi") !== -1) {
    return new Response("<title>Just a moment...</title>", { status: 403 });
  }
  if (href.indexOf("oembed.json") !== -1) {
    var page = decodeURIComponent(href.split("url=")[1] || "");
    var listed = catalogEpisode(page);
    if (!listed) return new Response("no", { status: 404 });
    return Response.json({
      title: listed.title,
      thumbnail_url: listed.thumb,
      duration: 7365,
      html: "<iframe src=\"https://rumble.com/embed/" + listed.embed + "/\"></iframe>"
    });
  }
  if (href.indexOf("embedJS") !== -1) {
    var detail = catalogEpisode(href);
    if (!detail) return new Response("no", { status: 404 });
    return Response.json({
      title: detail.title,
      i: detail.thumb,
      l: detail.path,
      live: 0,
      live_placeholder: false,
      duration: 7365,
      pubDate: detail.pubDate
    });
  }
  return new Response("no", { status: 404 });
};

var fromCatalog = await hero.fetchHeroShows(globalThis.fetch, NOW);
assert.equal(fromCatalog.length, 4);
assert.deepEqual(fromCatalog.map(function (show) { return show.show; }), [
  "Saturday Grab Bag",
  "Open Lines",
  "Off the Rails",
  "Fireside Lounge"
]);
assert.equal(fromCatalog[0].url, "https://rumble.com/v7k6r6a-saturday-grab-bag-live-5pm-est.html");
assert.equal(fromCatalog[3].url, "https://rumble.com/v7jxbaq-fireside-lounge-live-panel-show-dave-delta-and-belushi-6pm-edt.html");

var options = await worker.fetch(new Request("https://belushi.live/api/hero-shows", { method: "OPTIONS" }), {}, ctx());
assert.equal(options.status, 204);

console.log("hero tests passed");
