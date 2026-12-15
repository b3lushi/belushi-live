var WINDOW_MS = 10 * 60 * 1000;
var MAX_HITS = 5;
var hits = new Map();

export function resetSubscribeLimits() {
  hits = new Map();
}

export function parseSubscribe(data) {
  if (!data || typeof data !== "object") {
    return { ok: false, status: 400, error: "Check your name and email." };
  }
  if (String(data.company || "").trim() !== "") {
    return { ok: true, honeypot: true };
  }
  var firstName = String(data.firstName || "").trim().slice(0, 80);
  var screenName = String(data.screenName || "").trim().slice(0, 80);
  var email = String(data.email || "").trim().slice(0, 160);
  if (!firstName || !isEmail(email)) {
    return { ok: false, status: 400, error: "Check your name and email." };
  }
  return {
    ok: true,
    record: { firstName: firstName, screenName: screenName, email: email }
  };
}

export function tooManySignups(ip, now) {
  var key = ip || "unknown";
  var stamp = typeof now === "number" ? now : Date.now();
  var recent = (hits.get(key) || []).filter(function (time) {
    return stamp - time < WINDOW_MS;
  });
  if (recent.length >= MAX_HITS) {
    hits.set(key, recent);
    return true;
  }
  recent.push(stamp);
  hits.set(key, recent);
  return false;
}

export async function subscribeToKit(env, record, fetchImpl) {
  var key = String(env.KIT_API_KEY || "").trim();
  var formId = String(env.KIT_FORM_ID || "").trim();
  if (!key || !formId) {
    return { ok: false, status: 503, reason: "not_configured" };
  }
  var doFetch = fetchImpl || fetch;
  var created = await kitPost(doFetch, key, "https://api.kit.com/v4/subscribers", subscriberBody(record));
  if (!created.ok) return created;
  var added = await kitPost(
    doFetch,
    key,
    "https://api.kit.com/v4/forms/" + encodeURIComponent(formId) + "/subscribers",
    {
      email_address: record.email,
      referrer: "https://belushi.live/join/"
    }
  );
  if (!added.ok) return added;
  return { ok: true, status: 200 };
}

export async function handleSubscribe(request, env, fetchImpl) {
  if (request.method === "GET") {
    if (!configured(env)) return json({ ok: false, reason: "not_configured" }, 503);
    return json({ ok: true });
  }
  if (request.method !== "POST") {
    return json({ ok: false, error: "Send the signup as JSON." }, 405);
  }
  if (!configured(env)) return json({ ok: false, reason: "not_configured" }, 503);
  var data = await readJson(request);
  var parsed = parseSubscribe(data);
  if (!parsed.ok) return json({ ok: false, error: parsed.error }, parsed.status);
  if (parsed.honeypot) return json({ ok: true });
  if (tooManySignups(clientIp(request))) {
    return json({ ok: false, error: "Please wait a few minutes and try again." }, 429);
  }
  var result = await subscribeToKit(env, parsed.record, fetchImpl);
  if (!result.ok && result.reason === "not_configured") {
    return json({ ok: false, reason: "not_configured" }, 503);
  }
  if (!result.ok) {
    return json({ ok: false, error: "Something went wrong. Please try again." }, result.status || 502);
  }
  return json({ ok: true });
}

function subscriberBody(record) {
  var body = {
    first_name: record.firstName,
    email_address: record.email,
    state: "inactive"
  };
  if (record.screenName) body.fields = { screen_name: record.screenName };
  return body;
}

async function kitPost(doFetch, key, url, body) {
  try {
    var res = await doFetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-kit-api-key": key
      },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      console.log(JSON.stringify({ kit: url.split("?")[0], status: res.status }));
      return { ok: false, status: 502 };
    }
    return { ok: true, status: 200 };
  } catch (e) {
    console.log(JSON.stringify({ kit: "network" }));
    return { ok: false, status: 502 };
  }
}

function configured(env) {
  return !!(env && String(env.KIT_API_KEY || "").trim() && String(env.KIT_FORM_ID || "").trim());
}

function clientIp(request) {
  return request.headers.get("cf-connecting-ip") ||
    String(request.headers.get("x-forwarded-for") || "").split(",")[0].trim() ||
    "unknown";
}

async function readJson(request) {
  try {
    return await request.json();
  } catch (e) {
    return null;
  }
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET, POST, OPTIONS",
      "cache-control": "no-store"
    }
  });
}
