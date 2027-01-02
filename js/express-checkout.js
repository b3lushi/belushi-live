(function () {
  var root = document.getElementById("product-buy");
  var mount = document.getElementById("express-checkout");
  if (!root || !mount) return;
  var productId = root.getAttribute("data-product");
  var note = document.getElementById("buy-note");
  var stripe = null;
  var elements = null;
  var express = null;
  var retailCents = 0;
  var shippingCents = 0;
  var chosenRate = "";

  fetch("/api/express/config", { cache: "no-store" })
    .then(function (res) { return res.json(); })
    .then(function (config) {
      if (!config || !config.enabled || !config.publishableKey) return;
      return loadStripe().then(function () {
        stripe = window.Stripe(config.publishableKey);
        mount.hidden = false;
        document.getElementById("express-checkout-wrap").hidden = false;
        watchSelection();
        waitForPrice();
      });
    }).catch(function () {});

  function loadStripe() {
    if (window.Stripe) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = "https://js.stripe.com/v3/";
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  function selection() {
    var color = root.querySelector(".swatch.is-selected");
    var size = root.querySelector(".size-choice.is-selected");
    return {
      product: productId,
      color: color ? color.dataset.color : "",
      size: size ? size.dataset.size : "",
      quantity: Number(document.getElementById("shop-qty").value) || 1
    };
  }

  function watchSelection() {
    root.addEventListener("click", function () { setTimeout(refreshAmount, 0); });
    document.getElementById("shop-qty").addEventListener("input", refreshAmount);
    window.addEventListener("resize", function () { setTimeout(refreshAmount, 0); });
    refreshAmount();
  }

  function refreshAmount() {
    var price = document.getElementById("shop-price");
    var qty = Number(document.getElementById("shop-qty").value) || 1;
    var unit = Math.round(Number(String(price.textContent || "").replace(/[^0-9.]/g, "")) * 100) || 0;
    var next = unit * qty;
    if (!next) return;
    if (express && next === retailCents && mount.getBoundingClientRect().width > 0) return;
    retailCents = next;
    shippingCents = 0;
    chosenRate = "";
    if (express && elements) {
      elements.update({ amount: retailCents });
      return;
    }
    mountExpress();
  }

  function waitForPrice() {
    if (retailCents && express) return;
    var tries = 0;
    var timer = setInterval(function () {
      tries += 1;
      refreshAmount();
      if ((express && mount.getBoundingClientRect().height >= 44) || tries > 40) clearInterval(timer);
    }, 150);
  }

  function mountExpress() {
    if (!stripe || !retailCents) return;
    if (root.hidden || mount.getBoundingClientRect().width < 160) return;
    if (express) express.unmount();
    elements = stripe.elements({
      mode: "payment",
      amount: retailCents,
      currency: "usd",
      appearance: {
        theme: "night",
        variables: { colorPrimary: "#0E141D", colorBackground: "#0E141D", colorText: "#F5F1E8", borderRadius: "0px" }
      }
    });
    express = elements.create("expressCheckout", {
      emailRequired: true,
      phoneNumberRequired: false,
      shippingAddressRequired: true,
      allowedShippingCountries: ["US"],
      business: { name: "Belushi Live" },
      buttonTheme: { applePay: "black", googlePay: "black", paypal: "black" },
      buttonType: { applePay: "buy", googlePay: "buy", paypal: "buynow" },
      paymentMethods: { applePay: "always", googlePay: "always", link: "auto", paypal: "auto" },
      layout: { maxColumns: 1, maxRows: 4 }
    });
    express.mount("#express-checkout");
    express.on("click", function (event) {
      if (!selection().size) {
        note.textContent = "Choose a size.";
        event.reject();
        return;
      }
      event.resolve();
    });
    express.on("shippingaddresschange", function (event) {
      var address = event.address || {};
      var body = selection();
      body.city = address.city;
      body.state = address.state;
      body.zip = address.postal_code;
      body.country = address.country;
      fetch("/api/express/shipping", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body)
      }).then(function (res) { return res.json(); }).then(function (quoted) {
        if (!quoted || !quoted.ok || !quoted.rates || !quoted.rates.length) {
          event.reject();
          return;
        }
        retailCents = quoted.retailCents;
        var rates = quoted.rates.map(function (rate) {
          return {
            id: rate.id,
            displayName: rate.label,
            amount: rate.amountCents
          };
        });
        chosenRate = rates[0].id;
        shippingCents = rates[0].amount;
        elements.update({ amount: retailCents + shippingCents });
        event.resolve({ shippingRates: rates });
      }).catch(function () { event.reject(); });
    });
    express.on("shippingratechange", function (event) {
      chosenRate = event.shippingRate.id;
      shippingCents = event.shippingRate.amount;
      elements.update({ amount: retailCents + shippingCents });
      event.resolve();
    });
    express.on("confirm", function (event) {
      var picked = selection();
      if (!picked.size || !chosenRate) {
        note.textContent = "Choose a size and a shipping option.";
        return;
      }
      note.textContent = "Starting checkout…";
      elements.submit().then(function (submitted) {
        if (submitted.error) {
          note.textContent = submitted.error.message || "Checkout could not start.";
          return;
        }
        var shipping = event.shippingAddress || {};
        var address = shipping.address || {};
        var body = {
          product: picked.product,
          color: picked.color,
          size: picked.size,
          quantity: picked.quantity,
          rateId: chosenRate,
          name: shipping.name || event.billingDetails && event.billingDetails.name || "",
          address1: address.line1 || "",
          address2: address.line2 || "",
          city: address.city || "",
          state: address.state || "",
          zip: address.postal_code || "",
          email: event.billingDetails && event.billingDetails.email || "",
          phone: event.billingDetails && event.billingDetails.phone || ""
        };
        return fetch("/api/express/intent", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body)
        }).then(function (res) { return res.json(); }).then(function (created) {
          if (!created || !created.ok) {
            note.textContent = (created && created.error) || "Checkout could not start.";
            return;
          }
          return stripe.confirmPayment({
            elements: elements,
            clientSecret: created.clientSecret,
            redirect: "if_required",
            confirmParams: {
              return_url: "https://belushi.live/shop/thanks/?session_id=" + encodeURIComponent(created.paymentIntentId)
            }
          }).then(function (confirmed) {
            if (confirmed && confirmed.error) {
              note.textContent = confirmed.error.message || "Checkout could not start.";
              return;
            }
            if (confirmed && confirmed.paymentIntent && confirmed.paymentIntent.status === "succeeded") {
              window.location = "/shop/thanks/?session_id=" + encodeURIComponent(created.paymentIntentId);
            }
          });
        });
      }).catch(function () {
        note.textContent = "Checkout could not start.";
      });
    });
  }
})();
