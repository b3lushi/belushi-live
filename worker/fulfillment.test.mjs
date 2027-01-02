import assert from "node:assert/strict";
import {
  checkoutAmount,
  checkoutForm,
  findVariant,
  customerOrderStatus,
  handleCheckout,
  handleNotifyTest,
  handleOrderStatus,
  handlePrintfulWebhook,
  handleShippingQuote,
  handleShopStatus,
  handleStripeWebhook,
  handleThanks,
  presentRates,
  priceCents,
  printfulOrderBody,
  resetFulfillment
} from "./fulfillment.js";
import { mockupUrl } from "./order-mail.js";

function memoryDb() {
  var rows = [];
  function row(sql, args) {
    if (sql.indexOf("SELECT 1") === 0) return { first: { ok: 1 } };
    if (sql.indexOf("FROM orders WHERE session_id") !== -1) {
      return { first: rows.filter(function (item) { return item.session_id === args[0]; })[0] || null };
    }
    if (sql.indexOf("WHERE short_id = ? AND email = ?") !== -1) {
      return { first: rows.filter(function (item) { return item.short_id === args[0] && item.email === args[1]; })[0] || null };
    }
    if (sql.indexOf("INSERT INTO orders") === 0) {
      if (rows.some(function (item) { return item.session_id === args[0]; })) throw new Error("unique");
      rows.push({
        session_id: args[0],
        short_id: args[1],
        email: args[2],
        name: args[3],
        product: args[4],
        color: args[5],
        size: args[6],
        quantity: args[7],
        variant_id: args[8],
        amount_cents: args[9],
        shipping_cents: args[10],
        status: args[11],
        recipient_json: args[12],
        printful_order_id: null,
        attempts: 0
      });
      return {};
    }
    if (sql.indexOf("UPDATE orders SET status = 'placing'") === 0) {
      var claim = rows.filter(function (item) { return item.session_id === args[1]; })[0];
      if (!claim || claim.printful_order_id || claim.status === "placing") return { meta: { changes: 0 } };
      claim.status = "placing";
      return { meta: { changes: 1 } };
    }
    if (sql.indexOf("SELECT printful_order_id, status FROM orders WHERE session_id = ?") === 0) {
      return { first: rows.filter(function (item) { return item.session_id === args[0]; })[0] || null };
    }
    if (sql.indexOf("UPDATE orders SET variant_id = ?") === 0) {
      var changed = rows.filter(function (item) { return item.session_id === args[1]; })[0];
      if (changed) changed.variant_id = args[0];
      return {};
    }
    if (sql.indexOf("customer_confirmation_at = ?") !== -1) {
      var confirmRow = rows.filter(function (item) { return item.session_id === args[1]; })[0];
      if (!confirmRow || confirmRow.customer_confirmation_at) return { meta: { changes: 0 } };
      confirmRow.customer_confirmation_at = args[0];
      return { meta: { changes: 1 } };
    }
    if (sql.indexOf("customer_shipped_at = ?") !== -1) {
      var shipRow = rows.filter(function (item) { return item.session_id === args[1]; })[0];
      if (!shipRow || shipRow.customer_shipped_at) return { meta: { changes: 0 } };
      shipRow.customer_shipped_at = args[0];
      return { meta: { changes: 1 } };
    }
    if (sql.indexOf("owner_shipped_at = ?") !== -1) {
      var ownerShip = rows.filter(function (item) { return item.printful_order_id === args[1]; })[0];
      if (!ownerShip || ownerShip.owner_shipped_at) return { meta: { changes: 0 } };
      ownerShip.owner_shipped_at = args[0];
      return { meta: { changes: 1 } };
    }
    if (sql.indexOf("production_notified = 1") !== -1) {
      var paidRow = rows.filter(function (item) { return item.printful_order_id === args[0]; })[0];
      if (!paidRow || paidRow.production_notified) return { meta: { changes: 0 } };
      paidRow.production_notified = 1;
      return { meta: { changes: 1 } };
    }
    if (sql.indexOf("SELECT * FROM orders WHERE short_id = ?") === 0) {
      return { first: rows.filter(function (item) { return item.short_id === args[0]; })[0] || null };
    }
    if (sql.indexOf("SELECT * FROM orders WHERE printful_order_id = ?") === 0) {
      return { first: rows.filter(function (item) { return item.printful_order_id === args[0]; })[0] || null };
    }
    if (sql.indexOf("SELECT session_id, short_id") === 0) {
      return { first: rows.filter(function (item) { return item.printful_order_id === args[0]; })[0] || null };
    }
    if (sql.indexOf("status = 'failed'") !== -1) {
      var failed = rows.filter(function (item) { return item.session_id === args[2]; })[0];
      failed.status = "failed";
      failed.attempts += 1;
      return {};
    }
    if (sql.indexOf("SELECT short_id, tracking_number FROM orders WHERE printful_order_id = ?") === 0) {
      return { first: rows.filter(function (item) { return item.printful_order_id === args[0]; })[0] || null };
    }
    if (sql.indexOf("printful_order_id = ?") !== -1 && sql.indexOf("WHERE session_id") !== -1) {
      var placed = rows.filter(function (item) { return item.session_id === args[3]; })[0];
      placed.status = args[0];
      placed.printful_order_id = args[1];
      return {};
    }
    if (sql.indexOf("WHERE printful_order_id = ?") !== -1) {
      var tracked = rows.filter(function (item) { return item.printful_order_id === args[5]; })[0];
      if (tracked) {
        tracked.status = args[0];
        tracked.tracking_url = args[3];
        tracked.carrier = args[1];
        tracked.tracking_number = args[2];
      }
      return {};
    }
    return {};
  }
  return {
    rows: rows,
    prepare: function (sql) {
      var args = [];
      var api = {
        bind: function () { args = Array.prototype.slice.call(arguments); return api; },
        run: async function () { return row(sql, args); },
        first: async function () { return row(sql, args).first || null; },
        all: async function () { return { results: [] }; }
      };
      return api;
    }
  };
}

var address = {
  name: "Ada Lovelace",
  address1: "1 Main",
  address2: "",
  city: "Austin",
  stateCode: "TX",
  zip: "78701",
  email: "ada@example.com",
  phone: "5125550100"
};
assert.equal(priceCents(39.99), 3999);
assert.equal(priceCents(69.99), 6999);
assert.equal(priceCents(29.99), 2999);
assert.equal(findVariant("hat", "charcoal", "One size"), null);
assert.equal(findVariant("hat", "pacific", "One size"), null);
assert.equal(findVariant("house-of-belushi-hat", "black", "One size").variantId, 12689);
assert.equal(findVariant("house-of-belushi-hat", "pacific", "One size").variantId, 12693);
assert.equal(findVariant("house-of-belushi-white-mug", "white", "15 oz").printFile, "https://belushi.live/img/print/house-of-belushi-white-mug-15oz.png");
assert.equal(checkoutAmount(findVariant("house-of-belushi-stickers", "white", "5.5 in").product, 1, "5.5 in").unitCents, 799);
var beanieOrder = printfulOrderBody({
  sessionId: "cs_test_beanie",
  variantId: 11706,
  quantity: 1,
  unitCents: 3199,
  shippingCents: 469,
  placement: "embroidery_front",
  printFile: "https://belushi.live/img/print/house-of-belushi-beanie-front.png",
  threadColors: ["#FFFFFF", "#A67843"],
  recipient: address
});
assert.deepEqual(beanieOrder.items[0].options, [{ id: "thread_colors", value: ["#FFFFFF", "#A67843"] }]);
assert.equal(findVariant("hat", "navy", "One size"), null);
assert.equal(findVariant("hoodie", "black", "2XL").variantId, 21054);
assert.equal(findVariant("hoodie", "black", "3XL").variantId, 21058);
assert.equal(findVariant("hoodie", "black", "6XL"), null);
assert.equal(findVariant("hoodie", "french-navy", "S").variantId, 21039);
var form = checkoutForm({
  product: "hoodie",
  color: "black",
  size: "M",
  quantity: 1,
  shippingCents: 599,
  shippingLabel: "Standard (3–5 business days)",
  address: address
});
assert.equal(checkoutForm({
  product: "hat",
  color: "black",
  size: "One size",
  quantity: 1,
  shippingCents: 400,
  shippingLabel: "Standard",
  address: address
}), null);
var hatCheckout = checkoutForm({
  product: "house-of-belushi-hat",
  color: "black",
  size: "One size",
  quantity: 1,
  shippingCents: 400,
  shippingLabel: "Standard",
  address: address
});
assert.equal(new URLSearchParams(hatCheckout).get("line_items[0][price_data][unit_amount]"), "2499");

assert.ok(form.includes("unit_amount%5D=6999"));
assert.ok(form.includes("fixed_amount%5D%5Bamount%5D=599"));
assert.ok(form.includes("display_name%5D=Standard"));
assert.equal(form.includes("shipping_address_collection"), false);
assert.equal(form.includes("unit_amount%5D=1&"), false);
assert.equal(form.includes("line2"), false);
var lined = checkoutForm({
  product: "hoodie",
  color: "black",
  size: "M",
  quantity: 1,
  shippingCents: 599,
  shippingLabel: "Standard (3–5 business days)",
  address: Object.assign({}, address, { address2: "Apt 4" })
});
assert.ok(lined.includes("address%5D%5Bline2%5D=Apt%204"));

var rates = presentRates([
  { id: "STANDARD", rate: "6.50", minDeliveryDays: 3, maxDeliveryDays: 5 },
  { id: "PRINTFUL_FAST", rate: "12.00", minDeliveryDays: 1, maxDeliveryDays: 2 },
  { id: "ECONOMY", rate: "4.25", minDeliveryDays: 5, maxDeliveryDays: 8 }
]);
assert.deepEqual(rates.map(function (rate) { return rate.id; }), ["STANDARD", "PRINTFUL_FAST", "ECONOMY"]);
assert.equal(rates[0].label.includes("Printful"), false);

var calls = [];
function route(map) {
  return async function (url, options) {
    calls.push({ url: url, body: options && options.body, auth: options && options.headers && options.headers.authorization });
    var hit = map(url);
    return { ok: hit.status >= 200 && hit.status < 300, status: hit.status, json: async function () { return hit.body; } };
  };
}
var env = {
  STRIPE_SECRET_KEY: "sk_test_secret",
  STRIPE_WEBHOOK_SECRET: "whsec_test",
  PRINTFUL_API_TOKEN: "pf_secret",
  SUBSCRIBERS_DB: memoryDb()
};
var quoteBody = {
  product: "tee", color: "black", size: "M", quantity: 1,
  name: "Ada Lovelace", address1: "1 Main", city: "Austin", state: "TX", zip: "78701", email: "Ada@Example.com",
  shipping: 1
};
calls = [];
var quoted = await handleShippingQuote(new Request("https://belushi.live/api/shipping-quote", {
  method: "POST", body: JSON.stringify(quoteBody)
}), env, route(function () {
  return { status: 200, body: { result: [{ id: "STANDARD", rate: "5.50", minDeliveryDays: 3, maxDeliveryDays: 5 }] } };
}));
assert.equal((await quoted.json()).rates[0].amountCents, 550);
var badQuote = await handleShippingQuote(new Request("https://belushi.live/api/shipping-quote", {
  method: "POST", body: JSON.stringify(quoteBody)
}), env, route(function () { return { status: 400, body: { error: { message: "bad address secret" } } }; }));
var badBody = await badQuote.json();
assert.equal(badBody.error, "We couldn't price shipping to that address.");
assert.equal(JSON.stringify(badBody).includes("secret"), false);

calls = [];
var started = await handleCheckout(new Request("https://belushi.live/api/checkout", {
  method: "POST",
  body: JSON.stringify(Object.assign({}, quoteBody, { rateId: "STANDARD", price: 1, shippingCents: 1 }))
}), env, route(function (url) {
  if (String(url).includes("shipping/rates")) {
    return { status: 200, body: { result: [{ id: "STANDARD", rate: "5.50", minDeliveryDays: 3, maxDeliveryDays: 5 }] } };
  }
  return { status: 200, body: { id: "cs_test_paidorder", url: "https://checkout.stripe.com/c/pay/cs_test_paidorder" } };
}));
assert.equal((await started.json()).url, "https://checkout.stripe.com/c/pay/cs_test_paidorder");
var stripeBody = calls.filter(function (call) { return String(call.url).includes("stripe.com"); })[0].body;
assert.ok(stripeBody.includes("unit_amount%5D=2999"));
assert.ok(stripeBody.includes("amount%5D=550"));
assert.equal(stripeBody.includes("unit_amount%5D=1&"), false);
assert.equal(env.SUBSCRIBERS_DB.rows[0].status, "unpaid");
assert.equal(env.SUBSCRIBERS_DB.rows[0].shipping_cents, 550);
assert.ok(JSON.parse(env.SUBSCRIBERS_DB.rows[0].recipient_json).address1, "1 Main");

var stripeLogs = [];
var logStripe = console.log;
console.log = function (line) { stripeLogs.push(String(line)); };
var stripeFail = await handleCheckout(new Request("https://belushi.live/api/checkout", {
  method: "POST",
  body: JSON.stringify(Object.assign({}, quoteBody, { rateId: "STANDARD" }))
}), env, route(function (url) {
  if (String(url).includes("stripe.com")) {
    return {
      status: 400,
      body: {
        error: {
          type: "invalid_request_error",
          code: "parameter_invalid_empty",
          param: "payment_intent_data[shipping][address][line2]",
          message: "Empty line2 for key sk_test_SECRETVALUE and rk_live_OTHERKEY " + "x".repeat(240)
        }
      }
    };
  }
  return { status: 200, body: { result: [{ id: "STANDARD", rate: "4.95", minDeliveryDays: 3, maxDeliveryDays: 5 }] } };
}));
console.log = logStripe;
var stripeFailBody = await stripeFail.json();
assert.equal(stripeFail.status, 502);
assert.equal(stripeFailBody.error, "Checkout could not start. Please try again.");
assert.deepEqual(stripeFailBody.stripe, {
  status: 400,
  type: "invalid_request_error",
  code: "parameter_invalid_empty",
  param: "payment_intent_data[shipping][address][line2]"
});
assert.equal(JSON.stringify(stripeFailBody).includes("sk_"), false);
assert.equal(JSON.stringify(stripeFailBody).includes("SECRETVALUE"), false);
assert.equal(stripeLogs.length, 1);
assert.equal(stripeLogs[0].length, 200);
assert.ok(stripeLogs[0].includes("[redacted]"));
assert.equal(stripeLogs[0].includes("sk_"), false);
assert.equal(stripeLogs[0].includes("rk_"), false);
assert.equal(stripeLogs[0].includes("SECRETVALUE"), false);

console.log = function () {};
var leakedType = await handleCheckout(new Request("https://belushi.live/api/checkout", {
  method: "POST",
  body: JSON.stringify(Object.assign({}, quoteBody, { rateId: "STANDARD" }))
}), env, route(function (url) {
  if (String(url).includes("stripe.com")) {
    return { status: 401, body: { error: { type: "sk_test_SECRETVALUE", code: "rk_live_OTHERKEY", message: "nope" } } };
  }
  return { status: 200, body: { result: [{ id: "STANDARD", rate: "4.95", minDeliveryDays: 3, maxDeliveryDays: 5 }] } };
}));
var leakedBody = await leakedType.json();
assert.equal(leakedBody.error, "Checkout could not start. Please try again.");
assert.deepEqual(leakedBody.stripe, { status: 401 });
assert.equal(JSON.stringify(leakedBody).includes("sk_"), false);
assert.equal(JSON.stringify(leakedBody).includes("rk_"), false);
console.log = logStripe;

resetFulfillment();
calls = [];
var closed = await handleShopStatus({}, route(function () { return { status: 200, body: {} }; }), 1000);
assert.equal(closed.headers.get("cache-control"), "no-store");
assert.deepEqual(await closed.json(), { printful: false, stripe: false, stripeWebhook: false, db: false });
var open = await handleShopStatus(env, route(function () { return { status: 200, body: { result: ["orders"] } }; }), 2000);
assert.deepEqual(await open.json(), { printful: true, stripe: true, stripeWebhook: true, db: true });
await handleShopStatus(env, route(function () { return { status: 500, body: {} }; }), 3000);
assert.equal(calls.length, 1);

var raw = JSON.stringify({
  type: "checkout.session.completed",
  data: { object: {
    id: "cs_test_paidorder",
    payment_status: "paid",
    metadata: { product: "tee", color: "black", size: "M", variant_id: "11870", quantity: "1" },
    amount_total: 3549,
    shipping_cost: { amount_total: 550 },
    customer_details: { email: "ada@example.com", name: "Ada Lovelace" }
  } }
});
var stamp = 1700000000;
var key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.STRIPE_WEBHOOK_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
var mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(stamp + "." + raw));
var hex = Array.prototype.map.call(new Uint8Array(mac), function (b) { return b.toString(16).padStart(2, "0"); }).join("");
function signed(body, signature) {
  return new Request("https://belushi.live/api/stripe-webhook", { method: "POST", headers: { "stripe-signature": signature }, body: body });
}
var badSig = await handleStripeWebhook(signed(raw, "t=" + stamp + ",v1=00"), env, route(function () { return { status: 200, body: {} }; }), stamp * 1000);
assert.equal(badSig.status, 400);
var stale = await handleStripeWebhook(signed(raw, "t=" + (stamp - 600) + ",v1=" + hex), env, route(function () { return { status: 200, body: {} }; }), stamp * 1000);
assert.equal(stale.status, 400);
calls = [];
var printful = route(function (url) {
  if (String(url).includes("confirm=true")) {
    return { status: 200, body: { result: { id: 4243, status: "pending" } } };
  }
  return { status: 200, body: { result: { id: 4242, status: "draft" } } };
});
var mail = [];
env.ORDER_MAIL_FROM = "orders@belushi.live";
env.ORDER_NOTIFY_EMAIL = "belushi1@protonmail.com";
env.SUPPORT_EMAIL = "support@belushi.live";
env.CUSTOMER_EMAILS_ENABLED = "true";
env.EmailMessage = function (from, to, rawMime) { this.from = from; this.to = to; this.raw = rawMime; };
env.ORDER_MAIL = { send: async function (message) { mail.push(message); } };
var good = await handleStripeWebhook(signed(raw, "t=" + stamp + ",v1=" + hex), env, printful, stamp * 1000);
assert.equal(good.status, 200);
await handleStripeWebhook(signed(raw, "t=" + stamp + ",v1=" + hex), env, printful, stamp * 1000);
assert.equal(calls.length, 1);
assert.equal(calls[0].url, "https://api.printful.com/orders");
var sent = JSON.parse(calls[0].body);
assert.equal(sent.external_id, "cs_test_paidorder");
assert.equal(sent.items[0].variant_id, 21323);
assert.equal(env.SUBSCRIBERS_DB.rows[0].variant_id, 21323);
assert.equal(sent.items[0].files[0].url, "https://belushi.live/img/print/house-of-belushi-tee-front.png");
assert.equal(sent.retail_costs.shipping, "5.50");
assert.equal(sent.recipient.address1, "1 Main");
assert.equal(env.SUBSCRIBERS_DB.rows[0].printful_order_id, "4242");
assert.equal(env.SUBSCRIBERS_DB.rows[0].status, "draft");
assert.equal(customerOrderStatus("draft"), "Order received, preparing for production");
assert.equal(customerOrderStatus("draft").toLowerCase().includes("printful"), false);
assert.equal(customerOrderStatus("draft").toLowerCase().includes("draft"), false);
var lookedUp = await handleOrderStatus(new Request("https://belushi.live/api/order-status", {
  method: "POST",
  body: JSON.stringify({ email: "ada@example.com", order: env.SUBSCRIBERS_DB.rows[0].short_id })
}), env);
var looked = await lookedUp.json();
assert.equal(looked.status, "draft");
assert.equal(looked.statusLabel, "Order received, preparing for production");
assert.equal(mail.length, 2);
var ownerNew = mail.filter(function (message) { return message.to === "belushi1@protonmail.com"; })[0];
var buyerNew = mail.filter(function (message) { return message.to === "ada@example.com"; })[0];
assert.equal(ownerNew.from, "orders@belushi.live");
assert.ok(ownerNew.raw.includes("Subject: New order: pay it in Printful"));
assert.ok(ownerNew.raw.includes("Content-Type: text/plain; charset=UTF-8"));
assert.ok(ownerNew.raw.includes("Content-Type: text/html; charset=UTF-8"));
assert.ok(ownerNew.raw.includes("multipart/alternative"));
assert.ok(ownerNew.raw.includes("Order code: " + env.SUBSCRIBERS_DB.rows[0].short_id));
assert.ok(ownerNew.raw.includes("Amount paid: $35.49"));
assert.ok(ownerNew.raw.includes("Shipping charged: $5.50"));
assert.ok(ownerNew.raw.includes("Customer: Ada, Austin, TX"));
assert.equal(ownerNew.raw.includes("1 Main"), false);
assert.ok(ownerNew.raw.includes("https://belushi.live/img/shop/tee-black.webp"));
assert.ok(ownerNew.raw.includes("House of Belushi"));
assert.ok(ownerNew.raw.includes("Printful order: 4242 (draft)"));
assert.ok(ownerNew.raw.includes("Confirm and pay: https://www.printful.com/dashboard?order_id=4242"));
assert.equal(ownerNew.raw.includes("sk_"), false);
assert.ok(buyerNew.raw.includes("Subject: Your Belushi Live order"));
assert.ok(buyerNew.raw.includes("Reply-To: support@belushi.live"));
assert.ok(buyerNew.raw.includes("Questions? Write support@belushi.live."));
assert.equal(ownerNew.to, "belushi1@protonmail.com");
assert.ok(buyerNew.raw.includes("Track your order: https://belushi.live/shop/order/"));
assert.ok(buyerNew.raw.includes("Ship to: Ada Lovelace, Austin"));
assert.ok(buyerNew.raw.includes("Amount paid: $35.49"));
assert.ok(buyerNew.raw.includes("https://belushi.live/img/shop/tee-black.webp"));
assert.equal(buyerNew.raw.toLowerCase().includes("printful"), false);
assert.equal(buyerNew.raw.toLowerCase().includes("draft"), false);
assert.equal(buyerNew.raw.toLowerCase().includes("wholesale"), false);
assert.equal(buyerNew.raw.includes("1 Main"), false);
await handleStripeWebhook(signed(raw, "t=" + stamp + ",v1=" + hex), env, printful, stamp * 1000);
assert.equal(mail.length, 2);
var beforePaid = mail.length;
await handlePrintfulWebhook(new Request("https://belushi.live/api/printful-webhook", {
  method: "POST",
  body: JSON.stringify({ type: "order_updated", data: { order: { id: 4242 } } })
}), env, route(function () {
  return { status: 200, body: { result: { status: "pending", shipments: [] } } };
}));
await handlePrintfulWebhook(new Request("https://belushi.live/api/printful-webhook", {
  method: "POST",
  body: JSON.stringify({ type: "order_updated", data: { order: { id: 4242 } } })
}), env, route(function () {
  return { status: 200, body: { result: { status: "pending", shipments: [] } } };
}));
assert.equal(mail.length, beforePaid + 1);
assert.ok(mail[mail.length - 1].to === "belushi1@protonmail.com");
assert.ok(mail[mail.length - 1].raw.includes("Subject: Paid, now in production"));
assert.equal(mail.filter(function (message) { return message.to === "ada@example.com" && message.raw.includes("has shipped"); }).length, 0);

calls = [];
env.PRINTFUL_AUTO_CONFIRM = "true";
var rawConfirm = JSON.stringify({
  type: "checkout.session.completed",
  data: { object: {
    id: "cs_test_autoconfirm",
    payment_status: "paid",
    metadata: { product: "tee", color: "black", size: "M", variant_id: "21323", quantity: "1" },
    customer_details: { email: "ada@example.com", name: "Ada Lovelace" },
    shipping_details: { name: "Ada Lovelace", address: { line1: "1 Main", city: "Austin", state: "TX", postal_code: "78701", country: "US" } }
  } }
});
var macConfirm = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(stamp + "." + rawConfirm));
var hexConfirm = Array.prototype.map.call(new Uint8Array(macConfirm), function (b) { return b.toString(16).padStart(2, "0"); }).join("");
var confirmed = await handleStripeWebhook(signed(rawConfirm, "t=" + stamp + ",v1=" + hexConfirm), env, printful, stamp * 1000);
assert.equal(confirmed.status, 200);
assert.equal(calls.length, 1);
assert.equal(calls[0].url, "https://api.printful.com/orders?confirm=true");
assert.equal(JSON.parse(calls[0].body).external_id, "cs_test_autoconfirm");
var confirmedRow = env.SUBSCRIBERS_DB.rows.filter(function (item) { return item.session_id === "cs_test_autoconfirm"; })[0];
assert.equal(confirmedRow.printful_order_id, "4243");
assert.equal(confirmedRow.status, "pending");
await handleStripeWebhook(signed(rawConfirm, "t=" + stamp + ",v1=" + hexConfirm), env, printful, stamp * 1000);
assert.equal(calls.length, 1);
assert.equal(mail.length, beforePaid + 3);
delete env.PRINTFUL_AUTO_CONFIRM;

var rawFail = JSON.stringify({
  type: "checkout.session.completed",
  data: { object: {
    id: "cs_test_mailfail",
    payment_status: "paid",
    metadata: { product: "tee", color: "black", size: "M", variant_id: "11870", quantity: "1" },
    customer_details: { email: "ada@example.com", name: "Ada Lovelace" },
    shipping_details: { name: "Ada Lovelace", address: { line1: "1 Main", city: "Austin", state: "TX", postal_code: "78701", country: "US" } }
  } }
});
var macFail = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(stamp + "." + rawFail));
var hexFail = Array.prototype.map.call(new Uint8Array(macFail), function (b) { return b.toString(16).padStart(2, "0"); }).join("");
var waited = [];
var failedOrder = await handleStripeWebhook(signed(rawFail, "t=" + stamp + ",v1=" + hexFail), env, route(function () {
  return { status: 400, body: { error: { message: "No card on file sk_test_SECRETVALUE" } } };
}), stamp * 1000, { waitUntil: function (job) { waited.push(job); } });
assert.equal(failedOrder.status, 200);
assert.equal((await failedOrder.json()).status, "failed");
assert.equal(waited.length >= 1, true);
await Promise.all(waited);
var action = mail.filter(function (message) { return message.raw.includes("Subject: ACTION NEEDED: Belushi Live order not sent to Printful"); })[0];
assert.ok(action);
assert.ok(action.raw.includes("[redacted]"));
assert.equal(action.raw.includes("SECRETVALUE"), false);
assert.equal(action.raw.includes("sk_"), false);
assert.ok(mail.some(function (message) { return message.to === "ada@example.com" && message.raw.includes("Subject: Your Belushi Live order") && !message.raw.includes("has shipped"); }));

var hat = printfulOrderBody({
  sessionId: "cs_test_hat",
  variantId: 12689,
  quantity: 1,
  unitCents: 2499,
  shippingCents: 400,
  placement: "embroidery_front_large",
  printFile: "https://belushi.live/img/print/belushi-live-hat-front.png",
  threadColor: "#A67843",
  recipient: address
});
assert.equal(hat.items[0].files[0].type, "embroidery_front_large");
assert.equal(hat.items[0].files[0].position, undefined);
assert.deepEqual(hat.items[0].options, [{ id: "thread_colors_front_large", value: ["#A67843"] }]);
var houseHat = printfulOrderBody({
  sessionId: "cs_test_house_hat",
  variantId: 12693,
  quantity: 1,
  unitCents: 2499,
  shippingCents: 400,
  placement: "embroidery_front_large",
  printFile: "https://belushi.live/img/print/house-of-belushi-hat-front.png",
  threadColors: ["#FFFFFF", "#A67843"],
  recipient: address
});
assert.equal(houseHat.items[0].files[0].url, "https://belushi.live/img/print/house-of-belushi-hat-front.png");
assert.deepEqual(houseHat.items[0].options, [{ id: "thread_colors_front_large", value: ["#FFFFFF", "#A67843"] }]);

calls = [];
await handlePrintfulWebhook(new Request("https://belushi.live/api/printful-webhook", {
  method: "POST",
  body: JSON.stringify({ data: { order: { id: 4242, status: "shipped" } } })
}), env, route(function () {
  return { status: 200, body: { result: { status: "fulfilled", shipments: [{ carrier: "USPS", tracking_number: "9400", tracking_url: "https://track.example/9400" }] } } };
}));
assert.equal(calls[0].url, "https://api.printful.com/orders/4242");
assert.equal(env.SUBSCRIBERS_DB.rows[0].status, "fulfilled");
assert.equal(env.SUBSCRIBERS_DB.rows[0].tracking_url, "https://track.example/9400");
assert.equal(mail.filter(function (message) { return message.raw.includes("Subject: Shipped:"); }).length, 0);

var beforeShip = mail.length;
await handlePrintfulWebhook(new Request("https://belushi.live/api/printful-webhook", {
  method: "POST",
  body: JSON.stringify({ type: "package_shipped", data: { order: { id: 4243 } } })
}), env, route(function () {
  return { status: 200, body: { result: { status: "fulfilled", shipments: [{ carrier: "USPS", tracking_number: "9400", tracking_url: "https://track.example/9400" }] } } };
}));
await handlePrintfulWebhook(new Request("https://belushi.live/api/printful-webhook", {
  method: "POST",
  body: JSON.stringify({ type: "package_shipped", data: { order: { id: 4243 } } })
}), env, route(function () {
  return { status: 200, body: { result: { status: "fulfilled", shipments: [{ carrier: "USPS", tracking_number: "9400", tracking_url: "https://track.example/9400" }] } } };
}));
assert.equal(mail.length, beforeShip + 2);
var ownerShip = mail.filter(function (message) { return message.raw.includes("Subject: Shipped: Belushi Live order " + confirmedRow.short_id); })[0];
var buyerShip = mail.filter(function (message) { return message.to === "ada@example.com" && message.raw.includes("has shipped"); })[0];
assert.ok(ownerShip.raw.includes("Carrier: USPS"));
assert.ok(ownerShip.raw.includes("Tracking: 9400"));
assert.ok(ownerShip.raw.includes("https://track.example/9400"));
assert.ok(ownerShip.raw.includes("https://belushi.live/shop/order/"));
assert.ok(buyerShip.raw.includes("Carrier: USPS"));
assert.ok(buyerShip.raw.includes("Tracking number: 9400"));
assert.ok(buyerShip.raw.includes("https://track.example/9400"));
assert.ok(buyerShip.raw.includes("Track your order: https://belushi.live/shop/order/"));
assert.ok(buyerShip.raw.includes("Questions? Write support@belushi.live."));
assert.ok(buyerShip.raw.includes("Reply-To: support@belushi.live"));
assert.equal(buyerShip.raw.toLowerCase().includes("printful"), false);
assert.equal(buyerShip.to, "ada@example.com");
assert.equal(mockupUrl("tee", "black"), "https://belushi.live/img/shop/tee-black.webp");
assert.equal(mockupUrl("tee", "french-navy"), "https://belushi.live/img/shop/tee-navy.webp");
assert.equal(mockupUrl("tee", "anthracite"), "https://belushi.live/img/shop/tee-grey.webp");
assert.equal(mockupUrl("hoodie", "black"), "https://belushi.live/img/shop/hoodie-black.webp");
assert.equal(mockupUrl("hoodie", "french-navy"), "https://belushi.live/img/shop/hoodie-navy.webp");
assert.equal(mockupUrl("hoodie", "india-ink-grey"), "https://belushi.live/img/shop/hoodie-india-ink-grey.webp");
assert.equal(mockupUrl("hat", "black"), "https://belushi.live/img/shop/hat-black.webp");
assert.equal(mockupUrl("hat", "charcoal"), "https://belushi.live/img/shop/hat-grey.webp");
assert.equal(mockupUrl("hat", "pacific"), "https://belushi.live/img/shop/hat-pacific.webp");
assert.equal(mockupUrl("house-of-belushi-hat", "black"), "https://belushi.live/img/shop/house-of-belushi-hat-black.webp");
assert.equal(mockupUrl("house-of-belushi-hat", "charcoal"), "https://belushi.live/img/shop/house-of-belushi-hat-charcoal.webp");
assert.equal(mockupUrl("house-of-belushi-hat", "pacific"), "https://belushi.live/img/shop/house-of-belushi-hat-pacific.webp");
assert.equal(mockupUrl("tee", "missing"), "https://belushi.live/img/shop/tee-black.webp");

env.SUBSCRIBERS_DB.rows.push({
  session_id: "cs_wait_track",
  short_id: "ABCD1234",
  email: "ada@example.com",
  name: "Ada Lovelace",
  product: "hat",
  color: "charcoal",
  size: "One size",
  quantity: 1,
  amount_cents: 2999,
  shipping_cents: 400,
  status: "inprocess",
  recipient_json: JSON.stringify({ name: "Ada Lovelace", city: "Nashville", stateCode: "TN", address1: "9 Secret St" }),
  printful_order_id: "8888",
  attempts: 0
});
var beforeWait = mail.filter(function (message) { return message.raw.includes("has shipped"); }).length;
await handlePrintfulWebhook(new Request("https://belushi.live/api/printful-webhook", {
  method: "POST",
  body: JSON.stringify({ type: "package_shipped", data: { order: { id: 8888 } } })
}), env, route(function () {
  return { status: 200, body: { result: { status: "inprocess", shipments: [{ tracking_number: "5555", tracking_url: "https://track.example/5555", carrier: "UPS" }] } } };
}));
assert.equal(mail.filter(function (message) { return message.raw.includes("has shipped"); }).length, beforeWait);
await handlePrintfulWebhook(new Request("https://belushi.live/api/printful-webhook", {
  method: "POST",
  body: JSON.stringify({ type: "package_shipped", data: { order: { id: 8888 } } })
}), env, route(function () {
  return { status: 200, body: { result: { status: "fulfilled", shipments: [{}] } } };
}));
await handlePrintfulWebhook(new Request("https://belushi.live/api/printful-webhook", {
  method: "POST",
  body: JSON.stringify({ type: "order_updated", data: { order: { id: 8888 } } })
}), env, route(function () {
  return { status: 200, body: { result: { status: "fulfilled", shipments: [{ carrier: "UPS", tracking_number: "5555", tracking_url: "https://track.example/5555" }] } } };
}));
await handlePrintfulWebhook(new Request("https://belushi.live/api/printful-webhook", {
  method: "POST",
  body: JSON.stringify({ type: "order_updated", data: { order: { id: 8888 } } })
}), env, route(function () {
  return { status: 200, body: { result: { status: "fulfilled", shipments: [{ carrier: "UPS", tracking_number: "5555", tracking_url: "https://track.example/5555" }] } } };
}));
assert.equal(mail.filter(function (message) { return message.to === "ada@example.com" && message.raw.includes("Tracking number: 5555"); }).length, 1);

var hidden = await handleNotifyTest(new Request("https://belushi.live/api/notify-test", { method: "POST" }), {});
assert.equal(hidden.status, 404);
var wrong = await handleNotifyTest(new Request("https://belushi.live/api/notify-test", {
  method: "POST",
  headers: { "x-admin-token": "nope" }
}), { NOTIFY_TEST_TOKEN: "secret-token" });
assert.equal(wrong.status, 401);
var unavailable = await handleNotifyTest(new Request("https://belushi.live/api/notify-test", {
  method: "POST",
  headers: { "x-admin-token": "secret-token" }
}), { NOTIFY_TEST_TOKEN: "secret-token" });
assert.equal(unavailable.status, 200);
assert.deepEqual(await unavailable.json(), { ok: false, sent: [], error: "ORDER_MAIL is not available" });
env.NOTIFY_TEST_TOKEN = "secret-token";
var tested = await handleNotifyTest(new Request("https://belushi.live/api/notify-test", {
  method: "POST",
  headers: { "x-admin-token": "secret-token" }
}), env);
assert.equal(tested.status, 200);
assert.deepEqual(await tested.json(), { ok: true, sent: ["test"], error: "" });
assert.ok(mail[mail.length - 1].raw.includes("Subject: Belushi Live order alert test"));
assert.ok(mail[mail.length - 1].raw.includes("text/html"));
var quietFetch = async function () { return { ok: false, status: 404, json: async function () { return {}; } }; };
var adaBefore = mail.filter(function (message) { return message.to === "ada@example.com"; }).length;
var resent = await handleNotifyTest(new Request("https://belushi.live/api/notify-test", {
  method: "POST",
  headers: { "x-admin-token": "secret-token", "content-type": "application/json" },
  body: JSON.stringify({ order: env.SUBSCRIBERS_DB.rows[0].short_id, type: "new" })
}), env, quietFetch);
var resentBody = await resent.json();
assert.equal(resent.status, 200);
assert.deepEqual(resentBody.sent, ["new"]);
assert.ok(mail[mail.length - 1].raw.includes("https://belushi.live/img/shop/tee-black.webp"));
assert.equal(mail[mail.length - 1].to, "belushi1@protonmail.com");
assert.equal(mail.filter(function (message) { return message.to === "ada@example.com"; }).length, adaBefore);
var blocked = await handleNotifyTest(new Request("https://belushi.live/api/notify-test", {
  method: "POST",
  headers: { "x-admin-token": "secret-token", "content-type": "application/json" },
  body: JSON.stringify({ order: "ABCD1234", type: "customer-confirmation" })
}), env, quietFetch);
var blockedBody = await blocked.json();
assert.equal(blocked.status, 400);
assert.equal(blockedBody.sent.length, 0);
assert.ok(blockedBody.error.includes("to"));
assert.equal(mail.filter(function (message) { return message.to === "ada@example.com"; }).length, adaBefore);
var preview = await handleNotifyTest(new Request("https://belushi.live/api/notify-test", {
  method: "POST",
  headers: { "x-admin-token": "secret-token", "content-type": "application/json" },
  body: JSON.stringify({ order: "ABCD1234", type: "customer-shipped", to: "owner-preview@example.com" })
}), env, quietFetch);
var previewBody = await preview.json();
assert.deepEqual(previewBody.sent, ["customer-shipped"]);
assert.equal(mail[mail.length - 1].to, "owner-preview@example.com");
assert.equal(mail[mail.length - 1].raw.toLowerCase().includes("printful"), false);
assert.ok(mail[mail.length - 1].raw.includes("https://belushi.live/img/shop/hat-grey.webp"));
assert.equal(mail.filter(function (message) { return message.to === "ada@example.com"; }).length, adaBefore);
env.SUBSCRIBERS_DB.rows.push({
  session_id: "cs_no_track",
  short_id: "EEEE9999",
  email: "ada@example.com",
  name: "Ada Lovelace",
  product: "tee",
  color: "black",
  size: "M",
  quantity: 1,
  amount_cents: 2999,
  shipping_cents: 0,
  status: "draft",
  recipient_json: JSON.stringify({ name: "Ada Lovelace", city: "Austin", stateCode: "TX" }),
  printful_order_id: "9991",
  attempts: 0
});
var skipped = await handleNotifyTest(new Request("https://belushi.live/api/notify-test", {
  method: "POST",
  headers: { "x-admin-token": "secret-token", "content-type": "application/json" },
  body: JSON.stringify({ order: "EEEE9999", type: "customer-shipped", to: "owner-preview@example.com" })
}), env, async function () {
  return { ok: true, status: 200, json: async function () { return { result: { status: "draft", shipments: [] } }; } };
});
var skippedBody = await skipped.json();
assert.equal(skippedBody.ok, false);
assert.equal(skippedBody.sent.length, 0);
assert.ok(skippedBody.error.includes("No tracking"));
var auto = await handleNotifyTest(new Request("https://belushi.live/api/notify-test", {
  method: "POST",
  headers: { "x-admin-token": "secret-token", "content-type": "application/json" },
  body: JSON.stringify({ type: "support-autoreply", to: "owner-preview@example.com", subject: "Where is my order", text: "I need the order status" })
}), env);
var autoBody = await auto.json();
assert.equal(auto.status, 200);
assert.equal(autoBody.topic, "order-status");
assert.deepEqual(autoBody.sent, ["support-autoreply"]);
assert.equal(mail[mail.length - 1].to, "owner-preview@example.com");
assert.ok(mail[mail.length - 1].raw.includes("orders@belushi.live"));
assert.ok(mail[mail.length - 1].raw.includes("Auto-Submitted: auto-replied"));
assert.equal(mail[mail.length - 1].raw.toLowerCase().includes("printful"), false);
var pushingSend = env.ORDER_MAIL.send;
env.ORDER_MAIL = { send: async function () { throw new Error("routing off sk_live_SECRETVALUE"); } };
var mailLogs = [];
var logMail = console.log;
console.log = function (line) { mailLogs.push(String(line)); };
var broken = await handleNotifyTest(new Request("https://belushi.live/api/notify-test", {
  method: "POST",
  headers: { "x-admin-token": "secret-token" }
}), Object.assign({}, env, { NOTIFY_TEST_TOKEN: "secret-token" }));
console.log = logMail;
var brokenBody = await broken.json();
assert.equal(broken.status, 200);
assert.equal(brokenBody.ok, false);
assert.ok(brokenBody.error.includes("[redacted]"));
assert.equal(brokenBody.error.includes("SECRETVALUE"), false);
assert.equal(JSON.stringify(mailLogs).includes("SECRETVALUE"), false);
env.ORDER_MAIL = {
  send: async function (message) {
    if (message.to === "buyer@example.com") throw new Error("E_RECIPIENT_NOT_ALLOWED");
    return pushingSend(message);
  }
};
var rawBuyer = JSON.stringify({
  type: "checkout.session.completed",
  data: { object: {
    id: "cs_test_buyerfail",
    payment_status: "paid",
    amount_total: 2999,
    metadata: { product: "tee", color: "black", size: "M", variant_id: "21323", quantity: "1" },
    customer_details: { email: "buyer@example.com", name: "Buyer Example" },
    shipping_details: { name: "Buyer Example", address: { line1: "2 Side", city: "Nashville", state: "TN", postal_code: "37201", country: "US" } }
  } }
});
var macBuyer = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(stamp + "." + rawBuyer));
var hexBuyer = Array.prototype.map.call(new Uint8Array(macBuyer), function (b) { return b.toString(16).padStart(2, "0"); }).join("");
var buyerLogs = [];
console.log = function (line) { buyerLogs.push(String(line)); };
var buyerPaid = await handleStripeWebhook(signed(rawBuyer, "t=" + stamp + ",v1=" + hexBuyer), env, route(function () {
  return { status: 200, body: { result: { id: 5150, status: "draft" } } };
}), stamp * 1000);
console.log = logMail;
assert.equal(buyerPaid.status, 200);
var failureNote = mail.filter(function (message) { return message.raw.includes("Subject: Customer email failed"); })[0];
assert.ok(failureNote);
assert.equal(failureNote.to, "belushi1@protonmail.com");
assert.ok(failureNote.raw.includes("E_RECIPIENT_NOT_ALLOWED"));
assert.equal(mail.filter(function (message) { return message.to === "buyer@example.com"; }).length, 0);
assert.ok(buyerLogs.some(function (line) { return line.includes("E_RECIPIENT_NOT_ALLOWED"); }));
var expressCalls = [];
var expressFetch = route(function (url) {
  expressCalls.push(String(url));
  if (String(url).indexOf("payment_intents/pi_express_paid") !== -1) {
    return {
      status: 200,
      body: {
        id: "pi_express_paid",
        status: "succeeded",
        amount: 3494,
        receipt_email: "wallet@example.com",
        shipping: {
          name: "Wallet Buyer",
          phone: "",
          address: { line1: "9 Wallet St", city: "Austin", state: "TX", postal_code: "78701", country: "US" }
        },
        metadata: { checkout: "express", product: "tee", color: "black", size: "M", quantity: "1", variant_id: "21323", shipping_cents: "495" }
      }
    };
  }
  return { status: 200, body: { result: { id: 6161, status: "draft" } } };
});
var thanks = await handleThanks(new Request("https://belushi.live/api/shop/thanks?session_id=pi_express_paid"), env, expressFetch);
var thanksBody = await thanks.json();
assert.equal(thanks.status, 200);
assert.equal(thanksBody.ok, true);
assert.equal(thanksBody.name, "Wallet Buyer");
var expressRow = env.SUBSCRIBERS_DB.rows.filter(function (row) { return row.session_id === "pi_express_paid"; })[0];
assert.equal(expressRow.printful_order_id, "6161");
assert.equal(expressCalls.filter(function (url) { return url.indexOf("api.printful.com/orders") !== -1; }).length, 1);
var thanksAgain = await handleThanks(new Request("https://belushi.live/api/shop/thanks?session_id=pi_express_paid"), env, expressFetch);
assert.equal(thanksAgain.status, 200);
assert.equal(expressCalls.filter(function (url) { return url.indexOf("api.printful.com/orders") !== -1; }).length, 1);
var expressRaw = JSON.stringify({
  type: "payment_intent.succeeded",
  data: { object: {
    id: "pi_express_paid",
    status: "succeeded",
    amount: 3494,
    receipt_email: "wallet@example.com",
    shipping: { name: "Wallet Buyer", address: { line1: "9 Wallet St", city: "Austin", state: "TX", postal_code: "78701", country: "US" } },
    metadata: { checkout: "express", product: "tee", color: "black", size: "M", quantity: "1", variant_id: "21323", shipping_cents: "495" }
  } }
});
var expressMac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(stamp + "." + expressRaw));
var expressHex = Array.prototype.map.call(new Uint8Array(expressMac), function (b) { return b.toString(16).padStart(2, "0"); }).join("");
var expressHook = await handleStripeWebhook(signed(expressRaw, "t=" + stamp + ",v1=" + expressHex), env, expressFetch, stamp * 1000);
assert.equal(expressHook.status, 200);
assert.equal(expressCalls.filter(function (url) { return url.indexOf("api.printful.com/orders") !== -1; }).length, 1);

console.log("fulfillment tests passed");
