(function () {
  var root = document.getElementById("product-reviews");
  if (!root) return;
  var product = root.getAttribute("data-product");
  var summary = document.getElementById("review-summary");
  var list = document.getElementById("review-list");
  var form = document.getElementById("review-form");
  var note = document.getElementById("review-note");
  var ratingInput = document.getElementById("review-rating");

  fetch("/api/reviews?product=" + encodeURIComponent(product), { cache: "no-store" })
    .then(function (res) { return res.json(); })
    .then(render)
    .catch(function () {
      summary.textContent = "Reviews could not be loaded.";
    });

  root.querySelectorAll("[data-star]").forEach(function (button) {
    button.addEventListener("click", function () {
      ratingInput.value = button.getAttribute("data-star");
      paintStars(Number(ratingInput.value));
    });
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    note.textContent = "Sending…";
    var data = { product: product, rating: Number(ratingInput.value) };
    new FormData(form).forEach(function (value, key) { data[key] = value; });
    fetch("/api/reviews", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(data)
    }).then(function (res) { return res.json().then(function (body) { return { ok: res.ok, body: body }; }); })
      .then(function (result) {
        if (!result.ok || !result.body || !result.body.ok) {
          note.textContent = (result.body && result.body.error) || "The review could not be sent.";
          return;
        }
        form.reset();
        ratingInput.value = "";
        paintStars(0);
        note.textContent = result.body.status === "published"
          ? "Thank you. Your review is published."
          : "Thank you. Your review is waiting for approval.";
        if (result.body.status === "published") {
          fetch("/api/reviews?product=" + encodeURIComponent(product), { cache: "no-store" })
            .then(function (res) { return res.json(); })
            .then(render);
        }
      }).catch(function () {
        note.textContent = "The review could not be sent.";
      });
  });

  function paintStars(value) {
    root.querySelectorAll("[data-star]").forEach(function (button) {
      button.classList.toggle("is-on", Number(button.getAttribute("data-star")) <= value);
    });
  }

  function stars(rating) {
    var wrap = document.createElement("span");
    wrap.className = "review-stars";
    wrap.setAttribute("aria-label", rating + " out of 5");
    for (var i = 1; i <= 5; i++) {
      var star = document.createElement("span");
      star.textContent = i <= Math.round(rating) ? "★" : "☆";
      wrap.appendChild(star);
    }
    return wrap;
  }

  function render(data) {
    list.textContent = "";
    var old = document.getElementById("review-jsonld");
    if (old) old.remove();
    if (!data || !data.ok || !data.count) {
      summary.textContent = "No reviews yet. Be the first to review.";
      return;
    }
    summary.textContent = "";
    summary.appendChild(stars(data.average));
    var label = document.createElement("span");
    label.textContent = " " + data.average.toFixed(1) + " · " + data.count + (data.count === 1 ? " review" : " reviews");
    summary.appendChild(label);
    data.reviews.forEach(function (review) {
      var item = document.createElement("article");
      item.className = "review-item";
      item.appendChild(stars(review.rating));
      if (review.title) {
        var title = document.createElement("h3");
        title.textContent = review.title;
        item.appendChild(title);
      }
      var body = document.createElement("p");
      body.textContent = review.body;
      item.appendChild(body);
      var meta = document.createElement("p");
      meta.className = "review-meta";
      meta.textContent = review.displayName;
      if (review.verifiedBuyer) {
        var tag = document.createElement("span");
        tag.className = "review-verified";
        tag.textContent = "Verified buyer";
        meta.appendChild(document.createTextNode(" "));
        meta.appendChild(tag);
      }
      item.appendChild(meta);
      list.appendChild(item);
    });
    var script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = "review-jsonld";
    script.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Product",
      name: document.getElementById("product-name").textContent,
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: data.average,
        reviewCount: data.count
      },
      review: data.reviews.map(function (review) {
        return {
          "@type": "Review",
          author: { "@type": "Person", name: review.displayName },
          reviewRating: { "@type": "Rating", ratingValue: review.rating },
          name: review.title || undefined,
          reviewBody: review.body
        };
      })
    });
    document.head.appendChild(script);
  }
})();
