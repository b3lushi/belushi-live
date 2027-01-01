import shop from "../data/shop.json" with { type: "json" };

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

function escapeHtml(value) {
  return String(value == null ? "" : value).replace(/[&<>"]/g, function (ch) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch];
  });
}

function dollars(cents) {
  return (Math.round(Number(cents) || 0) / 100).toFixed(2);
}

function findProduct(productId) {
  var current = (shop.products || []).filter(function (product) { return product.id === productId; })[0];
  if (current) return current;
  if (productId !== "hat") return null;
  return {
    id: "hat",
    name: "Belushi Live Hat",
    colors: [
      { id: "black", label: "Black", image: "/img/shop/hat-black.webp" },
      { id: "charcoal", label: "Charcoal", image: "/img/shop/hat-grey.webp" },
      { id: "pacific", label: "Pacific", image: "/img/shop/hat-pacific.webp" }
    ]
  };
}

export function mockupUrl(productId, colorId) {
  var product = findProduct(productId);
  if (!product || !product.colors || !product.colors.length) return "";
  var color = product.colors.filter(function (item) { return item.id === colorId; })[0];
  var path = (color && color.image) || product.colors[0].image || "";
  if (!path) return "";
  if (/^https:\/\//.test(path)) return path;
  return "https://belushi.live" + (path.charAt(0) === "/" ? path : "/" + path);
}

export function productLabel(productId) {
  var product = findProduct(productId);
  return product ? product.name : String(productId || "");
}

export function colorLabel(productId, colorId) {
  var product = findProduct(productId);
  if (!product) return String(colorId || "");
  var color = (product.colors || []).filter(function (item) { return item.id === colorId; })[0];
  return color ? color.label : String(colorId || "");
}

export function firstName(name) {
  var part = String(name || "").trim().split(/\s+/)[0] || "";
  return part;
}

function customerPlace(order) {
  var who = firstName(order.name);
  var where = [order.city, order.state].filter(Boolean).join(", ");
  return [who, where].filter(Boolean).join(", ");
}

export function orderAlertMime(from, to, subject, text, html, replyTo, extraHeaders) {
  var safeSubject = headerValue(subject);
  var encodedSubject = /^[\u0020-\u007E]*$/.test(safeSubject)
    ? safeSubject
    : "=?UTF-8?B?" + base64Utf8(safeSubject) + "?=";
  var head = [
    "From: " + headerValue(from),
    "To: " + headerValue(to),
    "Subject: " + encodedSubject,
    "MIME-Version: 1.0"
  ];
  if (replyTo) head.push("Reply-To: " + headerValue(replyTo));
  (extraHeaders || []).forEach(function (pair) {
    if (pair && pair[0] && pair[1]) head.push(headerValue(pair[0]) + ": " + headerValue(pair[1]));
  });
  var plain = String(text || "").replace(/\r?\n/g, "\r\n");
  if (!html) {
    return head.concat([
      "Content-Type: text/plain; charset=UTF-8",
      "Content-Transfer-Encoding: 8bit",
      "",
      plain
    ]).join("\r\n");
  }
  var boundary = "belushi_" + base64Utf8(String(Date.now()) + plain.slice(0, 24)).replace(/[^A-Za-z0-9]/g, "").slice(0, 28);
  var rich = String(html).replace(/\r?\n/g, "\r\n");
  return head.concat([
    "Content-Type: multipart/alternative; boundary=\"" + boundary + "\"",
    "",
    "--" + boundary,
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: 8bit",
    "",
    plain,
    "--" + boundary,
    "Content-Type: text/html; charset=UTF-8",
    "Content-Transfer-Encoding: 8bit",
    "",
    rich,
    "--" + boundary + "--",
    ""
  ]).join("\r\n");
}

function detailRows(pairs) {
  return pairs.filter(function (pair) { return pair[1] !== "" && pair[1] != null; }).map(function (pair) {
    return "<tr><td style=\"padding:7px 0;color:#2B2B2B;font-family:Georgia,'Times New Roman',serif;font-size:14px;line-height:1.4;text-align:center;\">" +
      escapeHtml(pair[0]) + "<br><span style=\"color:#0E0E0E;\">" + escapeHtml(pair[1]) + "</span></td></tr>";
  }).join("");
}

function button(label, href) {
  if (!href) return "";
  return "<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" align=\"center\" style=\"margin:22px auto 0;\">" +
    "<tr><td align=\"center\" bgcolor=\"#2B2B2B\" style=\"background:#2B2B2B;\">" +
    "<a href=\"" + escapeHtml(href) + "\" style=\"display:inline-block;padding:14px 28px;color:#F5F1E8;font-family:Georgia,'Times New Roman',serif;font-size:15px;line-height:1;text-decoration:none;\">" +
    escapeHtml(label) + "</a></td></tr></table>";
}

export function brandedHtml(spec) {
  return shell({}, spec || {});
}

function shell(order, spec) {
  var image = mockupUrl(order.productId, order.colorId);
  var picture = image
    ? "<img src=\"" + escapeHtml(image) + "\" width=\"280\" alt=\"" + escapeHtml(order.productName || "Belushi Live") + "\" style=\"display:block;width:280px;max-width:100%;height:auto;margin:0 auto 22px;border:0;\">"
    : "";
  return "<!DOCTYPE html><html><body style=\"margin:0;padding:0;background:#F5F1E8;\">" +
    "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"background:#F5F1E8;\">" +
    "<tr><td align=\"center\" style=\"padding:28px 12px;\">" +
    "<table role=\"presentation\" width=\"600\" cellpadding=\"0\" cellspacing=\"0\" style=\"width:100%;max-width:600px;background:#FBF9F4;border:1px solid #2B2B2B;\">" +
    "<tr><td align=\"center\" bgcolor=\"#16202F\" style=\"background:#16202F;padding:26px 24px;\">" +
    "<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" align=\"center\"><tr>" +
    "<td align=\"center\" valign=\"middle\" width=\"48\" height=\"48\" bgcolor=\"#2B2B2B\" style=\"width:48px;height:48px;background:#2B2B2B;color:#F5F1E8;font-family:Georgia,'Times New Roman',serif;font-size:16px;letter-spacing:0.12em;text-align:center;\">BL</td>" +
    "<td style=\"padding-left:14px;color:#F5F1E8;font-family:Georgia,'Times New Roman',serif;font-size:22px;letter-spacing:0.04em;\">Belushi Live</td>" +
    "</tr></table></td></tr>" +
    "<tr><td align=\"center\" style=\"padding:32px 28px 8px;color:#0E0E0E;font-family:Georgia,'Times New Roman',serif;text-align:center;\">" +
    "<p style=\"margin:0 0 10px;color:#8D2C3A;font-size:12px;letter-spacing:0.18em;text-transform:uppercase;\">" + escapeHtml(spec.kicker) + "</p>" +
    "<h1 style=\"margin:0 0 22px;font-weight:500;font-size:28px;line-height:1.2;color:#0E0E0E;\">" + escapeHtml(spec.title) + "</h1>" +
    picture +
    "<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" align=\"center\" width=\"100%\">" + detailRows(spec.rows) + "</table>" +
    (spec.note ? "<p style=\"margin:18px 0 0;color:#2B2B2B;font-size:15px;line-height:1.5;\">" + escapeHtml(spec.note) + "</p>" : "") +
    button(spec.button, spec.href) +
    (spec.second ? "<p style=\"margin:16px 0 0;font-size:14px;line-height:1.5;\"><a href=\"" + escapeHtml(spec.secondHref) + "\" style=\"color:#16202F;\">" + escapeHtml(spec.second) + "</a></p>" : "") +
    "</td></tr>" +
    "<tr><td align=\"center\" style=\"padding:18px 28px 32px;color:#2B2B2B;font-family:Georgia,'Times New Roman',serif;font-size:14px;line-height:1.6;text-align:center;\">" +
    "House of Belushi<br><a href=\"https://belushi.live\" style=\"color:#16202F;text-decoration:underline;\">https://belushi.live</a>" +
    "</td></tr></table></td></tr></table></body></html>";
}

function factRows(order, extra) {
  var rows = [
    ["Order code", order.code || ""],
    ["Product", order.productName || ""],
    ["Color", order.color || ""],
    ["Size", order.size || ""]
  ];
  if (order.quantity) rows.push(["Quantity", String(order.quantity)]);
  rows.push(["Customer", customerPlace(order)]);
  if (typeof order.amountCents === "number") rows.push(["Amount paid", "$" + dollars(order.amountCents)]);
  if (typeof order.shippingCents === "number") rows.push(["Shipping charged", "$" + dollars(order.shippingCents)]);
  if (order.printfulId) rows.push(["Printful order", String(order.printfulId) + (order.status ? " (" + order.status + ")" : "")]);
  return rows.concat(extra || []);
}

function plainFacts(order, lines) {
  return lines.concat(factRows(order).filter(function (pair) { return pair[1]; }).map(function (pair) {
    return pair[0] + ": " + pair[1];
  })).join("\n");
}

export function newOrderMail(order) {
  var href = "https://www.printful.com/dashboard?order_id=" + order.printfulId;
  return {
    subject: "New order: pay it in Printful",
    text: plainFacts(order, ["New order: pay it in Printful", "Confirm and pay: " + href]),
    html: shell(order, {
      kicker: "New order",
      title: "Pay it in Printful",
      rows: factRows(order),
      button: "Pay this order",
      href: href
    })
  };
}

export function failedOrderMail(order) {
  var error = redactMailText(order.error || "The order was not accepted");
  return {
    subject: "ACTION NEEDED: Belushi Live order not sent to Printful",
    text: plainFacts(order, ["ACTION NEEDED", "Error: " + error]),
    html: shell(order, {
      kicker: "Action needed",
      title: "This order was not sent",
      rows: factRows(order, [["Error", error]]),
      note: error,
      button: "Look up the order",
      href: "https://belushi.live/shop/order/"
    })
  };
}

export function paidMail(order) {
  var href = order.printfulId
    ? "https://www.printful.com/dashboard?order_id=" + order.printfulId
    : "https://belushi.live/shop/order/";
  return {
    subject: "Paid, now in production",
    text: plainFacts(order, ["Paid, now in production", href]),
    html: shell(order, {
      kicker: "Paid",
      title: "Now in production",
      rows: factRows(order),
      button: "Open the order",
      href: href
    })
  };
}

export function shippedMail(order) {
  var rows = factRows(order, [["Carrier", order.carrier || ""]]);
  if (order.trackingNumber) rows.push(["Tracking", order.trackingNumber]);
  var track = order.trackingUrl || "";
  return {
    subject: "Shipped: Belushi Live order " + (order.code || ""),
    text: plainFacts(order, [
      "Shipped: Belushi Live order " + (order.code || ""),
      "Carrier: " + (order.carrier || ""),
      "Tracking: " + (order.trackingNumber || ""),
      track,
      "Order status: https://belushi.live/shop/order/"
    ].filter(Boolean)),
    html: shell(order, {
      kicker: "Shipped",
      title: "On its way",
      rows: rows,
      button: track ? "Track shipment" : "Order status",
      href: track || "https://belushi.live/shop/order/",
      second: track ? "Order status" : "",
      secondHref: "https://belushi.live/shop/order/"
    })
  };
}

var ORDER_PAGE = "https://belushi.live/shop/order/";

function questionsLine(order) {
  return "Questions? Write " + (order.replyTo || "support@belushi.live") + ".";
}

function customerRows(order, extra) {
  var rows = [
    ["Order code", order.code || ""],
    ["Product", order.productName || ""],
    ["Color", order.color || ""],
    ["Size", order.size || ""]
  ];
  if (order.shippingName || order.name) rows.push(["Ship to", [order.shippingName || order.name, order.city].filter(Boolean).join(", ")]);
  if (typeof order.amountCents === "number") rows.push(["Amount paid", "$" + dollars(order.amountCents)]);
  return rows.concat(extra || []).filter(function (pair) { return pair[1]; });
}

export function customerConfirmationMail(order) {
  var sign = "Thank you for supporting Belushi Live.";
  return {
    to: order.to || "",
    replyTo: order.replyTo || "",
    subject: "Your Belushi Live order",
    text: [
      "Your Belushi Live order",
      "Order code: " + (order.code || ""),
      "Product: " + (order.productName || ""),
      "Color: " + (order.color || ""),
      "Size: " + (order.size || ""),
      "Ship to: " + [order.shippingName || order.name, order.city].filter(Boolean).join(", "),
      typeof order.amountCents === "number" ? "Amount paid: $" + dollars(order.amountCents) : "",
      "Track your order: " + ORDER_PAGE,
      sign,
      questionsLine(order)
    ].filter(Boolean).join("\n"),
    html: shell(order, {
      kicker: "Order confirmed",
      title: "Thank you",
      rows: customerRows(order),
      note: sign + " " + questionsLine(order),
      button: "Track your order",
      href: ORDER_PAGE
    })
  };
}

export function customerShippedMail(order) {
  var rows = customerRows(order, [
    ["Carrier", order.carrier || ""],
    ["Tracking number", order.trackingNumber || ""]
  ]);
  var lines = [
    "Your Belushi Live order has shipped",
    "Order code: " + (order.code || ""),
    "Carrier: " + (order.carrier || ""),
    "Tracking number: " + (order.trackingNumber || ""),
    order.trackingUrl || "",
    "Track your order: " + ORDER_PAGE,
    "Thank you for supporting Belushi Live.",
    questionsLine(order)
  ].filter(Boolean);
  return {
    to: order.to || "",
    replyTo: order.replyTo || "",
    subject: "Your Belushi Live order has shipped",
    text: lines.join("\n"),
    html: shell(order, {
      kicker: "Shipped",
      title: "Your order is on its way",
      rows: rows,
      note: "Thank you for supporting Belushi Live. " + questionsLine(order),
      button: "Track your order",
      href: ORDER_PAGE,
      second: order.trackingUrl ? "Carrier tracking" : "",
      secondHref: order.trackingUrl || ""
    })
  };
}

export function customerSendFailedMail(info) {
  var code = info.errorCode || "E_SEND_FAILED";
  return {
    subject: "Customer email failed",
    text: "Customer email failed\nOrder code: " + (info.code || "") + "\nKind: " + (info.kind || "") + "\nError code: " + code,
    html: shell({}, {
      kicker: "Alert",
      title: "Customer email failed",
      rows: [
        ["Order code", info.code || ""],
        ["Kind", info.kind || ""],
        ["Error code", code]
      ],
      button: "Belushi Live",
      href: "https://belushi.live"
    })
  };
}

export function mailErrorCode(error) {
  var coded = String(error && error.code || "");
  if (/^E_[A-Z0-9_]+$/.test(coded)) return coded;
  var text = String(error && error.message || error || "");
  var found = text.match(/E_[A-Z0-9_]+/);
  return found ? found[0] : "E_SEND_FAILED";
}

export function testMail() {
  return {
    subject: "Belushi Live order alert test",
    text: "This is a test of Belushi Live order alerts.\nhttps://belushi.live",
    html: shell({}, {
      kicker: "Test",
      title: "Order alert test",
      rows: [["Note", "This is a test of Belushi Live order alerts."]],
      button: "Belushi Live",
      href: "https://belushi.live"
    })
  };
}

export function describeOrder(row, extra) {
  extra = extra || {};
  var recipient = {};
  if (row && row.recipient_json) {
    try { recipient = JSON.parse(row.recipient_json) || {}; } catch (e) { recipient = {}; }
  }
  var productId = extra.productId || (row && row.product) || "";
  var colorId = extra.colorId || (row && row.color) || "";
  var name = extra.name || (recipient && recipient.name) || (row && row.name) || "";
  return {
    code: extra.code || (row && row.short_id) || "",
    productId: productId,
    productName: extra.productName || productLabel(productId),
    colorId: colorId,
    color: extra.color || colorLabel(productId, colorId),
    size: extra.size || (row && row.size) || "",
    quantity: extra.quantity != null ? extra.quantity : (row && row.quantity),
    amountCents: extra.amountCents != null ? extra.amountCents : (row && row.amount_cents != null ? Number(row.amount_cents) : undefined),
    shippingCents: extra.shippingCents != null ? extra.shippingCents : (row && row.shipping_cents != null ? Number(row.shipping_cents) : undefined),
    name: name,
    city: extra.city || (recipient && recipient.city) || "",
    state: extra.state || (recipient && recipient.stateCode) || "",
    printfulId: extra.printfulId || (row && row.printful_order_id) || "",
    status: extra.status || (row && row.status) || "",
    carrier: extra.carrier || (row && row.carrier) || "",
    trackingNumber: extra.trackingNumber || (row && row.tracking_number) || "",
    trackingUrl: extra.trackingUrl || (row && row.tracking_url) || "",
    error: extra.error || ""
  };
}

var MAIL_BY_TYPE = {
  "new": newOrderMail,
  paid: paidMail,
  shipped: shippedMail,
  failed: failedOrderMail
};

export function mailForType(type, order) {
  var build = MAIL_BY_TYPE[type];
  return build ? build(order) : null;
}

export async function sendOrderMail(env, mail) {
  var from = String((mail && mail.from) || (env && env.ORDER_MAIL_FROM) || "orders@belushi.live").trim();
  var envelopeFrom = String((mail && mail.envelopeFrom) || from).trim();
  var to = String((mail && mail.to) || (env && env.ORDER_NOTIFY_EMAIL) || "belushi1@protonmail.com").trim();
  try {
    if (!env || !env.ORDER_MAIL || typeof env.ORDER_MAIL.send !== "function") {
      return { ok: false, error: "ORDER_MAIL is not available", code: "E_SEND_FAILED" };
    }
    var raw = orderAlertMime(from, to, mail.subject, mail.text, mail.html, mail && mail.replyTo, mail && mail.headers);
    var EmailMessage = env.EmailMessage;
    if (!EmailMessage) {
      var loaded = await import("cloudflare:email");
      EmailMessage = loaded.EmailMessage;
    }
    await env.ORDER_MAIL.send(new EmailMessage(envelopeFrom, to, raw));
    return { ok: true };
  } catch (e) {
    var error = redactMailText(e && e.message || e || "Email could not be sent");
    var code = mailErrorCode(e);
    console.log(JSON.stringify({ shop: "order-mail", error: error, code: code }));
    return { ok: false, error: error, code: code };
  }
}
