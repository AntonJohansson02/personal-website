# Personal Website

Minimal GitHub Pages backbone for a personal website.

## Deployment

This repository publishes the contents of `docs/` with GitHub Pages branch
publishing.

1. Push these files to `main`.
2. Open the repository on GitHub.
3. Go to **Settings** -> **Pages**.
4. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
5. Select branch **main** and folder **/docs**.
6. Click **Save**.

After GitHub publishes the site, it will be available at:

```text
https://workbyanton.com/
```

GitHub says Pages changes can take a few minutes to publish after a push.

### Custom domain

The site is served from `workbyanton.com` (see `docs/CNAME`). In **Settings** -> **Pages**, set
**Custom domain** to `workbyanton.com` and enable **Enforce HTTPS**. DNS at Cloudflare needs
`A` records for the apex pointing to GitHub Pages (185.199.108.153, .109.153, .110.153,
.111.153), set to **DNS only** (grey cloud). The old
`antonjohansson02.github.io/personal-website/` URL then 301-redirects to the custom domain.

## Structure

```text
docs/
  index.html
  404.html
  assets/
    styles.css
    site.js
    portrait.jpg   <- add this file to show the photo in the About section
```

The site is a single-page "index sheet" portfolio: paper-white base, hairline
rows, text scramble animations, and per-row color pops on hover. All content
lives in `docs/index.html`; interactions live in `docs/assets/site.js`.
