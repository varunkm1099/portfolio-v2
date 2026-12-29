# Portfolio v2

New portfolio, built next to the live v1 site (`../portfolio`, kept at git tag `v1-reference`).
Plan and research: `../reports/Recruiter portfolio design plan.md`.

## Edit and build
All text lives in `build/` (EN and DE side by side, `L('english', 'deutsch')`).
After editing, regenerate the HTML:

    node build/build.mjs

There is no build step on GitHub Pages; the generated `index.html` files are served as-is.

## Preview locally
    python -m http.server 8000
then open http://localhost:8000 (EN) and http://localhost:8000/de/ (DE).

## What is where
- `assets/js/stage.js`: hero 3D inspection cell (scan + boxes computed from geometry)
- `assets/js/story.js`: "parts → pixels → meaning" scroll morph
- `assets/js/plate-spec.js`: the made-up part (shared by 3D and the static poster)
- `assets/js/case.js`: case-study interactives (compare slider, steppers, Helios day + triangulation, chat)
- `vendor/three/`: three.js r180, self-hosted (no CDNs, no Google Fonts, no trackers)
- `projects/*.html`: redirects from v1 URLs already printed in sent CVs

## Before going live
1. Impressum + Datenschutz: replace the yellow address placeholder in `build/legal.mjs`.
2. Ask TRUMPF to OK the hero animation and the case-study text (images were approved; the animation explains the method).
3. Have a native speaker proofread the German pages.
4. Optional: work-permit / availability line in the hero (`facts` list in `build/home.mjs`).
5. Test on a real phone and with "reduce motion" on; run Lighthouse (mobile).
6. Regenerate OG images in `assets/og/` if titles change.
