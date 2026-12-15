var token = String(process.env.PRINTFUL_API_TOKEN || "").trim();
if (!token) {
  console.error("Set PRINTFUL_API_TOKEN in the environment. Do not write it into the repo.");
  process.exit(1);
}
var res = await fetch("https://api.printful.com/webhooks", {
  method: "POST",
  headers: {
    authorization: "Bearer " + token,
    "content-type": "application/json"
  },
  body: JSON.stringify({
    url: "https://belushi.live/api/printful-webhook",
    types: ["package_shipped", "order_failed", "order_canceled", "order_updated"]
  })
});
var body = await res.json().catch(function () { return {}; });
if (!res.ok) {
  console.error("Printful webhook setup failed", res.status);
  process.exit(1);
}
console.log("Registered", body.result && body.result.url ? body.result.url : "webhook");
