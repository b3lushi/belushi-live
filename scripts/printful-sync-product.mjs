import shop from "../data/shop.json" with { type: "json" };

var token = String(process.env.PRINTFUL_API_TOKEN || "").trim();
if (!token) {
  console.error("Set PRINTFUL_API_TOKEN in the environment. Do not write it into the repo.");
  process.exit(1);
}

var headers = {
  authorization: "Bearer " + token,
  "content-type": "application/json"
};
var list = await fetch("https://api.printful.com/store/products", { headers: headers });
var catalog = await list.json().catch(function () { return {}; });
if (!list.ok) {
  console.error("Could not list sync products", list.status);
  process.exit(1);
}

for (var p = 0; p < shop.products.length; p++) {
  var product = shop.products[p];
  var variants = [];
  product.colors.forEach(function (color) {
    Object.keys(color.sizes).forEach(function (size) {
      var file = { type: product.placement, url: product.printFile };
      var variant = {
        retail_price: Number(product.retailPrice).toFixed(2),
        variant_id: color.sizes[size],
        external_id: "bl-" + product.id + "-" + color.id + "-" + size.toLowerCase().replace(/\s+/g, "-"),
        files: [file]
      };
      if (product.threadColor) variant.options = [{ id: "thread_colors", value: [product.threadColor] }];
      variants.push(variant);
    });
  });
  var existing = (catalog.result || []).filter(function (item) { return item.name === product.name; })[0];
  var res = await fetch(
    existing ? "https://api.printful.com/store/products/" + existing.id : "https://api.printful.com/store/products",
    {
      method: existing ? "PUT" : "POST",
      headers: headers,
      body: JSON.stringify({ sync_product: { name: product.name }, sync_variants: variants })
    }
  );
  if (!res.ok) {
    console.error(product.id, existing ? "update failed" : "create failed", res.status);
    process.exit(1);
  }
  console.log((existing ? "Updated" : "Created") + " " + product.name + " (" + variants.length + " variants)");
}
