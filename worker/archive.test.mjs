import assert from "node:assert/strict";
import { register } from "node:module";
import { pathToFileURL } from "node:url";

register("./json-import-hook.mjs", { parentURL: import.meta.url });
var worker = (await import("./quotes.js")).default;

function ctx() {
  return { waitUntil: function () {} };
}

function assets() {
  return {
    fetch: async function () {
      return new Response("asset", { status: 200, headers: { "content-type": "text/html" } });
    }
  };
}

var hidden = await worker.fetch(new Request("https://belushi.live/watch/"), {
  WATCH_ENABLED: "false",
  BOOTCAMP_ENABLED: "false",
  ASSETS: assets()
}, ctx());
assert.equal(hidden.status, 302);
assert.equal(hidden.headers.get("location"), "https://belushi.live/");
assert.equal(hidden.headers.get("cache-control"), "no-store");

var nested = await worker.fetch(new Request("https://belushi.live/watch/films/one"), {
  ASSETS: assets()
}, ctx());
assert.equal(nested.status, 302);
assert.equal(new URL(nested.headers.get("location")).pathname, "/");

var bare = await worker.fetch(new Request("https://belushi.live/watch"), { ASSETS: assets() }, ctx());
assert.equal(bare.status, 302);

var shop = await worker.fetch(new Request("https://belushi.live/shop/"), { ASSETS: assets() }, ctx());
assert.equal(shop.status, 200);
assert.equal(await shop.text(), "asset");

var partial = await worker.fetch(new Request("https://belushi.live/watch/"), {
  WATCH_ENABLED: "true",
  ASSETS: assets()
}, ctx());
assert.equal(partial.status, 302);

console.log("archive tests passed");
