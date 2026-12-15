import { brandedHtml, orderAlertMime, redactMailText, sendOrderMail } from "./order-mail.js";

var SUPPORT = "support@belushi.live";
var ORDER_PAGE = "https://belushi.live/shop/order/";
var CLOSE = "A member of our team has also received your message and will follow up if needed.";
var SIGN = "Belushi Live Support — House of Belushi";

export var TOPIC_KEYWORDS = [
  {
    id: "order-status",
    keywords: [
      "can't find",
      "cant find",
      "cannot find",
      "where is my order",
      "where's my order",
      "where’s my order",
      "order status",
      "order number",
      "confirmation"
    ]
  },
  {
    id: "tracking",
    keywords: ["tracking", "shipped", "delivery", "when will it arrive", "when will my order arrive"]
  },
  {
    id: "return",
    keywords: ["return", "refund", "exchange", "damaged", "wrong item", "defect"]
  },
  {
    id: "change",
    keywords: ["cancel", "change", "modify", "address", "size"]
  }
];

export function detectTopic(subject, body) {
  var hay = (String(subject || "") + "\n" + String(body || "")).toLowerCase();
  for (var i = 0; i < TOPIC_KEYWORDS.length; i++) {
    var topic = TOPIC_KEYWORDS[i];
    for (var k = 0; k < topic.keywords.length; k++) {
      if (hay.indexOf(topic.keywords[k]) !== -1) return topic.id;
    }
  }
  return "generic";
}

export function findOrderCode(text) {
  var match = String(text || "").match(/\b[A-Fa-f0-9]{8}\b/);
  return match ? match[0].toUpperCase() : "";
}

export function bareEmail(value) {
  var text = String(value || "").toLowerCase();
  var match = text.match(/[a-z0-9._%+-]+@[a-z0-9.-]+/);
  return match ? match[0] : text.trim();
}

function headerVal(headers, name) {
  if (!headers || typeof headers.get !== "function") return "";
  return String(headers.get(name) || "").trim();
}

export function skipReason(from, to, headers) {
  var sender = bareEmail(from);
  var dest = bareEmail(to);
  if (dest !== SUPPORT) return "not-support";
  if (sender.endsWith("@belushi.live")) return "our-domain";
  if (sender.indexOf("noreply") !== -1 || sender.indexOf("no-reply") !== -1 || sender.indexOf("mailer-daemon") !== -1 || sender.indexOf("postmaster") !== -1 || sender.indexOf("bounce") !== -1) {
    return "automated-sender";
  }
  var auto = headerVal(headers, "auto-submitted");
  if (auto && auto.toLowerCase() !== "no") return "auto-submitted";
  var precedence = headerVal(headers, "precedence").toLowerCase();
  if (precedence === "bulk" || precedence === "junk" || precedence === "list") return "precedence";
  if (headerVal(headers, "list-id")) return "list-id";
  if (headerVal(headers, "list-unsubscribe")) return "list-unsubscribe";
  if (headerVal(headers, "x-auto-response-suppress")) return "auto-response-suppress";
  return "";
}

export function plainFromRaw(raw) {
  var text = String(raw || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  var splitAt = text.indexOf("\n\n");
  if (splitAt === -1) return text;
  var head = text.slice(0, splitAt);
  var body = text.slice(splitAt + 2);
  if (/quoted-printable/i.test(head)) {
    body = body.replace(/=\n/g, "").replace(/=([0-9A-F]{2})/gi, function (_, hex) {
      return String.fromCharCode(parseInt(hex, 16));
    });
  }
  return body;
}

function customerSafeStatus(status) {
  if (String(status || "").toLowerCase() === "draft") return "Order received, preparing for production";
  return "Status: " + String(status || "");
}

function statusSentence(label) {
  if (String(label || "").indexOf("Status: ") === 0) return "Current status: " + label.slice(8) + ".";
  return "Current status: " + label + ".";
}

function topicCopy(topic) {
  if (topic === "order-status") {
    return {
      kicker: "Order",
      title: "Looking up your order",
      text: "Your confirmation email comes from orders@belushi.live. Check spam and promotions if you do not see it. You can look up the status at " + ORDER_PAGE + " with your order code and the email from checkout."
    };
  }
  if (topic === "tracking") {
    return {
      kicker: "Shipping",
      title: "When your order ships",
      text: "These pieces are made to order. Production usually takes a few business days. A shipped email with tracking is sent automatically once the carrier provides a tracking number. You can also check " + ORDER_PAGE + "."
    };
  }
  if (topic === "return") {
    return {
      kicker: "Help",
      title: "We will make it right",
      text: "Reply with your order code and a photo of the issue. We will make it right."
    };
  }
  if (topic === "change") {
    return {
      kicker: "Change",
      title: "Tell us the change quickly",
      text: "Reply as soon as you can with your order code and the change you need. Orders enter production quickly, so a change is not guaranteed."
    };
  }
  return {
    kicker: "Message",
    title: "We got your message",
    text: "Thanks. We got your message, and a real person will reply soon."
  };
}

export function buildSupportReply(input) {
  var topic = input.topic || "generic";
  var copy = topicCopy(topic);
  var lines = [copy.text];
  var rows = [];
  if (input.order && input.order.code) {
    var sentence = "Order " + input.order.code + ". " + statusSentence(input.order.statusLabel);
    lines.push(sentence);
    rows.push(["Order", input.order.code]);
    rows.push(["Status", input.order.statusLabel]);
    if (input.order.trackingUrl) {
      lines.push(input.order.trackingUrl);
      rows.push(["Tracking", input.order.trackingUrl]);
    }
  }
  lines.push(CLOSE);
  lines.push(SIGN);
  var original = String(input.subject || "").trim();
  var subject = /^re:/i.test(original) ? original : ("Re: " + (original || "your message"));
  var messageId = String(input.messageId || "").trim();
  var headers = [["Auto-Submitted", "auto-replied"]];
  if (messageId) {
    headers.push(["In-Reply-To", messageId]);
    headers.push(["References", messageId]);
  }
  var note = lines.join(" ");
  return {
    from: "Belushi Live Support <" + SUPPORT + ">",
    envelopeFrom: SUPPORT,
    to: input.to || "",
    replyTo: SUPPORT,
    subject: subject,
    text: lines.join("\n\n"),
    html: brandedHtml({
      kicker: copy.kicker,
      title: copy.title,
      rows: rows,
      note: note,
      button: topic === "order-status" || topic === "tracking" ? "Look up your order" : "Belushi Live",
      href: topic === "order-status" || topic === "tracking" ? ORDER_PAGE : "https://belushi.live"
    }),
    headers: headers
  };
}

function logDecision(action, detail) {
  console.log(JSON.stringify({ support: action, detail: detail || "" }));
}

function autoreplyOn(env) {
  var flag = env && env.SUPPORT_AUTOREPLY_ENABLED;
  if (flag == null || flag === "") return true;
  return String(flag).trim().toLowerCase() === "true";
}

function ownerAddress(env) {
  return String(env && env.ORDER_NOTIFY_EMAIL || "belushi1@protonmail.com").trim();
}

async function ensureTable(db) {
  await db.prepare(
    "CREATE TABLE IF NOT EXISTS support_autoreplies (id INTEGER PRIMARY KEY AUTOINCREMENT, sender TEXT NOT NULL, topic TEXT NOT NULL, created_at TEXT NOT NULL)"
  ).run();
  await db.prepare(
    "CREATE INDEX IF NOT EXISTS support_autoreplies_sender ON support_autoreplies (sender, created_at)"
  ).run();
}

async function underLimit(db, sender, nowMs) {
  var now = nowMs || Date.now();
  var hourAgo = new Date(now - 60 * 60 * 1000).toISOString();
  var dayAgo = new Date(now - 24 * 60 * 60 * 1000).toISOString();
  var hour = await db.prepare(
    "SELECT COUNT(*) AS n FROM support_autoreplies WHERE sender = ? AND created_at >= ?"
  ).bind(sender, hourAgo).first();
  var day = await db.prepare(
    "SELECT COUNT(*) AS n FROM support_autoreplies WHERE sender = ? AND created_at >= ?"
  ).bind(sender, dayAgo).first();
  if (hour && Number(hour.n) >= 1) return false;
  if (day && Number(day.n) >= 5) return false;
  return true;
}

async function recordReply(db, sender, topic, nowMs) {
  await db.prepare(
    "INSERT INTO support_autoreplies (sender, topic, created_at) VALUES (?, ?, ?)"
  ).bind(sender, topic, new Date(nowMs || Date.now()).toISOString()).run();
}

export async function lookupSupportOrder(env, code, email) {
  var db = env && env.SUBSCRIBERS_DB;
  if (!db || typeof db.prepare !== "function" || !code) return null;
  var orderCode = String(code).toUpperCase();
  var address = String(email || "").trim().toLowerCase();
  var row = null;
  try {
    if (address) {
      row = await db.prepare(
        "SELECT status, tracking_number, tracking_url FROM orders WHERE short_id = ? AND email = ?"
      ).bind(orderCode, address).first();
    } else {
      row = await db.prepare(
        "SELECT status, tracking_number, tracking_url FROM orders WHERE short_id = ?"
      ).bind(orderCode).first();
    }
  } catch (e) {
    return null;
  }
  if (!row) return null;
  var tracking = String(row.tracking_number || "").trim();
  return {
    code: orderCode,
    statusLabel: customerSafeStatus(row.status),
    trackingUrl: tracking ? String(row.tracking_url || "") : ""
  };
}

async function messageText(message) {
  if (message && typeof message.text === "string") return message.text;
  try {
    if (!message || !message.raw) return "";
    return await new Response(message.raw).text();
  } catch (e) {
    return "";
  }
}

async function emailMessageClass(env) {
  if (env && env.EmailMessage) return env.EmailMessage;
  var loaded = await import("cloudflare:email");
  return loaded.EmailMessage;
}

async function deliverReply(message, env, mail) {
  var raw = orderAlertMime(mail.from, mail.to, mail.subject, mail.text, mail.html, mail.replyTo, mail.headers);
  var EmailMessage = await emailMessageClass(env);
  var envelopeTo = bareEmail(mail.to);
  var outbound = new EmailMessage(mail.envelopeFrom || SUPPORT, envelopeTo, raw);
  if (message && typeof message.reply === "function") {
    await message.reply(outbound);
    return;
  }
  if (env && env.ORDER_MAIL && typeof env.ORDER_MAIL.send === "function") {
    await env.ORDER_MAIL.send(outbound);
  }
}

export async function handleInboundEmail(message, env, ctx) {
  var from = message && message.from || "";
  var sender = bareEmail(from);
  try {
    await message.forward(ownerAddress(env));
    logDecision("forwarded", sender);
  } catch (e) {
    logDecision("forward-failed", redactMailText(e && e.message || e));
  }
  try {
    if (!autoreplyOn(env)) {
      logDecision("skip", "disabled");
      return;
    }
    var reason = skipReason(from, message && message.to, message && message.headers);
    if (reason) {
      logDecision("skip", reason);
      return;
    }
    var db = env && env.SUBSCRIBERS_DB;
    if (db && typeof db.prepare === "function") {
      try {
        await ensureTable(db);
        if (!(await underLimit(db, sender))) {
          logDecision("skip", "rate");
          return;
        }
      } catch (e) {
        logDecision("rate-unavailable", redactMailText(e && e.message || e));
      }
    }
    var subject = message && message.headers && message.headers.get ? (message.headers.get("subject") || "") : "";
    var raw = await messageText(message);
    var body = typeof message.text === "string" ? message.text : plainFromRaw(raw);
    var topic = detectTopic(subject, body);
    var code = findOrderCode(subject + "\n" + body);
    var order = code ? await lookupSupportOrder(env, code, sender) : null;
    var mail = buildSupportReply({
      topic: topic,
      subject: subject,
      order: order,
      to: sender,
      messageId: message && message.headers && message.headers.get ? (message.headers.get("message-id") || "") : ""
    });
    await deliverReply(message, env, mail);
    if (db && typeof db.prepare === "function") await recordReply(db, sender, topic);
    logDecision("replied", topic);
  } catch (e) {
    logDecision("reply-failed", redactMailText(e && e.message || e));
  }
}

export async function buildSupportPreview(env, input) {
  var subject = String(input.subject || "");
  var text = String(input.text || "");
  var topic = detectTopic(subject, text);
  var code = findOrderCode(subject + "\n" + text);
  var order = code ? await lookupSupportOrder(env, code, "") : null;
  return {
    topic: topic,
    mail: buildSupportReply({ topic: topic, subject: subject, order: order, to: input.to, messageId: "" })
  };
}
