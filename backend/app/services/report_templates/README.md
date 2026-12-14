# ARES PDF Report Template & Theme Guide

This directory contains the HTML template, print CSS, and bundled fonts used by `app/services/export_service.py` to generate publication-quality PDF research reports via **WeasyPrint** + **Jinja2**.

## Layout Overview
- **`report.html`**: Semantic Jinja2 template (`autoescape=True`) consuming `ReportDocument` dataclasses produced by `app/services/report_data_builder.py`.
- **`report.css`**: Print stylesheet using CSS Paged Media (`@page` A4 portrait, `20mm` margins, running headers/footers, callout boxes, finding cards, and wrapped reference URLs).
- **`fonts/`**: Bundled subsetted OFL `.woff2` weights (`Inter` 400/600/700 + 400 italic, `Source Serif 4` 600/700, `JetBrains Mono` 400) and OFL license files. Non-Latin scripts (including Devanagari/Hindi) fall back to `app/assets/fonts/FreeSerif.ttf`.

## Adjusting Colors & Typography in One Place

All palette colors, font families, and spacing tokens are defined at the top of `report.css` inside `:root`:

- **Accent & borders:** `--color-accent` (`#1e3a8a`), `--color-secondary` (`#475569`), `--color-border` (`#cbd5e1`).
- **Callouts & surfaces:** `--color-surface-light` (`#f1f5f9`), `--color-warning-bg` (`#fef3c7`), `--color-warning-border` (`#d97706`), `--color-warning-text` (`#92400e`).
- **Body & muted text:** `--color-text` (`#1f2937`), `--color-muted` (`#6b7280`).
- **Typography:** `--font-sans`, `--font-serif`, `--font-mono`.

To update the theme:
1. Edit the token values in `:root` in `report.css`.
2. If you add new font files to `fonts/`, add matching `@font-face` rules in `report.css` and ensure they remain under `app/services/report_templates/fonts/` (WeasyPrint's `url_fetcher` strictly permits only local template/font files and blocks external network URLs).
3. Rebuild the backend container image if running via Docker/Render.
