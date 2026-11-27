/* =====================================================================
   Portfolio — rendering & interactions
   All content comes from js/content.js (window.SITE).
   ===================================================================== */
(() => {
  "use strict";

  const S = window.SITE;
  if (!S) return;

  /* ---------- Helpers ---------- */
  const doc = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const pad = (n) => String(n).padStart(2, "0");
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const P = (p) => (typeof p === "string" ? { src: p } : p || {});
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  };
  const categories = S.categories || [];
  const film = S.film || [];
  const framesIn = (c) => c.albums.reduce((n, a) => n + (a.photos || []).length, 0);

  const img = (src, alt = "", eager = false) =>
    `<img src="${esc(src)}" alt="${esc(alt)}" class="lazy" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" draggable="false">`;

  const watchImages = (root = document) =>
    $$("img.lazy:not(.loaded)", root).forEach((i) => {
      const done = () => i.classList.add("loaded");
      if (i.complete && i.naturalWidth) done();
      else {
        i.addEventListener("load", done, { once: true });
        i.addEventListener("error", done, { once: true });
      }
    });

  /* ---------- Static text & links ---------- */
  $$("[data-s]").forEach((el) => { if (S[el.dataset.s]) el.textContent = S[el.dataset.s]; });
  $$("[data-link]").forEach((el) => {
    const k = el.dataset.link;
    if (k === "email" && S.email) {
      el.href = `mailto:${S.email}`;
      if (!el.textContent.trim()) el.textContent = S.email;
    } else if (k === "instagram" && S.instagram) {
      Object.assign(el, { href: S.instagram, target: "_blank", rel: "noopener" });
    } else if (k === "whatsapp" && S.whatsapp) {
      Object.assign(el, { href: `https://wa.me/${String(S.whatsapp).replace(/\D/g, "")}`, target: "_blank", rel: "noopener" });
    } else el.remove();
  });
  $$(".js-year").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ---------- Hero ---------- */
  const H = S.hero || {};
  const heroMedia = $("#heroMedia");
  heroMedia.style.setProperty("--hero-pos", H.focus || "50% 30%");
  if (H.titleAlign === "right" || H.titleAlign === "left") $(".hero").classList.add(`hero--title-${H.titleAlign}`);
  if (H.video) {
    heroMedia.innerHTML = `<video autoplay muted loop playsinline preload="auto"${H.image ? ` poster="${esc(H.image)}"` : ""}><source src="${esc(H.video)}" type="video/mp4"></video>`;
  } else if (H.image) {
    heroMedia.innerHTML = `<picture>${H.imageMobile ? `<source media="(max-width: 760px) and (orientation: portrait)" srcset="${esc(H.imageMobile)}">` : ""}<img src="${esc(H.image)}" alt="${esc(H.alt || S.name)}" fetchpriority="high" decoding="async"></picture>`;
  }
  const heroVideo = $("video", heroMedia);
  if (heroVideo) heroVideo.muted = true;

  const title = $(".hero__title");
  if (title && S.name && !reduceMotion) {
    let i = 0;
    const letters = S.name
      .split(" ")
      .map((w) => `<span class="w">${[...w].map((c) => `<span class="c" style="--i:${i++}">${esc(c)}</span>`).join("")}</span>`)
      .join(" ");
    title.innerHTML = `<span class="sr-only">${esc(S.name)}</span><span aria-hidden="true">${letters}</span>`;
  }

  /* ---------- Hero scene: photographer walks up to the model and takes her photo ---------- */
  const scene = $(".scene");
  if (scene && !reduceMotion) {
    const ph = $(".ph", scene), model = $(".model", scene), heroFlash = $(".hero__flash");
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const click = async () => {
      ph.classList.add("is-flash");
      heroFlash.classList.remove("is-on");
      void heroFlash.offsetWidth; // restart the CSS animation
      heroFlash.classList.add("is-on");
      await wait(170);
      ph.classList.remove("is-flash");
    };
    (async () => {
      await wait(1600); // let the hero intro play first
      for (;;) {
        // reset to the start of the line, invisible
        ph.style.transition = "none";
        ph.style.transform = "translateX(0)";
        ph.className = "fig ph";
        model.classList.remove("is-posing");
        void ph.offsetWidth;

        // walk to the model (stops a few steps in front of her)
        const dist = Math.max(0, model.offsetLeft - ph.offsetLeft - 46);
        const dur = Math.min(11000, Math.max(3500, dist / 0.16)); // ~160px per second
        ph.classList.add("is-in", "is-walking");
        ph.style.transition = `transform ${dur}ms linear, opacity .6s ease`;
        ph.style.transform = `translateX(${dist}px)`;
        await wait(dur);

        // stop, model poses, raise the camera, click click
        ph.classList.remove("is-walking");
        await wait(300);
        model.classList.add("is-posing");
        ph.classList.add("is-aiming");
        await wait(900);
        await click();
        await wait(600);
        await click();
        ph.classList.add("is-snap"); // polaroid pops out
        await wait(1700);

        // lower the camera, fade out, start again
        ph.classList.remove("is-aiming", "is-snap");
        await wait(800);
        ph.classList.remove("is-in");
        model.classList.remove("is-posing");
        await wait(1500);
      }
    })();
  }

  /* ---------- Theme (aperture) ---------- */
  const metaTheme = $('meta[name="theme-color"]');
  const setTheme = (t, save) => {
    doc.dataset.theme = t;
    if (save) store.set("theme", t);
    $$(".js-theme").forEach((b) => {
      b.setAttribute("aria-pressed", String(t === "light"));
      const tx = $(".ctrl__txt", b);
      if (tx) tx.textContent = t === "dark" ? "F/22 · Dark" : "F/2.8 · Light";
    });
    if (metaTheme) metaTheme.content = t === "dark" ? "#0b0b0b" : "#f2efe9";
  };
  setTheme(doc.dataset.theme === "light" ? "light" : "dark");
  $$(".js-theme").forEach((b) =>
    b.addEventListener("click", () => setTheme(doc.dataset.theme === "dark" ? "light" : "dark", true))
  );

  /* ---------- Sound ---------- */
  const ambient = S.ambientAudio ? Object.assign(new Audio(S.ambientAudio), { loop: true, preload: "none", volume: 0 }) : null;
  let soundOn = false;
  const fadeTo = (a, to, ms = 800) => {
    const from = a.volume, t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / ms);
      a.volume = from + (to - from) * k;
      if (k < 1) requestAnimationFrame(step);
      else if (to === 0) a.pause();
    };
    requestAnimationFrame(step);
  };
  const setSound = (on) => {
    soundOn = on;
    if (heroVideo) heroVideo.muted = !on;
    if (ambient) {
      if (on) ambient.play().then(() => fadeTo(ambient, S.ambientVolume ?? 0.4)).catch(() => {});
      else fadeTo(ambient, 0, 500);
    }
    $$(".js-sound").forEach((b) => {
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", String(on));
      $(".ctrl__txt", b).textContent = on ? "Sound on" : "Sound off";
    });
  };
  if (ambient || heroVideo) {
    $$(".js-sound").forEach((b) => b.addEventListener("click", () => setSound(!soundOn)));
    setSound(false);
  } else {
    $$(".js-sound").forEach((b) => b.remove());
  }

  /* ---------- 01 Work ---------- */
  const total = categories.reduce((n, c) => n + framesIn(c), 0);
  $("#frameCount").textContent = plural(total, "frame");

  const card = (ci, ai, eager = false) => {
    const a = categories[ci].albums[ai];
    const n = (a.photos || []).length;
    const cover = a.cover || P(a.photos[0]).src;
    return `<button type="button" class="card" data-album="${ci}:${ai}" aria-label="${esc(`${a.title} — ${plural(n, "photo")}`)}">
      ${img(cover, "", eager)}
      <span class="card__label">${esc(a.title)}</span><span class="card__count">${pad(n)}</span>
    </button>`;
  };

  $("#categories").innerHTML = categories
    .map(
      (c, ci) => `
    <div class="cat reveal">
      <div class="cat__head wrap">
        <h3 class="cat__title">${esc(c.title)}</h3>
        <div class="cat__tools">
          <button type="button" class="label link-arrow" data-sheet="${ci}">${plural(c.albums.length, "album")} <span aria-hidden="true">→</span></button>
          <button type="button" class="rail-btn" data-rail-dir="-1" aria-label="Scroll ${esc(c.title)} back">←</button>
          <button type="button" class="rail-btn" data-rail-dir="1" aria-label="Scroll ${esc(c.title)} forward">→</button>
        </div>
      </div>
      <div class="rail">${c.albums.map((_, ai) => card(ci, ai, ci === 0 && ai < 2)).join("")}</div>
    </div>`
    )
    .join("");

  /* ---------- 02 Film ---------- */
  $("#clipCount").textContent = plural(film.length, "clip");
  $("#filmRail").innerHTML = film
    .map(
      (f, i) => `
    <article class="clip">
      <button type="button" class="clip__media" data-clip="${i}" aria-label="Play ${esc(f.title)}">
        ${img(f.poster, "")}
        ${f.preview ? `<video muted loop playsinline preload="none" src="${esc(f.preview)}"></video>` : ""}
        <span class="badge" aria-hidden="true">Play</span>
      </button>
      <div class="clip__info"><h3>${esc(f.title)}</h3><p class="label">${esc(f.meta)}</p></div>
    </article>`
    )
    .join("");
  if (!film.length) $("#film").remove();

  $$(".clip__media").forEach((m) => {
    const v = $("video", m);
    if (!v) return;
    m.addEventListener("mouseenter", () => v.play().then(() => m.classList.add("is-playing")).catch(() => {}));
    m.addEventListener("mouseleave", () => { v.pause(); m.classList.remove("is-playing"); });
  });

  /* ---------- 03 About ---------- */
  const A = S.about || {};
  $("#aboutBody").innerHTML = `
    ${A.image ? `<figure class="about__img reveal">${img(A.image, A.imageAlt || `Portrait of ${S.name}`)}</figure>` : ""}
    <div class="about__text reveal">
      ${A.lead ? `<p class="about__lead">${esc(A.lead)}</p>` : ""}
      <div class="about__body">${(A.paragraphs || []).map((p) => `<p>${esc(p)}</p>`).join("")}</div>
      ${A.stats?.length ? `<dl class="stats">${A.stats.map((s) => `<div class="stat"><dt class="label">${esc(s.label)}</dt><dd>${esc(s.value)}</dd></div>`).join("")}</dl>` : ""}
      ${A.clients?.length ? `<div class="clients"><p class="label">Selected clients &amp; collaborations</p><ul>${A.clients.map((c) => `<li>${esc(c)}</li>`).join("")}</ul></div>` : ""}
    </div>`;

  /* ---------- 04 Services & form options ---------- */
  const services = S.services || [];
  $("#services").innerHTML = services
    .map((s, i) => `<li class="reveal"><span class="label">${pad(i + 1)}</span><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`)
    .join("");
  const types = S.enquiryTypes?.length ? S.enquiryTypes : services.map((s) => s.title);
  $("#f-type").innerHTML =
    `<option value="" disabled selected>Select one</option>` + types.map((t) => `<option>${esc(t)}</option>`).join("");

  watchImages();

  /* =====================================================================
     Overlays: menu, category sheet, album viewer, film player
     ===================================================================== */
  const menuEl = $("#menu"), sheetEl = $("#sheet"), viewerEl = $("#viewer"), playerEl = $("#player");
  const menuBtn = $("#menuOpen");
  const stack = [];
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([tabindex="-1"]), select, textarea, iframe, video[controls]';

  function openOverlay(el, trigger) {
    if (stack.some((s) => s.el === el)) return;
    stack.push({ el, trigger: trigger || document.activeElement });
    el.inert = false;
    el.removeAttribute("aria-hidden");
    el.classList.add("is-open");
    doc.classList.add("is-locked");
    requestAnimationFrame(() => $("[data-close]", el)?.focus({ preventScroll: true }));
  }

  function closeOverlay(el) {
    const idx = el ? stack.findIndex((s) => s.el === el) : stack.length - 1;
    if (idx < 0) return;
    const [{ el: o, trigger }] = stack.splice(idx, 1);
    o.classList.remove("is-open");
    o.inert = true;
    o.setAttribute("aria-hidden", "true");
    o.dispatchEvent(new CustomEvent("overlay:close"));
    if (!stack.length) doc.classList.remove("is-locked");
    trigger?.focus?.({ preventScroll: true });
  }

  $$(".overlay").forEach((o) => {
    o.inert = true;
    o.setAttribute("aria-hidden", "true");
    $$("[data-close]", o).forEach((b) => b.addEventListener("click", () => closeOverlay(o)));
  });

  /* Menu */
  menuBtn.addEventListener("click", () => {
    openOverlay(menuEl, menuBtn);
    menuBtn.setAttribute("aria-expanded", "true");
  });
  menuEl.addEventListener("overlay:close", () => menuBtn.setAttribute("aria-expanded", "false"));

  /* Category sheet */
  function openSheet(ci, trigger) {
    const c = categories[ci];
    $("#sheetLabel").textContent = `${plural(c.albums.length, "album")} · ${plural(framesIn(c), "frame")}`;
    $("#sheetTitle").textContent = c.title;
    const grid = $("#sheetGrid");
    grid.innerHTML = c.albums.map((_, ai) => card(ci, ai)).join("");
    watchImages(grid);
    sheetEl.scrollTop = 0;
    openOverlay(sheetEl, trigger);
  }

  /* Album viewer */
  const vImg = $("#vImg"), vThumbs = $("#vThumbs");
  const vState = { photos: [], i: 0, token: 0, title: "" };

  function openAlbum(ci, ai, trigger) {
    const c = categories[ci], a = c.albums[ai];
    if (!a?.photos?.length) return;
    vState.photos = a.photos;
    vState.title = a.title;
    $("#vCat").textContent = [c.title, a.meta].filter(Boolean).join(" · ");
    $("#vTitle").textContent = a.title;
    vThumbs.innerHTML = a.photos
      .map((p, i) => `<button type="button" class="thumb" data-i="${i}" aria-label="Photo ${i + 1}">${img(P(p).thumb || P(p).src, "")}</button>`)
      .join("");
    watchImages(vThumbs);
    vImg.removeAttribute("src");
    openOverlay(viewerEl, trigger);
    showPhoto(0, true);
  }

  function showPhoto(i, instant = false) {
    const n = vState.photos.length;
    if (!n) return;
    i = ((i % n) + n) % n;
    vState.i = i;
    const p = P(vState.photos[i]);
    const tok = ++vState.token;
    $("#vCount").textContent = `${pad(i + 1)} / ${pad(n)}`;

    $$(".thumb", vThumbs).forEach((t, k) => {
      const active = k === i;
      t.classList.toggle("is-active", active);
      if (active) {
        t.setAttribute("aria-current", "true");
        vThumbs.scrollTo({
          left: t.offsetLeft - vThumbs.clientWidth / 2 + t.offsetWidth / 2,
          behavior: instant || reduceMotion ? "auto" : "smooth",
        });
      } else t.removeAttribute("aria-current");
    });

    vImg.classList.add("is-out");
    const pre = new Image();
    pre.decoding = "async";
    pre.onload = pre.onerror = () => {
      if (tok !== vState.token) return;
      setTimeout(() => {
        if (tok !== vState.token) return;
        vImg.src = p.src;
        vImg.alt = p.alt || `${vState.title} — photo ${i + 1} of ${n}`;
        requestAnimationFrame(() => vImg.classList.remove("is-out"));
      }, instant ? 0 : 140);
    };
    pre.src = p.src;
    // Preload neighbours for instant navigation
    [i + 1, i - 1].forEach((k) => { new Image().src = P(vState.photos[(k + n) % n]).src; });
  }

  $(".vnav.prev").addEventListener("click", () => showPhoto(vState.i - 1));
  $(".vnav.next").addEventListener("click", () => showPhoto(vState.i + 1));
  vThumbs.addEventListener("click", (e) => {
    const t = e.target.closest(".thumb");
    if (t) showPhoto(+t.dataset.i);
  });
  const stage = $("#vStage");
  let touch = null;
  stage.addEventListener("touchstart", (e) => { touch = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
  stage.addEventListener("touchend", (e) => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.x;
    const dy = e.changedTouches[0].clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) showPhoto(vState.i + (dx < 0 ? 1 : -1));
    else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) closeOverlay(viewerEl); // swipe down to close
  });
  viewerEl.addEventListener("overlay:close", () => { vState.token++; });

  /* Film player */
  const pFrame = $("#pFrame");
  function openClip(i, trigger) {
    const f = film[i];
    $("#pTitle").textContent = f.title;
    $("#pMeta").textContent = f.meta || "";
    const [w, h] = String(f.aspect || "16:9").split(":").map(Number);
    let html;
    const allow = 'allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen';
    if (f.youtube) {
      html = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(f.youtube)}?autoplay=1&rel=0&modestbranding=1&playsinline=1" title="${esc(f.title)}" ${allow}></iframe>`;
    } else if (f.vimeo) {
      html = `<iframe src="https://player.vimeo.com/video/${encodeURIComponent(f.vimeo)}?autoplay=1&dnt=1&title=0&byline=0&portrait=0" title="${esc(f.title)}" ${allow}></iframe>`;
    } else if (f.src) {
      html = `<video src="${esc(f.src)}"${f.poster ? ` poster="${esc(f.poster)}"` : ""} controls autoplay playsinline></video>`;
    } else {
      html = `<div class="player__empty"><p class="label">Coming soon</p><p>This film will be online shortly.</p></div>`;
    }
    pFrame.innerHTML = html;
    const m = pFrame.firstElementChild;
    if (!m.classList.contains("player__empty")) {
      m.style.aspectRatio = `${w} / ${h}`;
      m.style.width = `min(100%, calc((100svh - 170px) * ${w / h}))`;
    }
    if (heroVideo) heroVideo.pause();
    openOverlay(playerEl, trigger);
  }
  playerEl.addEventListener("overlay:close", () => {
    setTimeout(() => { if (!playerEl.classList.contains("is-open")) pFrame.innerHTML = ""; }, 460);
    heroVideo?.play().catch(() => {});
  });

  /* ---------- Global click delegation ---------- */
  // fx.js may provide a shutter transition; otherwise open immediately
  const withShutter = (fn) => (typeof window.__shutter === "function" ? window.__shutter(fn) : fn());

  document.addEventListener("click", (e) => {
    const t = e.target;
    const al = t.closest("[data-album]");
    if (al) { const [ci, ai] = al.dataset.album.split(":").map(Number); withShutter(() => openAlbum(ci, ai, al)); return; }
    const sh = t.closest("[data-sheet]");
    if (sh) { openSheet(+sh.dataset.sheet, sh); return; }
    const cl = t.closest("[data-clip]");
    if (cl) { withShutter(() => openClip(+cl.dataset.clip, cl)); return; }
    const rb = t.closest("[data-rail-dir]");
    if (rb) {
      const rail = $(".rail", rb.closest(".cat, .section"));
      rail?.scrollBy({ left: rail.clientWidth * 0.8 * +rb.dataset.railDir, behavior: reduceMotion ? "auto" : "smooth" });
      return;
    }
    // In-page anchors: close overlays first, then scroll smoothly
    const a = t.closest('a[href^="#"]');
    if (a && !a.classList.contains("skip")) {
      const id = a.getAttribute("href");
      const target = id === "#top" ? null : id.length > 1 && document.getElementById(id.slice(1));
      if (id !== "#top" && !target) return;
      e.preventDefault();
      const go = () => {
        const y = target ? target.getBoundingClientRect().top + window.scrollY : 0;
        if (window.__lenis) window.__lenis.scrollTo(y, { duration: 1.6 });
        else window.scrollTo({ top: y, behavior: reduceMotion ? "auto" : "smooth" });
        history.replaceState(null, "", id === "#top" ? location.pathname + location.search : id);
      };
      if (stack.length) { while (stack.length) closeOverlay(); setTimeout(go, 80); } else go();
    }
  });

  /* ---------- Keyboard: Esc, arrows, focus trap ---------- */
  document.addEventListener("keydown", (e) => {
    const top = stack[stack.length - 1];
    if (!top) return;
    if (e.key === "Escape") { e.preventDefault(); closeOverlay(); return; }
    if (top.el === viewerEl && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
      e.preventDefault();
      showPhoto(vState.i + (e.key === "ArrowRight" ? 1 : -1));
      return;
    }
    if (e.key === "Tab") {
      const f = $$(FOCUSABLE, top.el).filter((x) => x.getClientRects().length);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- Drag-to-scroll rails (mouse only; touch scrolls natively) ---------- */
  $$(".rail").forEach((rail) => {
    let down = false, moved = false, startX = 0, startL = 0;
    rail.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      down = true; moved = false; startX = e.clientX; startL = rail.scrollLeft;
    });
    window.addEventListener("pointermove", (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 6) { moved = true; rail.classList.add("is-drag"); }
      if (moved) rail.scrollLeft = startL - dx;
    });
    window.addEventListener("pointerup", () => {
      if (!down) return;
      down = false;
      if (moved) {
        // let snap settle from current position
        const keep = rail.scrollLeft;
        rail.classList.remove("is-drag");
        rail.scrollLeft = keep;
      }
    });
    rail.addEventListener("click", (e) => {
      if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
    }, true);
  });

  /* ---------- Scroll: compact bar, hero parallax, reveal-on-scroll ----------
     Reveal uses a plain position check (fail-open: anything above the fold
     or already scrolled past is always shown). */
  const bar = $("#bar"), hero = $(".hero");
  let pending = $$(".reveal");
  const revealCheck = () => {
    if (!pending.length) return;
    const limit = window.innerHeight * 0.94;
    pending = pending.filter((el) => {
      if (el.getBoundingClientRect().top < limit) { el.classList.add("in"); return false; }
      return true;
    });
  };
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = window.scrollY, hh = hero.offsetHeight;
    const show = y > hh - 90;
    bar.classList.toggle("is-visible", show);
    bar.inert = !show;
    if (!reduceMotion && y < hh) heroMedia.style.transform = `translate3d(0, ${y * 0.22}px, 0)`;
    revealCheck();
  };
  const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
  window.__mainScroll = onScroll; // fx.js calls this in the same frame as smooth scrolling
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  window.addEventListener("load", queue);
  onScroll();

  /* ---------- Footer: local time + fitted wordmark ---------- */
  try {
    const fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: S.timezone || undefined });
    const tick = () => $$(".js-clock").forEach((el) => (el.textContent = `${fmt.format(new Date())} ${S.tzLabel || ""}`.trim()));
    tick();
    setInterval(tick, 20000);
  } catch { /* invalid timezone: leave placeholder */ }

  const wm = $(".wordmark");
  const fitWordmark = () => {
    if (!wm) return;
    const span = wm.firstElementChild;
    wm.style.fontSize = "100px";
    const w = span.getBoundingClientRect().width;
    if (w) wm.style.fontSize = `${Math.min(320, (100 * wm.clientWidth) / w) * 0.99}px`;
  };
  fitWordmark();
  let rz;
  window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(fitWordmark, 120); });
  document.fonts?.ready.then(fitWordmark);

  /* ---------- Enquiry form ---------- */
  const form = $("#enquiry"), status = $("#formStatus");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    if (data.get("company_website")) return; // bot honeypot
    const btn = $("button[type=submit]", form);

    if (S.formEndpoint) {
      btn.disabled = true;
      status.textContent = "Sending…";
      try {
        const res = await fetch(S.formEndpoint, { method: "POST", body: data, headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error(String(res.status));
        form.reset();
        status.textContent = "Thank you — your enquiry is in. I'll reply within 48 hours.";
      } catch {
        status.textContent = `Something went wrong. Please email me directly at ${S.email}.`;
      } finally {
        btn.disabled = false;
      }
    } else {
      const lines = [
        `Name: ${data.get("name")}`,
        `Email: ${data.get("email")}`,
        data.get("phone") ? `Phone: ${data.get("phone")}` : null,
        data.get("date") ? `Date: ${data.get("date")}` : null,
        `Type: ${data.get("type")}`,
        "",
        data.get("message"),
      ].filter((l) => l !== null);
      const subject = `Enquiry — ${data.get("type")} — ${data.get("name")}`;
      window.location.href = `mailto:${S.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
      status.textContent = "Opening your email app…";
    }
  });
})();
