(function () {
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

  bindThumbErrors();
  applyCatalog();
  loadHero();
  loadWallet();

  function loadWallet() {
    var button = document.getElementById("wallet-button");
    // The hero no longer includes this button. Do not create one from site.json.
    if (!button || !button.parentNode) return;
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

  function loadHero() {
    var rotator = document.getElementById("hero-rotator");
    if (!rotator) return;
    fetch("/api/hero-shows", { cache: "no-store" }).then(function (res) {
      if (!res.ok) throw new Error("hero");
      return res.json();
    }).then(function (data) {
      if (!Array.isArray(data)) return;
      var slides = data.map(normalizeShow).filter(Boolean).slice(0, 3);
      if (!slides.length) return;
      renderHero(rotator, slides);
    }).catch(function () {});
  }

  function normalizeShow(item) {
    if (!item) return null;
    var url = String(item.url || "");
    var thumbnail = String(item.thumbnail || "");
    var title = String(item.title || "").trim();
    if (!title || !/^https:\/\/rumble\.com\/v/i.test(url) || !/^https:\/\//i.test(thumbnail)) return null;
    var status = item.status === "live" || item.status === "upcoming" ? item.status : "past";
    return {
      title: title,
      url: url,
      thumbnail: thumbnail,
      status: status,
      startsAt: item.startsAt || "",
      show: String(item.show || "")
    };
  }

  function renderHero(rotator, slides) {
    var deck = rotator.querySelector(".hero-slides");
    var dots = document.getElementById("hero-dots");
    if (!deck) return;
    deck.textContent = "";
    if (dots) dots.textContent = "";
    slides.forEach(function (slide, i) {
      deck.appendChild(buildSlide(slide, i, slides.length));
      if (dots && slides.length > 1) dots.appendChild(buildDot(slide, i, slides.length));
    });
    if (dots) dots.hidden = slides.length < 2;
    var index = 0;
    var timer = 0;
    var hovering = false;
    var focused = false;
    var paused = false;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    function show(next) {
      index = (next + slides.length) % slides.length;
      var links = deck.querySelectorAll(".feature-hero");
      links.forEach(function (link, i) {
        var on = i === index;
        link.classList.toggle("is-active", on);
        link.setAttribute("aria-hidden", on ? "false" : "true");
        if (on) link.removeAttribute("tabindex");
        else link.setAttribute("tabindex", "-1");
      });
      if (dots) {
        dots.querySelectorAll(".hero-dot").forEach(function (dot, i) {
          var on = i === index;
          dot.setAttribute("aria-selected", on ? "true" : "false");
          dot.tabIndex = on ? 0 : -1;
        });
      }
      var watch = document.getElementById("hero-watch");
      // The hero no longer includes this button. Do not create one.
      if (watch && watch.parentNode) watch.href = slides[index].url;
    }

    function schedule() {
      window.clearInterval(timer);
      timer = 0;
      if (slides.length < 2 || reduce.matches || hovering || focused || document.hidden || paused) return;
      timer = window.setInterval(function () { show(index + 1); }, 7000);
    }

    var zone = rotator.closest(".hero") || rotator;
    zone.addEventListener("mouseenter", function () {
      hovering = true;
      schedule();
    });
    zone.addEventListener("mouseleave", function () {
      hovering = false;
      schedule();
    });
    zone.addEventListener("focusin", function () {
      focused = true;
      schedule();
    });
    zone.addEventListener("focusout", function (event) {
      if (zone.contains(event.relatedTarget)) return;
      focused = false;
      schedule();
    });
    var pauseBtn = document.querySelector(".hero-pause");
    if (pauseBtn) {
      pauseBtn.addEventListener("click", function () {
        paused = pauseBtn.getAttribute("aria-pressed") !== "true";
        pauseBtn.setAttribute("aria-pressed", paused ? "true" : "false");
        pauseBtn.setAttribute("aria-label", paused ? "Play featured shows" : "Pause featured shows");
        var lbl = pauseBtn.querySelector(".lbl");
        if (lbl) lbl.textContent = paused ? "Play" : "Pause";
        schedule();
      });
    }
    document.addEventListener("visibilitychange", schedule);
    if (reduce.addEventListener) reduce.addEventListener("change", schedule);
    if (dots && slides.length > 1) {
      dots.addEventListener("keydown", function (event) {
        var buttons = Array.prototype.slice.call(dots.querySelectorAll(".hero-dot"));
        var current = buttons.indexOf(document.activeElement);
        if (current < 0) return;
        var next = current;
        if (event.key === "ArrowRight") next = (current + 1) % buttons.length;
        else if (event.key === "ArrowLeft") next = (current - 1 + buttons.length) % buttons.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = buttons.length - 1;
        else return;
        event.preventDefault();
        buttons[next].focus();
        show(next);
        schedule();
      });
      dots.addEventListener("click", function (event) {
        var button = event.target.closest ? event.target.closest(".hero-dot") : null;
        if (!button || !dots.contains(button)) return;
        show(Number(button.getAttribute("data-index")));
        schedule();
      });
    }
    show(0);
    schedule();
  }

  function buildSlide(slide, i, total) {
    var link = document.createElement("a");
    link.className = "feature-hero";
    link.id = "hero-slide-" + i;
    link.href = slide.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    if (total > 1) {
      link.setAttribute("role", "tabpanel");
      link.setAttribute("aria-labelledby", "hero-dot-" + i);
    }
    var media = document.createElement("span");
    media.className = "feature-hero-media";
    var img = document.createElement("img");
    img.src = slide.thumbnail;
    img.alt = "";
    media.appendChild(img);
    var copy = document.createElement("div");
    copy.className = "hero-slide-copy";
    var title = document.createElement("h2");
    title.className = "hero-slide-title";
    title.textContent = slide.title;
    var when = document.createElement("span");
    when.className = "feature-when";
    if (slide.status === "upcoming" && slide.startsAt) when.textContent = formatLocalTime(slide.startsAt);
    copy.appendChild(title);
    var badge = statusBadge(slide);
    if (badge) {
      var label = document.createElement("span");
      label.className = "eyebrow eyebrow-inverse" + (slide.status === "live" ? " eyebrow-live" : "");
      label.textContent = badge;
      copy.appendChild(label);
    }
    copy.appendChild(when);
    link.appendChild(media);
    link.appendChild(copy);
    return link;
  }

  function buildDot(slide, i, total) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "hero-dot";
    button.id = "hero-dot-" + i;
    button.setAttribute("role", "tab");
    button.setAttribute("data-index", String(i));
    button.setAttribute("aria-controls", "hero-slide-" + i);
    button.setAttribute("aria-label", "Show " + (i + 1) + " of " + total + ": " + slide.title);
    var mark = document.createElement("span");
    mark.setAttribute("aria-hidden", "true");
    button.appendChild(mark);
    return button;
  }

  function statusBadge(slide) {
    if (slide.status === "live") return "LIVE";
    if (slide.status === "upcoming") return "UPCOMING";
    return "";
  }

  function formatLocalTime(iso) {
    var date = new Date(iso);
    if (isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short"
    }).format(date);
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
    var rawMeta = String(ep.meta || "").trim();
    var meta = rawMeta && !/^rumble$/i.test(rawMeta)
      ? '<p class="card-meta">' + escapeHtml(rawMeta) + "</p>"
      : "";
    return '<a class="card" href="' + escapeAttr(ep.url) + '" target="_blank" rel="noopener noreferrer">' +
      thumb +
      '<p class="card-kicker">' + escapeHtml(showName) + "</p>" +
      '<h3 class="card-title">' + escapeHtml(ep.title) + "</h3>" +
      meta + "</a>";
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
