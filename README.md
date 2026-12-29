# NextWave Web: Agency Website

Static site: plain HTML, CSS and JavaScript. No frameworks, no build step required to view it.

## Structure
```
index.html            Home
templates.html        Our Website Templates (five live demos) + layout concepts with filters
404.html              "Page not found" page (most hosts use it automatically)
demos/                The five working template websites
template-src/         Content and layouts for the demos (no need to upload)
TEMPLATES.md          How to customize a template for a client
services.html         Services
pricing.html          Pricing: templates, custom websites, maintenance + FAQ
portfolio.html        Sample projects (demonstrations, not client work)
contact.html          Contact page + Formspree-ready form
privacy.html          Privacy Policy (DRAFT, needs review)
terms.html            Terms of Service (DRAFT, needs review)
sitemap.xml           Sitemap for search engines
robots.txt            Crawler rules (allows everything)
assets/og-image.png   1200x630 image used when pages are shared on social media
css/styles.css        All styles (design tokens at the top in :root)
js/main.js            Nav, mobile menu, reveals, filters, contact form
partials/             Shared head tags, header (nav) and footer: edit these
tools/sync-partials.ps1  Copies the partials into every page
tools/build-templates.ps1  Builds the template websites from template-src
tools/serve.ps1       Local preview server (no installs needed)
```

## Preview
- **Quickest:** double-click `index.html`.
- **Recommended** (closer to a real host, needed to test the form): in PowerShell, from this folder run
  `powershell -ExecutionPolicy Bypass -File tools\serve.ps1`
  then open http://localhost:8000. Press Ctrl+C to stop.

## Editing the navigation, footer or shared head tags
The header, footer and shared `<head>` tags are written once in `partials/` and copied into every
page between marker comments such as `<!-- PARTIAL:footer -->` ... `<!-- /PARTIAL:footer -->`.

1. Edit `partials/header.html`, `partials/footer.html` or `partials/head.html`.
2. Run `powershell -ExecutionPolicy Bypass -File tools\sync-partials.ps1`
3. Every page is updated. Don't edit between the markers inside a page, because the next sync overwrites it.

New page? Copy `privacy.html` as a starting point (it has all three marker pairs), change its title,
description and canonical URL, run the sync, and add it to `sitemap.xml`.

## Manual setup before publishing

### 1. Connect the contact form (Formspree)
1. Create a free account at formspree.io and create a new form.
2. Copy the form's endpoint, e.g. `https://formspree.io/f/abcdwxyz`.
3. In `contact.html`, replace `https://formspree.io/f/YOUR_FORM_ID` in the `<form action="...">` with it.
4. Publish the site, or use `tools\serve.ps1`, and send a test message. Formspree emails you to confirm the first submission.

Until step 3 is done the form validates input but **sends nothing**, shows a "not connected yet" notice,
and never claims a message was delivered. After it's connected, the success message only appears when
Formspree confirms receipt; failures show an error and keep what the visitor typed.
Formspree's free plan has a monthly submission limit; check their current plans.

### 2. Business email: lindberg@nextwaveweb.com
Shown on the contact page, footer, Privacy Policy and Terms, with clickable `mailto:` links, plus
"Mailbox not active yet" badges. Once the mailbox works, search the project for
`pending-note` and `EMAIL PLACEHOLDER` and remove those badges (footer: edit `partials/footer.html`, then sync).

### 3. Domain: nextwaveweb.com
All canonical URLs, Open Graph URLs, `sitemap.xml`, `robots.txt` and the homepage structured data use
`https://nextwaveweb.com`. Register the domain and connect it to your host before publishing; until then
those URLs (including the social sharing image) will not load. If the address changes, for example to `www.`,
find-and-replace it across the whole project (HTML, partials, sitemap.xml, robots.txt), then run the sync.

### 4. Legal pages
`privacy.html` and `terms.html` are **starter drafts, not legal advice**. Have them reviewed, fill in every
yellow `[PLACEHOLDER]` (legal name, address, effective date, payment, refund and retention terms, governing law),
then delete the "Draft for review" box at the top of each page.

### 5. Other placeholders
- `[YOUR NAME]` appears twice in the About Me section of `index.html`.
- `[APPROVED BUSINESS PHONE NUMBER]` is on `contact.html`; a comment beside it shows how to add the real link.
- Business hours on the contact page are marked "(placeholder)".
- Social icons in the footer are non-clickable placeholders: swap each `<span class="socials__item">` for
  `<a href="https://..." aria-label="...">` in `partials/footer.html`.
- Package inclusions on `pricing.html` (page counts, revision rounds, support times) are drafts: confirm
  they match what you will actually deliver.
- Portfolio items are clearly labelled sample projects. Replace them with real work, with client permission, when you have it.
