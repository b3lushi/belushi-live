export function redactMailText(value) {
  return String(value || "").replace(/(?:sk_|rk_)[A-Za-z0-9_]*/g, "[redacted]").slice(0, 300);
}

function headerValue(value) {
  return String(value || "").replace(/[\r\n]+/g, " ").trim();
}

function base64Utf8(value) {
  var bytes = new TextEncoder().encode(value);
  var binary = "";
  for (var i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

export function orderAlertMime(from, to, subject, text) {
  var safeSubject = headerValue(subject);
  var encodedSubject = /^[\u0020-\u007E]*$/.test(safeSubject)
    ? safeSubject
    : "=?UTF-8?B?" + base64Utf8(safeSubject) + "?=";
  var body = String(text || "").replace(/\r?\n/g, "\r\n");
  return [
    "From: " + headerValue(from),
    "To: " + headerValue(to),
    "Subject: " + encodedSubject,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: 8bit",
    "",
    body
  ].join("\r\n");
}

function dollars(cents) {
  return (Math.round(Number(cents) || 0) / 100).toFixed(2);
}

function itemLine(order) {
  return order.productName + ", " + order.color + "/" + order.size + " × " + order.quantity;
}

function customerLine(order) {
  return [order.name, [order.city, order.state].filter(Boolean).join(", ")].filter(Boolean).join(", ");
}

export function newOrderMail(order) {
  var lines = [
    "Order code: " + order.code,
    "Item: " + itemLine(order),
    "Amount paid: $" + dollars(order.amountCents),
    "Shipping charged: $" + dollars(order.shippingCents),
    "Customer: " + customerLine(order),
    "Printful order: " + order.printfulId + " (" + order.status + ")",
    "Confirm and pay: https://www.printful.com/dashboard?order_id=" + order.printfulId
  ];
  return {
    subject: "New Belushi Live order: " + order.productName + " " + order.color + "/" + order.size,
    text: lines.join("\n")
  };
}

export function failedOrderMail(order) {
  var lines = [
    "Order code: " + order.code,
    "Item: " + itemLine(order),
    "Amount paid: $" + dollars(order.amountCents),
    "Shipping charged: $" + dollars(order.shippingCents),
    "Customer: " + customerLine(order),
    "Error: " + redactMailText(order.error || "Printful did not accept the order")
  ];
  return {
    subject: "ACTION NEEDED: Belushi Live order not sent to Printful",
    text: lines.join("\n")
  };
}

export function shippedMail(order) {
  var lines = [
    "Order code: " + order.code,
    "Carrier: " + (order.carrier || ""),
    "Tracking: " + (order.trackingNumber || "")
  ];
  if (order.trackingUrl) lines.push(order.trackingUrl);
  return {
    subject: "Shipped: Belushi Live order " + order.code,
    text: lines.join("\n")
  };
}

export async function sendOrderMail(env, mail) {
  var from = String(env && env.ORDER_MAIL_FROM || "orders@belushi.live").trim();
  var to = String(env && env.ORDER_NOTIFY_EMAIL || "belushi1@protonmail.com").trim();
  try {
    if (!env || !env.ORDER_MAIL || typeof env.ORDER_MAIL.send !== "function") {
      return { ok: false, error: "ORDER_MAIL is not available" };
    }
    var raw = orderAlertMime(from, to, mail.subject, mail.text);
    var EmailMessage = env.EmailMessage;
    if (!EmailMessage) {
      var loaded = await import("cloudflare:email");
      EmailMessage = loaded.EmailMessage;
    }
    await env.ORDER_MAIL.send(new EmailMessage(from, to, raw));
    return { ok: true };
  } catch (e) {
    var error = redactMailText(e && e.message || e || "Email could not be sent");
    console.log(JSON.stringify({ shop: "order-mail", error: error }));
    return { ok: false, error: error };
  }
}
