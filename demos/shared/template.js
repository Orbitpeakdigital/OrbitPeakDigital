/* OrbitPeak Digital templates: shared behaviour. No dependencies. */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* Mobile menu */
  const btn = $(".menu-btn"), menu = $(".menu");
  if (btn && menu) {
    const set = (open) => { menu.classList.toggle("is-open", open); btn.setAttribute("aria-expanded", String(open)); $(".menu-btn__label").textContent = open ? "Close" : "Menu"; };
    const isOpen = () => menu.classList.contains("is-open");
    btn.addEventListener("click", () => set(!isOpen()));
    menu.addEventListener("click", (e) => { if (e.target.closest("a")) set(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && isOpen()) { set(false); btn.focus(); } });
    document.addEventListener("click", (e) => { if (isOpen() && !e.target.closest(".site-header")) set(false); });
    document.addEventListener("focusin", (e) => { if (isOpen() && !e.target.closest(".site-header")) set(false); });
  }

  if ("IntersectionObserver" in window) {
    /* Mark the menu link for the section on screen */
    const links = $$(".menu li a[href^='#']");
    const spy = new IntersectionObserver((entries) => entries.forEach((en) => {
      links.forEach((a) => {
        if (a.getAttribute("href") !== "#" + en.target.id) return;
        if (en.isIntersecting) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      });
    }), { rootMargin: "-45% 0px -50% 0px" });
    links.forEach((a) => { const t = document.getElementById(a.getAttribute("href").slice(1)); if (t) spy.observe(t); });
    /* Entrance animation */
    const io = new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -8% 0px" });
    $$(".rise").forEach((el) => io.observe(el));
  } else $$(".rise").forEach((el) => el.classList.add("is-in"));

  /* Before-and-after sliders */
  $$(".compare input").forEach((r) => {
    const update = () => { r.parentElement.style.setProperty("--pos", r.value + "%"); r.setAttribute("aria-valuetext", r.value + "% before"); };
    r.addEventListener("input", update); update();
  });

  /* Photo viewer */
  const box = $(".lightbox"), shots = $$("a[data-photo]");
  if (box && box.showModal && shots.length) {
    let i = 0;
    const show = (n) => {
      i = (n + shots.length) % shots.length;
      const thumb = $("img", shots[i]), img = $("img", box);
      img.src = shots[i].href; img.alt = thumb.alt; $("figcaption", box).textContent = shots[i].dataset.photo;
    };
    shots.forEach((a, n) => a.addEventListener("click", (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); show(n); box.showModal(); }));
    $("[data-close]", box).addEventListener("click", () => box.close());
    $("[data-prev]", box).addEventListener("click", () => show(i - 1));
    $("[data-next]", box).addEventListener("click", () => show(i + 1));
    box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
    box.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") show(i - 1); if (e.key === "ArrowRight") show(i + 1); });
  }

  /* "Choose" buttons pre-select the matching option in the form */
  $$("[data-package]").forEach((a) => a.addEventListener("click", () => {
    const sel = $("select[name=package]");
    if (sel && [...sel.options].some((o) => o.value === a.dataset.package)) { sel.value = a.dataset.package; sel.dispatchEvent(new Event("input")); }
  }));

  /* Forms: checked in the browser, sent only if an endpoint has been set */
  $$("[data-form]").forEach((form) => {
    form.noValidate = true; // our own messages replace the browser's
    const status = $(".form__status", form), submit = $("[type=submit]", form);
    const fields = $$("input:not([name=_gotcha]), select, textarea", form);
    const now = new Date(), today = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    $$("input[type=date]", form).forEach((d) => { d.min = today; });
    const ok = (f) => {
      const v = f.value.trim();
      if (!v) return !f.required && !f.validity.badInput;
      if (f.type === "email") return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
      if (f.type === "tel") return /^[\d\s()+.-]+$/.test(v) && v.replace(/\D/g, "").length >= 7;
      return f.checkValidity();
    };
    const check = (f) => { const good = ok(f); f.setAttribute("aria-invalid", String(!good)); document.getElementById(f.getAttribute("aria-describedby")).textContent = good ? "" : f.dataset.error; return good; };
    const say = (text, error) => { status.textContent = text; status.classList.toggle("is-error", !!error); };
    fields.forEach((f) => {
      f.addEventListener("blur", () => { if (f.value) check(f); });
      f.addEventListener("input", () => { if (f.getAttribute("aria-invalid") === "true") check(f); });
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (submit.disabled) return;
      const bad = fields.filter((f) => !check(f));
      if (bad.length) { say("Please check the highlighted " + (bad.length === 1 ? "field." : "fields."), true); bad[0].focus(); return; }
      const url = form.getAttribute("action");
      if (!url) { say($(".demo-bar") ? "Your details passed the form checks. This is a demo, so nothing was sent." : "This form is not connected yet, so nothing was sent. Please call or email instead."); status.focus(); return; }
      if (form.elements._gotcha.value) return;
      submit.disabled = true; say("Sending…");
      try {
        const res = await fetch(url, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error(res.status);
        form.reset(); fields.forEach((f) => f.removeAttribute("aria-invalid")); say(status.dataset.success); status.focus();
      } catch { say("Sorry, your message could not be sent. Please try again, or call or email us.", true); }
      finally { submit.disabled = false; }
    });
  });

  $$("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });
})();
