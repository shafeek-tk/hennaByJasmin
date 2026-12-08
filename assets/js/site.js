// Mobile menu
const toggle = document.getElementById("menu-toggle");
const nav = document.getElementById("site-nav");
if (toggle && nav) {
  const header = document.querySelector(".site-header");
  const setOpen = (open) => {
    if (open && header) document.documentElement.style.setProperty("--header-h", header.getBoundingClientRect().bottom + "px");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.classList.toggle("nav-open", open);
  };
  toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
  nav.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.body.classList.contains("nav-open")) { setOpen(false); toggle.focus(); }
  });
  matchMedia("(min-width: 901px)").addEventListener("change", (m) => { if (m.matches) setOpen(false); });
}

// Analytics: track contact clicks as GA4 events
document.addEventListener("click", (e) => {
  const a = e.target.closest("a");
  if (!a || typeof window.gtag !== "function") return;
  const h = a.getAttribute("href") || "";
  const ev = h.startsWith("tel:") ? "click_call"
    : h.startsWith("sms:") ? "click_text"
    : h.startsWith("mailto:") ? "click_email"
    : h.includes("wa.me") ? "click_whatsapp"
    : h.includes("instagram.com") ? "click_instagram"
    : h.includes("facebook.com") ? "click_facebook"
    : h.includes("/book/") ? "click_book"
    : null;
  if (ev) window.gtag("event", ev, { link_url: h, page_path: location.pathname });
});

// Booking request form (used until a Tally form is connected)
const form = document.getElementById("booking-form");
if (form) {
  const phone = form.dataset.phone;
  const email = form.dataset.email;
  const occasion = form.querySelector("[name=occasion]");
  const where = form.querySelector("[name=where]");
  const sync = () => {
    const o = occasion.value;
    form.querySelector("[data-show=guests]").hidden = o === "" || o === "Bridal" || o === "Just for me";
    form.querySelector("[data-show=coverage]").hidden = o !== "Bridal";
    form.querySelector("[data-show=venue]").hidden = where.value !== "At your venue or home";
  };
  occasion.addEventListener("change", sync);
  where.addEventListener("change", sync);
  sync();

  const buildMessage = () => {
    const d = new FormData(form);
    const lines = [`Hi Jasmin, I'd like to request a henna booking.`];
    const add = (label, key) => { const v = (d.get(key) || "").toString().trim(); if (v) lines.push(`${label}: ${v}`); };
    add("Name", "name");
    add("Phone", "phone");
    add("Email", "email");
    add("Occasion", "occasion");
    add("Date", "date");
    add("Approximate start time", "time");
    if (!form.querySelector("[data-show=guests]").hidden) add("People getting henna", "guests");
    if (!form.querySelector("[data-show=coverage]").hidden) add("Bridal coverage", "coverage");
    add("Where", "where");
    if (!form.querySelector("[data-show=venue]").hidden) add("City or venue", "venue");
    add("Notes", "notes");
    add("Heard about you from", "source");
    return lines.join("\n");
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const via = e.submitter ? e.submitter.value : "text";
    const msg = buildMessage();
    if (typeof window.gtag === "function") window.gtag("event", "generate_lead", { method: via });
    if (via === "email") {
      location.href = `mailto:${email}?subject=${encodeURIComponent("Henna booking request")}&body=${encodeURIComponent(msg)}`;
    } else {
      // iOS and Android both accept ?&body= on sms: links
      location.href = `sms:${phone}?&body=${encodeURIComponent(msg)}`;
    }
    const done = document.getElementById("booking-done");
    if (done) done.hidden = false;
  });
}

// Album covers: slowly crossfade through a few photos from each album
const covers = document.querySelectorAll("[data-rotate]");
if (covers.length) {
  const timers = new Map();
  const start = (el, delay) => {
    const slides = [...el.querySelectorAll(".slide")];
    let i = Math.max(0, slides.findIndex((s) => s.classList.contains("is-active")));
    const t = setTimeout(function tick() {
      slides[i].classList.remove("is-active");
      i = (i + 1) % slides.length;
      slides[i].classList.add("is-active");
      timers.set(el, setTimeout(tick, 3800));
    }, delay);
    timers.set(el, t);
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting && !timers.has(e.target)) {
        start(e.target, 2200 + [...covers].indexOf(e.target) * 900);
      } else if (!e.isIntersecting && timers.has(e.target)) {
        clearTimeout(timers.get(e.target));
        timers.delete(e.target);
      }
    });
  }, { threshold: 0.4 });
  covers.forEach((c) => io.observe(c));
}

// Floating Book button: show after the first screen, hide while the page's own booking box or footer is on screen.
const fab = document.getElementById("book-fab");
if (fab) {
  const blockers = new Set();
  const update = () => {
    const show = window.scrollY > window.innerHeight * 0.6 && blockers.size === 0;
    fab.classList.toggle("is-shown", show);
    fab.setAttribute("aria-hidden", String(!show));
    fab.tabIndex = show ? 0 : -1;
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => (en.isIntersecting ? blockers.add(en.target) : blockers.delete(en.target)));
    update();
  });
  document.querySelectorAll(".cta-card, .site-footer, .intro-actions").forEach((el) => io.observe(el));
  window.addEventListener("scroll", update, { passive: true });
  update();
}
