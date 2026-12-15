(function () {
  var paid = document.getElementById("paid-note");
  if (paid && /(?:^|[?&])paid=1(?:&|$)/.test(location.search)) {
    paid.hidden = false;
  }

  var root = document.getElementById("booking");
  var bookingUrl = root ? (root.getAttribute("data-booking-url") || "").trim() : "";
  var form = document.getElementById("booking-form");
  var pick = document.getElementById("pick-time");
  if (/^https?:\/\//.test(bookingUrl)) {
    if (form) form.hidden = true;
    if (pick) {
      pick.hidden = false;
      pick.href = bookingUrl;
    }
    return;
  }

  if (!form) return;
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var note = form.querySelector(".form-note");
    var data = {};
    new FormData(form).forEach(function (value, key) { data[key] = value; });
    note.textContent = "Sending…";
    fetch("/api/booking", {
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
      note.textContent = "Belushi will email you to confirm your time.";
      form.reset();
    }).catch(function () {
      note.textContent = "The request did not go through. Try again.";
    });
  });
})();
