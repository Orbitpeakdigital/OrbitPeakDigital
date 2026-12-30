/* ==========================================================================
   OrbitPeak Digital — Site scripts
   Shared across every page. No dependencies.
   ========================================================================== */
(function () {
  "use strict";

  document.documentElement.classList.remove("no-js");

  /* ---- Navigation: scrolled state ------------------------------------- */
  const nav = document.querySelector(".nav");
  const onScroll = () => nav && nav.classList.toggle("is-scrolled", window.scrollY > 20);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---- Navigation: mobile menu ---------------------------------------- */
  const toggle = document.querySelector(".nav__toggle");
  if (nav && toggle) {
    const isOpen = () => nav.classList.contains("is-open");
    const setOpen = (open) => {
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      document.body.style.overflow = open ? "hidden" : "";
    };
    toggle.addEventListener("click", () => setOpen(!isOpen()));
    nav.querySelectorAll(".nav__links a").forEach((a) => a.addEventListener("click", () => setOpen(false)));
    document.addEventListener("keydown", (e) => {
      if (!isOpen()) return;
      if (e.key === "Escape") { setOpen(false); toggle.focus(); return; }
      // Keep keyboard focus inside the open mobile menu
      if (e.key === "Tab") {
        const items = [...nav.querySelectorAll("a[href], button")].filter((el) => el.offsetParent !== null);
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    window.addEventListener("resize", () => window.innerWidth > 1160 && isOpen() && setOpen(false));
  }

  /* ---- Navigation: highlight current page ----------------------------- */
  // Works for /contact.html and for hosts that shorten it to /contact
  const pageName = (path) => (path.split("/").pop() || "index").toLowerCase().replace(/\.html$/, "");
  const current = pageName(location.pathname);
  document.querySelectorAll(".nav__links li:not(.nav__mobile-cta) a[href]").forEach((a) => {
    const [path, hash] = a.getAttribute("href").split("#");
    if (!hash && pageName(path) === current) { // links to a section, such as About, are not pages
      a.classList.add("is-active");
      a.setAttribute("aria-current", "page");
    }
  });

  /* ---- Reveal on scroll ----------------------------------------------- */
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      }),
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---- Card spotlight following the cursor ---------------------------- */
  document.querySelectorAll(".card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
  });

  /* ---- Category filters (templates / portfolio pages) ----------------- */
  document.querySelectorAll(".filters").forEach((group) => {
    const scope = document.querySelector(group.dataset.target);
    if (!scope) return;
    group.addEventListener("click", (e) => {
      const chip = e.target.closest(".chip");
      if (!chip) return;
      group.querySelectorAll(".chip").forEach((c) => {
        c.classList.toggle("is-active", c === chip);
        c.setAttribute("aria-pressed", String(c === chip));
      });
      const f = chip.dataset.filter;
      scope.querySelectorAll("[data-category]").forEach((item) => {
        item.classList.toggle("is-hidden", f !== "all" && item.dataset.category !== f);
      });
    });
  });

  /* ---- Homepage: business switcher ------------------------------------ */
  document.querySelectorAll("[data-show]").forEach((show) => {
    const buttons = [...show.querySelectorAll("[data-site]")];
    const desktop = show.querySelector("[data-show-desktop]");
    const phone = show.querySelector("[data-show-phone]");
    const shots = (site) => [`assets/templates/${site}.webp`, `assets/templates/${site}-phone.webp`];
    const load = (src) => new Promise((done) => { const i = new Image(); i.onload = i.onerror = done; i.src = src; });
    let latest = "";
    buttons.forEach((button) => {
      const { site, name } = button.dataset;
      ["pointerenter", "focus"].forEach((type) => button.addEventListener(type, () => shots(site).forEach(load), { once: true }));
      button.addEventListener("click", async () => {
        latest = site;
        buttons.forEach((b) => {
          b.classList.toggle("is-active", b === button);
          b.setAttribute("aria-pressed", String(b === button));
        });
        show.querySelector("[data-show-link]").href = `demos/${site}/index.html`;
        show.querySelector("[data-show-name]").textContent = name;
        show.classList.add("is-swapping");
        const [big, small] = shots(site);
        await Promise.all([load(big), load(small), new Promise((r) => setTimeout(r, 180))]);
        if (latest !== site) return; // another business was picked meanwhile
        desktop.src = big;
        phone.src = small;
        desktop.alt = `${name} demo website on a computer`;
        phone.alt = `${name} demo website on a phone`;
        show.classList.remove("is-swapping");
      });
    });
  });
  /* ---- Before-and-after sliders ---------------------------------------- */
  document.querySelectorAll("[data-ba]").forEach((frame) => {
    const range = frame.querySelector(".ba__range");
    const update = () => {
      frame.style.setProperty("--v", range.value);
      range.setAttribute("aria-valuetext", `${range.value}% before, ${100 - range.value}% after`);
    };
    range.addEventListener("input", update);
    update(); // browsers can restore an earlier position on reload
  });

  /* ---- Contact form (Formspree) --------------------------------------- */
  // The form posts to the Formspree endpoint in its action attribute. Until the
  // YOUR_FORM_ID placeholder is replaced, nothing is sent and the visitor is told so.
  const form = document.querySelector("#contact-form");
  if (form) {
    form.noValidate = true; // our own messages replace the browser's
    const PLACEHOLDER = "YOUR_FORM_ID";
    const endpoint = form.getAttribute("action") || "";
    const isConfigured = endpoint.startsWith("https://formspree.io/f/") && !endpoint.includes(PLACEHOLDER);
    const status = form.querySelector(".form__status");
    const submitBtn = form.querySelector('button[type="submit"]');

    // Tell the site owner which page the inquiry came from
    const pageField = form.querySelector('[name="page"]');
    if (pageField) pageField.value = `${document.title} (${current}.html)`;

    // Pre-fill from links such as contact.html?service=template&package=Template%20Starter%20(%2439).
    // Without a valid ?service=, use the page's own service: <body data-service="seo">
    const params = new URLSearchParams(location.search);
    const select = form.querySelector("#service");
    const wanted = [params.get("service"), document.body.dataset.service]
      .find((value) => value && select && [...select.options].some((o) => o.value === value));
    if (wanted) select.value = wanted;
    const pkg = params.get("package");
    const message = form.querySelector("#message");
    if (pkg && message && !message.value) message.value = `I'm interested in: ${pkg.slice(0, 80)}\n\n`;

    // Website details are only asked for (and only sent) with a template inquiry
    const details = form.querySelector("#template-details");
    const syncDetails = () => {
      if (details && select) details.hidden = details.disabled = select.value !== "template";
    };
    if (select) select.addEventListener("change", syncDetails);
    syncDetails();

    const setStatus = (text, type) => {
      status.textContent = text;
      status.classList.toggle("is-success", type === "success");
      status.classList.toggle("is-error", type === "error");
    };

    const fields = [...form.querySelectorAll("[required]")];
    const showError = (field) => {
      const error = document.getElementById(field.getAttribute("aria-describedby").split(" ").pop()); // the error id comes last
      const value = field.value.trim();
      const valid = field.checkValidity() && value.length >= Math.max(1, field.minLength || 0) &&
        (field.type !== "email" || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value));
      field.setAttribute("aria-invalid", String(!valid));
      if (error) error.textContent = valid ? "" : field.dataset.error || field.validationMessage;
      return valid;
    };
    // Pressing Send must not show an error first: that would move the button away mid-tap and lose the tap
    let pressingSend = false;
    document.addEventListener("pointerdown", (e) => { pressingSend = submitBtn.contains(e.target); });
    fields.forEach((field) => {
      // Validate after the visitor leaves a field, then live while they fix it
      field.addEventListener("blur", () => { if (field.value && !pressingSend) showError(field); });
      field.addEventListener("input", () => { if (field.getAttribute("aria-invalid") === "true") showError(field); });
      field.addEventListener("change", () => { if (field.getAttribute("aria-invalid") === "true") showError(field); });
    });

    let sending = false; // not the button's "disabled", which would drop keyboard focus
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      pressingSend = false;
      if (sending) return;
      const invalid = fields.filter((field) => !showError(field));
      if (invalid.length) {
        setStatus(`Please fix ${invalid.length === 1 ? "the highlighted field" : `the ${invalid.length} highlighted fields`} and try again.`, "error");
        invalid[0].focus();
        return;
      }
      if (!isConfigured) {
        // Keep what the visitor typed; nothing has been sent.
        setStatus("This form is not connected yet, so your message was not sent. Please check back soon.", "error");
        return;
      }
      if (form.querySelector('[name="_gotcha"]').value) { // usually a spam bot, but possibly autofill
        setStatus("Your message was not sent. Please reload the page and try again.", "error");
        return;
      }

      const sentTo = form.querySelector("#email").value.trim();
      sending = true;
      submitBtn.setAttribute("aria-disabled", "true");
      const label = submitBtn.textContent;
      submitBtn.textContent = "Sending…";
      setStatus("", null);
      try {
        const res = await fetch(endpoint, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
        if (res.ok) {
          form.reset();
          if (wanted) select.value = wanted;
          syncDetails();
          fields.forEach((field) => field.removeAttribute("aria-invalid"));
          setStatus(`Thanks! Your project details have been sent. Charles will reply to ${sentTo} with questions or a recommendation. If you don't see a reply, check your spam folder or call (763) 276-6008.`, "success");
        } else {
          const data = await res.json().catch(() => null);
          const reasons = data && Array.isArray(data.errors) ? data.errors.map((err) => err.message).filter(Boolean) : [];
          const detail = reasons.map((text) => (/[.!?]$/.test(text) ? text : `${text}.`)).join(" ");
          setStatus(`Sorry, your message could not be sent. ${detail} Please try again in a moment, or email lindberg@orbitpeakdigital.com.`.replace(/\s+/g, " "), "error");
        }
      } catch {
        setStatus("Sorry, your message could not be sent. Please check your internet connection and try again, or email lindberg@orbitpeakdigital.com.", "error");
      } finally {
        sending = false;
        submitBtn.removeAttribute("aria-disabled");
        submitBtn.textContent = label;
      }
    });
  }

  /* ---- Footer year ---------------------------------------------------- */
  document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
})();
