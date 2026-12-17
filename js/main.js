/* ==========================================================================
   STUDIO SKYE — site behaviour
   Edit the CONFIG block below to update your Instagram link or form email.
   ========================================================================== */
const CONFIG = {
  // Paste your full Instagram profile URL between the quotes, e.g. "https://www.instagram.com/studioskye"
  // While this is empty, the site shows a clearly marked placeholder instead of a broken link.
  instagram: "https://www.instagram.com/studioskyecreative/",
  // Where enquiry form submissions are delivered (via FormSubmit — see README.md to activate).
  formEmail: "NeiveSkye@outlook.com",
};

(() => {
  const html = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

  /* ---------- Footer year ---------- */
  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ---------- Instagram links ---------- */
  $$("[data-instagram]").forEach((el) => {
    if (!CONFIG.instagram) return; // keep the visible placeholder
    const a = document.createElement("a");
    a.href = CONFIG.instagram;
    a.target = "_blank";
    a.rel = "noopener";
    a.className = el.dataset.class || "";
    a.textContent = el.dataset.label || "Instagram";
    a.setAttribute("aria-label", "Studio Skye on Instagram (opens in a new tab)");
    el.replaceWith(a);
  });

  /* ---------- Intro + page entrance ---------- */
  const veil = $(".veil");
  const heroIn = () => html.classList.add("hero-in");

  function revealPage() {
    if (html.classList.contains("is-entering")) {
      requestAnimationFrame(() => {
        html.classList.remove("is-entering");
        html.classList.add("veil-out");
        setTimeout(heroIn, 250);
      });
    } else {
      heroIn();
    }
    try { sessionStorage.removeItem("ss-nav"); } catch (e) {}
  }

  if (html.classList.contains("intro-on")) {
    const intro = $(".intro");
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      html.classList.add("intro-done");
      try { sessionStorage.setItem("ss-intro", "1"); } catch (e) {}
      setTimeout(heroIn, 350);
      setTimeout(() => intro && intro.setAttribute("hidden", ""), 1000);
      document.removeEventListener("keydown", onKey);
    };
    const onKey = (e) => { if (e.key === "Escape" || e.key === "Enter" || e.key === " ") finish(); };
    document.addEventListener("keydown", onKey);
    const skip = $(".intro__skip");
    if (skip) skip.addEventListener("click", finish);
    setTimeout(finish, 2900);
  } else {
    revealPage();
  }

  /* ---------- Page transitions ---------- */
  const isInternal = (a) => {
    if (!a || a.target === "_blank" || a.hasAttribute("download")) return false;
    const href = a.getAttribute("href");
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return false;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return false;
    if (url.pathname === location.pathname && url.hash) return false;
    return true;
  };

  if (!reduceMotion && veil) {
    document.addEventListener("click", (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest("a");
      if (!isInternal(a)) return;
      e.preventDefault();
      // reset veil below the viewport without animating, then slide it up
      veil.style.transition = "none";
      html.classList.remove("veil-out");
      veil.style.transform = "translateY(100%)";
      void veil.offsetHeight;
      veil.style.transition = "";
      veil.style.transform = "";
      html.classList.add("is-leaving");
      try { sessionStorage.setItem("ss-nav", "1"); } catch (err) {}
      setTimeout(() => { window.location.href = a.href; }, 650);
    });
  }
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) {
      html.classList.remove("is-leaving", "is-entering");
      html.classList.add("veil-out", "hero-in");
    }
  });

  /* ---------- Header: scrolled state + hide on scroll down ---------- */
  const header = $(".site-header");
  let lastY = window.scrollY;
  let ticking = false;
  function onScroll() {
    const y = window.scrollY;
    if (header) {
      header.classList.toggle("is-scrolled", y > 24);
      const hide = y > 400 && y > lastY && !html.classList.contains("menu-open");
      header.classList.toggle("is-hidden", hide);
      html.classList.toggle("header-hidden", hide);
    }
    lastY = y;
    parallax();
    ticking = false;
  }
  window.addEventListener("scroll", () => { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });

  /* ---------- Mobile menu ---------- */
  const toggle = $(".menu-toggle");
  const menu = $("#mobile-menu");
  if (toggle && menu) {
    const label = $(".menu-toggle__label", toggle);
    const setOpen = (open) => {
      html.classList.toggle("menu-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      menu.setAttribute("aria-hidden", String(!open));
      if (label) label.textContent = open ? "Close" : "Menu";
      $$("a, button", menu).forEach((el) => (el.tabIndex = open ? 0 : -1));
      if (open) setTimeout(() => { const f = $("a", menu); f && f.focus(); }, 300);
      else toggle.focus({ preventScroll: true });
    };
    $$("a, button", menu).forEach((el) => (el.tabIndex = -1));
    toggle.addEventListener("click", () => setOpen(!html.classList.contains("menu-open")));
    document.addEventListener("keydown", (e) => {
      if (!html.classList.contains("menu-open")) return;
      if (e.key === "Escape") setOpen(false);
      if (e.key === "Tab") {
        const items = [toggle, ...$$("a, button", menu)];
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    window.addEventListener("resize", () => { if (window.innerWidth > 960 && html.classList.contains("menu-open")) setOpen(false); });
  }

  /* ---------- Reveal on scroll ---------- */
  const revealEls = $$("[data-reveal], .split");
  if ("IntersectionObserver" in window && !reduceMotion) {
    // Clipped images have no visible area, so watch their container instead.
    const targets = new Map();
    revealEls.forEach((el) => {
      const t = el.classList.contains("media") ? el.parentElement : el;
      if (!targets.has(t)) targets.set(t, []);
      targets.get(t).push(el);
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          (targets.get(en.target) || []).forEach((el) => el.classList.add("is-in"));
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    targets.forEach((_, t) => io.observe(t));
  } else {
    revealEls.forEach((el) => el.classList.add("is-in"));
  }

  /* ---------- Subtle parallax (desktop only) ---------- */
  const pEls = $$("[data-parallax]");
  const canParallax = !reduceMotion && window.matchMedia("(min-width: 961px)").matches;
  function parallax() {
    if (!canParallax) return;
    const vh = window.innerHeight;
    pEls.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      const speed = parseFloat(el.dataset.parallax) || 0.08;
      const offset = (r.top + r.height / 2 - vh / 2) * -speed;
      el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    });
  }
  onScroll();

  /* ---------- Videos: play only while visible, never with reduced motion ---------- */
  $$("video[data-autoplay]").forEach((v) => {
    v.muted = true;
    if (reduceMotion) { v.removeAttribute("autoplay"); v.controls = true; return; }
    if (!("IntersectionObserver" in window)) { v.play().catch(() => {}); return; }
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting) v.play().catch(() => {});
      else v.pause();
    }, { threshold: 0.2 }).observe(v);
  });

  /* ---------- Services: sub-navigation highlight ---------- */
  const subLinks = $$(".service-nav a");
  if (subLinks.length && "IntersectionObserver" in window) {
    const map = new Map(subLinks.map((a) => [a.getAttribute("href").slice(1), a]));
    const so = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          subLinks.forEach((a) => a.classList.remove("is-active"));
          const a = map.get(en.target.id);
          if (a) a.classList.add("is-active");
        }
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    map.forEach((_, id) => { const s = document.getElementById(id); if (s) so.observe(s); });
  }

  /* ---------- Expandable campaign board ---------- */
  $$("[data-board-toggle]").forEach((btn) => {
    const board = document.getElementById(btn.getAttribute("aria-controls"));
    if (!board) return;
    btn.addEventListener("click", () => {
      const open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(open));
      board.classList.toggle("is-open", open);
      board.setAttribute("aria-hidden", String(!open));
      const t = $(".label", btn);
      if (t) t.textContent = open ? "Hide the full campaign board" : "View the full campaign board";
      if (open) { const img = $("img", board); if (img && img.dataset.src) { img.src = img.dataset.src; img.removeAttribute("data-src"); } }
    });
  });

  /* ---------- Enquiry form (FormSubmit AJAX — real delivery to CONFIG.formEmail) ---------- */
  const form = $("#enquiry-form");
  if (form) {
    const status = $(".form-status", form);
    const success = $("#form-success");
    const submit = $("button[type=submit]", form);

    // No-JS fallback destination (FormSubmit redirects here after a standard post)
    const next = $("[data-next]", form);
    if (next) next.value = new URL("thank-you.html", location.href).href;

    // Pre-select a service if arriving from a "Enquire" button (contact.html?service=...)
    const params = new URLSearchParams(location.search);
    const pre = params.get("service");
    if (pre) {
      const sel = form.elements["service"];
      const opt = Array.from(sel.options).find((o) => o.value === pre || o.dataset.key === pre);
      if (opt) sel.value = opt.value;
    }

    const validators = {
      name: (v) => v.trim().length > 1 || "Please tell me your name.",
      email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || "Please enter a valid email address.",
      service: (v) => v !== "" || "Please choose the type of service you need.",
      message: (v) => v.trim().length > 9 || "Please share a little about your project (a sentence or two is perfect).",
    };
    const check = (name) => {
      const el = form.elements[name];
      const field = el.closest(".field");
      const res = validators[name](el.value);
      const err = $(".error", field);
      if (res === true) { field.classList.remove("has-error"); el.removeAttribute("aria-invalid"); return true; }
      field.classList.add("has-error"); el.setAttribute("aria-invalid", "true"); if (err) err.textContent = res; return false;
    };
    Object.keys(validators).forEach((n) => {
      const el = form.elements[n];
      el.addEventListener("blur", () => { if (el.value) check(n); });
      el.addEventListener("input", () => { if (el.closest(".field").classList.contains("has-error")) check(n); });
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      status.className = "form-status"; status.textContent = "";
      const ok = Object.keys(validators).map(check).every(Boolean);
      if (!ok) { const firstBad = $(".has-error input, .has-error select, .has-error textarea", form); firstBad && firstBad.focus(); return; }
      if (form.elements["_honey"].value) return; // spam bot

      const data = Object.fromEntries(new FormData(form).entries());
      data._subject = `New Studio Skye enquiry — ${data.name}${data.business ? " (" + data.business + ")" : ""}`;
      data._replyto = data.email;
      data._template = "table";
      data._captcha = "false";

      submit.disabled = true;
      const btnLabel = $(".label", submit); const original = btnLabel.textContent; btnLabel.textContent = "Sending…";
      const controller = "AbortController" in window ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 25000) : null; // never leave the button stuck
      try {
        const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(CONFIG.formEmail)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(data),
          signal: controller ? controller.signal : undefined,
        });
        clearTimeout(timer);
        const json = await res.json().catch(() => ({}));
        if (res.ok && (json.success === true || json.success === "true")) {
          form.hidden = true;
          success.classList.add("is-visible");
          success.setAttribute("tabindex", "-1");
          success.focus();
          success.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
        } else {
          throw new Error(json.message || `Request failed (${res.status})`);
        }
      } catch (err) {
        console.warn("Enquiry form:", err);
        const body = encodeURIComponent(
          `Name: ${data.name}\nBusiness: ${data.business || "-"}\nEmail: ${data.email}\nService: ${data.service}\nBudget: ${data.budget || "-"}\nTimeframe: ${data.timeframe || "-"}\nFound via: ${data.source || "-"}\n\n${data.message}`
        );
        status.className = "form-status is-error";
        status.innerHTML = `Sorry — your message couldn’t be sent just now. Please try again, or <a class="text-link" href="mailto:${CONFIG.formEmail}?subject=${encodeURIComponent("Studio Skye enquiry")}&body=${body}">email your enquiry directly</a>.`;
        status.setAttribute("tabindex", "-1"); status.focus();
      } finally {
        submit.disabled = false; btnLabel.textContent = original;
      }
    });
  }
})();
