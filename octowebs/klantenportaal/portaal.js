/* OctoWebs klantenportaal — kleine helpers, geen externe libraries. */
(function () {
  "use strict";
  // Mobiel menu
  var burger = document.querySelector(".p-burger"), nav = document.getElementById("pnav");
  if (burger && nav) {
    burger.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }
  // Automatisch uitloggen na inactiviteit (server beslist, dit is een nette redirect vooraf)
  var min = parseInt(document.body.getAttribute("data-timeout") || "0", 10);
  if (min > 0) {
    var limiet = min * 60 * 1000, timer;
    function reset() { clearTimeout(timer); timer = setTimeout(function () { location.href = "uitloggen.php?reden=timeout"; }, limiet); }
    ["click", "keydown", "mousemove", "scroll", "touchstart"].forEach(function (e) { addEventListener(e, reset, { passive: true }); });
    reset();
  }
  // Bevestiging op knoppen met data-bevestig
  document.querySelectorAll("[data-bevestig]").forEach(function (el) {
    el.addEventListener("click", function (e) { if (!confirm(el.getAttribute("data-bevestig"))) e.preventDefault(); });
  });
  // Nieuw-aanvraagformulier: knop pas los als verplichte velden ingevuld zijn (server valideert alsnog)
  var f = document.getElementById("nieuw-form");
  if (f) {
    var btn = f.querySelector('button[type="submit"]');
    function check() {
      var ok = f.querySelector('[name="onderwerp"]').value.trim() &&
        f.querySelector('[name="omschrijving"]').value.trim() &&
        f.querySelector('input[name="categorie"]:checked');
      if (btn) btn.toggleAttribute("aria-disabled", !ok);
    }
    f.addEventListener("input", check); f.addEventListener("change", check); check();
  }
})();
