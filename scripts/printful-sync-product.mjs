import shop from "../data/shop.json" with { type: "json" };
import { threadOptionId } from "../worker/fulfillment.js";

var token = String(process.env.PRINTFUL_API_TOKEN || "").trim();
if (!token) {
  console.error("Set PRINTFUL_API_TOKEN in the environment. Do not write it into the repo.");
  process.exit(1);
}

var headers = {
  authorization: "Bearer " + token,
  "content-type": "application/json"
};

async function readBody(res) {
  var text = await res.text();
  var data = {};
  try { data = text ? JSON.parse(text) : {}; } catch (e) { data = { raw: text }; }
  return { text: text, data: data };
}

var listRes = await fetch("https://api.printful.com/store/products", { headers: headers });
var list = await readBody(listRes);
if (!listRes.ok) {
  console.error("Could not list sync products", listRes.status);
  console.error(list.text);
  process.exit(1);
}

for (var p = 0; p < shop.products.length; p++) {
  var product = shop.products[p];
  var existing = (list.data.result || []).filter(function (item) { return item.name === product.name; })[0];
  var known = {};
  if (existing) {
    var detailRes = await fetch("https://api.printful.com/store/products/" + existing.id, { headers: headers });
    var detail = await readBody(detailRes);
    if (!detailRes.ok) {
      console.error(product.id, "could not load existing product", detailRes.status);
      console.error(detail.text);
      process.exit(1);
    }
    var current = (detail.data.result && detail.data.result.sync_variants) || [];
    current.forEach(function (variant) {
      if (variant.external_id) known[variant.external_id] = variant.id;
    });
  }
  var variants = [];
  product.colors.forEach(function (color) {
    Object.keys(color.sizes).forEach(function (size) {
      var externalId = "bl-" + product.id + "-" + color.id + "-" + size.toLowerCase().replace(/\s+/g, "-");
      var variant = {
        retail_price: Number((product.sizePrices && product.sizePrices[size]) || product.retailPrice).toFixed(2),
        variant_id: color.sizes[size],
        external_id: externalId,
        files: [{ type: product.placement, url: color.printFile || (product.printFiles && product.printFiles[size]) || product.printFile }]
      };
      if (known[externalId]) variant.id = known[externalId];
      var threads = Array.isArray(product.threadColors) && product.threadColors.length ? product.threadColors : (product.threadColor ? [product.threadColor] : []);
      if (threads.length) {
        variant.options = [{ id: threadOptionId(product.placement), value: threads }];
      }
      variants.push(variant);
    });
  });
  var res = await fetch(
    existing ? "https://api.printful.com/store/products/" + existing.id : "https://api.printful.com/store/products",
    {
      method: existing ? "PUT" : "POST",
      headers: headers,
      body: JSON.stringify({ sync_product: { name: product.name }, sync_variants: variants })
    }
  );
  var body = await readBody(res);
  if (!res.ok) {
    console.error(product.id, existing ? "update failed" : "create failed", res.status);
    console.error(body.text);
    process.exit(1);
  }
  console.log((existing ? "Updated" : "Created") + " " + product.name + " (" + variants.length + " variants)");
}
