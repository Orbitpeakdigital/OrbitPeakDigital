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

  // On phones the choices sit on one row that scrolls sideways: bring the focused one fully into view
  document.querySelectorAll(".filters, .show__chips").forEach((row) => {
    row.addEventListener("focusin", (e) => e.target.scrollIntoView({ block: "nearest", inline: "nearest" }));
  });

  /* ---- Folded sections (<details>) ------------------------------------ */
  // The comparison tables are long, so they start closed on phones
  if (window.innerWidth <= 640) document.querySelectorAll(".compare-fold").forEach((fold) => { fold.open = false; });
  // A link to something folded away, such as pricing.html#contact-form-setup, opens it first
  const openTarget = () => {
    const target = document.getElementById(location.hash.slice(1));
    let fold = target && target.closest("details");
    if (!fold) return;
    for (; fold; fold = fold.parentElement.closest("details")) fold.open = true;
    target.scrollIntoView();
  };
  openTarget();
  window.addEventListener("hashchange", openTarget);
  document.addEventListener("click", (e) => { // the same link again does not change the address
    const link = e.target.closest('a[href*="#"]');
    if (link && link.href === location.href) openTarget();
  });

  /* ---- Homepage: business switcher ------------------------------------ */
  document.querySelectorAll("[data-show]").forEach((show) => {
    const buttons = [...show.querySelectorAll("[data-site]")];
    const desktop = show.querySelector("[data-show-desktop]");
    const phone = show.querySelector("[data-show-phone]");
    const shots = (site) => {
      const file = `assets/templates/${site}`;
      return [{ sizes: desktop.sizes, srcset: `${file}-640.webp 640w, ${file}.webp 960w`, src: `${file}.webp` }, { src: `${file}-phone.webp` }];
    };
    const load = (shot) => new Promise((done) => { const i = new Image(); i.onload = i.onerror = done; Object.assign(i, shot); });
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
        Object.assign(desktop, big);
        Object.assign(phone, small);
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
    // Only names we know are used; other text in the address is ignored.
    const params = new URLSearchParams(location.search);
    const select = form.querySelector("#service");
    const message = form.querySelector("#message");
    const details = form.querySelector("#template-details");
    const choiceLine = form.querySelector("#form-choice");
    const readChoice = (text) => {
      const [, name, group, tier] = /^((Template|Custom|Maintenance) (\w+)|[\w &]+ Template)(?: \(\$[\d,]+(?:\/month)?\))?$/.exec(text || "") || [];
      if (!name) return null;
      const option = (id, test) => [...form.querySelectorAll(`#${id} option`)].slice(1).find((o) => test(o.text));
      if (!group) { // a design, such as "Plumbing & Heating Template"
        const design = name.replace(/ Template$/, "").replace("&", "and").toLowerCase();
        const picked = option("design", (label) => label.toLowerCase() === design);
        return picked ? { name, text, service: "template", menu: "design", value: picked.value } : null;
      }
      if (group === "Template") {
        const picked = option("template-package", (label) => label.startsWith(`${tier},`));
        return picked ? { name, text, service: "template", menu: "template-package", value: picked.value } : null;
      }
      const known = { Custom: ["Starter", "Business", "Premium"], Maintenance: ["Basic", "Standard", "Premium"] }[group].includes(tier);
      return known ? { name, text, service: group === "Custom" ? "custom-design" : "care" } : null;
    };
    let choice = readChoice(params.get("package"));

    // Without a valid ?service=, use the link's package or the page's own service: <body data-service="seo">
    const wanted = [params.get("service"), choice && choice.service, document.body.dataset.service]
      .find((value) => value && [...select.options].some((o) => o.value === value));
    if (wanted) select.value = wanted;
    const menu = choice && choice.menu ? form.querySelector(`#${choice.menu}`) : null;
    if (menu) menu.value = choice.value;
    if (choice) choiceLine.querySelector("strong").textContent = choice.name;

    // Website details are only asked for (and only sent) with a template inquiry
    let prefilled = "";
    const sync = () => {
      const isTemplate = select.value === "template";
      details.hidden = details.disabled = !isTemplate;
      // The "You're asking about" line goes away when the visitor picks something else
      const kept = Boolean(choice) && select.value === choice.service && (!menu || menu.value === choice.value);
      choiceLine.hidden = !kept;
      // A prefilled message follows the menus until the visitor edits it
      if (message.value !== prefilled) return;
      const topic = kept ? choice.text : choice && menu && isTemplate && menu.selectedIndex ? menu.value : "";
      message.value = prefilled = topic && `I'm interested in: ${topic}\n\n`;
    };
    form.addEventListener("change", sync);
    sync();
    // The Back button puts the visitor's answers back after this script has run, and skips disabled fields
    details.disabled = false;
    window.addEventListener("pageshow", sync);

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
    let justSent = false; // until the visitor types again, another press of Send must not replace the thank-you
    ["input", "change"].forEach((type) => form.addEventListener(type, () => {
      if (justSent) { justSent = false; setStatus("", null); }
    }));
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      pressingSend = false;
      if (sending || justSent) return;
      const invalid = fields.filter((field) => !showError(field));
      if (invalid.length) {
        setStatus(`Please fix ${invalid.length === 1 ? "the highlighted field" : `the ${invalid.length} highlighted fields`} and try again.`, "error");
        const fold = invalid[0].closest("details");
        if (fold) fold.open = true; // a closed section can't take focus
        invalid[0].focus();
        return;
      }
      if (!isConfigured) {
        // Keep what the visitor typed; nothing has been sent.
        setStatus("This form is not connected yet, so your message was not sent. Please check back soon.", "error");
        return;
      }
      if (form.querySelector('[name="_gotcha"]').value) { // usually a spam bot, but possibly autofill
        setStatus("Your message was not sent. Please email lindberg@orbitpeakdigital.com or call (763) 276-6008.", "error");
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
          form.querySelectorAll("details").forEach((fold) => { fold.open = false; });
          choice = null; // sent, so the next message starts fresh
          prefilled = "";
          if (wanted) select.value = wanted;
          sync();
          fields.forEach((field) => field.removeAttribute("aria-invalid"));
          setStatus(`Thanks! Your message has been sent. Charles will reply to ${sentTo} with questions or a recommendation. If you don't see a reply, check your spam folder or call (763) 276-6008.`, "success");
          justSent = true;
          // The reset can shorten the page, so bring the message back into view
          status.focus({ preventScroll: true });
          status.scrollIntoView({ block: "center" });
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
