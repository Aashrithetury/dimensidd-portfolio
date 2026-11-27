/* =====================================================================
   FX — photographer-themed motion & 3D
   ---------------------------------------------------------------------
   0. Smooth inertia scrolling (Lenis, loaded from CDN; optional)
   1. Aperture iris      — hero photo closes through a 6-blade aperture
   2. Through the lens   — pinned 3D fly-through with depth of field
   3. Focus pull         — big headings start blurred & tilted, then snap sharp
   4. Prints on table    — album cards rise & flip in, cover-flow curve, speed warp
   5. Hand-held print    — cards tilt toward the cursor with a light glare
   6. Darkroom           — About portrait develops from blank paper
   7. Viewfinder HUD     — ISO / shutter / aperture readout
   8. AF cursor          — viewfinder brackets that lock focus onto photos
   9. Shutter transition — aperture closes/opens when opening an album or film

   Performance rules followed here:
   - every frame READS all measurements first, then WRITES (no layout thrash)
   - effects run in the same frame as the smooth scroller (no 1-frame lag)
   - only transform / opacity / canvas are animated continuously
   - values are quantised and cached so unchanged styles are never rewritten
   Everything is skipped when the visitor prefers reduced motion.
   ===================================================================== */
(() => {
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const q2 = (v) => Math.round(v * 100) / 100; // quantise to 0.01
  const doc = document.documentElement;
  const S = window.SITE || {};
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  doc.classList.add("fx");

  let vh = window.innerHeight;

  /* Shared: draw a 6-blade aperture (everything except a hexagonal opening) */
  function drawAperture(ctx, w, h, cx, cy, R, rot, fill, edge) {
    ctx.clearRect(0, 0, w, h);
    const V = [];
    for (let k = 0; k < 6; k++) {
      const a = rot + (k * Math.PI) / 3 - Math.PI / 2;
      V.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]);
    }
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.moveTo(V[0][0], V[0][1]);
    for (let k = 1; k < 6; k++) ctx.lineTo(V[k][0], V[k][1]);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill("evenodd");
    if (edge && R > 1) {
      const L = Math.hypot(w, h);
      ctx.strokeStyle = edge;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const A = V[(k + 5) % 6], B = V[k];
        let dx = B[0] - A[0], dy = B[1] - A[1];
        const len = Math.hypot(dx, dy) || 1;
        dx /= len; dy /= len;
        ctx.moveTo(B[0], B[1]);
        ctx.lineTo(B[0] + dx * L, B[1] + dy * L);
      }
      ctx.stroke();
    }
  }
  const sizeCanvas = (cv, w, h, dpr) => {
    const W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    cv.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  /* ---------- 1. Aperture iris on the hero (canvas overlay, no repaint of the photo) ---------- */
  const hero = $(".hero"), media = $("#heroMedia"), heroCenter = $(".hero__center");
  const irisCv = document.createElement("canvas");
  irisCv.className = "iris";
  irisCv.setAttribute("aria-hidden", "true");
  media.after(irisCv);
  const irisCtx = irisCv.getContext("2d");
  let irisOn = false, heroP = -1;

  function irisRead() {
    const top = hero.getBoundingClientRect().top;
    const w = hero.clientWidth, h = hero.clientHeight;
    if (top + h <= 0) {
      return irisOn ? () => { irisCv.style.display = "none"; irisOn = false; } : null;
    }
    const p = clamp(-top / h);
    return () => {
      if (p !== heroP) {
        heroP = p;
        heroCenter.style.transform = p ? `translate3d(0, ${(-p * 140).toFixed(1)}px, 0) scale(${(1 - p * 0.12).toFixed(3)})` : "";
        heroCenter.style.opacity = p ? clamp(1 - p * 1.6).toFixed(3) : "";
      }
      const q = clamp((p - 0.06) / 0.8);
      if (q <= 0) { if (irisOn) { irisCv.style.display = "none"; irisOn = false; } return; }
      if (!irisOn) { irisCv.style.display = "block"; irisOn = true; }
      sizeCanvas(irisCv, w, h, Math.min(1.5, window.devicePixelRatio || 1));
      const visTop = Math.max(0, -top);
      const R = (Math.hypot(w, h - visTop) / 2 / 0.866 + 4) * (1 - ease(q));
      drawAperture(irisCtx, w, h, w / 2, (visTop + h) / 2, R, q * Math.PI * 0.5, "#0b0b0b", "rgba(244,242,238,.12)");
    };
  }

  /* ---------- 2. Through the lens: 3D fly-through with depth of field ---------- */
  const fly = $(".fly"), flySpace = $(".fly__space");
  const flyIntro = $(".fly__intro"), flyFocus = $(".fly__focus"), flyNeedle = $(".fly__needle");
  const flyItems = [];
  const STEP = 420, FOCUS_Z = -420;
  let flyDepth = 0;
  if (fly && flySpace) {
    const P = (p) => (typeof p === "string" ? { src: p } : p || {});
    let srcs = (S.flythrough || []).map((p) => P(p).medium || P(p).src).filter(Boolean);
    if (!srcs.length) {
      (S.categories || []).forEach((c) => c.albums.forEach((a) =>
        (a.photos || []).slice(0, 2).forEach((p) => srcs.push(P(p).medium || P(p).src))));
    }
    srcs = srcs.slice(0, 22);
    srcs.forEach((src, i) => {
      const a = i * 2.39996; // golden angle
      const ring = 0.5 + (i % 3) * 0.2;
      const fig = document.createElement("figure");
      fig.className = "fly__item" + (i % 5 === 2 ? " is-wide" : "");
      fig.style.width = `clamp(130px, ${14 + (i % 4) * 3}vw, 400px)`;
      const im = document.createElement("img");
      // load + decode in the background before the visitor reaches the section → no hitch on entry
      Object.assign(im, { alt: "", loading: "eager", decoding: "async", draggable: false });
      im.setAttribute("fetchpriority", "low");
      im.src = src;
      if (im.decode) im.decode().catch(() => {});
      fig.appendChild(im);
      flySpace.appendChild(fig);
      flyItems.push({ el: fig, x: Math.cos(a) * ring * 1.15, y: Math.sin(a) * ring * 0.95, z: -(i + 2) * STEP, blur: -1, op: -1, vis: false });
    });
    const words = S.flyWords || [];
    const gap = Math.max(1, Math.floor(srcs.length / Math.max(1, words.length)));
    words.forEach((w, k) => {
      const el = document.createElement("p");
      el.className = "fly__word";
      el.textContent = w;
      flySpace.appendChild(el);
      flyItems.push({ el, x: 0, y: 0, z: -(k * gap + 7) * STEP, word: true, blur: -1, op: -1, vis: false });
    });
    flyDepth = (Math.max(srcs.length, (words.length - 1) * gap + 7) + 3) * STEP;
  }
  let flyLastP = -1, flyFocusTxt = "";

  function flyRead() {
    if (!flyItems.length) return null;
    const r = fly.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) return null;
    const p = clamp(-r.top / (r.height - vh));
    if (Math.abs(p - flyLastP) < 0.00005) return null;
    flyLastP = p;
    const hw = window.innerWidth / 2, hh = vh / 2;
    return () => {
      const camZ = p * flyDepth;
      for (const it of flyItems) {
        const z = it.z + camZ;
        let op = z < -3400 ? 0 : z < -2400 ? (z + 3400) / 1000 : z > 560 ? 0 : z > 180 ? 1 - (z - 180) / 380 : 1;
        if (it.word) op *= clamp((p - 0.08) / 0.08);
        const vis = op > 0.01;
        if (vis !== it.vis) { it.vis = vis; it.el.style.visibility = vis ? "visible" : "hidden"; }
        if (!vis) continue;
        const o = q2(op);
        if (o !== it.op) { it.op = o; it.el.style.opacity = o; }
        it.el.style.transform = `translate(-50%, -50%) translate3d(${(it.x * hw).toFixed(1)}px, ${(it.y * hh).toFixed(1)}px, ${z.toFixed(1)}px)`;
        if (fine) { // depth of field in 3 coarse steps (cheap: changes rarely)
          const d = Math.abs(z - FOCUS_Z) / (it.word ? 420 : 260);
          const b = d < 1 ? 0 : d < 3 ? 2.5 : 5;
          if (b !== it.blur) { it.blur = b; it.el.style.filter = b ? `blur(${b}px)` : ""; }
        }
      }
      if (flyIntro) {
        flyIntro.style.opacity = clamp(1 - p * 7).toFixed(3);
        flyIntro.style.transform = `translate(-50%, -50%) scale(${(1 + p * 2).toFixed(3)})`;
      }
      const txt = p < 0.02 ? "∞" : `${(0.8 + Math.pow(1 - p, 2) * 14).toFixed(1)} m`;
      if (txt !== flyFocusTxt && flyFocus) { flyFocusTxt = txt; flyFocus.textContent = txt; }
      if (flyNeedle) flyNeedle.style.transform = `translateX(${(p * 100).toFixed(2)}cqw)`;
    };
  }

  /* ---------- 3. Focus pull on big headings ---------- */
  const heads = $$(".section__head h2, .cat__title, .cta").map((el) => ({ el, ref: el.parentElement, t: -1 }));
  function headsRead() {
    const jobs = [];
    for (const h of heads) {
      const top = h.ref.getBoundingClientRect().top;
      if (top > vh + 60 || top < -600) continue;
      const t = q2(ease(clamp((vh - top) / (vh * 0.5))));
      if (t !== h.t) jobs.push([h, t]);
    }
    if (!jobs.length) return null;
    return () => {
      for (const [h, t] of jobs) {
        h.t = t;
        const done = t >= 0.99, s = h.el.style;
        s.filter = done ? "" : `blur(${(Math.round((1 - t) * 20) / 2)}px)`;
        s.transform = done ? "" : `perspective(900px) rotateX(${((1 - t) * 60).toFixed(1)}deg) translateY(${((1 - t) * 30).toFixed(1)}px)`;
        s.opacity = done ? "" : (0.15 + 0.85 * t).toFixed(2);
      }
    };
  }

  /* ---------- 4. Prints rising onto the table + cover-flow (reads batched) ---------- */
  const rails = $$(".rail").map((el) => ({ el, key: "" }));
  function printsRead() {
    const jobs = [];
    for (const R of rails) {
      const rr = R.el.getBoundingClientRect();
      if (rr.top > vh + 120 || rr.bottom < -120) continue;
      const sl = R.el.scrollLeft;
      const key = `${Math.round(rr.top)}|${Math.round(sl)}|${Math.round(rr.width)}`;
      if (key === R.key) continue;
      R.key = key;
      const kids = Array.from(R.el.children, (c) => [c, c.offsetLeft - sl, c.offsetWidth]);
      jobs.push([rr, kids]);
    }
    if (!jobs.length) return null;
    return () => {
      for (const [rr, kids] of jobs) {
        const t = clamp((vh - rr.top) / (vh * 0.75)), w = rr.width;
        for (const [c, left, cw] of kids) {
          const off = clamp((left + cw / 2 - w / 2) / w, -1.2, 1.2);
          const ti = ease(clamp(t * 1.7 - clamp(left / w) * 0.7));
          const s = c.style;
          s.setProperty("--rx", `${((1 - ti) * 40).toFixed(1)}deg`);
          s.setProperty("--ty", `${((1 - ti) * 90).toFixed(0)}px`);
          s.setProperty("--tz", `${(-(1 - ti) * 240).toFixed(0)}px`);
          s.setProperty("--ry", `${(-off * 14).toFixed(1)}deg`);
          s.opacity = (0.1 + 0.9 * ti).toFixed(2);
        }
      }
    };
  }

  /* Speed warp — set per rail (not on <html>, which would restyle the whole page) */
  let velocity = 0, lastWarpY = window.scrollY, skew = 0, warpTimer;
  function warpWrite(lenisOn) {
    const v = lenisOn ? velocity : window.scrollY - lastWarpY;
    lastWarpY = window.scrollY;
    const s = Math.round(clamp(v * 0.14, -5, 5) * 4) / 4;
    if (s !== skew) { skew = s; for (const R of rails) R.el.style.setProperty("--skew", `${s}deg`); }
    clearTimeout(warpTimer);
    warpTimer = setTimeout(() => { if (skew) { skew = 0; for (const R of rails) R.el.style.setProperty("--skew", "0deg"); } }, 140);
  }

  /* ---------- 5. Hand-held print tilt + glare (mouse only) ---------- */
  const TILT = ".rail > *, .grid > .card";
  let tiltEl = null;
  const resetTilt = (el) => {
    el.style.setProperty("--hrx", "0deg");
    el.style.setProperty("--hry", "0deg");
    el.classList.remove("is-tilt");
  };
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const el = e.target.closest(TILT);
    if (tiltEl && tiltEl !== el) resetTilt(tiltEl);
    tiltEl = el;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--hry", `${(px * 16).toFixed(1)}deg`);
    el.style.setProperty("--hrx", `${(-py * 16).toFixed(1)}deg`);
    el.style.setProperty("--gx", `${((px + 0.5) * 100).toFixed(0)}%`);
    el.style.setProperty("--gy", `${((py + 0.5) * 100).toFixed(0)}%`);
    el.classList.add("is-tilt");
  }, { passive: true });

  /* ---------- 6. Darkroom: the About portrait develops ---------- */
  const about = $(".about"), dev = $(".about__img");
  const devImg = dev && $("img", dev);
  let devLabel = null, devT = -1;
  if (dev) {
    devLabel = document.createElement("span");
    devLabel.className = "dev-label";
    devLabel.setAttribute("aria-hidden", "true");
    dev.appendChild(devLabel);
  }
  function darkRead() {
    if (!dev || !about) return null;
    const top = about.getBoundingClientRect().top;
    if (top > vh + 100 || top < -vh * 1.5) return null;
    const t = q2(ease(clamp((vh - top) / (vh * 0.9))));
    if (t === devT) return null;
    return () => {
      devT = t;
      const done = t >= 0.99;
      if (devImg) devImg.style.filter = done ? "" :
        `grayscale(${(1 - t).toFixed(2)}) sepia(${((1 - t) * 0.5).toFixed(2)}) brightness(${(1 + (1 - t) * 1.4).toFixed(2)}) contrast(${(0.35 + 0.65 * t).toFixed(2)})`;
      dev.style.transform = done ? "" : `perspective(1200px) rotateX(${((1 - t) * 28).toFixed(1)}deg) translateY(${((1 - t) * 60).toFixed(0)}px)`;
      devLabel.textContent = done ? "Developed" : `Developing ${Math.round(t * 100)}%`;
      devLabel.style.opacity = done ? "0" : "1";
    };
  }

  /* ---------- 7. Viewfinder HUD ---------- */
  const hud = document.createElement("div");
  hud.className = "hud";
  hud.setAttribute("aria-hidden", "true");
  hud.innerHTML = '<i class="hud__rec"></i><span class="hud__iso"></span><span class="hud__ss"></span><span class="hud__f"></span><span class="hud__fr"></span>';
  document.body.appendChild(hud);
  const H = { iso: $(".hud__iso", hud), ss: $(".hud__ss", hud), f: $(".hud__f", hud), fr: $(".hud__fr", hud) };
  const sections = [["work", "f/2.8"], ["film", "f/1.8"], ["about", "f/4"], ["contact", "f/8"]]
    .map(([id, f], i) => ({ el: document.getElementById(id), f, n: i + 1 }))
    .filter((s) => s.el);
  const setText = (el, v) => { if (el.textContent !== v) el.textContent = v; };
  const shutterSpeed = (v) => (v < 0.05 ? "1/60" : v < 0.4 ? "1/125" : v < 1 ? "1/250" : v < 2 ? "1/500" : v < 4 ? "1/1000" : "1/4000");
  let lastY = window.scrollY, lastT = performance.now(), speed = 0, settle, hudOn = false;

  function hudRead(now) {
    const dy = Math.abs(window.scrollY - lastY), dt = Math.max(1, now - lastT);
    lastY = window.scrollY; lastT = now;
    speed = speed * 0.6 + (dy / dt) * 0.4;
    if (!sections.length || window.innerWidth < 900) return hudOn ? () => { hudOn = false; hud.classList.remove("is-on"); } : null;
    const tops = sections.map((s) => s.el.getBoundingClientRect().top);
    return () => {
      const show = tops[0] < vh * 0.9;
      if (show !== hudOn) { hudOn = show; hud.classList.toggle("is-on", show); }
      if (!show) return;
      let cur = sections[0];
      tops.forEach((t, i) => { if (t < vh * 0.5) cur = sections[i]; });
      setText(H.iso, doc.dataset.theme === "light" ? "ISO 100" : "ISO 1600");
      setText(H.ss, shutterSpeed(speed));
      setText(H.f, cur.f);
      setText(H.fr, `FR ${String(cur.n).padStart(2, "0")}`);
      const rec = cur.el.id === "film";
      if (hud.classList.contains("is-rec") !== rec) hud.classList.toggle("is-rec", rec);
      clearTimeout(settle);
      settle = setTimeout(() => { speed = 0; setText(H.ss, shutterSpeed(0)); }, 180);
    };
  }

  /* ---------- 8. AF viewfinder cursor (mouse only, transforms only) ---------- */
  if (fine) {
    doc.classList.add("has-vf");
    const vf = document.createElement("div");
    vf.className = "vf";
    vf.setAttribute("aria-hidden", "true");
    vf.innerHTML = '<i class="tl"></i><i class="tr"></i><i class="bl"></i><i class="br"></i><span class="vf__label"></span>';
    const dot = document.createElement("div");
    dot.className = "vf-dot";
    dot.setAttribute("aria-hidden", "true");
    document.body.append(vf, dot);
    const [tl, tr, bl, br] = $$("i", vf), label = $(".vf__label", vf);
    const CS = 12; // corner size (px)
    const LOCK = "[data-album], [data-clip], a[href], button, label[for]";
    const cur = { x: -100, y: -100, w: 30, h: 30 };
    let mx = -100, my = -100, lockEl = null, on = false, moved = true, lastLabel = "";

    document.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      mx = e.clientX; my = e.clientY; moved = true;
      const field = e.target.closest("input, textarea, select");
      vf.classList.toggle("is-hidden", !!field);
      dot.classList.toggle("is-hidden", !!field);
      lockEl = field ? null : e.target.closest(LOCK);
      if (!on) { on = true; cur.x = mx - 15; cur.y = my - 15; vf.classList.add("is-on"); dot.classList.add("is-on"); }
    }, { passive: true });
    document.addEventListener("mouseleave", () => { on = false; vf.classList.remove("is-on"); dot.classList.remove("is-on"); });
    document.addEventListener("pointerdown", () => vf.classList.add("is-press"));
    document.addEventListener("pointerup", () => vf.classList.remove("is-press"));

    const tick = () => {
      requestAnimationFrame(tick);
      if (!on) return;
      // READ
      let tx, ty, tw, th, txt = "";
      const locked = !!(lockEl && lockEl.isConnected);
      if (locked) {
        const r = lockEl.getBoundingClientRect();
        const pad = lockEl.matches("[data-album], [data-clip]") ? 10 : 7;
        tx = r.left - pad; ty = r.top - pad; tw = r.width + pad * 2; th = r.height + pad * 2;
        txt = lockEl.matches("[data-album]") ? "AF ● View album" : lockEl.matches("[data-clip]") ? "AF ● Play film" : "";
      } else { tw = th = 30; tx = mx - 15; ty = my - 15; }
      const k = locked ? 0.22 : 0.35;
      const dx = tx - cur.x, dy = ty - cur.y, dw = tw - cur.w, dh = th - cur.h;
      const settled = Math.abs(dx) + Math.abs(dy) + Math.abs(dw) + Math.abs(dh) < 0.3;
      if (settled && !moved && !locked) return; // idle: nothing to write
      moved = false;
      cur.x += dx * k; cur.y += dy * k; cur.w += dw * k; cur.h += dh * k;
      // WRITE (transforms only — no layout)
      const x = cur.x, y = cur.y, x2 = cur.x + cur.w - CS, y2 = cur.y + cur.h - CS;
      tl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      tr.style.transform = `translate3d(${x2.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      bl.style.transform = `translate3d(${x.toFixed(1)}px, ${y2.toFixed(1)}px, 0)`;
      br.style.transform = `translate3d(${x2.toFixed(1)}px, ${y2.toFixed(1)}px, 0)`;
      label.style.transform = `translate3d(${x.toFixed(1)}px, ${(cur.y + cur.h + 10).toFixed(1)}px, 0)`;
      dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      if (vf.classList.contains("is-lock") !== locked) vf.classList.toggle("is-lock", locked);
      if (txt !== lastLabel) {
        lastLabel = txt; label.textContent = txt;
        vf.classList.remove("is-confirm"); void vf.offsetWidth; if (txt) vf.classList.add("is-confirm");
      }
    };
    requestAnimationFrame(tick);
  }

  /* ---------- 9. Shutter transition ---------- */
  const cv = document.createElement("canvas");
  cv.className = "shutter";
  cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  const sctx = cv.getContext("2d");
  function drawShutter(f) { // 0 = open, 1 = closed
    const w = window.innerWidth, h = window.innerHeight;
    sizeCanvas(cv, w, h, Math.min(2, window.devicePixelRatio || 1));
    if (f <= 0) { sctx.clearRect(0, 0, w, h); return; }
    const Rmax = Math.hypot(w, h) / 2 / 0.866 + 12, R = Rmax * (1 - f), cx = w / 2, cy = h / 2;
    const g = sctx.createRadialGradient(cx, cy, R, cx, cy, Rmax);
    g.addColorStop(0, "#151515");
    g.addColorStop(1, "#050505");
    drawAperture(sctx, w, h, cx, cy, R, f * 1.1, g, "rgba(244,242,238,.18)");
  }
  const tween = (from, to, ms, fn) => new Promise((res) => {
    const t0 = performance.now();
    const step = (t) => {
      const k = clamp((t - t0) / ms);
      drawShutter(from + (to - from) * fn(k));
      if (k < 1) requestAnimationFrame(step); else res();
    };
    requestAnimationFrame(step);
  });
  let shutterBusy = false;
  window.__shutter = async (open) => {
    if (shutterBusy) return;
    shutterBusy = true;
    cv.classList.add("is-on");
    try {
      await tween(0, 1, 240, (t) => t * t);
      open();
      await new Promise((r) => setTimeout(r, 110));
      await tween(1, 0, 460, (t) => 1 - Math.pow(1 - t, 3));
    } finally {
      drawShutter(0);
      cv.classList.remove("is-on");
      shutterBusy = false;
    }
  };

  /* ---------- Frame: read everything, then write everything ---------- */
  let lenis = null;
  function frame(now) {
    const writes = [irisRead(), flyRead(), headsRead(), printsRead(), darkRead(), hudRead(now)];
    warpWrite(!!lenis);
    for (const w of writes) if (w) w();
  }
  let ticking = false;
  const queue = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame((t) => { ticking = false; frame(t); });
  };

  /* ---------- 0. Smooth inertia scrolling ---------- */
  if (typeof window.Lenis === "function") {
    lenis = new window.Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.4,
    });
    window.__lenis = lenis;
    // Run effects synchronously in the same frame Lenis moves the page → no lag/jitter
    lenis.on("scroll", (e) => {
      velocity = e.velocity || 0;
      if (typeof window.__mainScroll === "function") window.__mainScroll();
      frame(performance.now());
    });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    let stopped = false;
    new MutationObserver(() => {
      const locked = doc.classList.contains("is-locked");
      if (locked && !stopped) { stopped = true; lenis.stop(); }
      else if (!locked && stopped) { stopped = false; lenis.start(); }
    }).observe(doc, { attributes: true, attributeFilter: ["class"] });
  } else {
    window.addEventListener("scroll", queue, { passive: true });
  }
  window.addEventListener("resize", () => { vh = window.innerHeight; rails.forEach((R) => (R.key = "")); flyLastP = -1; queue(); });
  window.addEventListener("load", queue);
  rails.forEach((R) => R.el.addEventListener("scroll", queue, { passive: true }));
  queue();
})();
