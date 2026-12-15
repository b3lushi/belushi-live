(function () {
  var orderForm = document.getElementById("order-form");
  var waitForm = document.getElementById("waitlist-form");
  if (orderForm) orderForm.addEventListener("submit", function (event) {
    submitForm(event, orderForm, "/api/order", "Request received. Belushi will follow up by email. This is not a payment.");
  });
  if (waitForm) waitForm.addEventListener("submit", function (event) {
    submitForm(event, waitForm, "/api/waitlist", "You are on the waitlist. Watch your inbox.");
  });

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
