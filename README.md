# Hareshkumar Jadav | Academic website

Open `index.html` to explore the site locally. The pages use standard HTML, CSS and JavaScript. All fonts, game boards, the profile photo and the CV are included. No build step is needed.

## GitHub Pages

Extract the archive and copy its contents into the published folder of the existing repository. Keep `index.html`, `assets/` and `research/` at the same level. If GitHub Pages serves the root of the main branch, copy these files directly to that root. Keep any custom domain file and repository settings already in place.

## Adding news

Open `index.html` and find `<ul class="updates">`. Copy the first complete `<li> ... </li>` block and insert the copy above the other entries. Change the month in both places and replace the sentence. A news item can link directly to a paper using its ID, as in `publications.html#delayed`.

## Updating the publications list

All papers are in `publications.html`. The three featured papers also appear in `index.html`. When a featured paper changes, update its article in both files. Keep the paper title as plain text inside `<h3>`. Put the DOI or official proceedings link and any separate arXiv link in the `actions` block. The year and subject filters read `data-venue` and `data-topics`.

The My CV button and footer links open `assets/CV.pdf` in a new tab. To refresh the CV, replace it under the same name and update the `?v=` value in each link so visitors see the new version.

## Pages

| File | Contents |
| --- | --- |
| `index.html` | Introduction, recent news, selected publications, education, experience and puzzle video |
| `publications.html` | Searchable publications and manuscripts |
| `achievements.html` | Awards and fellowships |
| `workshops.html` | Conferences and workshops |
| `games.html` | Catalogue with links to all three games |
| `nine-box.html` | 9 Box Puzzle |
| `triangle.html` | Avoid the Triangle |
| `shannon-switching.html` | Shannon Switching with four boards |

The original link `games.html#shannon-switching` also opens Shannon Switching. Game-specific code is in the matching JavaScript files, with shared controls in `play.js` and styling in `games.css`. All pages share `research/academic.css`, `research/site.js`, the monogram and locally hosted fonts.

The theme and the puzzle’s fastest time without hints are saved locally when the browser permits it. Two-player games are played on one device.
