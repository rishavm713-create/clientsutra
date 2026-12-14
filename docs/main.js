(function () {
  var cfg = window.SUTRA_CONFIG || {};
  var names = { websutra: "WebSutra", clientsutra: "ClientSutra", jobsutra: "JobSutra" };

  document.querySelectorAll("[data-buy]").forEach(function (el) {
    var id = el.getAttribute("data-buy");
    var url = String((cfg.buy || {})[id] || "").trim();
    if (!/^https:\/\//i.test(url)) return;
    var a = document.createElement("a");
    a.className = el.className;
    a.href = url;
    a.rel = "noopener noreferrer";
    a.textContent = "Buy " + names[id] + " for ₹999";
    el.replaceWith(a);
  });

  var contact = String(cfg.supportContact || "").trim();
  var href = /^https:\/\//i.test(contact) ? contact
    : /^[^\s@:\/]+@[^\s@:\/]+\.[^\s@:\/]+$/.test(contact) ? "mailto:" + contact : "";
  if (!href) return;
  document.querySelectorAll("[data-support]").forEach(function (el) {
    var a = document.createElement("a");
    a.href = href;
    a.rel = "noopener noreferrer";
    a.textContent = contact;
    el.textContent = "Contact support: ";
    el.appendChild(a);
  });
})();
