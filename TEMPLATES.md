# Website templates: how to customize and deliver them

Five working one-page websites: `restaurant`, `construction`, `landscaping`, `auto-detailing`, `cleaning`.

| What | Where |
|---|---|
| All text, prices, contact details, colors, fonts, image names | `template-src/<name>/site.json` |
| Order of sections | `template-src/<name>/layout.html` |
| Visual style | `demos/<name>/theme.css` |
| Photos | `demos/<name>/images/` |
| Header, form and photo viewer used by all five | `template-src/shared/` |
| Behaviour and base styles used by all five | `demos/shared/` |
| Finished page (generated, do not edit) | `demos/<name>/index.html` |

## Make a website for a client

Run these in PowerShell from the project folder.

1. Copy a template:
   `powershell -ExecutionPolicy Bypass -File tools\build-templates.ps1 -New joes-diner -From restaurant`
2. Edit `template-src\joes-diner\site.json` (see below) and replace the photos in `demos\joes-diner\images`.
3. Set `"demo": false` and set `"url"` to the client's address. This removes the demo bar and demo notes and lets search engines list the site.
4. Rebuild: `powershell -ExecutionPolicy Bypass -File tools\build-templates.ps1`
5. Check it at `http://localhost:8000/demos/joes-diner/index.html` (start `tools\serve.ps1` first).
6. Package it: `powershell -ExecutionPolicy Bypass -File tools\build-templates.ps1 -Export joes-diner`
   The complete site is now in `exports\joes-diner`, ready to upload.

Client folders in `demos/` would be published with your own website. Before you upload it, move both `demos/<client>` and `template-src/<client>` out of the project. Move both back to edit that site again.

## What to change in site.json

- **Business name, phone, email, address:** `business`. `phoneLink` is the number with no spaces, such as `+15551234567`.
- **Logo:** `logo.first` and `logo.second` are the two parts of the text logo. To use a picture, set `logo.image` to `"images/logo.png"`. Also replace `images/icon.svg` (the browser tab icon).
- **Colors:** `theme.variables`. `brand` is the main button color and `on-brand` is the text on it; keep them easy to read together.
- **Fonts:** change `theme.fontUrl` (from fonts.google.com) and the names in `font-display` and `font-body`.
- **Services, menu, packages, prices, gallery, areas:** the lists. Copy a `{ ... }` block to add an item, or delete one to remove it. Put a comma between blocks but not after the last one.
- **Location:** `business.street`, `business.city` and, for the restaurant, `business.mapLink`.
- **Form questions:** `form.fields`.

If the build stops with "Missing value" or a JSON error, the message names the template to check. A missing photo shows a warning.

## Connecting a form

Forms check details but send nothing until `form.endpoint` is set, for example to the client's own Formspree address (`https://formspree.io/f/abcdwxyz`). Send a real test message before you tell a client it works. These are request forms: they do not check availability or confirm bookings.

## Before delivering

- Replace every sample price, opening time, area and photo.
- Construction: fill in or remove the `[Add your ...]` credentials. Only publish what the client can prove.
- Auto detailing: use real before and after photos, then delete `"simulated": true` and reword `resultsNote`.
- Construction, landscaping, auto detailing: reword the notes that mention samples or demonstration (`projectsNote`, `galleryNote`, `areas.text`, `packagesNote`).
- Cleaning: replace the demo reviews with genuine ones used with permission, or remove the section and its menu link. Reword `pricesHeading` and `pricesNote`.
- Add the client's privacy policy if the form is connected.

## Photos

The demo photos come from Unsplash, whose license allows free commercial use. Clients should replace them with their own, especially in project galleries. Some show recognizable cars, buildings or people, and should not suggest that those brands or people endorse a business.
