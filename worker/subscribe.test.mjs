import assert from "node:assert/strict";
import {
  handleSubscribe,
  parseSubscribe,
  resetSubscribeLimits,
  resetSubscriberSchema,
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

function memoryDb() {
  var rows = new Map();
  return {
    rows: rows,
    prepare: function (sql) {
      return {
        bind: function () {
          var args = Array.prototype.slice.call(arguments);
          return {
            run: async function () {
              if (sql.indexOf("INSERT INTO subscribers") === 0) {
                var email = args[0];
                var existing = rows.get(email);
                if (!existing) {
                  rows.set(email, {
                    email: email,
                    first_name: args[1],
                    screen_name: args[2],
                    created_at: args[3],
                    ip_country: args[4],
                    kit_status: args[5]
                  });
                } else {
                  existing.first_name = args[1];
                  if (args[2]) existing.screen_name = args[2];
                  if (args[4]) existing.ip_country = args[4];
                  if (args[5] === "pending" || existing.kit_status !== "pending") {
                    existing.kit_status = args[5];
                  }
                }
              }
            }
          };
        },
        run: async function () {}
      };
    }
  };
}

var db = memoryDb();
var env = { KIT_API_KEY: "secret-key", KIT_FORM_ID: "42", SUBSCRIBERS_DB: db };
var stored = { SUBSCRIBERS_DB: db };

resetSubscribeLimits();
resetSubscriberSchema();
var missing = await handleSubscribe(post({ firstName: "Ada", email: "ada@example.com" }), {});
assert.equal(missing.status, 500);

resetSubscribeLimits();
resetSubscriberSchema();
var listed = await handleSubscribe(post({
  firstName: "Ada",
  email: "Ada@Example.com",
  screenName: "ada"
}, "203.0.113.8"), stored, mockFetch(200));
assert.equal(listed.status, 200);
assert.deepEqual(await listed.json(), { ok: true, kit: false });
assert.equal(db.rows.size, 1);
assert.equal(db.rows.get("ada@example.com").first_name, "Ada");
assert.equal(db.rows.get("ada@example.com").kit_status, "skipped");

resetSubscribeLimits();
var again = await handleSubscribe(post({
  firstName: "Ada",
  email: "ada@example.com"
}), stored, mockFetch(200));
assert.equal(again.status, 200);
assert.equal((await again.json()).kit, false);
assert.equal(db.rows.size, 1);
assert.equal(db.rows.get("ada@example.com").screen_name, "ada");

resetSubscribeLimits();
var bad = parseSubscribe({ firstName: "", email: "not-an-email" });
assert.equal(bad.ok, false);

var honey = parseSubscribe({ firstName: "Ada", email: "ada@example.com", company: "spam" });
assert.equal(honey.honeypot, true);
resetSubscribeLimits();
var honeyRes = await handleSubscribe(post({
  firstName: "Ada",
  email: "bot@example.com",
  company: "spam"
}), stored, mockFetch(200));
assert.equal(honeyRes.status, 200);
assert.equal(db.rows.has("bot@example.com"), false);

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
resetSubscriberSchema();
var kitDb = memoryDb();
var ok = await handleSubscribe(post({
  firstName: "Ada",
  screenName: "ada",
  email: "ada@example.com"
}, "203.0.113.10"), { KIT_API_KEY: "secret-key", KIT_FORM_ID: "42", SUBSCRIBERS_DB: kitDb }, mockFetch(200));
assert.equal(ok.status, 200);
assert.deepEqual(await ok.json(), { ok: true, kit: true });
assert.equal(kitDb.rows.get("ada@example.com").kit_status, "pending");

resetSubscribeLimits();
var invalid = await handleSubscribe(post({ firstName: "Ada", email: "nope" }), stored, mockFetch(200));
assert.equal(invalid.status, 400);

resetSubscribeLimits();
for (var i = 0; i < 5; i++) {
  await handleSubscribe(post({ firstName: "Ada", email: "ada@example.com" }, "198.51.100.9"), stored, mockFetch(200));
}
var limited = await handleSubscribe(post({ firstName: "Ada", email: "ada@example.com" }, "198.51.100.9"), stored, mockFetch(200));
assert.equal(limited.status, 429);

console.log("subscribe tests passed");
