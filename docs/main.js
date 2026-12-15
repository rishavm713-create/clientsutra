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

/* Page behaviour: the letter you approve, the city you type, entrances. */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 1. The letter: Yes stamps it, No marks it skipped, Undo resets.
  var letter = document.getElementById("letter");
  if (letter) {
    var state = document.getElementById("letter-state");
    var word = document.getElementById("stamp-word");
    var sub = document.getElementById("stamp-sub");
    var undo = letter.querySelector('[data-verdict="reset"]');
    var day = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    letter.addEventListener("click", function (e) {
      var b = e.target.closest("[data-verdict]");
      if (!b) return;
      var v = b.getAttribute("data-verdict");
      letter.classList.remove("is-stamped", "is-no");
      void letter.offsetWidth; // restart the stamp
      if (v === "yes") {
        word.textContent = "Approved";
        sub.textContent = day + " · in the queue";
        state.textContent = "Queued. Sends when sending is on";
        letter.classList.add("is-stamped");
      } else if (v === "no") {
        word.textContent = "Skipped";
        sub.textContent = day + " · not sent";
        state.textContent = "Skipped. Nothing sent";
        letter.classList.add("is-stamped", "is-no");
      } else {
        state.textContent = "Waiting for your yes";
      }
      undo.hidden = v === "reset";
      if (v === "reset") letter.querySelector('[data-verdict="yes"]').focus();
    });
  }

  // 2. Your city: the real preset list from `clientsutra presets <city>`.
  var kinds = ["local service businesses", "coaching institutes", "private schools and colleges", "clinic chains",
    "professional services firms", "SaaS companies", "IT services companies", "ecommerce brands",
    "creators and podcasters", "real estate developers", "marketing agencies", "universities", "funded startups",
    "podcast networks", "healthcare groups", "finance companies", "consumer brands", "consultants"];
  var input = document.getElementById("city-input");
  var out = document.getElementById("presets");
  if (input && out) {
    var render = function () {
      var c = input.value.replace(/[^\p{L}\p{N} .'-]/gu, "").trim() || "your city";
      document.querySelectorAll("[data-city]").forEach(function (n) { n.textContent = c; });
      out.textContent = "";
      kinds.forEach(function (k, i) {
        out.appendChild(document.createTextNode(k + " in "));
        var s = document.createElement("span");
        s.className = "c";
        s.textContent = c;
        out.appendChild(s);
        if (i < kinds.length - 1) out.appendChild(document.createTextNode("\n"));
      });
    };
    input.addEventListener("input", render);
    render();
  }

  // 3. Entrances: heading, then text, then fragment, once per section.
  var g = window.gsap;
  if (reduce || !g || !("IntersectionObserver" in window)) return;
  document.documentElement.classList.add("js-motion");
  var groups = new Map();
  document.querySelectorAll("[data-in]").forEach(function (el) {
    var sec = el.closest("section") || document.body;
    if (!groups.has(sec)) groups.set(sec, []);
    groups.get(sec).push(el);
  });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      g.to(groups.get(en.target), { opacity: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.08, clearProps: "transform" });
    });
  }, { rootMargin: "0px 0px -12% 0px" });
  groups.forEach(function (_, sec) { io.observe(sec); });

  // The hero letter stamps itself once, a beat after it lands, then waits for the visitor.
  if (letter) {
    setTimeout(function () {
      if (!letter.classList.contains("is-stamped") && !letter.dataset.touched) {
        letter.querySelector('[data-verdict="yes"]').click();
      }
    }, 2200);
    letter.addEventListener("pointerdown", function () { letter.dataset.touched = "1"; }, { once: true });
  }

  // A slow drift on the stamp-price as it passes.
  var big = document.querySelector(".stamp-big");
  if (big) {
    window.addEventListener("scroll", function () {
      var r = big.getBoundingClientRect();
      var p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - innerHeight / 2) / innerHeight));
      big.style.transform = "rotate(" + (p * -2.5).toFixed(2) + "deg)";
    }, { passive: true });
  }
})();
