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
      fetch("/api/shop", { cache: "no-store" }).then(function (res) { return res.json(); })
    ]).then(function (pair) {
      var status = pair[0] || {};
      var catalog = pair[1] || {};
      if (status.printful && status.stripe && catalog.products) showCatalog(catalog);
    }).catch(function () {});
  }

  function showCatalog(catalog) {
    var deck = document.getElementById("shop-deck");
    var order = document.getElementById("shop-order");
    var wait = document.getElementById("shop-wait");
    var picture = document.getElementById("tee-picture");
    var staticPrice = document.getElementById("shop-static-price");
    var staticNote = document.getElementById("shop-static-note");
    var grid = document.getElementById("product-grid");
    if (deck) deck.textContent = "Organic cotton tee, hoodie, and hat. BELUSHI in ivory, LIVE spaced below.";
    if (order) order.hidden = true;
    if (wait) wait.hidden = true;
    if (picture) picture.hidden = true;
    if (staticPrice) staticPrice.hidden = true;
    if (staticNote) staticNote.hidden = true;
    if (!grid) return;
    grid.hidden = false;
    catalog.products.forEach(function (product) {
      var card = document.createElement("a");
      card.className = "shop-card";
      card.href = "/shop/" + product.id + "/";
      var img = document.createElement("img");
      img.src = product.colors[0].image;
      img.alt = product.name;
      var name = document.createElement("h2");
      name.textContent = product.name.replace("Belushi Live ", "");
      var price = document.createElement("p");
      price.textContent = "$" + Number(product.retailPrice).toFixed(2);
      card.append(img, name, price);
      grid.appendChild(card);
    });
  }

  function showBuy(catalog) {
    var deck = document.getElementById("shop-deck");
    var order = document.getElementById("shop-order");
    var wait = document.getElementById("shop-wait");
    var staticPrice = document.getElementById("shop-static-price");
    var staticNote = document.getElementById("shop-static-note");
    if (deck) deck.textContent = "Organic cotton tee. BELUSHI in ivory serif, LIVE spaced below.";
    if (order) order.hidden = true;
    if (wait) wait.hidden = true;
    if (staticPrice) staticPrice.hidden = true;
    if (staticNote) staticNote.hidden = true;
    buy.hidden = false;
    var color = catalog.colors[0].id;
    var size = "";
    var colors = document.getElementById("color-swatches");
    var sizes = document.getElementById("size-choices");
    var price = document.getElementById("shop-price");
    var qty = document.getElementById("shop-qty");
    var note = document.getElementById("buy-note");
    catalog.colors.forEach(function (item) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "swatch" + (item.id === color ? " is-selected" : "");
      button.style.background = item.swatch;
      button.setAttribute("aria-label", item.label);
      button.setAttribute("aria-checked", item.id === color ? "true" : "false");
      button.setAttribute("role", "radio");
      button.addEventListener("click", function () {
        color = item.id;
        if (size && item.sizes.indexOf(size) === -1) size = "";
        paint();
      });
      button.dataset.color = item.id;
      colors.appendChild(button);
    });
    ["S", "M", "L", "XL", "2XL", "3XL"].forEach(function (name) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "size-choice";
      button.textContent = name;
      button.dataset.size = name;
      button.setAttribute("role", "radio");
      button.addEventListener("click", function () {
        if (button.disabled) return;
        size = name;
        paint();
      });
      sizes.appendChild(button);
    });
    qty.addEventListener("input", paint);
    document.getElementById("buy-now").addEventListener("click", function () {
      if (!size) {
        note.textContent = "Choose a size.";
        return;
      }
      note.textContent = "Starting checkout…";
      fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ color: color, size: size, quantity: Number(qty.value) || 1 })
      }).then(function (res) {
        return res.json().then(function (body) { return { ok: res.ok, body: body }; });
      }).then(function (result) {
        if (result.ok && result.body && result.body.url) {
          window.location = result.body.url;
          return;
        }
        note.textContent = (result.body && result.body.error) || "Checkout could not start.";
      }).catch(function () {
        note.textContent = "Checkout could not start.";
      });
    });
    paint();

    function paint() {
      var current = catalog.colors.filter(function (item) { return item.id === color; })[0];
      colors.querySelectorAll(".swatch").forEach(function (button) {
        var on = button.dataset.color === color;
        button.classList.toggle("is-selected", on);
        button.setAttribute("aria-checked", on ? "true" : "false");
      });
      sizes.querySelectorAll(".size-choice").forEach(function (button) {
        var offered = current.sizes.indexOf(button.dataset.size) !== -1;
        button.disabled = !offered;
        var on = offered && button.dataset.size === size;
        button.classList.toggle("is-selected", on);
        button.setAttribute("aria-checked", on ? "true" : "false");
      });
      var count = Math.min(10, Math.max(1, Number(qty.value) || 1));
      var total = (catalog.retailPrice * count) + (catalog.flatShipping || 0);
      price.textContent = "$" + total;
      var img = document.getElementById("tee-img");
      var source = document.getElementById("tee-source");
      if (img && current.image) {
        img.src = current.image;
        img.alt = current.label + " t-shirt with Belushi Live";
      }
      if (source && current.image) source.srcset = current.image;
    }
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
