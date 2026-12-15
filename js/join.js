(function () {
  var form = document.getElementById("join-form");
  var note = document.getElementById("join-status");
  var soon = document.getElementById("join-soon");
  if (!form || !note) return;

  fetch("/api/subscribe").then(function (res) {
    return res.json().then(function (data) {
      if (res.status === 503 || (data && data.reason === "not_configured")) showSoon();
    });
  }).catch(function () {});

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var firstName = value("firstName");
    var screenName = value("screenName");
    var email = value("email");
    if (!firstName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setNote("Check your name and email.", true);
      return;
    }
    setNote("Sending…", false);
    form.querySelector("button").disabled = true;
    fetch("/api/subscribe", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        firstName: firstName,
        screenName: screenName,
        email: email,
        company: value("company")
      })
    }).then(function (res) {
      return res.json().then(function (data) {
        return { status: res.status, data: data || {} };
      });
    }).then(function (result) {
      if (result.status === 503 || result.data.reason === "not_configured") {
        showSoon();
        return;
      }
      if (result.data.ok) {
        form.hidden = true;
        setNote("Almost there. Check your inbox to confirm your email.", false);
        return;
      }
      setNote(result.data.error || "Something went wrong. Please try again.", true);
      form.querySelector("button").disabled = false;
    }).catch(function () {
      setNote("Something went wrong. Please try again.", true);
      form.querySelector("button").disabled = false;
    });
  });

  function value(name) {
    var field = form.elements[name];
    return field ? String(field.value || "").trim() : "";
  }

  function setNote(text, isError) {
    note.textContent = text;
    note.classList.toggle("is-error", !!isError);
  }

  function showSoon() {
    form.hidden = true;
    if (soon) soon.hidden = false;
    setNote("", false);
  }
})();
