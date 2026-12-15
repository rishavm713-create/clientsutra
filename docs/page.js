/* ClientSutra page behaviour: the spool (three.js, MIT), the draft you approve, the film button,
   scroll reveals, the scrubbed headline and the thread rail. config.js and main.js handle buy and support links. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;
  root.classList.add("js");
  if (!reduce && "IntersectionObserver" in window) root.classList.add("js-motion");

  // Support line stays hidden until config.js names a real contact (main.js then puts a link in it).
  document.querySelectorAll("[data-support]").forEach(function (n) { if (n.querySelector("a")) n.hidden = false; });

  // Hide "Can I buy it now? Not yet." once a real checkout link is set in config.js.
  var buy = String(((window.SUTRA_CONFIG || {}).buy || {}).clientsutra || "").trim();
  if (/^https:\/\//i.test(buy)) document.querySelectorAll("[data-closed-only]").forEach(function (n) { n.remove(); });

  // Nav gets a backing once the page moves.
  var nav = document.querySelector(".nav");
  var onScrollNav = function () { nav.classList.toggle("solid", window.scrollY > 24); };
  onScrollNav();
  window.addEventListener("scroll", onScrollNav, { passive: true });

  // 1. The draft: Yes stamps it, No marks it skipped. It stamps itself once if the visitor does nothing.
  var draft = document.getElementById("draft");
  if (draft) {
    var state = document.getElementById("draft-state");
    var word = document.getElementById("stamp-word");
    var sub = document.getElementById("stamp-sub");
    var set = function (v) {
      draft.classList.remove("stamped", "is-no");
      void draft.offsetWidth;
      if (v === "yes") { word.textContent = "Approved"; sub.textContent = "not sent yet"; state.textContent = "Approved, not sent yet"; }
      else { word.textContent = "Skipped"; sub.textContent = "not sent"; state.textContent = "Skipped. Nothing sent"; draft.classList.add("is-no"); }
      draft.classList.add("stamped");
    };
    draft.addEventListener("click", function (e) {
      var b = e.target.closest("[data-v]");
      if (!b) return;
      draft.dataset.touched = "1";
      set(b.getAttribute("data-v"));
    });
    if (!reduce) setTimeout(function () { if (!draft.dataset.touched) set("yes"); }, 3200);
  }

  // 2. The film plays muted while it is on screen (not with reduced motion); "Sound on" unmutes it.
  var v = document.getElementById("film-v"), play = document.getElementById("film-play");
  if (v && play) {
    var label = play.querySelector("span");
    var setSound = function (on) { v.muted = !on; play.setAttribute("aria-pressed", on ? "true" : "false"); label.textContent = on ? "Sound off" : "Sound on"; };
    play.addEventListener("click", function () {
      var on = v.muted;
      setSound(on);
      if (on) { v.preload = "auto"; v.play(); }
    });
    if (!reduce && "IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { v.preload = "auto"; v.play().catch(function () {}); } else { v.pause(); }
      }, { threshold: 0.4 }).observe(v);
    }
  }

  // 3. Scrubbed headline: words light up as it crosses the screen.
  var scrub = document.querySelector(".scrub");
  var words = [];
  if (scrub) {
    var text = scrub.textContent.trim().split(/\s+/);
    var accFrom = text.indexOf("Waiting");
    scrub.textContent = "";
    text.forEach(function (t, i) {
      var s = document.createElement("span");
      s.className = "w" + (accFrom >= 0 && i >= accFrom ? " acc" : "");
      s.textContent = t;
      scrub.appendChild(s);
      if (i < text.length - 1) scrub.appendChild(document.createTextNode(" "));
      words.push(s);
    });
  }

  // 4. Story rail and active step.
  var rail = document.getElementById("rail-fill"), story = document.querySelector(".story");
  var steps = [].slice.call(document.querySelectorAll(".step"));

  var tick = function () {
    var vh = window.innerHeight;
    if (scrub && !reduce) {
      var r = scrub.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
      var n = Math.round(p * words.length);
      words.forEach(function (w, i) { w.classList.toggle("on", i < n); });
    }
    if (story && rail) {
      var s = story.getBoundingClientRect();
      var q = Math.min(1, Math.max(0, (vh * 0.5 - s.top) / s.height));
      rail.style.setProperty("--p", reduce ? 1 : q.toFixed(4));
      steps.forEach(function (st) {
        var b = st.getBoundingClientRect();
        st.classList.toggle("on", b.top < vh * 0.55 && b.bottom > vh * 0.3);
      });
    }
  };
  var queued = false;
  window.addEventListener("scroll", function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; tick(); });
  }, { passive: true });
  window.addEventListener("resize", tick);
  tick();

  // 5. Reveals, once per element.
  if (root.classList.contains("js-motion")) {
    var els = document.querySelectorAll(".sec-head, .journey li, .pains li, .gets li, .today, .starts li, .price-card, .faq details, .last h2, .last p, .control li, .player");
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -10% 0px" });
    els.forEach(function (el, i) { el.classList.add("rv"); el.style.transitionDelay = (i % 3) * 70 + "ms"; io.observe(el); });
  }

  // 6. The spool: a green thread pulled off a bobbin, through the people you could work with.
  var canvas = document.getElementById("spool");
  var THREE = window.THREE;
  if (!canvas || !THREE) return;
  var renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); } catch (e) { return; }
  var hero = canvas.parentNode;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding;
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 14);
  var ACC = 0x47f831;

  scene.add(new THREE.AmbientLight(0xe8f2e6, 0.35));
  var key = new THREE.DirectionalLight(0xffffff, 1.3); key.position.set(4, 6, 8); scene.add(key);
  var rim = new THREE.DirectionalLight(ACC, 0.9); rim.position.set(-6, -2, -4); scene.add(rim);
  var glow = new THREE.PointLight(ACC, 1.4, 14); scene.add(glow);

  // Wound-thread texture: fine bands, drawn once.
  var tc = document.createElement("canvas"); tc.width = 64; tc.height = 512;
  var g = tc.getContext("2d");
  g.fillStyle = "#47f831"; g.fillRect(0, 0, 64, 512);
  for (var y = 0; y < 512; y += 4) { g.fillStyle = y % 8 ? "rgba(10,70,0,.4)" : "rgba(220,255,210,.22)"; g.fillRect(0, y, 64, 1.5); }
  var tex = new THREE.CanvasTexture(tc); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(6, 1); tex.encoding = THREE.sRGBEncoding;

  var spool = new THREE.Group();
  var lin = function (h) { return new THREE.Color(h).convertSRGBToLinear(); };
  // A machined, dark anodised bobbin: the thread carries the colour.
  var wood = new THREE.MeshStandardMaterial({ color: lin(0x1d211d), roughness: 0.28, metalness: 0.85 });
  var flange = new THREE.CylinderGeometry(1.55, 1.55, 0.24, 64);
  var top = new THREE.Mesh(flange, wood); top.position.y = 1.36; spool.add(top);
  var bot = new THREE.Mesh(flange, wood); bot.position.y = -1.36; spool.add(bot);
  var rimGeo = new THREE.TorusGeometry(1.55, 0.12, 16, 64);
  [1.36, -1.36].forEach(function (yy) { var t = new THREE.Mesh(rimGeo, wood); t.rotation.x = Math.PI / 2; t.position.y = yy; spool.add(t); });
  var hole = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.26, 32), new THREE.MeshStandardMaterial({ color: 0x020302, roughness: 0.6 }));
  hole.position.y = 1.37; spool.add(hole);
  var wound = new THREE.Mesh(new THREE.CylinderGeometry(1.14, 1.14, 2.5, 64, 1, true),
    new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 0.03, roughness: 0.55, emissive: 0x0c4a00, emissiveIntensity: 0.4 }));
  spool.add(wound);
  spool.rotation.set(0.42, 0, -0.32);
  scene.add(spool);

  var threadMat = new THREE.MeshStandardMaterial({ color: lin(ACC), emissive: lin(0x2fd11a), emissiveIntensity: 0.55, roughness: 0.45 });
  var pinMat = new THREE.MeshStandardMaterial({ color: lin(0x1d211d), emissive: 0x000000, roughness: 0.3, metalness: 0.8 });
  var thread = null, pins = [], pinT = [];
  var halfH = Math.tan((35 / 2) * Math.PI / 180) * 14, halfW = halfH;
  var mobile = false;

  var world = function (fx, fy, z) { return new THREE.Vector3((fx * 2 - 1) * halfW, (1 - fy * 2) * halfH, z || 0); };

  var build = function () {
    var w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    halfW = halfH * camera.aspect;
    mobile = w < 760;
    var sp = mobile ? world(0.5, 150 / h, 0) : world(0.83, 0.19, -2);
    spool.position.copy(sp);
    spool.scale.setScalar(mobile ? 125 * (2 * halfH / h) / 3.0 : 0.55);
    glow.position.set(sp.x - 2, sp.y - 3, 3);
    var pts = mobile
      ? [[0.56, 170 / h, 0], [0.78, 175 / h, 0], [0.96, 205 / h, -1], [1.18, 240 / h, -1]]
      : [[0.77, 0.23, -2], [0.58, 0.36, -1], [0.52, 0.6, 0], [0.62, 0.93, 0.5], [0.95, 0.92, 0], [1.05, 0.75, -1]];
    var curve = new THREE.CatmullRomCurve3(pts.map(function (p) { return world(p[0], p[1], p[2]); }), false, "catmullrom", 0.5);
    if (thread) { scene.remove(thread); thread.geometry.dispose(); }
    thread = new THREE.Mesh(new THREE.TubeGeometry(curve, 360, mobile ? 0.03 : 0.04, 8, false), threadMat);
    scene.add(thread);
    pins.forEach(function (p) { scene.remove(p); });
    pins = []; pinT = [];
    (mobile ? [] : [0.22, 0.42, 0.66, 0.84]).forEach(function (t) {
      var m = new THREE.Group();
      var head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), pinMat.clone());
      var ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 8, 48), threadMat);
      m.add(head); m.add(ring);
      m.position.copy(curve.getPointAt(t));
      m.userData = { head: head, ring: ring };
      scene.add(m); pins.push(m); pinT.push(t);
    });
  };

  var intro = reduce ? 1 : 0, t0 = performance.now(), mx = 0, my = 0, running = false, visible = true;
  var progress = function () {
    var p = Math.min(1, Math.max(0, window.scrollY / (hero.offsetHeight * 0.75)));
    return reduce ? 1 : 0.38 * intro + 0.62 * p;
  };
  var draw = function (now) {
    var t = (now - t0) / 1000;
    if (!reduce) intro = Math.min(1, t / 1.8);
    var p = progress();
    var count = thread.geometry.index.count;
    thread.geometry.setDrawRange(0, Math.floor(count * Math.max(0.02, p)) - (Math.floor(count * Math.max(0.02, p)) % 3));
    spool.rotation.y = (reduce ? 0.6 : t * 0.25) + p * 7;
    spool.rotation.x = 0.42 + my * 0.08;
    spool.rotation.z = -0.32 + mx * 0.06;
    camera.position.x = mx * 0.35; camera.position.y = -my * 0.25; camera.lookAt(0, 0, 0);
    pins.forEach(function (m, i) {
      var on = p >= pinT[i];
      var k = on ? 1 : 0.55;
      m.userData.head.material.emissive.setHex(on ? 0x2fd11a : 0x000000);
      m.userData.ring.scale.setScalar(on ? 1 + 0.12 * Math.sin(t * 3 + i) : 0.001);
      m.scale.setScalar(k);
      m.lookAt(camera.position);
    });
    renderer.render(scene, camera);
  };
  var loop = function (now) {
    if (!running) return;
    draw(now);
    requestAnimationFrame(loop);
  };
  var start = function () { if (!running && visible && !reduce) { running = true; requestAnimationFrame(loop); } };
  var stop = function () { running = false; };

  build();
  draw(performance.now());
  window.addEventListener("resize", function () { build(); draw(performance.now()); });
  if (reduce) return;
  window.addEventListener("pointermove", function (e) { mx = e.clientX / window.innerWidth - 0.5; my = e.clientY / window.innerHeight - 0.5; }, { passive: true });
  new IntersectionObserver(function (es) { visible = es[0].isIntersecting; visible ? start() : stop(); }).observe(hero);
  document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });
  start();
})();
