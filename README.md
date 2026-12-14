# Hareshkumar Jadav — Academic Website

This repository contains the static website at <https://hareshkumar11.github.io/>. It runs on GitHub Pages and needs no build step or backend. The three browser games use plain HTML, CSS, and JavaScript.

## Pages and games

- `index.html` — homepage
- `publications.html` — publications
- `achievements.html` — awards and achievements
- `workshops.html` — conferences
- `games.html` — game catalogue and Shannon Switching
- `nine-box.html` and `nine-box.js` — 9 Box Puzzle
- `triangle.html` and `triangle.js` — Avoid the Triangle
- `games.css` — shared styles for the games
- `research/academic.css`, `research/mark.svg`, and `research/fonts/` — academic layout, monogram, fonts and their licenses
- `research/site.js` — navigation, theme, background animations, publication filters and citations
- `research/experiments.js` — interactive research examples on the homepage
- `assets/` — profile image and CV files

## Publish

The site is configured as a GitHub Pages personal site. To publish changes, commit them to the `main` branch. If Pages needs to be configured, open **Settings → Pages**, select **Deploy from a branch**, and choose `main` with the `/(root)` folder.

## Preview locally

Open `index.html` directly, or run a local static server from this directory:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000/>.
