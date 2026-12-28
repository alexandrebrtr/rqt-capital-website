# RQT Capital website

One-page showcase site for RQT Capital, in English. Plain HTML, CSS and JavaScript: nothing to install or build.

**Live site:** https://alexandrebrtr.github.io/rqt-capital-website/

| File | What it holds |
| --- | --- |
| `index.html` | All the text, the menu, the progress figures and the contact form |
| `legal.html` | Legal notice, privacy, cookies and credits, in English and in French |
| `style.css` | Colours, sizes and layout (the palette is at the top) |
| `script.js` | Sideways scroll, menu, pointer, contact form |
| `scene.js` | The two scenes (Overview and Contact): water, reflections, light and colours |
| `paris.js` | The two photographs of Paris behind the letters: framing, moving sky, lights |
| `logo.js` | The RQT logo in 3D |
| `solids.js` | The four solids of the "Approach" panels |
| `img/`, `fonts/` | RQT logo (`logo.svg`), icon, share image, the two photographs (`quays.webp`, `street.webp`), still pictures of the two scenes (`overview.webp`, `contact.webp`), Host Grotesk font (open licence) |

Every push to `main` updates the live site through GitHub Pages.

## Updating the Progress section

Everything is in `index.html`, under `<section class="progress" id="progress">`.

- **Steps:** each `<li>` is one step. No class means done, `class="now"` means in progress, `class="next"` means still to come. Change the word in `<p class="state">` to match.
- **Figures:** each `<div>` in `<dl class="tiles">` is one figure. To add one, copy a line, for example `<div><dt>Name</dt><dd>Value</dd></div>`. The row makes room by itself.
- **Backtest:** one `<tr>` per period. The notice beside the table (`<div class="notice">`) must stay next to the figures.
- **Demo results:** replace `<dd>To come</dd>` with the figures once the 60 sessions are over, and remove the word `soon` from the class.

## Legal notice

Change `legal.html` (both languages, and the date at the top of each) when the company is created (name, legal form, share capital, registered office, registration number), or when the site starts using a new service: visitor statistics, embedded videos, another form provider.

## Photographs

Both are in the public domain and come from The Metropolitan Museum of Art, New York (Open Access, CC0), cropped and turned into night for this site:

- Overview: Édouard Baldus, [*Panorama de la Cité*](https://www.metmuseum.org/art/collection/search/268839), 1860s
- Contact: Charles Marville, [*Rue de Constantine*](https://www.metmuseum.org/art/collection/search/264863), 1866

## Preview

To preview it on a computer, run this in the folder, then open http://localhost:8000:

```bash
python3 -m http.server 8000
```
