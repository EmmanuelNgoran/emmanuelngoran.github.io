// Filtres par catégorie et recherche de la page Articles.
(function () {
  var buttons = document.querySelectorAll(".filter");
  var search = document.getElementById("recherche");
  var items = document.querySelectorAll("[data-category]");
  var groups = document.querySelectorAll(".year-group");
  var none = document.getElementById("aucun");
  var current = new URLSearchParams(location.search).get("categorie") || "";

  function apply() {
    var q = (search.value || "").trim().toLowerCase();
    var shown = 0;
    items.forEach(function (li) {
      var ok = (!current || li.dataset.category === current) && (!q || li.dataset.search.indexOf(q) !== -1);
      li.hidden = !ok; if (ok) shown++;
    });
    groups.forEach(function (g) { g.hidden = !g.querySelector("[data-category]:not([hidden])"); });
    buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.filter === current)); });
    if (none) none.style.display = items.length && !shown ? "block" : "none";
  }
  buttons.forEach(function (b) {
    b.addEventListener("click", function () {
      current = b.dataset.filter;
      var url = new URL(location.href);
      if (current) url.searchParams.set("categorie", current); else url.searchParams.delete("categorie");
      history.replaceState(null, "", url);
      apply();
    });
  });
  if (search) search.addEventListener("input", apply);
  apply();
})();
