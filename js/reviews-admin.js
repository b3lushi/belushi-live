(function () {
  var form = document.getElementById("review-admin-login");
  var list = document.getElementById("review-admin-list");
  var note = document.getElementById("review-admin-note");
  var token = "";

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    token = form.elements.token.value;
    load();
  });

  function load() {
    note.textContent = "Loading…";
    fetch("/api/reviews/admin", { headers: { "x-admin-token": token }, cache: "no-store" })
      .then(function (res) { return res.json().then(function (body) { return { ok: res.ok, body: body }; }); })
      .then(function (result) {
        list.textContent = "";
        if (!result.ok || !result.body || !result.body.ok) {
          note.textContent = "That token was not accepted.";
          return;
        }
        var reviews = result.body.reviews || [];
        note.textContent = reviews.length ? "" : "No reviews are waiting.";
        reviews.forEach(function (review) {
          var item = document.createElement("article");
          item.className = "review-item";
          var title = document.createElement("h3");
          title.textContent = review.product + " · " + review.rating + "/5";
          var body = document.createElement("p");
          body.textContent = (review.title ? review.title + " — " : "") + review.body;
          var meta = document.createElement("p");
          meta.className = "review-meta";
          meta.textContent = review.displayName + " · " + review.email;
          var approve = document.createElement("button");
          approve.type = "button";
          approve.className = "btn btn-ink";
          approve.textContent = "Approve";
          approve.addEventListener("click", function () { act(review.id, "publish"); });
          var reject = document.createElement("button");
          reject.type = "button";
          reject.className = "btn btn-line-ink";
          reject.textContent = "Reject";
          reject.addEventListener("click", function () { act(review.id, "reject"); });
          item.append(title, body, meta, approve, reject);
          list.appendChild(item);
        });
      }).catch(function () {
        note.textContent = "Reviews could not be loaded.";
      });
  }

  function act(id, action) {
    fetch("/api/reviews/admin", {
      method: "POST",
      headers: { "content-type": "application/json", "x-admin-token": token },
      body: JSON.stringify({ id: id, action: action })
    }).then(function () { load(); });
  }
})();
