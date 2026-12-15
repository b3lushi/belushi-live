import assert from "node:assert/strict";
import {
  detectTopic,
  findOrderCode,
  handleInboundEmail,
  skipReason,
  TOPIC_KEYWORDS
} from "./support-reply.js";

assert.equal(detectTopic("Where is my order", ""), "order-status");
assert.equal(detectTopic("confirmation and it shipped", ""), "order-status");
assert.equal(detectTopic("Tracking please", ""), "tracking");
assert.equal(detectTopic("when will it arrive", "soon?"), "tracking");
assert.equal(detectTopic("Refund", "wrong item"), "return");
assert.equal(detectTopic("Please change the size", ""), "change");
assert.equal(detectTopic("Hello there", "Just saying hi"), "generic");
assert.equal(findOrderCode("code 1c703504 thanks"), "1C703504");
assert.equal(findOrderCode("no code"), "");
assert.equal(TOPIC_KEYWORDS[0].id, "order-status");

function headers(map) {
  var list = new Headers();
  Object.keys(map || {}).forEach(function (key) { list.set(key, map[key]); });
  return list;
}

assert.equal(skipReason("Ada <ada@example.com>", "support@belushi.live", headers()), "");
assert.equal(skipReason("orders@belushi.live", "support@belushi.live", headers()), "our-domain");
assert.equal(skipReason("support@belushi.live", "support@belushi.live", headers()), "our-domain");
assert.equal(skipReason("no-reply@shop.example", "support@belushi.live", headers()), "automated-sender");
assert.equal(skipReason("mailer-daemon@example.com", "support@belushi.live", headers()), "automated-sender");
assert.equal(skipReason("ada@example.com", "orders@belushi.live", headers()), "not-support");
assert.equal(skipReason("ada@example.com", "support@belushi.live", headers({ "auto-submitted": "auto-replied" })), "auto-submitted");
assert.equal(skipReason("ada@example.com", "support@belushi.live", headers({ "auto-submitted": "no" })), "");
assert.equal(skipReason("ada@example.com", "support@belushi.live", headers({ precedence: "bulk" })), "precedence");
assert.equal(skipReason("ada@example.com", "support@belushi.live", headers({ "list-unsubscribe": "<mailto:x@example.com>" })), "list-unsubscribe");
assert.equal(skipReason("ada@example.com", "support@belushi.live", headers({ "x-auto-response-suppress": "All" })), "auto-response-suppress");

function rateDb(rows) {
  return {
    prepare: function (sql) {
      var args = [];
      var api = {
        bind: function () { args = Array.prototype.slice.call(arguments); return api; },
        run: async function () {
          if (sql.indexOf("INSERT INTO support_autoreplies") === 0) {
            rows.push({ sender: args[0], topic: args[1], created_at: args[2] });
          }
          return {};
        },
        first: async function () {
          if (sql.indexOf("COUNT(*)") !== -1) {
            var n = rows.filter(function (row) {
              return row.sender === args[0] && row.created_at >= args[1];
            }).length;
            return { n: n };
          }
          if (sql.indexOf("short_id = ? AND email = ?") !== -1) {
            return rows.filter(function (row) { return row.short_id === args[0] && row.email === args[1]; })[0] || null;
          }
          return null;
        }
      };
      return api;
    }
  };
}

function message(overrides) {
  var calls = [];
  var msg = {
    from: "ada@example.com",
    to: "support@belushi.live",
    headers: headers({ subject: "Where is my order", "message-id": "<abc@mail.example>" }),
    text: "order status please",
    calls: calls,
    forward: async function (dest) { calls.push("forward:" + dest); },
    reply: async function (outbound) { calls.push("reply"); msg.outbound = outbound; }
  };
  return Object.assign(msg, overrides || {});
}

var sent = [];
var env = {
  ORDER_NOTIFY_EMAIL: "belushi1@protonmail.com",
  SUPPORT_AUTOREPLY_ENABLED: "true",
  EmailMessage: function (from, to, raw) { this.from = from; this.to = to; this.raw = raw; },
  SUBSCRIBERS_DB: rateDb([])
};
var ok = message();
await handleInboundEmail(ok, env, {});
assert.equal(ok.calls[0], "forward:belushi1@protonmail.com");
assert.equal(ok.calls[1], "reply");
assert.equal(ok.outbound.from, "support@belushi.live");
assert.equal(ok.outbound.to, "ada@example.com");
assert.ok(ok.outbound.raw.includes("Auto-Submitted: auto-replied"));
assert.ok(ok.outbound.raw.includes("In-Reply-To: <abc@mail.example>"));
assert.ok(ok.outbound.raw.includes("From: Belushi Live Support <support@belushi.live>"));
assert.ok(ok.outbound.raw.includes("Reply-To: support@belushi.live"));
assert.ok(ok.outbound.raw.includes("text/plain"));
assert.ok(ok.outbound.raw.includes("text/html"));
assert.ok(ok.outbound.raw.includes("orders@belushi.live"));
assert.ok(ok.outbound.raw.includes("https://belushi.live/shop/order/"));
assert.ok(ok.outbound.raw.includes("A member of our team has also received your message"));
assert.ok(ok.outbound.raw.includes("Belushi Live Support — House of Belushi"));
assert.equal(ok.outbound.raw.toLowerCase().includes("printful"), false);
assert.equal(ok.outbound.raw.toLowerCase().includes("wholesale"), false);

var again = message();
await handleInboundEmail(again, env, {});
assert.deepEqual(again.calls, ["forward:belushi1@protonmail.com"]);

var robot = message({ from: "noreply@example.com" });
await handleInboundEmail(robot, env, {});
assert.deepEqual(robot.calls, ["forward:belushi1@protonmail.com"]);

var off = message({ from: "new@example.com" });
await handleInboundEmail(off, Object.assign({}, env, { SUPPORT_AUTOREPLY_ENABLED: "false", SUBSCRIBERS_DB: rateDb([]) }), {});
assert.deepEqual(off.calls, ["forward:belushi1@protonmail.com"]);

var matched = message({
  from: "ada@example.com",
  text: "My code is 1C703504"
});
var db = rateDb([{ short_id: "1C703504", email: "ada@example.com", status: "draft", tracking_number: "", tracking_url: "" }]);
await handleInboundEmail(matched, Object.assign({}, env, { SUBSCRIBERS_DB: db }), {});
assert.ok(matched.outbound.raw.includes("Order received, preparing for production"));
assert.equal(matched.outbound.raw.toLowerCase().includes("printful"), false);

var hidden = message({ from: "ada@example.com", text: "code 00ABCDEF" });
await handleInboundEmail(hidden, Object.assign({}, env, { SUBSCRIBERS_DB: rateDb([]) }), {});
assert.equal(hidden.outbound.raw.includes("00ABCDEF"), false);
assert.equal(hidden.outbound.raw.toLowerCase().includes("not found"), false);

sent.push("ok");
console.log("support reply tests passed");
