# Personal Website

Minimal GitHub Pages backbone for a personal website.

## Deployment

This repository deploys the contents of `site/` with GitHub Actions.

1. Push these files to `main`.
2. Open the repository on GitHub.
3. Go to **Settings** -> **Pages**.
4. Under **Build and deployment**, set **Source** to **GitHub Actions**.
5. Run the workflow or push to `main`.

After the first successful run, the site will be available at:

```text
https://antonjohansson02.github.io/personal-website/
```

GitHub says Pages changes can take a few minutes to publish after a push.

## Structure

```text
site/
  index.html
  404.html
  assets/
    styles.css
.github/
  workflows/
    deploy-pages.yml
```

Replace the placeholder HTML in `site/index.html` when you are ready to build
the actual website.
