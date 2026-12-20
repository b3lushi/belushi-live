(function () {
  var grid = document.getElementById("leaderboard-grid");
  var status = document.getElementById("leaderboard-status");
  if (!grid) return;

  var REFRESH_MS = 180000;
  var showingItems = false;

  load();
  window.setInterval(load, REFRESH_MS);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) load();
  });

  function load() {
    fetch("/api/leaderboard", { cache: "no-store" }).then(function (res) {
      return res.json().then(function (data) {
        return { ok: res.ok, data: data };
      });
    }).then(function (result) {
      var data = result.data || {};
      var items = Array.isArray(data.items) ? data.items.filter(validItem) : [];
      if (!items.length) {
        if (!showingItems) showUnavailable();
        return;
      }
      grid.innerHTML = items.map(cardHtml).join("");
      bindThumbErrors();
      showingItems = true;
      if (!status) return;
      if (data.stale) {
        status.hidden = false;
        status.textContent = "Showing the last rankings loaded from Rumble. Open the leaderboard there for the live order.";
      } else {
        status.hidden = true;
      }
    }).catch(function () {
      if (!showingItems) showUnavailable();
    });
  }

  function validItem(item) {
    return item && Number(item.rank) > 0 && String(item.title || "").trim() && /^https:\/\/rumble\.com\/(?:v|shorts\/)/i.test(String(item.url || ""));
  }

  function cardHtml(item) {
    var rank = String(item.rank);
    var title = String(item.title || "").trim();
    var channel = String(item.channel || "").trim();
    var when = String(item.when || "").trim();
    var duration = String(item.duration || "").trim();
    var meta = [channel, when, duration].filter(Boolean).join(" · ");
    var belushi = channel.toLowerCase() === "belushi";
    var thumbClass = "thumb" + (item.thumbnail ? " has-image" : "") + (belushi ? " is-belushi" : "");
    var thumb = item.thumbnail
      ? '<span class="' + thumbClass + '"><img src="' + escapeAttr(item.thumbnail) + '" alt=""><span class="thumb-fallback">' + escapeHtml(rank) + "</span></span>"
      : '<span class="' + thumbClass + '"><span class="thumb-fallback">' + escapeHtml(rank) + "</span></span>";
    return '<a class="card' + (belushi ? " is-belushi" : "") + '" href="' + escapeAttr(item.url) + '" target="_blank" rel="noopener noreferrer">' +
      thumb +
      '<p class="card-kicker">Rank ' + escapeHtml(rank) + "</p>" +
      '<h3 class="card-title">' + escapeHtml(title) + "</h3>" +
      (meta ? '<p class="card-meta">' + escapeHtml(meta) + "</p>" : "") +
      "</a>";
  }

  function showUnavailable() {
    grid.innerHTML = "";
    showingItems = false;
    if (!status) return;
    status.hidden = false;
    status.textContent = "Live rankings are on Rumble. Open the leaderboard there to see the current order.";
  }

  function bindThumbErrors() {
    grid.querySelectorAll(".thumb img").forEach(function (img) {
      img.addEventListener("error", function () {
        img.hidden = true;
        var frame = img.closest(".thumb");
        if (frame) frame.classList.remove("has-image");
      });
    });
  }

  function escapeHtml(value) {
    return String(value || "").replace(/[&<>"']/g, function (ch) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch];
    });
  }

  function escapeAttr(value) {
    return escapeHtml(value);
  }
})();
