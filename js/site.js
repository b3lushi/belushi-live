(function () {
  var COINS = [
    ["bitcoin", "BTC"],
    ["ethereum", "ETH"],
    ["solana", "SOL"],
    ["ripple", "XRP"],
    ["dogecoin", "DOGE"],
    ["stellar", "XLM"],
    ["hedera-hashgraph", "HBAR"]
  ];
  var nav = document.getElementById("site-nav");
  var toggle = document.querySelector(".nav-toggle");

  if (nav && toggle) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    });
  }

  var banner = document.getElementById("live-banner");
  if (banner) {
    loadLive(banner);
  }

  var ticker = document.getElementById("ticker");
  var tickerTimer = 0;
  if (ticker) {
    refreshTicker(ticker);
    tickerTimer = window.setInterval(function () {
      if (!document.hidden) refreshTicker(ticker);
    }, 60000);
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) refreshTicker(ticker);
    });
  }

  bindThumbErrors();
  applyCatalog();
  loadFeatured();
  loadWallet();

  function loadWallet() {
    var button = document.getElementById("wallet-button");
    if (!button) return;
    fetch("/data/site.json", { cache: "no-store" }).then(asJson).then(function (config) {
      var value = config && String(config.cryptoWalletUrl || "").trim();
      var label = (config && String(config.cryptoWalletLabel || "").trim()) || "Crypto Wallet";
      if (!value) {
        button.remove();
        return;
      }
      if (/^https?:\/\//i.test(value)) {
        var link = document.createElement("a");
        link.className = "btn btn-charcoal-line";
        link.id = "wallet-button";
        link.href = value;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = label;
        button.replaceWith(link);
        return;
      }
      var copy = document.createElement("button");
      copy.type = "button";
      copy.className = "btn btn-charcoal-line";
      copy.id = "wallet-button";
      copy.textContent = label;
      copy.addEventListener("click", function () {
        var done = function () {
          copy.textContent = "Copied";
          window.setTimeout(function () { copy.textContent = label; }, 1600);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(value).then(done).catch(function () {});
        }
      });
      button.replaceWith(copy);
    }).catch(function () {});
  }

  function loadFeatured() {
    var link = document.getElementById("feature-hero");
    if (!link) return;
    fetch("/api/featured", { cache: "no-store" }).then(function (res) {
      if (!res.ok) throw new Error("featured");
      return res.json();
    }).then(function (data) {
      if (!data || !data.title) return;
      if (!/^https:\/\//.test(data.url || "") || !/^https:\/\//.test(data.thumbnail || "")) return;
      link.href = data.url;
      var label = document.getElementById("feature-label");
      var title = document.getElementById("feature-title");
      var when = document.getElementById("feature-when");
      var img = document.getElementById("feature-img");
      if (label) label.textContent = data.label || "LATEST";
      if (title) title.textContent = data.title;
      if (img) img.src = data.thumbnail;
      if (when) when.textContent = data.status === "upcoming" && data.startsAt ? formatFeatureTime(data.startsAt) : "";
    }).catch(function () {});
  }

  function formatFeatureTime(iso) {
    var date = new Date(iso);
    if (isNaN(date.getTime())) return "";
    var local = new Intl.DateTimeFormat(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit"
    }).format(date);
    var ct = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Chicago",
      hour: "numeric",
      minute: "2-digit"
    }).format(date);
    return local + " · " + ct + " CT";
  }

  function loadLive(el) {
    Promise.all([
      fetch("/data/live.json", { cache: "no-store" }).then(asJson),
      fetch("/data/schedule.json", { cache: "no-store" }).then(asJson)
    ]).then(function (pair) {
      var live = pair[0];
      var schedule = pair[1];
      if (!live || live.forceOff) return;
      if (live.isLive && live.show && live.rumbleUrl) {
        showBanner(el, live.show, live.rumbleUrl);
        return;
      }
      var slot = matchSlot(schedule);
      if (slot) showBanner(el, slot.show, slot.rumbleUrl);
    }).catch(function () {});
  }

  function showBanner(el, show, url) {
    el.innerHTML = "";
    var p = document.createElement("p");
    var dot = document.createElement("span");
    dot.className = "live-dot";
    dot.setAttribute("aria-hidden", "true");
    p.appendChild(dot);
    p.appendChild(document.createTextNode("Live now · " + show + " "));
    var link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Watch";
    p.appendChild(link);
    el.appendChild(p);
    el.hidden = false;
  }

  function matchSlot(schedule) {
    if (!schedule || !Array.isArray(schedule.slots)) return null;
    var tz = schedule.timezone || "America/New_York";
    var parts;
    try {
      parts = new Intl.DateTimeFormat("en-US", {
        timeZone: tz,
        weekday: "long",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23"
      }).formatToParts(new Date());
    } catch (e) {
      return null;
    }
    var map = {};
    parts.forEach(function (part) { map[part.type] = part.value; });
    var day = String(map.weekday || "").toLowerCase();
    var now = (parseInt(map.hour, 10) || 0) * 60 + (parseInt(map.minute, 10) || 0);
    for (var i = 0; i < schedule.slots.length; i++) {
      var slot = schedule.slots[i];
      if (!slot || String(slot.day || "").toLowerCase() !== day) continue;
      if (!slot.show || !slot.rumbleUrl || !slot.start || !slot.end) continue;
      var start = toMinutes(slot.start);
      var end = toMinutes(slot.end);
      if (start == null || end == null) continue;
      if (now >= start && now < end) return slot;
    }
    return null;
  }

  function toMinutes(value) {
    var bits = String(value).split(":");
    if (bits.length < 2) return null;
    var h = parseInt(bits[0], 10);
    var m = parseInt(bits[1], 10);
    if (isNaN(h) || isNaN(m)) return null;
    return h * 60 + m;
  }

  function refreshTicker(el) {
    var ids = COINS.map(function (c) { return c[0]; }).join(",");
    var url = "https://api.coingecko.com/api/v3/simple/price?ids=" + ids +
      "&vs_currencies=usd&include_24hr_change=true";
    var crypto = fetch(url).then(function (res) {
      if (!res.ok) throw new Error("price");
      return res.json();
    }).then(function (data) {
      var items = [];
      for (var i = 0; i < COINS.length; i++) {
        var row = data[COINS[i][0]];
        if (!row || typeof row.usd !== "number") continue;
        var change = typeof row.usd_24h_change === "number" ? row.usd_24h_change : null;
        items.push(tickHtml(COINS[i][1], row.usd, change));
      }
      return items;
    }).catch(function () { return []; });

    var markets = fetch("/api/quotes").then(function (res) {
      if (!res.ok) throw new Error("quotes");
      return res.json();
    }).then(function (data) {
      var items = [];
      var quotes = data && data.quotes;
      if (!Array.isArray(quotes)) return items;
      quotes.forEach(function (quote) {
        if (!quote || typeof quote.price !== "number" || !quote.symbol) return;
        var change = typeof quote.change === "number" ? quote.change : null;
        items.push(tickHtml(quote.symbol, quote.price, change));
      });
      return items;
    }).catch(function () { return []; });

    Promise.all([crypto, markets]).then(function (parts) {
      var items = parts[0].concat(parts[1]);
      if (!items.length) {
        el.hidden = true;
        el.innerHTML = "";
        return;
      }
      var row = items.join("");
      el.innerHTML = '<div class="ticker-track">' + row + row + "</div>";
      el.hidden = false;
    });
  }

  function tickHtml(symbol, price, change) {
    var changeText = "";
    if (typeof change === "number") {
      changeText = " " + (change >= 0 ? "+" : "") + change.toFixed(1) + "%";
    }
    return '<p class="tick"><span class="tick-sym">' + escapeHtml(symbol) +
      "</span>" + formatUsd(price) + changeText + "</p>";
  }

  function formatUsd(n) {
    var digits = n >= 100 ? 0 : n >= 1 ? 2 : 4;
    return n.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    });
  }

  function applyCatalog() {
    fetch("/data/catalog.json", { cache: "no-store" }).then(asJson).then(function (catalog) {
      if (!catalog || !Array.isArray(catalog.shows)) return;
      var shows = {};
      catalog.shows.forEach(function (show) { shows[show.id] = show; });

      document.querySelectorAll("[data-show-thumb]").forEach(function (img) {
        var show = shows[img.getAttribute("data-show-thumb")];
        if (show && show.thumbnail) setThumb(img, show.thumbnail);
      });

      document.querySelectorAll("[data-episode-grid]").forEach(function (grid) {
        var key = grid.getAttribute("data-episode-grid");
        var episodes = [];
        if (key === "latest") {
          catalog.shows.forEach(function (show) {
            (show.episodes || []).forEach(function (ep) {
              if (ep.latest) episodes.push({ show: show.name, episode: ep });
            });
          });
          episodes.sort(function (a, b) {
            return (b.episode.seq || 0) - (a.episode.seq || 0);
          });
        } else if (shows[key]) {
          (shows[key].episodes || []).forEach(function (ep) {
            episodes.push({ show: shows[key].name, episode: ep });
          });
        }
        if (!episodes.length) return;
        var markup = episodes.map(function (item) {
          return episodeCard(item.show, item.episode);
        }).join("");
        grid.innerHTML = markup;
      });
      bindThumbErrors();
    }).catch(function () {});
  }

  function episodeCard(showName, ep) {
    var thumb = ep.thumbnail
      ? '<span class="thumb has-image"><img src="' + escapeAttr(ep.thumbnail) +
        '" alt=""><span class="thumb-fallback">' + escapeHtml(showName) + "</span></span>"
      : '<span class="thumb"><span class="thumb-fallback">' + escapeHtml(showName) + "</span></span>";
    var meta = escapeHtml(ep.meta || "Rumble");
    return '<a class="card" href="' + escapeAttr(ep.url) + '" target="_blank" rel="noopener noreferrer">' +
      thumb +
      '<p class="card-kicker">' + escapeHtml(showName) + "</p>" +
      '<h3 class="card-title">' + escapeHtml(ep.title) + "</h3>" +
      '<p class="card-meta">' + meta + "</p></a>";
  }

  function bindThumbErrors() {
    document.querySelectorAll(".thumb img").forEach(function (img) {
      if (img.dataset.bound) return;
      img.dataset.bound = "1";
      img.addEventListener("error", function () {
        img.hidden = true;
        var frame = img.closest(".thumb");
        if (frame) frame.classList.remove("has-image");
      });
    });
  }

  function setThumb(img, url) {
    img.src = url;
    img.hidden = false;
    var frame = img.closest(".thumb");
    if (frame) frame.classList.add("has-image");
    img.addEventListener("error", function () {
      img.hidden = true;
      if (frame) frame.classList.remove("has-image");
    });
  }

  function asJson(res) {
    if (!res || !res.ok) throw new Error("fetch");
    return res.json();
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch];
    });
  }

  function escapeAttr(value) {
    return escapeHtml(value);
  }
})();
