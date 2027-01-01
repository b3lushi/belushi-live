import assert from "node:assert/strict";
import { register } from "node:module";
import { expressIntentForm, handleExpressIntent, handleExpressShipping, handleExpressConfig } from "./express.js";
import { sessionFromPaymentIntent } from "./fulfillment.js";

register("./json-import-hook.mjs", { parentURL: import.meta.url });

var form = expressIntentForm({
  product: "tee",
  variantId: 21322,
  color: "black",
  size: "S",
  quantity: 1,
  shippingCents: 499,
  amountCents: 3498,
  address: {
    name: "Ada Lovelace",
    address1: "1 Market St",
    address2: "",
    city: "San Francisco",
    stateCode: "CA",
    zip: "94105",
    email: "ada@example.com",
    phone: ""
  }
});
var encoded = form.map(function (pair) { return pair[0] + "=" + pair[1]; }).join("&");
assert.match(encoded, /automatic_payment_methods\[enabled\]=true/);
assert.match(encoded, /amount=3498/);
assert.match(encoded, /metadata\[checkout\]=express/);
assert.equal(encoded.indexOf("sk_"), -1);

var mapped = sessionFromPaymentIntent({
  id: "pi_test_123",
  status: "succeeded",
  amount: 3498,
  receipt_email: "ada@example.com",
  shipping: { name: "Ada Lovelace", address: { line1: "1 Market St", city: "San Francisco", state: "CA", postal_code: "94105", country: "US" } },
  metadata: { checkout: "express", product: "tee", color: "black", size: "S", quantity: "1", variant_id: "21322", shipping_cents: "499" }
});
assert.equal(mapped.id, "pi_test_123");
assert.equal(mapped.payment_status, "paid");
assert.equal(mapped.shipping_cost.amount_total, 499);
assert.equal(mapped.customer_details.email, "ada@example.com");

function env() {
  return {
    STRIPE_SECRET_KEY: "sk_test_example",
    STRIPE_PUBLISHABLE_KEY: "pk_test_example",
    PRINTFUL_API_TOKEN: "printful",
    SUBSCRIBERS_DB: memoryDb()
  };
}

function memoryDb() {
  var rows = [];
  return {
    rows: rows,
    prepare(sql) {
      var args = [];
      var api = {
        bind() { args = Array.prototype.slice.call(arguments); return api; },
        async first() { return null; },
        async run() {
          if (sql.indexOf("INSERT INTO orders") !== -1) rows.push(args[0]);
          return { meta: { changes: 1 } };
        }
      };
      return api;
    }
  };
}

function route(handler) {
  return async function (url, options) {
    var body = handler(String(url), options || {});
    return {
      ok: body.status >= 200 && body.status < 300,
      status: body.status,
      json: async function () { return body.body; }
    };
  };
}

var shipping = await handleExpressShipping(new Request("https://belushi.live/api/express/shipping", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ product: "tee", color: "black", size: "S", quantity: 1, city: "San Francisco", state: "California", zip: "94105", country: "US" })
}), env(), route(function (url) {
  assert.match(url, /shipping\/rates/);
  return { status: 200, body: { result: [{ id: "STANDARD", name: "Standard", rate: "4.99", currency: "USD", minDeliveryDays: 3, maxDeliveryDays: 6 }] } };
}));
var shippingBody = await shipping.json();
assert.equal(shipping.status, 200);
assert.equal(shippingBody.ok, true);
assert.equal(shippingBody.retailCents, 2999);
assert.equal(shippingBody.rates[0].amountCents, 499);

var bad = await handleExpressShipping(new Request("https://belushi.live/api/express/shipping", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ product: "tee", color: "black", size: "S", quantity: 1, city: "San Francisco", state: "CA", zip: "bad", country: "US" })
}), env(), route(function () { return { status: 500, body: {} }; }));
assert.equal(bad.status, 400);

var dbEnv = env();
var intent = await handleExpressIntent(new Request("https://belushi.live/api/express/intent", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    product: "tee", color: "black", size: "S", quantity: 1, rateId: "STANDARD",
    name: "Ada Lovelace", address1: "1 Market St", city: "San Francisco", state: "CA", zip: "94105", email: "ada@example.com"
  })
}), dbEnv, route(function (url, options) {
  if (String(url).indexOf("shipping/rates") !== -1) {
    return { status: 200, body: { result: [{ id: "STANDARD", name: "Standard", rate: "4.99", currency: "USD" }] } };
  }
  assert.match(String(url), /payment_intents/);
  assert.match(String(options.body), /automatic_payment_methods%5Benabled%5D=true/);
  assert.match(String(options.body), /amount=3498/);
  return { status: 200, body: { id: "pi_test_order", client_secret: "pi_test_order_secret" } };
}));
var intentBody = await intent.json();
assert.equal(intent.status, 200);
assert.equal(intentBody.paymentIntentId, "pi_test_order");
assert.equal(intentBody.amountCents, 3498);
assert.equal(dbEnv.SUBSCRIBERS_DB.rows[0], "pi_test_order");

var config = await handleExpressConfig({ STRIPE_SECRET_KEY: "sk_test_example", PRINTFUL_API_TOKEN: "printful" });
assert.equal((await config.json()).enabled, false);

console.log("express checkout tests passed");
