(function () {
  var orderForm = document.getElementById("order-form");
  var waitForm = document.getElementById("waitlist-form");
  var buy = document.getElementById("shop-buy");
  if (orderForm) orderForm.addEventListener("submit", function (event) {
    submitForm(event, orderForm, "/api/order", "Request received. Belushi will follow up by email. This is not a payment.");
  });
  if (waitForm) waitForm.addEventListener("submit", function (event) {
    submitForm(event, waitForm, "/api/waitlist", "You are on the waitlist. Watch your inbox.");
  });
  if (buy) loadShop();

  function loadShop() {
    Promise.all([
      fetch("/api/shop-status", { cache: "no-store" }).then(function (res) { return res.json(); }),
      fetch("/api/shop", { cache: "no-store" }).then(function (res) { return res.json(); }),
      fetch("/api/reviews/summary", { cache: "no-store" }).then(function (res) { return res.json(); }).catch(function () { return { products: {} }; })
    ]).then(function (pair) {
      var status = pair[0] || {};
      var catalog = pair[1] || {};
      catalog.reviewSummary = (pair[2] && pair[2].products) || {};
      if (status.printful && status.stripe && catalog.products) showCatalog(catalog);
    }).catch(function () {});
  }

  function showCatalog(catalog) {
    var order = document.getElementById("shop-order");
    var wait = document.getElementById("shop-wait");
    var legacy = document.getElementById("shop-legacy");
    var live = document.getElementById("shop-live");
    var grid = document.getElementById("product-grid");
    if (order) order.hidden = true;
    if (wait) wait.hidden = true;
    if (legacy) legacy.hidden = true;
    if (live) live.hidden = false;
    if (!grid) return;
    catalog.products.forEach(function (product) {
      var card = document.createElement("a");
      card.className = "shop-card";
      card.href = "/shop/" + product.id + "/";
      var img = document.createElement("img");
      img.src = product.colors[0].image;
      img.alt = product.name;
      var name = document.createElement("h2");
      name.textContent = product.name;
      var price = document.createElement("p");
      price.textContent = "$" + Number(product.retailPrice).toFixed(2);
      var view = document.createElement("span");
      view.className = "mk-view";
      view.textContent = "View";
      card.append(img, name, price);
      var rating = catalog.reviewSummary && catalog.reviewSummary[product.id];
      if (rating && rating.count) {
        var stars = document.createElement("p");
        stars.className = "shop-card-rating";
        stars.textContent = "★ " + Number(rating.average).toFixed(1) + " · " + rating.count;
        card.appendChild(stars);
      }
      card.appendChild(view);
      grid.appendChild(card);
    });
  }

  function submitForm(event, form, url, successText) {
    event.preventDefault();
    var note = form.querySelector(".form-note");
    var data = {};
    new FormData(form).forEach(function (value, key) { data[key] = value; });
    note.textContent = "Sending…";
    fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(data)
    }).then(function (res) {
      return res.json().then(function (body) { return { ok: res.ok, body: body }; });
    }).then(function (result) {
      if (!result.ok || !result.body || !result.body.ok) {
        note.textContent = (result.body && result.body.error) || "Something went wrong. Try again.";
        return;
      }
      note.textContent = successText;
      form.reset();
    }).catch(function () {
      note.textContent = "The request did not go through. Try again.";
    });
  }
})();
