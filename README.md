# Prashannajeet Photography

A responsive, static photography portfolio with an editorial blue-and-blush
identity, a rotating photographic hero, subject filters and a full-frame viewer.

Main categories: Wildlife, Birds, Landscape, Architecture and Portraits.
Animal groups such as Tigers are nested within Wildlife. Birds is independent;
Portraits is reserved for people. Empty categories are not filled with unrelated
photographs.

## Local Development

Requires Python 3.9 or newer. Node.js is needed only for the JavaScript tests.
No package installation is required.

```sh
python3 scripts/build_portfolio_site.py
python3 scripts/serve_portfolio.py
```

Open http://127.0.0.1:8875/. This port is reserved for the photography project.
The server serves only the public allowlist, never the shared workspace.

## Source and Content

- `assets/portfolio.json`: the reviewed catalogue and derivative image paths.
- `assets/categories.json`: the five main categories and nested subject groups.
- `assets/brand.json` and `assets/brand/`: the public identity and vector marks.
- `partials/category-assignments.json`: reviewed photo-to-subject assignments.
- `partials/editor.html`: the browser-local demo editor.
- `scripts/build_portfolio_site.py`: generates the HTML pages.
- `styles.css`, `site.js`, `gallery.js`, `experience.js`: presentation and behaviour.
- `branding/BRAND-GUIDE.md`: brand usage and category definitions.

Change the builder or catalogue and regenerate pages rather than editing
generated HTML alone. Published derivatives are included; original photographs,
private review folders, hosting keys and server backups are not.

The hidden editor stores changes only in the current browser. Its login is a
demo convenience, not server-side authentication. It cannot publish changes or
securely manage online content. Public updates must go through a reviewed build
and deployment; do not use real account credentials in the demo editor.

Optional reviewed-photo imports use `scripts/import_reviewed_photos.py` and
require Pillow. Supply the source folder and a reviewed selection manifest;
source originals stay outside this repository. Set the editor's existing-logo
checkbox when uploading an already-branded photograph.

## Checks

Run from the repository root:

```sh
python3 scripts/test_portfolio_categories.py
python3 scripts/test_photo_import.py
node scripts/test_gallery_categories.cjs
node scripts/test_editor_categories.cjs
node scripts/test_experience.cjs
python3 scripts/build_portfolio_site.py
python3 scripts/build_portfolio_public.py
```

## Deployment

`photography-site/` is generated from an explicit public-file allowlist in
`scripts/portfolio_public.py`. Deploy only that directory or the ZIP created by
`python3 scripts/package_portfolio.py`, never the entire shared workspace.

The GitHub Pages workflow uploads only this generated public directory. The
custom-domain site is hosted separately on cPanel; pushing this repository does
not update that server or change DNS. Hosting credentials and operational
backups stay outside this repository.

All photographs remain the property of their respective copyright owner.
Publication in this repository does not grant permission to reuse them.

The PC Photography logo is displayed at the bottom-right of website photographs
at 50% opacity and one-third of its initial size, including the full-image viewer.
Photographs already containing a logo or copyright mark do not receive another.
This overlay leaves source and downloaded image pixels unchanged.
