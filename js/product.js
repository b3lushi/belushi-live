(function () {
  var root = document.getElementById("product-buy");
  if (!root) return;
  var productId = root.getAttribute("data-product");
  var note = document.getElementById("buy-note");
  var ratesBox = document.getElementById("ship-rates");
  var total = document.getElementById("shop-total");
  var chosenRate = "";

  Promise.all([
    fetch("/api/shop-status", { cache: "no-store" }).then(function (res) { return res.json(); }),
    fetch("/api/shop", { cache: "no-store" }).then(function (res) { return res.json(); })
  ]).then(function (pair) {
    var status = pair[0] || {};
    var catalog = pair[1] || {};
    var product = (catalog.products || []).filter(function (item) { return item.id === productId; })[0];
    if (!product) return;
    paintProduct(product);
    if (status.printful && status.stripe) root.hidden = false;
    else document.getElementById("product-closed").hidden = false;
  }).catch(function () {});

  function paintProduct(product) {
    var color = product.colors[0].id;
    var size = "";
    var colors = document.getElementById("color-swatches");
    var sizes = document.getElementById("size-choices");
    var price = document.getElementById("shop-price");
    price.textContent = "$" + Number(product.retailPrice).toFixed(2);
    product.colors.forEach(function (item) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "swatch" + (item.id === color ? " is-selected" : "");
      button.style.background = item.swatch;
      button.setAttribute("aria-label", item.label);
      button.setAttribute("role", "radio");
      button.dataset.color = item.id;
      button.addEventListener("click", function () {
        color = item.id;
        if (size && item.sizes.indexOf(size) === -1) size = "";
        chosenRate = "";
        ratesBox.innerHTML = "";
        paint();
      });
      colors.appendChild(button);
    });
    var sizeNames = [];
    product.colors.forEach(function (item) {
      item.sizes.forEach(function (name) {
        if (sizeNames.indexOf(name) === -1) sizeNames.push(name);
      });
    });
    sizeNames.forEach(function (name) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "size-choice";
      button.textContent = name;
      button.dataset.size = name;
      button.setAttribute("role", "radio");
      button.addEventListener("click", function () {
        if (button.disabled) return;
        size = name;
        chosenRate = "";
        ratesBox.innerHTML = "";
        paint();
      });
      sizes.appendChild(button);
    });
    document.getElementById("shop-qty").addEventListener("input", function () {
      chosenRate = "";
      ratesBox.innerHTML = "";
      paint();
    });
    document.getElementById("quote-shipping").addEventListener("click", function () {
      if (!size) {
        note.textContent = "Choose a size.";
        return;
      }
      note.textContent = "Pricing shipping…";
      fetch("/api/shipping-quote", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload(product, color, size))
      }).then(function (res) {
        return res.json();
      }).then(function (body) {
        if (!body || !body.ok) {
          note.textContent = (body && body.error) || "We couldn't price shipping to that address.";
          return;
        }
        note.textContent = "";
        ratesBox.innerHTML = "";
        body.rates.forEach(function (rate) {
          var label = document.createElement("label");
          label.className = "ship-option";
          var input = document.createElement("input");
          input.type = "radio";
          input.name = "rate";
          input.value = rate.id;
          input.addEventListener("change", function () {
            chosenRate = rate.id;
            var ship = (rate.amountCents / 100).toFixed(2);
            var goods = (body.retailCents / 100).toFixed(2);
            total.textContent = "$" + goods + " + $" + ship + " shipping";
          });
          label.append(input, document.createTextNode(" " + rate.label + " · $" + (rate.amountCents / 100).toFixed(2)));
          ratesBox.appendChild(label);
        });
      }).catch(function () {
        note.textContent = "We couldn't price shipping to that address.";
      });
    });
    document.getElementById("buy-now").addEventListener("click", function () {
      if (!size || !chosenRate) {
        note.textContent = "Choose a size and a shipping option.";
        return;
      }
      note.textContent = "Starting checkout…";
      var body = payload(product, color, size);
      body.rateId = chosenRate;
      fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body)
      }).then(function (res) {
        return res.json().then(function (data) { return { ok: res.ok, data: data }; });
      }).then(function (result) {
        if (result.ok && result.data && result.data.url) {
          window.location = result.data.url;
          return;
        }
        note.textContent = (result.data && result.data.error) || "Checkout could not start.";
      }).catch(function () {
        note.textContent = "Checkout could not start.";
      });
    });
    paint();

    function paint() {
      var current = product.colors.filter(function (item) { return item.id === color; })[0];
      colors.querySelectorAll(".swatch").forEach(function (button) {
        button.classList.toggle("is-selected", button.dataset.color === color);
      });
      sizes.querySelectorAll(".size-choice").forEach(function (button) {
        var offered = current.sizes.indexOf(button.dataset.size) !== -1;
        button.disabled = !offered;
        button.classList.toggle("is-selected", offered && button.dataset.size === size);
      });
      var img = document.getElementById("tee-img");
      if (img) {
        img.src = (size && current.sizeImages && current.sizeImages[size]) || current.image;
        img.alt = current.label + " " + product.name;
      }
      var shown = size && product.sizePrices && product.sizePrices[size] != null ? product.sizePrices[size] : product.retailPrice;
      price.textContent = "$" + Number(shown).toFixed(2);
    }
  }

  function payload(product, color, size) {
    var form = document.getElementById("ship-form");
    return {
      product: product.id,
      color: color,
      size: size,
      quantity: Number(document.getElementById("shop-qty").value) || 1,
      name: form.elements.name.value,
      address1: form.elements.address1.value,
      address2: form.elements.address2.value,
      city: form.elements.city.value,
      state: form.elements.state.value,
      zip: form.elements.zip.value,
      email: form.elements.email.value,
      phone: form.elements.phone.value
    };
  }
})();
