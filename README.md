# RQT Capital website

One-page showcase site for RQT Capital, in English. Plain HTML, CSS and JavaScript: nothing to install or build.

**Live site:** https://alexandrebrtr.github.io/rqt-capital-website/

| File | What it holds |
| --- | --- |
| `index.html` | All the text, the menu, the progress figures and the contact form |
| `style.css` | Colours, sizes and layout (the palette is at the top) |
| `script.js` | Sideways scroll, menu, pointer, contact form |
| `skyline.js` | The two scenes: the letters RQT in pearls, above the water in front of New York |
| `city.js` | New York in 3D: buildings, lights, Brooklyn Bridge, traffic, ferry |
| `manhattan.js` | The shape of 1,026 real buildings, as packed data |
| `solids.js` | The four solids of the "Approach" panels |
| `img/`, `fonts/` | Still pictures of the two scenes, icon, share image, Host Grotesk font (open licence) |

Every push to `main` updates the live site through GitHub Pages.

## Updating the Progress section

Everything is in `index.html`, under `<section class="progress" id="progress">`.

- **Steps:** each `<li>` is one step. No class means done, `class="now"` means in progress, `class="next"` means still to come. Change the word in `<p class="state">` to match.
- **Figures:** each `<div>` in the `<dl>` is one figure. To add one, copy a line, for example `<div><dt>Name</dt><dd>Value</dd></div>`. The row makes room by itself.
- **Date:** update "Updated December 2026" under the figures at the same time.

## Data credit

The buildings come from [Overture Maps](https://overturemaps.org), based on data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the Open Database License (ODbL). `manhattan.js` is a simplified extract and stays under the same licence.

## Preview

To preview it on a computer, run this in the folder, then open http://localhost:8000:

```bash
python3 -m http.server 8000
```
