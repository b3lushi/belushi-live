(function () {
  document.querySelectorAll(".yt-facade").forEach(function (button) {
    button.addEventListener("click", function () {
      var id = button.getAttribute("data-yt");
      if (!id || button.dataset.playing) return;
      button.dataset.playing = "1";
      var title = button.getAttribute("data-title") || "YouTube video";
      var frame = document.createElement("div");
      frame.className = "yt-frame";
      var iframe = document.createElement("iframe");
      iframe.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?autoplay=1";
      iframe.title = title;
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      frame.appendChild(iframe);
      button.replaceWith(frame);
    });
  });
})();
