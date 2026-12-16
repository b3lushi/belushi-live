(function () {
  var CRYPTO = [
    { id: "bitcoin", name: "Bitcoin", symbol: "BTC", product: "BTC-USD" },
    { id: "ethereum", name: "Ethereum", symbol: "ETH", product: "ETH-USD" },
    { id: "solana", name: "Solana", symbol: "SOL", product: "SOL-USD" },
    { id: "ripple", name: "XRP", symbol: "XRP", product: "XRP-USD" },
    { id: "dogecoin", name: "Dogecoin", symbol: "DOGE", product: "DOGE-USD" },
    { id: "stellar", name: "Stellar", symbol: "XLM", product: "XLM-USD" },
    { id: "hedera-hashgraph", name: "Hedera", symbol: "HBAR", product: "HBAR-USD" },
    { id: "binancecoin", name: "BNB", symbol: "BNB", product: "BNB-USD" }
  ];
  var STOCKS = [
    { symbol: "^GSPC", name: "S&P 500", group: "stock" },
    { symbol: "^IXIC", name: "NASDAQ", group: "stock" },
    { symbol: "^DJI", name: "Dow Jones", group: "stock" },
    { symbol: "^RUT", name: "Russell 2000", group: "stock" },
    { symbol: "NVDA", name: "NVIDIA", group: "stock" },
    { symbol: "SPCX", name: "SpaceX", group: "stock" },
    { symbol: "DJT", name: "DJT", group: "stock" },
    { symbol: "^TNX", name: "10-Year Treasury", group: "bond", format: "yield" },
    { symbol: "^TYX", name: "30-Year Treasury", group: "bond", format: "yield" },
    { symbol: "GC=F", name: "Gold", group: "commodity" },
    { symbol: "SI=F", name: "Silver", group: "commodity" },
    { symbol: "CL=F", name: "WTI Crude Oil", group: "commodity" },
    { symbol: "BZ=F", name: "Brent Crude", group: "commodity" },
    { symbol: "NG=F", name: "Natural Gas", group: "commodity" },
    { symbol: "HG=F", name: "Copper", group: "commodity" },
    { symbol: "PL=F", name: "Platinum", group: "commodity" },
    { symbol: "^VIX", name: "VIX · CBOE Volatility Index", group: "volatility", format: "points" }
  ];
  var GROUP_ROOTS = {
    stock: "stock-grid",
    bond: "bond-grid",
    commodity: "commodity-grid",
    volatility: "volatility-grid"
  };

  var cryptoRoot = document.getElementById("crypto-grid");
  var stockRoot = document.getElementById("stock-grid");
  var reloadTrending = function () {};
  try { startFearGreed(); } catch (e) {}
  try { startTrending(); } catch (e) {}
  if (!cryptoRoot || !stockRoot) return;

  var cards = {};
  var byProduct = {};
  CRYPTO.forEach(function (asset) {
    cards[asset.symbol] = mountCard(cryptoRoot, asset);
    if (asset.product) byProduct[asset.product] = asset;
  });
  STOCKS.forEach(function (asset) {
    var root = document.getElementById(GROUP_ROOTS[asset.group] || "stock-grid");
    if (!root) return;
    cards[asset.symbol] = mountCard(root, asset);
  });
  document.querySelectorAll("[data-carousel]").forEach(function (grid) {
    refreshCarousel(grid);
  });

  var socket = null;
  var pollTimer = 0;
  var retry = 1000;
  var wsLive = false;

  connect();
  loadGeckoPrices();
  loadSparklines();
  loadStocks();
  window.setInterval(loadStocks, 30000);
  window.setInterval(loadSparklines, 300000);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) return;
    loadStocks();
    try { reloadTrending(); } catch (e) {}
    if (!wsLive) loadGeckoPrices();
  });

  function mountCard(root, asset) {
    var article = document.createElement("article");
    article.className = "market-card";
    article.innerHTML =
      '<h3 class="market-name"></h3>' +
      '<p class="market-symbol"></p>' +
      '<p class="market-badge" hidden>Market closed</p>' +
      '<p class="market-price is-unavailable">—</p>' +
      '<p class="market-change"></p>' +
      '<div class="market-spark" aria-hidden="true"></div>' +
      '<p class="market-asof"></p>';
    var nameEl = article.querySelector(".market-name");
    nameEl.textContent = asset.name;
    nameEl.title = asset.name;
    article.querySelector(".market-symbol").textContent = asset.symbol;
    root.appendChild(article);
    return {
      el: article,
      kind: asset.id ? "crypto" : "stock",
      format: asset.format || "usd",
      priceEl: article.querySelector(".market-price"),
      changeEl: article.querySelector(".market-change"),
      sparkEl: article.querySelector(".market-spark"),
      timeEl: article.querySelector(".market-asof"),
      badgeEl: article.querySelector(".market-badge"),
      price: null,
      change: null,
      points: null,
      live: false
    };
  }

  function connect() {
    if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) return;
    var opened = false;
    try {
      socket = new WebSocket("wss://ws-feed.exchange.coinbase.com");
    } catch (e) {
      startPoll();
      return;
    }
    var slow = window.setTimeout(function () {
      if (!opened) startPoll();
    }, 8000);
    socket.onopen = function () {
      socket.send(JSON.stringify({
        type: "subscribe",
        product_ids: CRYPTO.map(function (asset) { return asset.product; }).filter(Boolean),
        channels: ["ticker"]
      }));
    };
    socket.onmessage = function (event) {
      var msg;
      try { msg = JSON.parse(event.data); } catch (e) { return; }
      if (!msg || msg.type !== "ticker" || !msg.product_id) return;
      var asset = byProduct[msg.product_id];
      if (!asset) return;
      var price = Number(msg.price);
      var open = Number(msg.open_24h);
      if (!isFinite(price)) return;
      opened = true;
      wsLive = true;
      stopPoll();
      window.clearTimeout(slow);
      retry = 1000;
      var change = isFinite(open) ? price - open : null;
      var pct = isFinite(open) && open !== 0 ? (change / open) * 100 : null;
      var when = Date.parse(msg.time);
      var card = cards[asset.symbol];
      card.live = true;
      applyQuote(card, price, change, pct, isNaN(when) ? Date.now() : when, "");
    };
    socket.onerror = function () { startPoll(); };
    socket.onclose = function () {
      wsLive = false;
      CRYPTO.forEach(function (asset) { cards[asset.symbol].live = false; });
      startPoll();
      window.setTimeout(connect, retry);
      retry = Math.min(retry * 2, 30000);
    };
  }

  function startPoll() {
    if (pollTimer) return;
    loadGeckoPrices();
    pollTimer = window.setInterval(loadGeckoPrices, 30000);
  }

  function stopPoll() {
    if (!pollTimer) return;
    window.clearInterval(pollTimer);
    pollTimer = 0;
  }

  function loadGeckoPrices() {
    var ids = CRYPTO.map(function (asset) { return asset.id; }).join(",");
    var url = "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=" +
      ids + "&sparkline=true&price_change_percentage=24h";
    fetch(url).then(function (res) {
      if (!res.ok) throw new Error("gecko");
      return res.json();
    }).then(function (rows) {
      if (!Array.isArray(rows)) throw new Error("gecko");
      var seen = {};
      rows.forEach(function (row) {
        var asset = CRYPTO.filter(function (item) { return item.id === row.id; })[0];
        if (!asset || !cards[asset.symbol]) return;
        seen[asset.symbol] = true;
        var card = cards[asset.symbol];
        var spark = row.sparkline_in_7d && row.sparkline_in_7d.price;
        if ((!card.points || card.points.length < 2) && Array.isArray(spark)) {
          card.points = spark.filter(function (n) { return typeof n === "number"; });
        }
        if (card.live) {
          drawSpark(card);
          return;
        }
        if (typeof row.current_price !== "number") return;
        applyQuote(card, row.current_price, row.price_change_24h, row.price_change_percentage_24h, Date.now(), "");
      });
      CRYPTO.forEach(function (asset) {
        if (!seen[asset.symbol] && !cards[asset.symbol].live && cards[asset.symbol].price == null) {
          showUnavailable(cards[asset.symbol]);
        }
      });
    }).catch(function () {
      CRYPTO.forEach(function (asset) {
        var card = cards[asset.symbol];
        if (!card.live && card.price == null) showUnavailable(card);
      });
    });
  }

  function loadSparklines() {
    CRYPTO.forEach(function (asset) {
      var url = "https://api.coingecko.com/api/v3/coins/" + asset.id +
        "/market_chart?vs_currency=usd&days=1";
      fetch(url).then(function (res) {
        if (!res.ok) throw new Error("chart");
        return res.json();
      }).then(function (data) {
        var series = data && data.prices;
        if (!Array.isArray(series) || series.length < 2) return;
        var points = [];
        series.forEach(function (pair) {
          if (pair && typeof pair[1] === "number") points.push(pair[1]);
        });
        if (points.length < 2) return;
        cards[asset.symbol].points = points;
        drawSpark(cards[asset.symbol]);
      }).catch(function () {});
    });
  }

  function loadStocks() {
    fetch("/api/markets").then(function (res) {
      if (!res.ok) throw new Error("markets");
      return res.json();
    }).then(function (data) {
      var quotes = data && data.quotes;
      if (!Array.isArray(quotes)) throw new Error("markets");
      var seen = {};
      quotes.forEach(function (quote) {
        if (!quote || !quote.symbol || typeof quote.price !== "number") return;
        var card = cards[quote.symbol];
        if (!card || card.kind !== "stock") return;
        seen[quote.symbol] = true;
        card.points = Array.isArray(quote.points) ? quote.points.filter(function (n) { return typeof n === "number"; }) : [];
        applyQuote(card, quote.price, quote.change, quote.changePercent, quote.asOf, quote.marketState || "");
      });
      STOCKS.forEach(function (asset) {
        if (!seen[asset.symbol] && cards[asset.symbol]) showUnavailable(cards[asset.symbol]);
      });
    }).catch(function () {
      STOCKS.forEach(function (asset) {
        var card = cards[asset.symbol];
        if (card && card.price == null) showUnavailable(card);
      });
    });
  }

  function applyQuote(card, price, change, pct, asOf, state) {
    if (typeof price !== "number" || !isFinite(price)) {
      showUnavailable(card);
      return;
    }
    var previous = card.price;
    card.price = price;
    card.change = typeof change === "number" && isFinite(change) ? change : null;
    card.priceEl.className = "market-price";
    card.priceEl.textContent = formatPrice(card, price);
    if (typeof previous === "number" && previous !== price) flash(card.priceEl);
    var pctOk = typeof pct === "number" && isFinite(pct);
    if (card.change == null && !pctOk) {
      card.changeEl.textContent = "";
      card.changeEl.className = "market-change";
    } else {
      var up = (card.change != null ? card.change : pct) > 0;
      var down = (card.change != null ? card.change : pct) < 0;
      card.changeEl.className = "market-change" + (up ? " is-up" : down ? " is-down" : "");
      var dollars = card.change == null ? "" : formatMove(card, card.change);
      var percent = pctOk ? (pct > 0 ? "+" : pct < 0 ? "−" : "") + Math.abs(pct).toFixed(2) + "%" : "";
      card.changeEl.textContent = [dollars, percent].filter(Boolean).join("  ");
    }
    if (card.kind === "stock") {
      card.badgeEl.hidden = !state || state === "REGULAR";
    }
    if (asOf) card.timeEl.textContent = "Updated " + formatWhen(asOf);
    drawSpark(card);
  }

  function showUnavailable(card) {
    card.price = null;
    card.change = null;
    card.priceEl.className = "market-price is-unavailable";
    card.priceEl.textContent = "—";
    card.changeEl.textContent = "";
    card.changeEl.className = "market-change";
    card.sparkEl.innerHTML = "";
    card.timeEl.textContent = "";
    card.badgeEl.hidden = true;
  }

  function drawSpark(card) {
    var series = card.points ? card.points.slice() : [];
    if (series.length < 2) {
      card.sparkEl.innerHTML = "";
      return;
    }
    if (typeof card.price === "number") series[series.length - 1] = card.price;
    var min = Math.min.apply(null, series);
    var max = Math.max.apply(null, series);
    var span = max - min || 1;
    var width = 120;
    var height = 36;
    var coords = series.map(function (value, index) {
      var x = (index / (series.length - 1)) * width;
      var y = height - 2 - ((value - min) / span) * (height - 4);
      return x.toFixed(2) + "," + y.toFixed(2);
    }).join(" ");
    var tone = card.change > 0 ? "is-up" : card.change < 0 ? "is-down" : "is-flat";
    card.sparkEl.innerHTML =
      '<svg class="spark ' + tone + '" viewBox="0 0 120 36" aria-hidden="true">' +
      '<polyline fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" points="' +
      coords + '"/></svg>';
  }

  function flash(el) {
    el.classList.remove("is-flash");
    void el.offsetWidth;
    el.classList.add("is-flash");
  }

  function formatPrice(card, n) {
    if (card.format === "yield") return formatNumber(n, 2) + "%";
    if (card.format === "points") return formatNumber(n, 2);
    return formatUsd(n);
  }

  function formatMove(card, n) {
    if (card.format === "yield" || card.format === "points") {
      var body = formatNumber(Math.abs(n), 2);
      if (n > 0) return "+" + body;
      if (n < 0) return "−" + body;
      return body;
    }
    return formatDelta(n);
  }

  function formatNumber(n, digits) {
    return n.toLocaleString("en-US", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    });
  }

  function formatUsd(n) {
    var digits = moneyDigits(n);
    return n.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    });
  }

  function formatDelta(n) {
    var digits = moneyDigits(n);
    var body = Math.abs(n).toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    });
    if (n > 0) return "+" + body;
    if (n < 0) return "−" + body;
    return body;
  }

  function moneyDigits(n) {
    var abs = Math.abs(n);
    if (abs >= 1) return 2;
    if (abs >= 0.01) return 4;
    return 6;
  }

  function formatWhen(ms) {
    var date = new Date(ms);
    if (isNaN(date.getTime())) return "";
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "America/Chicago"
    }) + " CT";
  }

  function refreshCarousel(root) {
    if (!root) return;
    var count = root.querySelectorAll(".market-card").length;
    if (count > 4) ensureCarousel(root);
    var row = root.closest(".card-row");
    var on = count > 4;
    root.classList.toggle("is-carousel", on);
    if (row) row.classList.toggle("is-carousel", on);
    if (!on && root.scrollLeft) root.scrollLeft = 0;
    if (root._syncCarousel) {
      root._syncCarousel();
      window.requestAnimationFrame(function () {
        if (root._syncCarousel) root._syncCarousel();
      });
    }
  }

  function ensureCarousel(root) {
    if (root.closest(".card-row")) return;
    var label = root.getAttribute("data-carousel") || "cards";
    var row = document.createElement("div");
    row.className = "card-row";
    var prev = carouselButton("Previous " + label + " cards", "card-prev");
    var next = carouselButton("Next " + label + " cards", "card-next");
    root.parentNode.insertBefore(row, root);
    row.appendChild(prev);
    row.appendChild(root);
    row.appendChild(next);
    root.classList.add("card-track");
    if (!root.hasAttribute("tabindex")) root.tabIndex = 0;
    if (!root.getAttribute("aria-label")) root.setAttribute("aria-label", label);
    prev.addEventListener("click", function () { nudgeCarousel(root, -1); });
    next.addEventListener("click", function () { nudgeCarousel(root, 1); });
    root.addEventListener("keydown", function (event) {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      nudgeCarousel(root, event.key === "ArrowRight" ? 1 : -1);
    });
    root.addEventListener("scroll", syncCarouselEnds, { passive: true });
    window.addEventListener("resize", syncCarouselEnds);
    root._syncCarousel = syncCarouselEnds;

    function syncCarouselEnds() {
      if (!root.classList.contains("is-carousel")) {
        prev.disabled = true;
        next.disabled = true;
        row.classList.remove("is-start", "is-end");
        return;
      }
      var max = root.scrollWidth - root.clientWidth;
      var atStart = root.scrollLeft <= 2;
      var atEnd = max <= 2 || root.scrollLeft >= max - 2;
      prev.disabled = atStart;
      next.disabled = atEnd;
      row.classList.toggle("is-start", atStart);
      row.classList.toggle("is-end", atEnd);
    }
  }

  function carouselButton(label, className) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "card-arrow " + className;
    button.setAttribute("aria-label", label);
    button.disabled = true;
    return button;
  }

  function nudgeCarousel(root, dir) {
    var card = root.querySelector(".market-card");
    var styles = window.getComputedStyle(root);
    var gap = parseFloat(styles.columnGap || styles.gap) || 0;
    var step = card ? card.getBoundingClientRect().width + gap : root.clientWidth;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    root.scrollBy({ left: dir * step, behavior: reduce ? "auto" : "smooth" });
  }

  function startTrending() {
    var root = document.getElementById("trending-grid");
    if (!root) return;
    var shown = {};
    var hasQuotes = false;

    load();
    window.setInterval(load, 60000);
    reloadTrending = load;

    function load() {
      try {
        fetch("/api/trending").then(function (res) {
          if (!res.ok) throw new Error("trending");
          return res.json();
        }).then(function (data) {
          var quotes = data && data.quotes;
          if (!Array.isArray(quotes) || !quotes.length) throw new Error("trending");
          paint(quotes);
          hasQuotes = true;
        }).catch(function () {
          if (!hasQuotes) showQuiet();
        });
      } catch (e) {
        if (!hasQuotes) showQuiet();
      }
    }

    function paint(quotes) {
      var keep = {};
      quotes.forEach(function (quote) {
        if (!quote || !quote.symbol) return;
        keep[quote.symbol] = true;
        var card = shown[quote.symbol];
        if (!card || !card.el.isConnected) {
          card = mountCard(root, { name: quote.name || quote.symbol, symbol: quote.symbol });
          card.el.setAttribute("data-symbol", quote.symbol);
          shown[quote.symbol] = card;
        } else {
          var nameEl = card.el.querySelector(".market-name");
          if (nameEl && quote.name) {
            nameEl.textContent = quote.name;
            nameEl.title = quote.name;
          }
        }
        card.points = Array.isArray(quote.points) ? quote.points.filter(function (n) { return typeof n === "number"; }) : [];
        if (typeof quote.price !== "number") {
          showUnavailable(card);
          return;
        }
        applyQuote(card, quote.price, quote.change, quote.changePercent, quote.asOf, quote.marketState || "");
      });
      Object.keys(shown).forEach(function (symbol) {
        if (!keep[symbol] && shown[symbol].el.parentNode) {
          shown[symbol].el.parentNode.removeChild(shown[symbol].el);
          delete shown[symbol];
        }
      });
      quotes.forEach(function (quote) {
        if (quote && quote.symbol && shown[quote.symbol]) root.appendChild(shown[quote.symbol].el);
      });
      refreshCarousel(root);
    }

    function showQuiet() {
      shown = {};
      root.innerHTML = "";
      var article = document.createElement("article");
      article.className = "market-card";
      article.innerHTML = '<p class="market-price is-unavailable">—</p>';
      root.appendChild(article);
      refreshCarousel(root);
    }
  }

  function startFearGreed() {
    var root = document.getElementById("fear-greed");
    if (!root) return;
    var valueEl = document.getElementById("fear-greed-value");
    var labelEl = document.getElementById("fear-greed-label");
    var marker = document.getElementById("fear-greed-marker");
    var timeEl = document.getElementById("fear-greed-asof");
    var triedDirect = false;

    load();
    window.setInterval(load, 60000);

    function load() {
      try {
        fetch("/api/fear-greed").then(function (res) {
          if (!res.ok) throw new Error("fear");
          return res.json();
        }).then(function (data) {
          if (!paint(data)) throw new Error("fear");
        }).catch(function () {
          if (triedDirect) {
            showUnavailable();
            return;
          }
          triedDirect = true;
          fetch("https://pro-api.coinmarketcap.com/public-api/v3/fear-and-greed/latest").then(function (res) {
            if (!res.ok) throw new Error("cmc");
            return res.json();
          }).then(function (data) {
            var code = data && data.status ? data.status.error_code : null;
            if (code != null && String(code) !== "0") throw new Error("cmc");
            var row = data && data.data;
            if (!row) throw new Error("cmc");
            var parsed = Date.parse(row.update_time || "");
            if (!paint({
              value: Number(row.value),
              classification: classifyFear(row.value_classification),
              updated: isNaN(parsed) ? null : new Date(parsed).toISOString(),
              stale: false
            })) throw new Error("cmc");
          }).catch(function () {
            showUnavailable();
          });
        });
      } catch (e) {
        showUnavailable();
      }
    }

    function paint(data) {
      if (!data || typeof data.value !== "number" || !isFinite(data.value)) return false;
      var value = Math.round(data.value);
      if (value < 0 || value > 100) return false;
      if (!valueEl || !labelEl) return false;
      valueEl.textContent = String(value);
      var label = data.classification ? String(data.classification) : "Unavailable";
      labelEl.textContent = label;
      if (label === "Unavailable") labelEl.classList.add("is-quiet");
      else labelEl.classList.remove("is-quiet");
      if (marker) marker.hidden = false;
      root.style.setProperty("--fg-pos", value + "%");
      var when = data.updated ? Date.parse(data.updated) : NaN;
      if (timeEl) timeEl.textContent = isNaN(when) ? "" : "Updated " + formatWhen(when);
      return true;
    }

    function showUnavailable() {
      if (!valueEl || (valueEl.textContent && valueEl.textContent !== "—")) return;
      valueEl.textContent = "—";
      if (labelEl) {
        labelEl.textContent = "Unavailable";
        labelEl.classList.add("is-quiet");
      }
      if (marker) marker.hidden = true;
      if (timeEl) timeEl.textContent = "";
    }

    function classifyFear(raw) {
      var key = String(raw || "").trim().toLowerCase().replace(/\s+/g, " ");
      var names = {
        "extreme fear": "Extreme Fear",
        fear: "Fear",
        neutral: "Neutral",
        greed: "Greed",
        "extreme greed": "Extreme Greed"
      };
      if (names[key]) return names[key];
      if (!key) return "";
      return key.replace(/(^|\s)[a-z]/g, function (letter) { return letter.toUpperCase(); });
    }
  }
})();
