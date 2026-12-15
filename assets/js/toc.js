// Construit le sommaire d'un article à partir de ses titres h2 et h3.
(function () {
  var toc = document.getElementById("toc");
  var article = document.getElementById("article");
  if (!toc || !article) return;
  var heads = article.querySelectorAll("h2[id], h3[id]");
  var h2count = Array.prototype.filter.call(heads, function (h) { return h.tagName === "H2"; }).length;
  if (h2count < 2) return;
  var root = toc.querySelector("ol"), current = null;
  heads.forEach(function (h) {
    var li = document.createElement("li"), a = document.createElement("a");
    a.href = "#" + h.id; a.textContent = h.textContent; li.appendChild(a);
    if (h.tagName === "H2" || !current) { root.appendChild(li); current = li; }
    else {
      var sub = current.querySelector("ol");
      if (!sub) { sub = document.createElement("ol"); current.appendChild(sub); }
      sub.appendChild(li);
    }
  });
  toc.hidden = false;
})();
