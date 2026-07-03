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
https://antonjohansson02.github.io/personal-website/
```

GitHub says Pages changes can take a few minutes to publish after a push.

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
