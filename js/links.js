(function () {
  var style = "";
  try {
    style = new URLSearchParams(window.location.search).get("style") || "";
  } catch (e) {
    style = "";
  }
  if (style !== "outline" && style !== "solid" && style !== "ivory") return;
  document.querySelectorAll(".link-stack").forEach(function (list) {
    list.classList.add("is-" + style);
  });
})();
