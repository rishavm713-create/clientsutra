/* Motion and 3D. Content is visible without this file; it only adds movement. */
(function () {
  var d = document, root = d.documentElement, body = d.body;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var G = window.gsap, T = window.THREE;
  var css = getComputedStyle(body);
  var ACCENT = css.getPropertyValue("--accent").trim() || "#ffffff";
  var BG = css.getPropertyValue("--bg").trim() || "#000000";
  root.classList.add("js");

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }

  /* Entrances: children of each [data-reveal] rise in, staggered, once. */
  if (G && !reduced && "IntersectionObserver" in window) {
    d.querySelectorAll("[data-reveal]").forEach(function (g) {
      var items = g.children;
      if (g.getBoundingClientRect().top < innerHeight * 0.9) {
        G.from(items, { y: 24, opacity: 0, duration: 0.8, ease: "power3.out", stagger: 0.08, delay: 0.1 });
        return;
      }
      G.set(items, { y: 24, opacity: 0 });
      var io = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return;
        io.disconnect();
        G.to(items, { y: 0, opacity: 1, duration: 0.8, ease: "power3.out", stagger: 0.08 });
      }, { rootMargin: "0px 0px -10% 0px" });
      io.observe(g);
    });
  }

  /* Pains: each one gets struck out as it reaches the middle of the screen. */
  var pains = d.querySelectorAll(".pains li");
  if (reduced || !("IntersectionObserver" in window)) {
    pains.forEach(function (li) { li.classList.add("on"); });
  } else {
    var pio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("on"); pio.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -30% 0px", threshold: 0.5 });
    pains.forEach(function (li) { pio.observe(li); });
  }

  /* Scroll-linked: the six steps fill in, the trailer frame settles. */
  var steps = d.querySelector(".steps"), stepItems = steps ? steps.children : [];
  var frame = d.querySelector(".frame");
  function onScroll() {
    var vh = innerHeight;
    if (steps) {
      var r = steps.getBoundingClientRect();
      var p = reduced ? 1 : clamp((vh * 0.85 - r.top) / (vh * 0.45));
      steps.style.setProperty("--p", p.toFixed(3));
      for (var i = 0; i < stepItems.length; i++) stepItems[i].classList.toggle("lit", p >= i / (stepItems.length - 1) - 0.001);
    }
    if (frame && !reduced) {
      var f = frame.getBoundingClientRect();
      var q = clamp((vh - f.top) / (vh * 0.7));
      frame.style.transform = "scale(" + (0.92 + 0.08 * ease(q)).toFixed(4) + ")";
    }
  }
  var ticking = false;
  addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; onScroll(); });
  }, { passive: true });
  addEventListener("resize", onScroll);
  onScroll();

  /* 3D hero */
  var stage = d.querySelector(".stage");
  function hasGL() {
    try { var c = d.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); }
    catch (e) { return false; }
  }
  if (!stage || !T || !hasGL()) return;

  var renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" }); }
  catch (e) { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = T.sRGBEncoding;
  stage.appendChild(renderer.domElement);
  renderer.domElement.setAttribute("aria-hidden", "true");
  root.classList.add("webgl");

  var scene = new T.Scene();
  var camera = new T.PerspectiveCamera(36, 1, 0.1, 100);
  scene.add(new T.AmbientLight(0xffffff, 0.55));
  var key = new T.DirectionalLight(0xffffff, 0.9); key.position.set(3, 5, 8); scene.add(key);
  var group = new T.Group(); scene.add(group);
  var accent = new T.Color(ACCENT), dim = new T.Color(BG).lerp(new T.Color("#ffffff"), 0.22);

  var kind = stage.getAttribute("data-scene");
  var build = kind === "cards" ? cardsScene : threadScene;
  var api = build();

  var narrow = false;
  function size() {
    var w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    narrow = camera.aspect < 1.2;
    api.layout(narrow);
    var t = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    camera.position.set(0, 0, Math.max(api.halfW / (t * camera.aspect), api.halfH / t));
    camera.updateProjectionMatrix();
    if (reduced) draw(0);
  }

  var cur = reduced ? 1 : 0, intro = reduced ? 1 : 0, px = 0, py = 0, tx = 0, ty = 0;
  function draw(time) {
    group.rotation.y = (reduced ? 0 : Math.sin(time * 0.0002) * 0.12) + px * 0.18;
    group.rotation.x = py * 0.08;
    api.update(cur, time);
    renderer.render(scene, camera);
  }

  if (!reduced) {
    if (G) G.to({ v: 0 }, { v: api.intro, duration: 1.8, delay: 0.3, ease: "power2.inOut", onUpdate: function () { intro = this.targets()[0].v; } });
    else intro = api.intro;
    if (window.matchMedia("(pointer: fine)").matches) {
      addEventListener("pointermove", function (e) { tx = (e.clientX / innerWidth) * 2 - 1; ty = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
    }
    var visible = true, running = false;
    var vio = new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible && !running) loop(performance.now()); });
    vio.observe(stage);
    var loop = function (time) {
      if (!visible) { running = false; return; }
      running = true;
      var r = stage.getBoundingClientRect();
      var sp = clamp(1 - (r.top + r.height * 0.15) / (innerHeight * 0.75));
      var target = Math.max(intro, api.intro + (1 - api.intro) * sp);
      cur += (target - cur) * 0.07;
      px += (tx - px) * 0.05; py += (ty - py) * 0.05;
      draw(time);
      requestAnimationFrame(loop);
    };
  }
  if (window.ResizeObserver) new ResizeObserver(size).observe(stage); else addEventListener("resize", size);
  size();
  if (!reduced) loop(performance.now());

  /* ClientSutra: one thread that reaches each person in turn. */
  function threadScene() {
    var raw = [[-6.2, -0.5, 0], [-4.4, 1.1, -0.9], [-2.6, -0.9, 0.7], [-0.8, 0.9, -0.5], [0.9, -1.0, 0.6], [2.7, 0.8, -0.8], [4.5, -0.6, 0.6], [6.2, 0.7, 0]];
    var nodes = raw.map(function (a) { return new T.Vector3(a[0], a[1], a[2]); });
    var curve = new T.CatmullRomCurve3(nodes, false, "catmullrom", 0.5);
    var TS = 600, RS = 10;
    var tubeGeo = new T.TubeGeometry(curve, TS, 0.05, RS, false);
    var tube = new T.Mesh(tubeGeo, new T.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.3, roughness: 0.45 }));
    var ghost = new T.Mesh(new T.TubeGeometry(curve, 300, 0.02, 6, false), new T.MeshStandardMaterial({ color: dim, roughness: 1 }));
    group.add(ghost, tube);
    var lengths = curve.getLengths(800), L = lengths[800];
    var balls = nodes.map(function (v, i) {
      var m = new T.Mesh(new T.IcosahedronGeometry(0.3, 3), new T.MeshStandardMaterial({ color: dim.clone(), roughness: 0.35, metalness: 0.1 }));
      m.position.copy(v);
      m.userData.u = lengths[Math.round((i / (nodes.length - 1)) * 800)] / L;
      group.add(m);
      return m;
    });
    var head = new T.Mesh(new T.IcosahedronGeometry(0.12, 2), new T.MeshBasicMaterial({ color: 0xffffff }));
    group.add(head);
    var api = {
      intro: 0.4, halfW: 7.6, halfH: 1.9,
      layout: function (n) {
        if (n) { api.halfW = 2.2; api.halfH = 7.4; } else { api.halfW = 7.6; api.halfH = 1.9; }
        inner.rotation.z = n ? -Math.PI / 2 : 0;
      },
      update: function (p, time) {
        tubeGeo.setDrawRange(0, Math.floor(TS * p) * RS * 6);
        head.position.copy(curve.getPointAt(Math.min(p, 0.9999)));
        head.visible = p < 0.999;
        balls.forEach(function (b, i) {
          var k = clamp((p - b.userData.u) / 0.04 + (i === 0 ? 1 : 0));
          b.material.color.copy(dim).lerp(accent, k);
          var s = 1 + 0.2 * k + (reduced ? 0 : Math.sin(time * 0.002 + i) * 0.03 * k);
          b.scale.setScalar(s);
        });
      }
    };
    /* wrap everything in an inner group so narrow screens can stand the thread upright */
    var inner = new T.Group();
    while (group.children.length) inner.add(group.children[0]);
    group.add(inner);
    return api;
  }

  /* JobSutra: scattered documents fall into one ordered queue with your yes at the front. */
  function cardsScene() {
    var labels = ["Company research", "Portfolio", "CV", "Ready for your yes", "Cover letter", "Application form", "Follow-up"];
    var N = labels.length, mid = (N - 1) / 2;
    function seed(i) { var x = Math.sin(i * 91.7 + 3.1) * 43758.5453; return x - Math.floor(x); }
    function texture(text, front) {
      var c = d.createElement("canvas"); c.width = 512; c.height = 672;
      var g = c.getContext("2d");
      g.fillStyle = front ? ACCENT : new T.Color(BG).lerp(new T.Color("#ffffff"), 0.12).getStyle();
      g.beginPath();
      if (g.roundRect) g.roundRect(0, 0, 512, 672, 40); else g.rect(0, 0, 512, 672);
      g.fill();
      g.fillStyle = front ? BG : "#f3f5f4";
      g.font = '700 58px "Instrument Sans", system-ui, sans-serif';
      var words = text.split(" "), line = "", y = 120;
      words.forEach(function (w) {
        var t = line ? line + " " + w : w;
        if (g.measureText(t).width > 420 && line) { g.fillText(line, 48, y); y += 68; line = w; } else line = t;
      });
      g.fillText(line, 48, y);
      g.globalAlpha = 0.7;
      g.font = '600 32px "Instrument Sans", system-ui, sans-serif';
      g.fillText("JobSutra", 48, 620);
      var tex = new T.CanvasTexture(c);
      tex.encoding = T.sRGBEncoding;
      tex.anisotropy = 4;
      return tex;
    }
    var geo = new T.PlaneGeometry(1.6, 2.1);
    var cards = labels.map(function (text, i) {
      var front = i === Math.round(mid);
      var m = new T.Mesh(geo, new T.MeshStandardMaterial({ map: texture(text, front), alphaTest: 0.5, side: T.DoubleSide, roughness: 0.6 }));
      m.userData = {
        i: i, front: front,
        from: { x: (seed(i) - 0.5) * 9.5, y: (seed(i + 9) - 0.5) * 3.2, z: (seed(i + 21) - 0.5) * 3 - 0.5, rx: (seed(i + 4) - 0.5) * 1.4, ry: (seed(i + 7) - 0.5) * 1.6, rz: (seed(i + 13) - 0.5) * 1.2 }
      };
      group.add(m);
      return m;
    });
    var gap = 1.2;
    var api = {
      intro: 0.55, halfW: 6.4, halfH: 1.9,
      layout: function (n) {
        gap = n ? 0.42 : 1.75;
        api.halfW = n ? 2.2 : 6.4;
        api.halfH = n ? 2.4 : 1.9;
        cards.forEach(function (c) { c.userData.from.x = (seed(c.userData.i) - 0.5) * (n ? 3.6 : 9.5); });
      },
      update: function (p, time) {
        cards.forEach(function (c) {
          var u = c.userData, o = u.i - mid, f = u.from;
          var k = ease(clamp((p - 0.25 - Math.abs(o) * 0.05) / 0.55));
          var to = { x: o * gap, y: 0, z: 1 - Math.abs(o) * 0.7, rx: 0, ry: -o * 0.14, rz: 0 };
          var bob = reduced ? 0 : Math.sin(time * 0.001 + u.i) * 0.06 * (1 - k * 0.7);
          c.position.set(f.x + (to.x - f.x) * k, f.y + (to.y - f.y) * k + bob, f.z + (to.z - f.z) * k);
          c.rotation.set(f.rx * (1 - k), f.ry + (to.ry - f.ry) * k, f.rz * (1 - k));
                  });
      }
    };
    if (d.fonts && d.fonts.load) {
      d.fonts.load('700 58px "Instrument Sans"').then(function () {
        cards.forEach(function (c, i) { c.material.map.dispose(); c.material.map = texture(labels[i], c.userData.front); c.material.needsUpdate = true; });
        if (reduced) draw(0);
      });
    }
    return api;
  }
})();
