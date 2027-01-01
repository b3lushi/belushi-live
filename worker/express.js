import {
  checkoutAmount,
  checkoutEnabled,
  fetchRates,
  findVariant,
  normalizeAddress,
  readJson,
  rememberCheckout
} from "./fulfillment.js";

var SHIP_ERROR = "We couldn't price shipping to that address.";
var domainReady = false;

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}

function secret(env, name) {
  return String((env && env[name]) || "").trim();
}

function publishableKey(env) {
  return secret(env, "STRIPE_PUBLISHABLE_KEY");
}

var STATE_NAMES = { ALABAMA:"AL", ALASKA:"AK", ARIZONA:"AZ", ARKANSAS:"AR", CALIFORNIA:"CA", COLORADO:"CO", CONNECTICUT:"CT", DELAWARE:"DE", "DISTRICT OF COLUMBIA":"DC", FLORIDA:"FL", GEORGIA:"GA", HAWAII:"HI", IDAHO:"ID", ILLINOIS:"IL", INDIANA:"IN", IOWA:"IA", KANSAS:"KS", KENTUCKY:"KY", LOUISIANA:"LA", MAINE:"ME", MARYLAND:"MD", MASSACHUSETTS:"MA", MICHIGAN:"MI", MINNESOTA:"MN", MISSISSIPPI:"MS", MISSOURI:"MO", MONTANA:"MT", NEBRASKA:"NE", NEVADA:"NV", "NEW HAMPSHIRE":"NH", "NEW JERSEY":"NJ", "NEW MEXICO":"NM", "NEW YORK":"NY", "NORTH CAROLINA":"NC", "NORTH DAKOTA":"ND", OHIO:"OH", OKLAHOMA:"OK", OREGON:"OR", PENNSYLVANIA:"PA", "RHODE ISLAND":"RI", "SOUTH CAROLINA":"SC", "SOUTH DAKOTA":"SD", TENNESSEE:"TN", TEXAS:"TX", UTAH:"UT", VERMONT:"VT", VIRGINIA:"VA", WASHINGTON:"WA", "WEST VIRGINIA":"WV", WISCONSIN:"WI", WYOMING:"WY" };

function withStateCode(data) {
  if (!data) return data;
  var state = String(data.state || "").trim();
  var code = STATE_NAMES[state.toUpperCase()];
  if (!code) return data;
  return Object.assign({}, data, { state: code });
}

function quoteAddress(data) {
  data = withStateCode(data);
  var full = normalizeAddress(data);
  if (full) return full;
  if (!data) return null;
  var stateCode = String(data.state || "").trim().toUpperCase();
  var zip = String(data.zip || "").trim();
  var city = String(data.city || "").trim().slice(0, 80);
  if (!city || !/^[A-Z]{2}$/.test(stateCode) || !/^\d{5}(-\d{4})?$/.test(zip)) return null;
  if (data.country && String(data.country).toUpperCase() !== "US") return null;
  return {
    name: String(data.name || "Customer").trim().slice(0, 80) || "Customer",
    address1: String(data.address1 || "Address pending").trim().slice(0, 120) || "Address pending",
    address2: "",
    city: city,
    stateCode: stateCode,
    zip: zip,
    countryCode: "US",
    email: String(data.email || "quote@belushi.live").trim().toLowerCase(),
    phone: ""
  };
}

async function stripeForm(env, path, pairs, doFetch) {
  var body = pairs.map(function (pair) {
    return encodeURIComponent(pair[0]) + "=" + encodeURIComponent(pair[1]);
  }).join("&");
  var res = await doFetch("https://api.stripe.com/v1/" + path, {
    method: "POST",
    headers: {
      authorization: "Bearer " + secret(env, "STRIPE_SECRET_KEY"),
      "content-type": "application/x-www-form-urlencoded"
    },
    body: body
  });
  var payload = await res.json().catch(function () { return {}; });
  return { ok: res.ok, status: res.status, payload: payload };
}

export async function registerExpressDomain(env, fetchImpl) {
  if (domainReady || !secret(env, "STRIPE_SECRET_KEY")) return { ok: domainReady };
  var doFetch = fetchImpl || fetch;
  var created = await stripeForm(env, "payment_method_domains", [["domain_name", "belushi.live"]], doFetch);
  if (created.ok || (created.payload && created.payload.error && /already/i.test(created.payload.error.message || ""))) {
    domainReady = true;
    return { ok: true, domain: created.payload };
  }
  return { ok: false, status: created.status, error: created.payload && created.payload.error && created.payload.error.message };
}

export async function handleExpressConfig(env, fetchImpl) {
  var key = publishableKey(env);
  if (!checkoutEnabled(env) || !key) return json({ ok: false, enabled: false });
  try { await registerExpressDomain(env, fetchImpl); } catch (e) {}
  return json({ ok: true, enabled: true, publishableKey: key });
}

export async function handleExpressShipping(request, env, fetchImpl) {
  if (!checkoutEnabled(env)) return json({ ok: false, error: "Checkout is not open yet." }, 503);
  var data = await readJson(request);
  var variant = data && findVariant(data.product, data.color, data.size);
  var amount = variant && checkoutAmount(variant.product, data.quantity, variant.size);
  var address = quoteAddress(data);
  if (!variant || !amount || !address) return json({ ok: false, error: "Check the address, color, and size." }, 400);
  var quoted = await fetchRates(env, variant, amount.quantity, address, fetchImpl || fetch);
  if (!quoted.ok) return json({ ok: false, error: SHIP_ERROR }, 400);
  return json({
    ok: true,
    rates: quoted.rates,
    retailCents: amount.unitCents * amount.quantity
  });
}

export function expressIntentForm(selection) {
  var address = selection.address;
  var pairs = [
    ["amount", String(selection.amountCents)],
    ["currency", "usd"],
    ["automatic_payment_methods[enabled]", "true"],
    ["receipt_email", address.email],
    ["shipping[name]", address.name],
    ["shipping[address][line1]", address.address1],
    ["shipping[address][city]", address.city],
    ["shipping[address][state]", address.stateCode],
    ["shipping[address][postal_code]", address.zip],
    ["shipping[address][country]", "US"],
    ["metadata[checkout]", "express"],
    ["metadata[product]", selection.product],
    ["metadata[variant_id]", String(selection.variantId)],
    ["metadata[color]", selection.color],
    ["metadata[size]", selection.size],
    ["metadata[quantity]", String(selection.quantity)],
    ["metadata[shipping_cents]", String(selection.shippingCents)]
  ];
  if (address.address2) pairs.push(["shipping[address][line2]", address.address2]);
  if (address.phone) pairs.push(["shipping[phone]", address.phone]);
  return pairs;
}

export async function handleExpressIntent(request, env, fetchImpl) {
  if (!checkoutEnabled(env)) return json({ ok: false, error: "Checkout is not open yet." }, 503);
  var data = withStateCode(await readJson(request));
  var variant = data && findVariant(data.product, data.color, data.size);
  var amount = variant && checkoutAmount(variant.product, data.quantity, variant.size);
  var address = normalizeAddress(data);
  if (!variant || !amount || !address) return json({ ok: false, error: "Check the address, color, and size." }, 400);
  var doFetch = fetchImpl || fetch;
  var quoted = await fetchRates(env, variant, amount.quantity, address, doFetch);
  if (!quoted.ok) return json({ ok: false, error: SHIP_ERROR }, 400);
  var picked = quoted.rates.filter(function (rate) { return rate.id === String(data.rateId || "").toUpperCase(); })[0];
  if (!picked) return json({ ok: false, error: "Choose a shipping option again." }, 400);
  var total = amount.unitCents * amount.quantity + picked.amountCents;
  var created = await stripeForm(env, "payment_intents", expressIntentForm({
    product: variant.product.id,
    variantId: variant.variantId,
    color: variant.color,
    size: variant.size,
    quantity: amount.quantity,
    shippingCents: picked.amountCents,
    amountCents: total,
    address: address
  }), doFetch);
  var intent = created.payload || {};
  if (!created.ok || !intent.client_secret || !intent.id) {
    return json({ ok: false, error: "Checkout could not start. Please try again." }, 502);
  }
  var stored = await rememberCheckout(env, intent.id, variant, amount, address, picked.amountCents);
  if (!stored) return json({ ok: false, error: "Checkout could not start. Please try again." }, 500);
  return json({
    ok: true,
    clientSecret: intent.client_secret,
    paymentIntentId: intent.id,
    amountCents: total,
    shippingCents: picked.amountCents
  });
}
