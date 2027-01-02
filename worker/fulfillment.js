import shop from "../data/shop.json" with { type: "json" };
import { buildSupportPreview } from "./support-reply.js";
import {
  customerConfirmationMail,
  customerSendFailedMail,
  customerShippedMail,
  describeOrder,
  failedOrderMail,
  newOrderMail,
  paidMail,
  sendOrderMail,
  shippedMail,
  testMail
} from "./order-mail.js";

var EXTERNAL_ID_MAX = 32;
var SHIP_ERROR = "We couldn't price shipping to that address.";
var STATES = { AL:1, AK:1, AZ:1, AR:1, CA:1, CO:1, CT:1, DE:1, DC:1, FL:1, GA:1, HI:1, ID:1, IL:1, IN:1, IA:1, KS:1, KY:1, LA:1, ME:1, MD:1, MA:1, MI:1, MN:1, MS:1, MO:1, MT:1, NE:1, NV:1, NH:1, NJ:1, NM:1, NY:1, NC:1, ND:1, OH:1, OK:1, OR:1, PA:1, RI:1, SC:1, SD:1, TN:1, TX:1, UT:1, VT:1, VA:1, WA:1, WV:1, WI:1, WY:1 };
var WINDOW_MS = 10 * 60 * 1000;
var MAX_LOOKUPS = 8;
var lookups = new Map();
var schemaReady = null;
var scopeCache = { at: 0, ok: false };

export function shopCatalog() {
  return {
    currency: shop.currency,
    products: shop.products.map(function (product) {
      return {
        id: product.id,
        name: product.name,
        retailPrice: product.retailPrice,
        sizePrices: product.sizePrices || null,
        colors: product.colors.map(function (color) {
          return {
            id: color.id,
            label: color.label,
            swatch: color.swatch,
            image: color.image,
            sizeImages: color.sizeImages || null,
            sizes: Object.keys(color.sizes)
          };
        })
      };
    })
  };
}

export function findProduct(productId) {
  return shop.products.filter(function (item) { return item.id === productId; })[0] || null;
}

// The BL hat is no longer sold. Keep its Printful mapping so a checkout that was already paid can still be fulfilled.
var RETIRED_HAT = {
  id: "hat",
  name: "Belushi Live Hat",
  technique: "embroidery",
  placement: "embroidery_front_large",
  threadColor: "#A67843",
  retailPrice: 24.99,
  printFile: "https://belushi.live/img/print/belushi-live-hat-front.png",
  colors: [
    { id: "black", label: "Black", sizes: { "One size": 12689 } },
    { id: "charcoal", label: "Charcoal", sizes: { "One size": 12690 } },
    { id: "pacific", label: "Pacific", sizes: { "One size": 12693 } }
  ]
};

function findFulfillmentProduct(productId) {
  return findProduct(productId) || (productId === "hat" ? RETIRED_HAT : null);
}

function findFulfillmentVariant(productId, colorId, size) {
  var product = findFulfillmentProduct(productId);
  if (!product) return null;
  var color = product.colors.filter(function (item) { return item.id === colorId; })[0];
  if (!color || !color.sizes[size]) return null;
  return { product: product, color: color.id, label: color.label, size: size, variantId: color.sizes[size], printFile: product.printFile };
}

export function checkoutEnabled(env) {
  return !!(secret(env, "STRIPE_SECRET_KEY") && secret(env, "PRINTFUL_API_TOKEN"));
}

export function findVariant(productId, colorId, size) {
  var product = findProduct(productId);
  if (!product) return null;
  var color = product.colors.filter(function (item) { return item.id === colorId; })[0];
  if (!color || !color.sizes[size]) return null;
  var printFile = color.printFile || (product.printFiles && product.printFiles[size]) || product.printFile;
  return { product: product, color: color.id, label: color.label, size: size, variantId: color.sizes[size], printFile: printFile };
}

// Checkouts opened before the January 2027 US switch carry the old Printful variant.
// Honor those paid checkouts with a US-fulfilled replacement in the same color and size.
// Printful 824 has no 3XL; those previous checkouts use the 100% organic Printful 818.
var LEGACY_VARIANTS = {
  "11869": ["tee", "black", "S", 21322],
  "11870": ["tee", "black", "M", 21323],
  "11871": ["tee", "black", "L", 21324],
  "11872": ["tee", "black", "XL", 21325],
  "11873": ["tee", "black", "2XL", 21326],
  "17229": ["tee", "black", "3XL", 21231],
  "11879": ["tee", "french-navy", "S", 21332],
  "11880": ["tee", "french-navy", "M", 21333],
  "11881": ["tee", "french-navy", "L", 21334],
  "11882": ["tee", "french-navy", "XL", 21335],
  "11883": ["tee", "french-navy", "2XL", 21336],
  "17231": ["tee", "french-navy", "3XL", 21240],
  "12424": ["tee", "anthracite", "S", 21317],
  "12425": ["tee", "anthracite", "M", 21318],
  "12426": ["tee", "anthracite", "L", 21319],
  "12427": ["tee", "anthracite", "XL", 21320],
  "12428": ["tee", "anthracite", "2XL", 21321],
  "12372": ["hoodie", "black", "S", 21038],
  "12373": ["hoodie", "black", "M", 21042],
  "12374": ["hoodie", "black", "L", 21046],
  "12375": ["hoodie", "black", "XL", 21050],
  "12376": ["hoodie", "black", "2XL", 21054],
  "12387": ["hoodie", "french-navy", "S", 21039],
  "12388": ["hoodie", "french-navy", "M", 21043],
  "12389": ["hoodie", "french-navy", "L", 21047],
  "12390": ["hoodie", "french-navy", "XL", 21051],
  "12391": ["hoodie", "french-navy", "2XL", 21055],
};

function legacyVariant(productId, colorId, size, oldId) {
  var old = Object.prototype.hasOwnProperty.call(LEGACY_VARIANTS, String(oldId)) ? LEGACY_VARIANTS[String(oldId)] : null;
  if (!old || old[0] !== productId || old[1] !== colorId || old[2] !== size) return null;
  var product = findProduct(productId);
  var color = product && product.colors.filter(function (item) { return item.id === colorId; })[0];
  if (!product || !color) return null;
  return { product: product, color: color.id, label: color.label, size: size, variantId: old[3] };
}

// Keep the price recorded when checkout started, even if the catalog price has since changed.
function storedAmount(amount, quantity, totalCents, shippingCents) {
  if (!amount || totalCents == null || shippingCents == null) return amount;
  var unit = (Number(totalCents) - Number(shippingCents)) / quantity;
  if (!Number.isInteger(unit) || unit < 0) return amount;
  return { quantity: amount.quantity, unitCents: unit };
}

export function priceCents(value) {
  var parts = Number(value).toFixed(2).split(".");
  return Number(parts[0]) * 100 + Number(parts[1]);
}

export function checkoutAmount(product, quantity, size) {
  var qty = normalizeQuantity(quantity);
  if (!product || !qty) return null;
  var price = product.retailPrice;
  if (product.sizePrices) {
    if (!size || product.sizePrices[size] == null) return null;
    price = product.sizePrices[size];
  }
  return { quantity: qty, unitCents: priceCents(price) };
}

export function presentRates(list) {
  var parsed = (list || []).map(parseRate).filter(Boolean);
  var standard = parsed.filter(function (rate) { return rate.id === "STANDARD"; })[0] || parsed[0];
  if (!standard) return [];
  var chosen = [standard];
  parsed.forEach(function (rate) {
    if (rate.id === standard.id) return;
    var cheaper = rate.amountCents < standard.amountCents;
    var faster = rate.maxDays && standard.maxDays && rate.maxDays < standard.maxDays;
    if (cheaper || faster) chosen.push(rate);
  });
  return chosen.map(function (rate) {
    return { id: rate.id, label: rate.label, amountCents: rate.amountCents };
  });
}

export function checkoutForm(selection) {
  var product = findProduct(selection.product);
  var amount = product && checkoutAmount(product, selection.quantity, selection.size);
  var variant = product && findVariant(selection.product, selection.color, selection.size);
  var address = selection.address;
  if (!amount || !variant || !address || typeof selection.shippingCents !== "number") return null;
  var pairs = [
    ["mode", "payment"],
    ["success_url", "https://belushi.live/shop/thanks/?session_id={CHECKOUT_SESSION_ID}"],
    ["cancel_url", "https://belushi.live/shop/"],
    ["customer_email", address.email],
    ["line_items[0][quantity]", String(amount.quantity)],
    ["line_items[0][price_data][currency]", shop.currency],
    ["line_items[0][price_data][unit_amount]", String(amount.unitCents)],
    ["line_items[0][price_data][product_data][name]", product.name],
    ["line_items[0][price_data][product_data][description]", variant.label + " / " + variant.size],
    ["shipping_options[0][shipping_rate_data][type]", "fixed_amount"],
    ["shipping_options[0][shipping_rate_data][fixed_amount][amount]", String(selection.shippingCents)],
    ["shipping_options[0][shipping_rate_data][fixed_amount][currency]", "usd"],
    ["shipping_options[0][shipping_rate_data][display_name]", selection.shippingLabel],
    ["payment_intent_data[shipping][name]", address.name],
    ["payment_intent_data[shipping][address][line1]", address.address1],
    ["payment_intent_data[shipping][address][city]", address.city],
    ["payment_intent_data[shipping][address][state]", address.stateCode],
    ["payment_intent_data[shipping][address][postal_code]", address.zip],
    ["payment_intent_data[shipping][address][country]", "US"],
    ["metadata[product]", product.id],
    ["metadata[variant_id]", String(variant.variantId)],
    ["metadata[color]", variant.color],
    ["metadata[size]", variant.size],
    ["metadata[quantity]", String(amount.quantity)]
  ];
  if (address.address2) pairs.push(["payment_intent_data[shipping][address][line2]", address.address2]);
  if (address.phone) pairs.push(["payment_intent_data[shipping][phone]", address.phone]);
  return pairs.map(function (pair) {
    return encodeURIComponent(pair[0]) + "=" + encodeURIComponent(pair[1]);
  }).join("&");
}

export function sanitizeExternalId(sessionId) {
  var cleaned = String(sessionId || "").replace(/[^A-Za-z0-9_-]/g, "");
  if (!cleaned) return "";
  return cleaned.length <= EXTERNAL_ID_MAX ? cleaned : cleaned.slice(-EXTERNAL_ID_MAX);
}

export function money(cents) {
  return (Math.round(cents) / 100).toFixed(2);
}

export function printfulOrderBody(input) {
  var qty = input.quantity;
  var unit = money(input.unitCents);
  var shipping = money(input.shippingCents);
  var subtotal = money(input.unitCents * qty);
  return {
    external_id: sanitizeExternalId(input.sessionId),
    recipient: {
      name: input.recipient.name,
      address1: input.recipient.address1,
      address2: input.recipient.address2 || "",
      city: input.recipient.city,
      state_code: input.recipient.stateCode,
      zip: input.recipient.zip,
      country_code: input.recipient.countryCode,
      email: input.recipient.email,
      phone: input.recipient.phone || ""
    },
    items: [orderItem(input, unit, qty)],
    packing_slip: {
      store_name: "Belushi Live",
      message: "Thank you for supporting Belushi Live."
    },
    retail_costs: {
      currency: "USD",
      subtotal: subtotal,
      discount: "0.00",
      shipping: shipping,
      tax: "0.00"
    }
  };
}

export function threadOptionId(placement) {
  return placement === "embroidery_front_large" ? "thread_colors_front_large" : "thread_colors";
}

function orderItem(input, unit, qty) {
  var item = {
    variant_id: input.variantId,
    quantity: qty,
    files: [{ type: input.placement || "front", url: input.printFile }],
    retail_price: unit
  };
  var threads = Array.isArray(input.threadColors) && input.threadColors.length ? input.threadColors : (input.threadColor ? [input.threadColor] : []);
  if (threads.length) item.options = [{ id: threadOptionId(input.placement), value: threads }];
  return item;
}

function parseRate(rate) {
  if (!rate || rate.rate == null || !rate.id) return null;
  var cents = priceCents(rate.rate);
  if (cents < 0) return null;
  var id = String(rate.id).toUpperCase();
  var kind = id === "STANDARD" ? "Standard" : (id.indexOf("FAST") !== -1 || id.indexOf("EXPRESS") !== -1 || id.indexOf("PRIORITY") !== -1 ? "Faster" : "Economy");
  var min = Number(rate.minDeliveryDays) || 0;
  var max = Number(rate.maxDeliveryDays) || min;
  var days = min && max ? " (" + min + "\u2013" + max + " business days)" : "";
  return { id: id, label: kind + days, amountCents: cents, maxDays: max };
}

export async function verifyStripeSignature(rawBody, header, secret, nowMs) {
  var parts = {};
  String(header || "").split(",").forEach(function (piece) {
    var idx = piece.indexOf("=");
    if (idx > 0) parts[piece.slice(0, idx)] = piece.slice(idx + 1);
  });
  var stamp = Number(parts.t);
  var given = parts.v1 || "";
  if (!stamp || !given || !secret) return false;
  var now = typeof nowMs === "number" ? nowMs : Date.now();
  if (Math.abs(now - stamp * 1000) > 5 * 60 * 1000) return false;
  var key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  var mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(stamp + "." + rawBody));
  var hex = Array.prototype.map.call(new Uint8Array(mac), function (b) {
    return b.toString(16).padStart(2, "0");
  }).join("");
  return timingSafeEqual(hex, given);
}

export async function shortOrderId(sessionId) {
  var digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(sessionId)));
  return Array.prototype.map.call(new Uint8Array(digest).slice(0, 4), function (b) {
    return b.toString(16).padStart(2, "0");
  }).join("").toUpperCase();
}

export function resetFulfillment() {
  lookups = new Map();
  schemaReady = null;
  scopeCache = { at: 0, ok: false };
}

export function tooManyLookups(ip, now) {
  var key = ip || "unknown";
  var stamp = typeof now === "number" ? now : Date.now();
  var recent = (lookups.get(key) || []).filter(function (time) { return stamp - time < WINDOW_MS; });
  if (recent.length >= MAX_LOOKUPS) {
    lookups.set(key, recent);
    return true;
  }
  recent.push(stamp);
  lookups.set(key, recent);
  return false;
}

export async function handleShopGet() {
  var body = shopCatalog();
  return json(body);
}

export async function handleShopGetWithEnv() {
  return json(shopCatalog());
}

export async function handleShopStatus(env, fetchImpl, nowMs) {
  var now = typeof nowMs === "number" ? nowMs : Date.now();
  return json({
    printful: await printfulLive(env, fetchImpl || fetch, now),
    stripe: !!secret(env, "STRIPE_SECRET_KEY"),
    stripeWebhook: !!secret(env, "STRIPE_WEBHOOK_SECRET"),
    db: await dbLive(env)
  });
}

async function printfulLive(env, doFetch, now) {
  if (!secret(env, "PRINTFUL_API_TOKEN")) return false;
  if (scopeCache.at && now - scopeCache.at < 5 * 60 * 1000) return scopeCache.ok;
  var ok = false;
  try {
    var res = await doFetch("https://api.printful.com/oauth/scopes", {
      headers: { authorization: "Bearer " + secret(env, "PRINTFUL_API_TOKEN") }
    });
    ok = res.status === 200;
  } catch (e) {
    ok = false;
  }
  scopeCache = { at: now, ok: ok };
  return ok;
}

async function dbLive(env) {
  var db = env && env.SUBSCRIBERS_DB;
  if (!db || typeof db.prepare !== "function") return false;
  try {
    await db.prepare("SELECT 1 AS ok").first();
    return true;
  } catch (e) {
    return false;
  }
}

export async function handleShippingQuote(request, env, fetchImpl) {
  if (!secret(env, "PRINTFUL_API_TOKEN")) return json({ ok: false, error: SHIP_ERROR }, 503);
  var data = await readJson(request);
  var variant = data && findVariant(data.product, data.color, data.size);
  var amount = variant && checkoutAmount(variant.product, data.quantity, variant.size);
  var address = normalizeAddress(data);
  if (!variant || !amount || !address) return json({ ok: false, error: "Check the address, color, and size." }, 400);
  var quoted = await fetchRates(env, variant, amount.quantity, address, fetchImpl || fetch);
  if (!quoted.ok) return json({ ok: false, error: SHIP_ERROR }, 400);
  return json({
    ok: true,
    rates: quoted.rates,
    retailCents: amount.unitCents * amount.quantity
  });
}

function redactStripeLog(message) {
  return String(message || "").replace(/(?:sk_|rk_)[A-Za-z0-9_]*/g, "[redacted]").slice(0, 200);
}

function stripeDiagField(value) {
  if (value == null) return value;
  var text = String(value);
  if (text.indexOf("sk_") !== -1 || text.indexOf("rk_") !== -1) return undefined;
  return value;
}

export async function handleCheckout(request, env, fetchImpl) {
  if (!checkoutEnabled(env)) return json({ ok: false, error: "Checkout is not open yet." }, 503);
  var data = await readJson(request);
  var variant = data && findVariant(data.product, data.color, data.size);
  var amount = variant && checkoutAmount(variant.product, data.quantity, variant.size);
  var address = normalizeAddress(data);
  if (!variant || !amount || !address) return json({ ok: false, error: "Check the address, color, and size." }, 400);
  var doFetch = fetchImpl || fetch;
  var quoted = await fetchRates(env, variant, amount.quantity, address, doFetch);
  if (!quoted.ok) return json({ ok: false, error: SHIP_ERROR }, 400);
  var picked = quoted.rates.filter(function (rate) { return rate.id === String(data.rateId || "").toUpperCase(); })[0];
  if (!picked) return json({ ok: false, error: "Choose a shipping option again." }, 400);
  var form = checkoutForm({
    product: variant.product.id,
    color: variant.color,
    size: variant.size,
    quantity: amount.quantity,
    shippingCents: picked.amountCents,
    shippingLabel: picked.label,
    address: address
  });
  var res = await doFetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      authorization: "Bearer " + secret(env, "STRIPE_SECRET_KEY"),
      "content-type": "application/x-www-form-urlencoded"
    },
    body: form
  });
  var payload = await res.json().catch(function () { return {}; });
  if (!res.ok || !payload.url || !payload.id) {
    var stripeError = payload.error || {};
    console.log(redactStripeLog(stripeError.message));
    return json({
      ok: false,
      error: "Checkout could not start. Please try again.",
      stripe: {
        status: res.status,
        type: stripeDiagField(stripeError.type),
        code: stripeDiagField(stripeError.code),
        param: stripeDiagField(stripeError.param)
      }
    }, 502);
  }
  var stored = await rememberCheckout(env, payload.id, variant, amount, address, picked.amountCents);
  if (!stored) return json({ ok: false, error: "Checkout could not start. Please try again." }, 500);
  return json({ ok: true, url: payload.url });
}

export async function handleStripeWebhook(request, env, fetchImpl, nowMs, ctx) {
  var raw = await request.text();
  var ok = await verifyStripeSignature(raw, request.headers.get("stripe-signature"), secret(env, "STRIPE_WEBHOOK_SECRET"), nowMs);
  if (!ok) return json({ ok: false }, 400);
  var event = JSON.parse(raw);
  if (event && event.type === "payment_intent.succeeded") {
    var intent = event.data && event.data.object;
    if (!intent || intent.status !== "succeeded" || !intent.id || !intent.metadata || intent.metadata.checkout !== "express") {
      return json({ ok: true });
    }
    var expressSession = sessionFromPaymentIntent(intent);
    var expressPlaced = await placePaidOrder(expressSession, env, fetchImpl || fetch, ctx);
    await sendCustomerConfirmation(expressSession, env, ctx);
    return json({ ok: true, status: expressPlaced });
  }
  if (!event || event.type !== "checkout.session.completed") return json({ ok: true });
  var session = event.data && event.data.object;
  if (!session || session.payment_status !== "paid" || !session.id) return json({ ok: true });
  var placed = await placePaidOrder(session, env, fetchImpl || fetch, ctx);
  await sendCustomerConfirmation(session, env, ctx);
  return json({ ok: true, status: placed });
}

export function sessionFromPaymentIntent(intent) {
  var shipping = (intent && intent.shipping) || {};
  var address = shipping.address || {};
  return {
    id: intent.id,
    payment_status: "paid",
    amount_total: intent.amount,
    customer_email: intent.receipt_email || "",
    customer_details: {
      email: intent.receipt_email || "",
      name: shipping.name || "",
      phone: shipping.phone || ""
    },
    shipping_details: {
      name: shipping.name || "",
      address: address
    },
    shipping_cost: { amount_total: Number(intent.metadata && intent.metadata.shipping_cents) || 0 },
    metadata: intent.metadata || {}
  };
}

export async function placePaidOrder(session, env, doFetch, ctx) {
  var db = await openOrders(env);
  if (!db) return "no_db";
  var meta = session.metadata || {};
  var existing = await db.prepare("SELECT status, printful_order_id, recipient_json, shipping_cents, product, amount_cents FROM orders WHERE session_id = ?").bind(session.id).first();
  if (existing && existing.printful_order_id) return "exists";
  var productId = (existing && existing.product) || meta.product;
  var variant = findVariant(productId, meta.color, meta.size) || findFulfillmentVariant(productId, meta.color, meta.size);
  var quantity = normalizeQuantity(meta.quantity) || 1;
  var legacy = false;
  if (!variant || String(variant.variantId) !== String(meta.variant_id)) {
    variant = legacyVariant(productId, meta.color, meta.size, meta.variant_id);
    legacy = !!variant;
  }
  if (!variant) return "bad_variant";
  var amount = checkoutAmount(variant.product, quantity, variant.size);
  var storedRecipient = parseRecipient(existing && existing.recipient_json);
  var recipient = storedRecipient && storedRecipient.address1 ? storedRecipient : recipientFromSession(session);
  var shippingCents = existing && existing.shipping_cents != null ? Number(existing.shipping_cents) : sessionShippingCents(session);
  if (existing) {
    amount = storedAmount(amount, quantity, existing.amount_cents, existing.shipping_cents);
    if (legacy) {
      await db.prepare("UPDATE orders SET variant_id = ? WHERE session_id = ?").bind(variant.variantId, session.id).run();
    }
  }
  if (!existing) {
    try {
      await insertOrder(db, session.id, variant, amount, recipient, shippingCents, "pending");
    } catch (e) {
      existing = await db.prepare("SELECT printful_order_id FROM orders WHERE session_id = ?").bind(session.id).first();
      if (existing && existing.printful_order_id) return "exists";
    }
  }
  var claimed = await claimPlacement(db, session.id);
  if (!claimed) {
    var current = await db.prepare("SELECT printful_order_id, status FROM orders WHERE session_id = ?").bind(session.id).first();
    if (current && current.printful_order_id) return "exists";
    return "exists";
  }
  return submitPrintful(db, session.id, orderInput(session.id, variant, amount, recipient, shippingCents), env, doFetch, ctx);
}

async function claimPlacement(db, sessionId) {
  try {
    var result = await db.prepare(
      "UPDATE orders SET status = 'placing', updated_at = ? WHERE session_id = ? AND printful_order_id IS NULL AND status != 'placing'"
    ).bind(new Date().toISOString(), sessionId).run();
    return !!(result && result.meta && result.meta.changes);
  } catch (e) {
    return false;
  }
}

export async function retryFailedOrders(env, fetchImpl, ctx) {
  if (!secret(env, "PRINTFUL_API_TOKEN")) return;
  var db = await openOrders(env);
  if (!db) return;
  var rows = await db.prepare(
    "SELECT session_id, product, color, size, variant_id, quantity, shipping_cents, amount_cents, recipient_json FROM orders WHERE status = 'failed' AND printful_order_id IS NULL AND attempts < 3"
  ).all();
  var list = (rows && rows.results) || [];
  for (var i = 0; i < list.length; i++) {
    var row = list[i];
    var variant = legacyVariant(row.product, row.color, row.size, row.variant_id) || findVariant(row.product, row.color, row.size) || findFulfillmentVariant(row.product, row.color, row.size);
    if (!variant) continue;
    var amount = storedAmount(checkoutAmount(variant.product, row.quantity, row.size), row.quantity, row.amount_cents, row.shipping_cents);
    if (!(await claimPlacement(db, row.session_id))) continue;
    await submitPrintful(db, row.session_id, orderInput(row.session_id, variant, amount, parseRecipient(row.recipient_json) || {}, Number(row.shipping_cents) || 0), env, fetchImpl || fetch, ctx);
  }
}

export async function handleThanks(request, env, fetchImpl, ctx) {
  var sessionId = new URL(request.url).searchParams.get("session_id") || "";
  if (!secret(env, "STRIPE_SECRET_KEY")) return json({ ok: false }, 404);
  var doFetch = fetchImpl || fetch;
  if (/^pi_[A-Za-z0-9_]+$/.test(sessionId)) {
    var intentRes = await doFetch("https://api.stripe.com/v1/payment_intents/" + encodeURIComponent(sessionId), {
      headers: { authorization: "Bearer " + secret(env, "STRIPE_SECRET_KEY") }
    });
    var intent = await intentRes.json().catch(function () { return {}; });
    if (!intentRes.ok || intent.status !== "succeeded") return json({ ok: false }, 404);
    if (intent.metadata && intent.metadata.checkout === "express") {
      var expressSession = sessionFromPaymentIntent(intent);
      await placePaidOrder(expressSession, env, doFetch, ctx);
      await sendCustomerConfirmation(expressSession, env, ctx);
    }
    var intentName = (intent.shipping && intent.shipping.name) || "";
    return json({ ok: true, name: intentName, orderNumber: await shortOrderId(intent.id || sessionId) });
  }
  if (!/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return json({ ok: false }, 404);
  var res = await doFetch("https://api.stripe.com/v1/checkout/sessions/" + encodeURIComponent(sessionId), {
    headers: { authorization: "Bearer " + secret(env, "STRIPE_SECRET_KEY") }
  });
  var session = await res.json().catch(function () { return {}; });
  if (!res.ok || session.payment_status !== "paid") return json({ ok: false }, 404);
  var name = (session.shipping_details && session.shipping_details.name) || (session.customer_details && session.customer_details.name) || "";
  return json({ ok: true, name: name, orderNumber: await shortOrderId(session.id || sessionId) });
}

export async function handleOrderStatus(request, env) {
  if (tooManyLookups(clientIp(request))) return json({ ok: false, error: "Please wait a few minutes and try again." }, 429);
  var data = await readJson(request);
  var email = String(data && data.email || "").trim().toLowerCase();
  var orderNumber = String(data && data.order || "").trim().toUpperCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^[A-F0-9]{8}$/.test(orderNumber)) {
    return json({ ok: false, error: "Check the email and order number." }, 400);
  }
  var db = await openOrders(env);
  if (!db) return json({ ok: false, error: "Orders are not available yet." }, 503);
  var row = await db.prepare(
    "SELECT status, carrier, tracking_number, tracking_url, color, size, quantity FROM orders WHERE short_id = ? AND email = ?"
  ).bind(orderNumber, email).first();
  if (!row) return json({ ok: false, error: "No order matches that email and number." }, 404);
  return json({
    ok: true,
    status: row.status,
    statusLabel: customerOrderStatus(row.status),
    carrier: row.carrier || "",
    trackingNumber: row.tracking_number || "",
    trackingUrl: row.tracking_url || "",
    color: row.color,
    size: row.size,
    quantity: row.quantity
  });
}

export function customerOrderStatus(status) {
  if (String(status || "").toLowerCase() === "draft") return "Order received, preparing for production";
  return "Status: " + String(status || "");
}

export function printfulOrderIdFromWebhook(body) {
  var data = body && body.data;
  var order = data && (data.order || data);
  var id = order && (order.id || order.order_id);
  return /^[0-9]+$/.test(String(id || "")) ? String(id) : "";
}

export async function handlePrintfulWebhook(request, env, fetchImpl, ctx) {
  var body = await readJson(request);
  var orderId = printfulOrderIdFromWebhook(body);
  if (!orderId || !secret(env, "PRINTFUL_API_TOKEN")) return json({ ok: true });
  var doFetch = fetchImpl || fetch;
  var res = await doFetch("https://api.printful.com/orders/" + orderId, {
    headers: { authorization: "Bearer " + secret(env, "PRINTFUL_API_TOKEN") }
  });
  var payload = await res.json().catch(function () { return {}; });
  if (!res.ok || !payload.result) {
    console.log(JSON.stringify({ shop: "printful-sync", status: res.status }));
    return json({ ok: true });
  }
  var shipment = (payload.result.shipments && payload.result.shipments[0]) || {};
  var db = await openOrders(env);
  if (!db) return json({ ok: true });
  var prior = await db.prepare(
    "SELECT session_id, short_id, email, name, product, color, size, quantity, amount_cents, shipping_cents, recipient_json, printful_order_id, status, tracking_number, tracking_url, carrier, production_notified, customer_confirmation_at, customer_shipped_at, owner_shipped_at FROM orders WHERE printful_order_id = ?"
  ).bind(orderId).first();
  var trackingNumber = String(shipment.tracking_number || (prior && prior.tracking_number) || "").trim();
  var trackingUrl = String(shipment.tracking_url || (prior && prior.tracking_url) || "").trim();
  var carrier = shipment.carrier || (prior && prior.carrier) || "";
  var nextStatus = String(payload.result.status || "updated");
  await db.prepare(
    "UPDATE orders SET status = ?, carrier = ?, tracking_number = ?, tracking_url = ?, updated_at = ? WHERE printful_order_id = ?"
  ).bind(
    nextStatus,
    carrier || null,
    trackingNumber || null,
    trackingUrl || null,
    new Date().toISOString(),
    orderId
  ).run();
  if (body && body.type === "order_updated" && productionStatus(nextStatus) && prior && prior.short_id) {
    var paidClaim = await claimOnce(db, "UPDATE orders SET production_notified = 1 WHERE printful_order_id = ? AND IFNULL(production_notified, 0) = 0", [orderId]);
    if (paidClaim) {
      await scheduleOrderMail(env, ctx, paidMail(describeOrder(prior, { status: nextStatus, printfulId: orderId })));
    }
  }
  var shipmentEvent = body && (body.type === "package_shipped" || body.type === "order_updated");
  if (shipmentEvent && prior && prior.short_id && trackingNumber && fulfilledStatus(nextStatus)) {
    var ownerClaim = await claimOnce(db, "UPDATE orders SET owner_shipped_at = ? WHERE printful_order_id = ? AND owner_shipped_at IS NULL", [new Date().toISOString(), orderId]);
    if (ownerClaim) {
      await scheduleOrderMail(env, ctx, shippedMail(describeOrder(prior, {
        status: nextStatus,
        printfulId: orderId,
        carrier: carrier,
        trackingNumber: trackingNumber,
        trackingUrl: trackingUrl
      })));
    }
    await sendCustomerShipped(prior, env, ctx, {
      status: nextStatus,
      carrier: carrier,
      trackingNumber: trackingNumber,
      trackingUrl: trackingUrl,
      printfulId: orderId
    });
  }
  return json({ ok: true });
}

export async function handleNotifyTest(request, env, fetchImpl) {
  var token = secret(env, "NOTIFY_TEST_TOKEN");
  if (!token || request.method !== "POST") return json({ ok: false }, 404);
  var given = request.headers.get("x-admin-token") || "";
  if (given.length !== token.length || !timingSafeEqual(given, token)) return json({ ok: false }, 401);
  var data = await readJson(request);
  if (data && String(data.type || "") === "support-autoreply") {
    if (!String(data.to || "").trim()) {
      return json({ ok: false, sent: [], error: "Pass to for a support auto-reply preview." }, 400);
    }
    var preview = await buildSupportPreview(env, {
      to: String(data.to).trim(),
      subject: String(data.subject || ""),
      text: String(data.text || "")
    });
    var previewMail = Object.assign({}, preview.mail, { to: String(data.to).trim() });
    var previewResult = await sendOrderMail(env, previewMail);
    return json(previewResult.ok
      ? { ok: true, sent: ["support-autoreply"], error: "", topic: preview.topic }
      : { ok: false, sent: [], error: previewResult.error || "Email could not be sent", topic: preview.topic });
  }
  if (!data || !data.order) {
    var test = await sendOrderMail(env, testMail());
    return json(test.ok ? { ok: true, sent: ["test"], error: "" } : { ok: false, sent: [], error: test.error || "Email could not be sent" });
  }
  var loaded = await loadNotifyOrder(env, data.order, fetchImpl || fetch);
  if (!loaded) return json({ ok: false, sent: [], error: "No order matches that code." }, 404);
  var requested = notifyTypes(data.type, data.to);
  if (requested.error) return json({ ok: false, sent: [], error: requested.error }, 400);
  var sent = [];
  var notes = [];
  for (var i = 0; i < requested.types.length; i++) {
    var kind = requested.types[i];
    if ((kind === "shipped" || kind === "customer-shipped") && !String(loaded.trackingNumber || "").trim()) {
      notes.push("No tracking yet, so the shipped email was not sent.");
      continue;
    }
    var mail = notifyMail(kind, loaded, data.to, env);
    if (!mail) continue;
    var result = await sendOrderMail(env, mail);
    if (result.ok) sent.push(kind);
    else notes.push(result.error || "Email could not be sent");
  }
  var skipOnly = notes.length > 0 && notes.every(function (note) { return note.indexOf("No tracking") === 0; });
  return json({ ok: sent.length > 0 && (notes.length === 0 || skipOnly), sent: sent, error: notes.join(" ") });
}

function printfulAutoConfirm(env) {
  return String(env && env.PRINTFUL_AUTO_CONFIRM || "").trim().toLowerCase() === "true";
}

function customerEmailsOn(env) {
  var flag = env && env.CUSTOMER_EMAILS_ENABLED;
  if (flag == null || flag === "") return true;
  return String(flag).trim().toLowerCase() === "true";
}

function productionStatus(status) {
  var key = String(status || "").toLowerCase();
  return key === "pending" || key === "inprocess" || key === "in_process" || key === "fulfilled";
}

function fulfilledStatus(status) {
  return String(status || "").toLowerCase() === "fulfilled";
}

function replyAddress(env) {
  var support = String(env && env.SUPPORT_EMAIL || "").trim();
  if (support) return support;
  return String(env && env.ORDER_NOTIFY_EMAIL || "belushi1@protonmail.com").trim();
}

function stripePaidCents(session, fallback) {
  if (session && Number.isFinite(Number(session.amount_total))) return Number(session.amount_total);
  return fallback;
}

async function claimOnce(db, sql, args) {
  try {
    var statement = db.prepare(sql);
    var result = await statement.bind.apply(statement, args).run();
    return !!(result && result.meta && result.meta.changes);
  } catch (e) {
    return false;
  }
}

async function sendCustomerConfirmation(session, env, ctx) {
  if (!customerEmailsOn(env) || !session || !session.id) return;
  var db = await openOrders(env);
  if (!db) return;
  var row = await db.prepare("SELECT session_id, short_id, email, name, product, color, size, quantity, amount_cents, shipping_cents, recipient_json, printful_order_id, status FROM orders WHERE session_id = ?").bind(session.id).first();
  if (!row) return;
  var claimed = await claimOnce(db, "UPDATE orders SET customer_confirmation_at = ? WHERE session_id = ? AND customer_confirmation_at IS NULL", [new Date().toISOString(), session.id]);
  if (!claimed) return;
  var recipient = {};
  try { recipient = JSON.parse(row.recipient_json || "{}") || {}; } catch (e) { recipient = {}; }
  var ship = session.shipping_details || {};
  var customer = session.customer_details || {};
  var address = ship.address || {};
  var view = describeOrder(row, {
    amountCents: stripePaidCents(session, row.amount_cents != null ? Number(row.amount_cents) : undefined),
    shippingName: ship.name || customer.name || recipient.name || row.name || "",
    city: address.city || recipient.city || "",
    name: ship.name || customer.name || recipient.name || row.name || ""
  });
  view.to = String(customer.email || row.email || "").trim();
  view.replyTo = replyAddress(env);
  if (!view.to) {
    await scheduleOrderMail(env, ctx, customerSendFailedMail({ code: row.short_id, kind: "customer-confirmation", errorCode: "E_NO_RECIPIENT" }));
    return;
  }
  await deliverCustomer(env, ctx, customerConfirmationMail(view), row.short_id, "customer-confirmation");
}

async function sendCustomerShipped(row, env, ctx, extra) {
  if (!customerEmailsOn(env) || !row || !row.session_id) return;
  if (!fulfilledStatus(extra.status) || !String(extra.trackingNumber || "").trim()) return;
  var db = await openOrders(env);
  if (!db) return;
  var claimed = await claimOnce(db, "UPDATE orders SET customer_shipped_at = ? WHERE session_id = ? AND customer_shipped_at IS NULL", [new Date().toISOString(), row.session_id]);
  if (!claimed) return;
  var view = describeOrder(row, extra);
  var recipient = {};
  try { recipient = JSON.parse(row.recipient_json || "{}") || {}; } catch (e) { recipient = {}; }
  view.shippingName = recipient.name || row.name || "";
  view.to = String(row.email || "").trim();
  view.replyTo = replyAddress(env);
  if (!view.to) {
    await scheduleOrderMail(env, ctx, customerSendFailedMail({ code: row.short_id, kind: "customer-shipped", errorCode: "E_NO_RECIPIENT" }));
    return;
  }
  await deliverCustomer(env, ctx, customerShippedMail(view), row.short_id, "customer-shipped");
}

async function deliverCustomer(env, ctx, mail, code, kind) {
  var job = sendOrderMail(env, mail).then(async function (result) {
    if (result.ok) return result;
    await sendOrderMail(env, customerSendFailedMail({ code: code, kind: kind, errorCode: result.code || "E_SEND_FAILED" }));
    return result;
  });
  if (ctx && typeof ctx.waitUntil === "function") {
    ctx.waitUntil(job);
    return;
  }
  await job;
}

function notifyTypes(type, to) {
  var owner = ["new", "paid", "shipped", "failed"];
  var customer = ["customer-confirmation", "customer-shipped"];
  var asked = String(type || "all").trim();
  if (asked === "all") {
    return { types: to ? owner.concat(customer) : owner.slice() };
  }
  if (owner.indexOf(asked) === -1 && customer.indexOf(asked) === -1) {
    return { error: "Unknown email type." };
  }
  if (customer.indexOf(asked) !== -1 && !to) {
    return { error: "Pass to, to preview a customer email. The customer's address is not used." };
  }
  return { types: [asked] };
}

function notifyMail(kind, order, to, env) {
  if (kind === "customer-confirmation") {
    var confirm = customerConfirmationMail(Object.assign({}, order, { to: String(to || "").trim(), replyTo: replyAddress(env) }));
    return confirm;
  }
  if (kind === "customer-shipped") {
    return customerShippedMail(Object.assign({}, order, { to: String(to || "").trim(), replyTo: replyAddress(env) }));
  }
  if (kind === "new") return newOrderMail(order);
  if (kind === "paid") return paidMail(order);
  if (kind === "shipped") return shippedMail(order);
  if (kind === "failed") return failedOrderMail(order);
  return null;
}

async function loadNotifyOrder(env, code, doFetch) {
  var key = String(code || "").trim();
  var db = await openOrders(env);
  var row = null;
  if (db && /^[A-Fa-f0-9]{8}$/.test(key)) {
    row = await db.prepare("SELECT * FROM orders WHERE short_id = ?").bind(key.toUpperCase()).first();
  }
  if (db && !row && /^[0-9]+$/.test(key)) {
    row = await db.prepare("SELECT * FROM orders WHERE printful_order_id = ?").bind(key).first();
  }
  if (!row) return null;
  var view = describeOrder(row);
  view.shippingName = view.name;
  if (secret(env, "PRINTFUL_API_TOKEN") && view.printfulId) {
    try {
      var res = await doFetch("https://api.printful.com/orders/" + view.printfulId, {
        headers: { authorization: "Bearer " + secret(env, "PRINTFUL_API_TOKEN") }
      });
      var payload = await res.json().catch(function () { return {}; });
      var shipment = payload.result && payload.result.shipments && payload.result.shipments[0];
      if (res.ok && payload.result) {
        view.status = String(payload.result.status || view.status);
        if (shipment) {
          view.carrier = shipment.carrier || view.carrier;
          view.trackingNumber = shipment.tracking_number || view.trackingNumber;
          view.trackingUrl = shipment.tracking_url || view.trackingUrl;
        }
      }
    } catch (e) {}
  }
  return view;
}

async function scheduleOrderMail(env, ctx, mail) {
  var job = sendOrderMail(env, mail);
  if (ctx && typeof ctx.waitUntil === "function") {
    ctx.waitUntil(job);
    return;
  }
  await job;
}

function orderNotice(code, input) {
  var recipient = input.recipient || {};
  return {
    code: code,
    productName: input.productName,
    color: input.colorLabel,
    size: input.size,
    quantity: input.quantity,
    amountCents: input.unitCents * input.quantity + input.shippingCents,
    shippingCents: input.shippingCents,
    name: recipient.name || "",
    city: recipient.city || "",
    state: recipient.stateCode || "",
    productId: input.productId,
    colorId: input.colorId
  };
}

function printfulFailureText(res, payload) {
  var err = payload && payload.error;
  var message = "";
  if (typeof err === "string") message = err;
  else if (err && err.message) message = String(err.message);
  var text = "printful_" + res.status;
  if (message) text += ": " + message;
  return text;
}

async function submitPrintful(db, sessionId, input, env, doFetch, ctx) {
  var url = "https://api.printful.com/orders";
  if (printfulAutoConfirm(env)) url += "?confirm=true";
  var res = await doFetch(url, {
    method: "POST",
    headers: {
      authorization: "Bearer " + secret(env, "PRINTFUL_API_TOKEN"),
      "content-type": "application/json"
    },
    body: JSON.stringify(printfulOrderBody(input))
  });
  var payload = await res.json().catch(function () { return {}; });
  var now = new Date().toISOString();
  if (!res.ok || !payload.result || !payload.result.id) {
    await db.prepare("UPDATE orders SET status = 'failed', attempts = attempts + 1, error = ?, updated_at = ? WHERE session_id = ? AND printful_order_id IS NULL").bind(
      "printful_" + res.status,
      now,
      sessionId
    ).run();
    var code = await shortOrderId(sessionId);
    console.log(JSON.stringify({ shop: "printful", status: res.status, order: code }));
    await scheduleOrderMail(env, ctx, failedOrderMail(Object.assign(orderNotice(code, input), {
      error: printfulFailureText(res, payload)
    })));
    return "failed";
  }
  var storedStatus = String(payload.result.status || (printfulAutoConfirm(env) ? "pending" : "draft"));
  var printfulId = String(payload.result.id);
  await db.prepare(
    "UPDATE orders SET status = ?, printful_order_id = ?, error = NULL, updated_at = ? WHERE session_id = ?"
  ).bind(storedStatus, printfulId, now, sessionId).run();
  await scheduleOrderMail(env, ctx, newOrderMail(Object.assign(orderNotice(await shortOrderId(sessionId), input), {
    printfulId: printfulId,
    status: storedStatus
  })));
  return "submitted";
}

async function openOrders(env) {
  var db = env && env.SUBSCRIBERS_DB;
  if (!db || typeof db.prepare !== "function") return null;
  if (!schemaReady) {
    schemaReady = db.prepare(
      "CREATE TABLE IF NOT EXISTS orders (" +
      "session_id TEXT PRIMARY KEY, short_id TEXT NOT NULL, email TEXT NOT NULL, name TEXT, " +
      "product TEXT NOT NULL, color TEXT NOT NULL, size TEXT NOT NULL, quantity INTEGER NOT NULL, variant_id INTEGER NOT NULL, " +
      "amount_cents INTEGER NOT NULL, shipping_cents INTEGER NOT NULL, currency TEXT NOT NULL, printful_order_id TEXT, status TEXT NOT NULL, " +
      "carrier TEXT, tracking_number TEXT, tracking_url TEXT, error TEXT, recipient_json TEXT, " +
      "attempts INTEGER NOT NULL DEFAULT 0, production_notified INTEGER NOT NULL DEFAULT 0, " +
      "customer_confirmation_at TEXT, customer_shipped_at TEXT, owner_shipped_at TEXT, " +
      "created_at TEXT NOT NULL, updated_at TEXT NOT NULL)"
    ).run().then(function () {
      return db.prepare("CREATE UNIQUE INDEX IF NOT EXISTS orders_lookup ON orders(short_id, email)").run();
    }).then(function () {
      return db.prepare("ALTER TABLE orders ADD COLUMN production_notified INTEGER NOT NULL DEFAULT 0").run().catch(function () {});
    }).then(function () {
      return db.prepare("ALTER TABLE orders ADD COLUMN customer_confirmation_at TEXT").run().catch(function () {});
    }).then(function () {
      return db.prepare("ALTER TABLE orders ADD COLUMN customer_shipped_at TEXT").run().catch(function () {});
    }).then(function () {
      return db.prepare("ALTER TABLE orders ADD COLUMN owner_shipped_at TEXT").run().catch(function () {});
    }).catch(function () {
      schemaReady = null;
      return Promise.reject();
    });
  }
  try {
    await schemaReady;
  } catch (e) {
    console.log(JSON.stringify({ shop: "schema" }));
    return null;
  }
  return db;
}

export async function fetchRates(env, variant, quantity, address, doFetch) {
  try {
    var res = await doFetch("https://api.printful.com/shipping/rates", {
      method: "POST",
      headers: {
        authorization: "Bearer " + secret(env, "PRINTFUL_API_TOKEN"),
        "content-type": "application/json"
      },
      body: JSON.stringify({
        recipient: {
          name: address.name,
          address1: address.address1,
          address2: address.address2 || "",
          city: address.city,
          state_code: address.stateCode,
          country_code: "US",
          zip: address.zip,
          phone: address.phone || ""
        },
        items: [{ variant_id: variant.variantId, quantity: quantity }],
        currency: "USD"
      })
    });
    var payload = await res.json().catch(function () { return {}; });
    if (!res.ok) return { ok: false };
    var rates = presentRates(payload.result);
    return rates.length ? { ok: true, rates: rates } : { ok: false };
  } catch (e) {
    return { ok: false };
  }
}

export function normalizeAddress(data) {
  if (!data) return null;
  var stateCode = String(data.state || "").trim().toUpperCase();
  var zip = String(data.zip || "").trim();
  var email = String(data.email || "").trim();
  var name = String(data.name || "").trim().slice(0, 80);
  var address1 = String(data.address1 || "").trim().slice(0, 120);
  var city = String(data.city || "").trim().slice(0, 80);
  if (!name || !address1 || !city || !STATES[stateCode]) return null;
  if (!/^\d{5}(-\d{4})?$/.test(zip)) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return {
    name: name,
    address1: address1,
    address2: String(data.address2 || "").trim().slice(0, 120),
    city: city,
    stateCode: stateCode,
    zip: zip,
    countryCode: "US",
    email: email,
    phone: String(data.phone || "").trim().slice(0, 40)
  };
}

export async function rememberCheckout(env, sessionId, variant, amount, address, shippingCents) {
  var db = await openOrders(env);
  if (!db) return false;
  try {
    await insertOrder(db, sessionId, variant, amount, address, shippingCents, "unpaid");
    return true;
  } catch (e) {
    console.log(JSON.stringify({ shop: "checkout-store" }));
    return false;
  }
}

async function insertOrder(db, sessionId, variant, amount, recipient, shippingCents, status) {
  var now = new Date().toISOString();
  await db.prepare(
    "INSERT INTO orders (session_id, short_id, email, name, product, color, size, quantity, variant_id, amount_cents, shipping_cents, currency, status, recipient_json, attempts, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'usd', ?, ?, 0, ?, ?)"
  ).bind(
    sessionId,
    await shortOrderId(sessionId),
    String(recipient.email || "").toLowerCase(),
    recipient.name,
    variant.product.id,
    variant.color,
    variant.size,
    amount.quantity,
    variant.variantId,
    amount.unitCents * amount.quantity + shippingCents,
    shippingCents,
    status,
    JSON.stringify(recipient),
    now,
    now
  ).run();
}

function orderInput(sessionId, variant, amount, recipient, shippingCents) {
  return {
    sessionId: sessionId,
    variantId: variant.variantId,
    quantity: amount.quantity,
    unitCents: amount.unitCents,
    shippingCents: shippingCents,
    placement: variant.product.placement,
    printFile: variant.printFile || variant.product.printFile,
    threadColor: variant.product.threadColor || "",
    threadColors: variant.product.threadColors || null,
    recipient: recipient,
    productName: variant.product.name,
    colorLabel: variant.label,
    size: variant.size,
    productId: variant.product.id,
    colorId: variant.color
  };
}

function parseRecipient(value) {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch (e) {
    return null;
  }
}

function sessionShippingCents(session) {
  var cost = session.shipping_cost || {};
  return Number.isFinite(Number(cost.amount_total)) ? Number(cost.amount_total) : 0;
}

function recipientFromSession(session) {
  var ship = session.shipping_details || {};
  var address = ship.address || {};
  var customer = session.customer_details || {};
  return {
    name: ship.name || customer.name || "",
    address1: address.line1 || "",
    address2: address.line2 || "",
    city: address.city || "",
    stateCode: address.state || "",
    zip: address.postal_code || "",
    countryCode: address.country || "",
    email: customer.email || session.customer_email || "",
    phone: customer.phone || ""
  };
}

function normalizeQuantity(value) {
  var qty = Number(value || 1);
  if (!Number.isInteger(qty) || qty < 1 || qty > 10) return null;
  return qty;
}

function secret(env, name) {
  return String((env && env[name]) || "").trim();
}

function clientIp(request) {
  return request.headers.get("cf-connecting-ip") || "unknown";
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch (e) {
    return null;
  }
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": "*",
      "cache-control": "no-store"
    }
  });
}
