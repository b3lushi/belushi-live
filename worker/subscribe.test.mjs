import assert from "node:assert/strict";
import {
  handleSubscribe,
  parseSubscribe,
  resetSubscribeLimits,
  subscribeToKit
} from "./subscribe.js";

var calls = [];

function mockFetch(status) {
  calls = [];
  return async function (url, options) {
    var body = JSON.parse(options.body);
    calls.push({ url: url, body: body, key: options.headers["x-kit-api-key"] });
    return { ok: status >= 200 && status < 300, status: status };
  };
}

function post(body, ip) {
  return new Request("https://belushi.live/api/subscribe", {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": ip || "203.0.113.8" },
    body: JSON.stringify(body)
  });
}

var env = { KIT_API_KEY: "secret-key", KIT_FORM_ID: "42" };

resetSubscribeLimits();
var missing = await handleSubscribe(post({ firstName: "Ada", email: "ada@example.com" }), {});
assert.equal(missing.status, 503);
assert.deepEqual(await missing.json(), { ok: false, reason: "not_configured" });

resetSubscribeLimits();
var bad = parseSubscribe({ firstName: "", email: "not-an-email" });
assert.equal(bad.ok, false);

var honey = parseSubscribe({ firstName: "Ada", email: "ada@example.com", company: "spam" });
assert.equal(honey.honeypot, true);

var good = await subscribeToKit(env, {
  firstName: "Ada",
  screenName: "ada",
  email: "ada@example.com"
}, mockFetch(200));
assert.equal(good.ok, true);
assert.equal(calls.length, 2);
assert.equal(calls[0].url, "https://api.kit.com/v4/subscribers");
assert.equal(calls[0].key, "secret-key");
assert.equal(calls[0].body.state, "inactive");
assert.equal(calls[0].body.first_name, "Ada");
assert.deepEqual(calls[0].body.fields, { screen_name: "ada" });
assert.equal(calls[1].url, "https://api.kit.com/v4/forms/42/subscribers");
assert.equal(calls[1].body.email_address, "ada@example.com");

var failed = await subscribeToKit(env, {
  firstName: "Ada",
  email: "ada@example.com"
}, mockFetch(422));
assert.equal(failed.ok, false);
assert.equal(calls.length, 1);

resetSubscribeLimits();
var ok = await handleSubscribe(post({
  firstName: "Ada",
  screenName: "ada",
  email: "ada@example.com"
}), env, mockFetch(200));
assert.equal(ok.status, 200);
assert.equal((await ok.json()).ok, true);

resetSubscribeLimits();
var invalid = await handleSubscribe(post({ firstName: "Ada", email: "nope" }), env, mockFetch(200));
assert.equal(invalid.status, 400);

resetSubscribeLimits();
for (var i = 0; i < 5; i++) {
  await handleSubscribe(post({ firstName: "Ada", email: "ada@example.com" }, "198.51.100.9"), env, mockFetch(200));
}
var limited = await handleSubscribe(post({ firstName: "Ada", email: "ada@example.com" }, "198.51.100.9"), env, mockFetch(200));
assert.equal(limited.status, 429);

console.log("subscribe tests passed");
