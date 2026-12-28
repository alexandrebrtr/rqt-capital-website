# RQT Capital website

One-page showcase site for RQT Capital, in English. Plain HTML, CSS and JavaScript: nothing to install or build.

**Live site:** https://alexandrebrtr.github.io/rqt-capital-website/

| File | What it holds |
| --- | --- |
| `index.html` | All the text, the menu, the progress figures and the contact form |
| `style.css` | Colours, sizes and layout (the palette is at the top) |
| `script.js` | Sideways scroll, menu, pointer, contact form |
| `scene.js` | The two scenes (Overview and Contact): water, reflections, light and colours |
| `louvre.js` | The Louvre in 3D: the glass pyramid and the palace around the courtyard |
| `logo.js` | The RQT logo in 3D |
| `solids.js` | The four solids of the "Approach" panels |
| `img/`, `fonts/` | RQT logo (`logo.svg`), icon, share image, still pictures of the two scenes, Host Grotesk font (open licence) |

Every push to `main` updates the live site through GitHub Pages.

## Updating the Progress section

Everything is in `index.html`, under `<section class="progress" id="progress">`.

- **Steps:** each `<li>` is one step. No class means done, `class="now"` means in progress, `class="next"` means still to come. Change the word in `<p class="state">` to match.
- **Figures:** each `<div>` in the `<dl>` is one figure. To add one, copy a line, for example `<div><dt>Name</dt><dd>Value</dd></div>`. The row makes room by itself.

## Data credit

The layout of the courtyard follows the outlines in [Overture Maps](https://overturemaps.org), based on data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the Open Database License (ODbL). Façades, roofs and heights are drawn by hand.

## Preview

To preview it on a computer, run this in the folder, then open http://localhost:8000:

```bash
python3 -m http.server 8000
```
