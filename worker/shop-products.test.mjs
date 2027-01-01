import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import shop from "../data/shop.json" with { type: "json" };
import { findVariant, placePaidOrder, retryFailedOrders, checkoutAmount } from "./fulfillment.js";

const byId = Object.fromEntries(shop.products.map(p => [p.id, p]));
const expected = {
  tee: {
    black: [21322,21323,21324,21325,21326],
    "french-navy": [21332,21333,21334,21335,21336],
    anthracite: [21317,21318,21319,21320,21321]
  },
  hoodie: {
    black: [21038,21042,21046,21050,21054,21058,21062,21066],
    "french-navy": [21039,21043,21047,21051,21055,21059,21063,21067],
    "india-ink-grey": [21078,21079,21080,21081,21082]
  }
};
for (const [product, colors] of Object.entries(expected)) {
  assert.deepEqual(Object.fromEntries(byId[product].colors.map(c => [c.id, Object.values(c.sizes)])), colors);
  assert.equal(byId[product].placement, "front");
  assert.equal(byId[product].technique, "dtg");
  assert.equal(byId[product].printFile, "https://belushi.live/img/print/house-of-belushi-" + product + "-front.png");
  assert.equal(byId[product].name, product === "tee" ? "House of Belushi Tee" : "House of Belushi Hoodie");
  for (const c of byId[product].colors) {
    assert.deepEqual(Object.keys(c.sizes), ["S","M","L","XL","2XL","3XL","4XL","5XL"].slice(0, colors[c.id].length));
    assert.match(c.swatch, /^#[0-9a-f]{6}$/i);
    assert.ok(existsSync(new URL(".." + c.image, import.meta.url)), c.image);
  }
}
assert.equal(byId.tee.retailPrice, 29.99);
assert.equal(byId.hoodie.retailPrice, 69.99);
assert.equal(byId.hat, undefined);
assert.equal(findVariant("hat", "black", "One size"), null);
assert.deepEqual(shop.products.map(p => p.id), ["tee", "hoodie", "house-of-belushi-hat", "house-of-belushi-white-mug", "house-of-belushi-black-mug", "house-of-belushi-tumbler", "house-of-belushi-beanie", "house-of-belushi-stickers", "house-of-belushi-tote"]);
assert.equal(findVariant("house-of-belushi-white-mug", "white", "11 oz").variantId, 1320);
assert.equal(findVariant("house-of-belushi-white-mug", "white", "15 oz").variantId, 4830);
assert.equal(findVariant("house-of-belushi-white-mug", "white", "15 oz").printFile, "https://belushi.live/img/print/house-of-belushi-white-mug-15oz.png");
assert.equal(checkoutAmount(byId["house-of-belushi-white-mug"], 1, "11 oz").unitCents, 1999);
assert.equal(checkoutAmount(byId["house-of-belushi-white-mug"], 1, "15 oz").unitCents, 2199);
assert.equal(findVariant("house-of-belushi-black-mug", "black", "11 oz").variantId, 9323);
assert.equal(findVariant("house-of-belushi-black-mug", "black", "15 oz").variantId, 9324);
assert.equal(checkoutAmount(byId["house-of-belushi-black-mug"], 1, "15 oz").unitCents, 2299);
assert.equal(findVariant("house-of-belushi-tumbler", "black", "20 oz").variantId, 19107);
assert.equal(findVariant("house-of-belushi-tumbler", "navy", "20 oz").variantId, 19109);
assert.equal(findVariant("house-of-belushi-beanie", "black", "One size").variantId, 11706);
assert.equal(findVariant("house-of-belushi-beanie", "oxford-navy", "One size").variantId, 11708);
assert.deepEqual(byId["house-of-belushi-beanie"].threadColors, ["#FFFFFF", "#A67843"]);
assert.equal(byId["house-of-belushi-beanie"].placement, "embroidery_front");
assert.equal(findVariant("house-of-belushi-stickers", "white", "3 in").variantId, 10163);
assert.equal(findVariant("house-of-belushi-stickers", "white", "4 in").variantId, 10164);
assert.equal(findVariant("house-of-belushi-stickers", "white", "5.5 in").variantId, 10165);
assert.equal(checkoutAmount(byId["house-of-belushi-stickers"], 1, "4 in").unitCents, 749);
assert.equal(checkoutAmount(byId["house-of-belushi-stickers"], 1, "5.5 in").unitCents, 799);
assert.equal(findVariant("house-of-belushi-tote", "black", "One size").variantId, 10457);
assert.equal(findVariant("house-of-belushi-tote", "oyster", "One size").variantId, 10458);
assert.equal(findVariant("house-of-belushi-tote", "oyster", "One size").printFile, "https://belushi.live/img/print/house-of-belushi-tote-oyster-front.png");
assert.equal(findVariant("house-of-belushi-tote", "dolphin", "One size"), null);
for (const id of ["house-of-belushi-white-mug", "house-of-belushi-black-mug", "house-of-belushi-tumbler", "house-of-belushi-beanie", "house-of-belushi-stickers", "house-of-belushi-tote"]) {
  assert.ok(existsSync(new URL("../shop/" + id + "/index.html", import.meta.url)), id);
  for (const c of byId[id].colors) assert.ok(existsSync(new URL(".." + c.image, import.meta.url)), c.image);
}
for (const file of [
  "house-of-belushi-white-mug-11oz.png",
  "house-of-belushi-white-mug-15oz.png",
  "house-of-belushi-black-mug-11oz.png",
  "house-of-belushi-black-mug-15oz.png",
  "house-of-belushi-tumbler-20oz.png",
  "house-of-belushi-beanie-front.png",
  "house-of-belushi-sticker-3in.png",
  "house-of-belushi-sticker-4in.png",
  "house-of-belushi-sticker-5.5in.png",
  "house-of-belushi-tote-black-front.png",
  "house-of-belushi-tote-oyster-front.png"
]) assert.ok(existsSync(new URL("../img/print/" + file, import.meta.url)), file);
assert.equal(byId["house-of-belushi-hat"].name, "House of Belushi Hat");
assert.equal(byId["house-of-belushi-hat"].retailPrice, 24.99);
assert.equal(checkoutAmount(byId["house-of-belushi-hat"], 1).unitCents, 2499);
assert.equal(byId["house-of-belushi-hat"].placement, "embroidery_front_large");
assert.equal(byId["house-of-belushi-hat"].printFile, "https://belushi.live/img/print/house-of-belushi-hat-front.png");
assert.deepEqual(byId["house-of-belushi-hat"].threadColors, ["#FFFFFF", "#A67843"]);
assert.deepEqual(byId["house-of-belushi-hat"].colors.map(c => c.sizes), [{ "One size": 12689 }, { "One size": 12690 }, { "One size": 12693 }]);
assert.deepEqual(byId["house-of-belushi-hat"].colors.map(c => [c.id, c.swatch, c.image]), [
  ["black", "#141414", "/img/shop/house-of-belushi-hat-black.webp"],
  ["charcoal", "#36454F", "/img/shop/house-of-belushi-hat-charcoal.webp"],
  ["pacific", "#061226", "/img/shop/house-of-belushi-hat-pacific.webp"]
]);
for (const c of byId["house-of-belushi-hat"].colors) {
  assert.ok(existsSync(new URL(".." + c.image, import.meta.url)), c.image);
}
assert.ok(existsSync(new URL("../img/print/house-of-belushi-hat-front.png", import.meta.url)));
assert.ok(existsSync(new URL("../shop/house-of-belushi-hat/index.html", import.meta.url)));
assert.equal(findVariant("tee", "black", "3XL"), null);
assert.equal(findVariant("tee", "white", "L"), null);
const docs = readFileSync(new URL("../docs/SHOP-PRINTFUL.md", import.meta.url), "utf8");
assert.ok(docs.includes("hat $24.99"));
assert.ok(docs.includes("White Mug"));
assert.ok(docs.includes("$19.99"));
assert.ok(docs.includes("kiss-cut"));
assert.equal(docs.includes("Belushi Live Hat"), false);
const recipient = {name:"Ada Lovelace",address1:"1 Main",city:"Austin",stateCode:"TX",zip:"78701",email:"ada@example.com"};

async function run(product, color, size, oldVariant, retailCents, retry) {
  const row = {
    session_id:"cs_legacy", product, color, size, variant_id:oldVariant, quantity:1,
    amount_cents:retailCents + 550, shipping_cents:550, recipient_json:JSON.stringify(recipient),
    status:retry ? "failed" : "unpaid", printful_order_id:null, attempts:0
  };
  const db = {
    prepare(sql) {
      let args = [];
      const api = {
        bind(...values) { args = values; return api; },
        async first() {
          if (sql.indexOf("SELECT 1") === 0) return {ok:1};
          if (sql.indexOf("FROM orders WHERE session_id") !== -1) return row;
          return null;
        },
        async all() {
          if (sql.indexOf("SELECT session_id, product") === 0) return {results:[row]};
          return {results:[]};
        },
        async run() {
          if (sql.indexOf("UPDATE orders SET variant_id = ?") === 0) row.variant_id = args[0];
          return {meta:{changes:1}};
        }
      };
      return api;
    }
  };
  const sent = [];
  const fetchMock = async (url, options) => {
    if (String(url).includes("api.printful.com/orders") && options && options.method === "POST") {
      sent.push(JSON.parse(options.body));
    }
    return {ok:true,status:200,json:async()=>({result:{id:4242,status:"draft"}}),text:async()=>JSON.stringify({result:{id:4242,status:"draft"}})};
  };
  const env = {SUBSCRIBERS_DB:db,PRINTFUL_API_TOKEN:"test-token"};
  let result;
  if (retry) await retryFailedOrders(env, fetchMock);
  else result = await placePaidOrder({id:"cs_legacy",payment_status:"paid",metadata:{product,color,size,variant_id:String(oldVariant),quantity:"1"}}, env, fetchMock);
  return {sent,result,row};
}

const cases = [
  ["tee","black","S",11869,21322],
  ["tee","french-navy","2XL",11883,21336],
  ["tee","anthracite","L",12426,21319],
  ["tee","black","3XL",17229,21231],
  ["tee","french-navy","3XL",17231,21240],
  ["hoodie","black","M",12373,21042],
  ["hoodie","french-navy","2XL",12391,21055],
  ["hoodie","india-ink-grey","L",21080,21080],
  ["tee","black","L",21324,21324]
];
for (const retry of [false,true]) {
  for (const [product,color,size,oldVariant,newVariant] of cases) {
    const out = await run(product,color,size,oldVariant,3500,retry);
    assert.equal(out.sent.length,1,JSON.stringify({product,color,size,retry,result:out.result}));
    assert.equal(out.sent[0].items[0].variant_id,newVariant);
    assert.equal(out.sent[0].retail_costs.subtotal,"35.00");
    if (!retry && oldVariant !== newVariant) assert.equal(out.row.variant_id,newVariant);
  }
  const previousHat = await run("hat","black","One size",12689,2499,retry);
  assert.equal(previousHat.sent.length,1);
  assert.equal(previousHat.sent[0].items[0].variant_id,12689);
  assert.equal(previousHat.sent[0].items[0].files[0].url,"https://belushi.live/img/print/belushi-live-hat-front.png");
  assert.deepEqual(previousHat.sent[0].items[0].options, [{ id: "thread_colors_front_large", value: ["#A67843"] }]);
  const houseHat = await run("house-of-belushi-hat","pacific","One size",12693,2499,retry);
  assert.equal(houseHat.sent.length,1);
  assert.equal(houseHat.sent[0].items[0].variant_id,12693);
  assert.equal(houseHat.sent[0].items[0].files[0].url,"https://belushi.live/img/print/house-of-belushi-hat-front.png");
  assert.deepEqual(houseHat.sent[0].items[0].options, [{ id: "thread_colors_front_large", value: ["#FFFFFF","#A67843"] }]);
  assert.equal(houseHat.sent[0].retail_costs.subtotal,"24.99");
}
const mismatch = await run("tee","french-navy","S",11869,2999,false);
assert.equal(mismatch.result,"bad_variant");
assert.equal(mismatch.sent.length,0);
console.log("US shop product tests passed");
