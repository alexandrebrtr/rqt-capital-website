# RQT Capital website

Showcase site for RQT Capital, in English. Plain HTML, CSS and JavaScript: nothing to install or build.

**Live site:** https://alexandrebrtr.github.io/rqt-capital-website/

| File | What it holds |
| --- | --- |
| `index.html` | The home page: opening, approach and contact form |
| `firm.html` | The Firm page: who we are, and the three code samples |
| `progress.html` | The Progress page: the steps, the figures and the backtest |
| `team.html` | The Team page: one frame per person, then experience, education, certificates and skills |
| `legal.html` | Legal notice, privacy, cookies and credits, in English and in French |
| `style.css` | Colours, sizes and layout (the palette is at the top) |
| `script.js` | Home page: sideways scroll, menu, pointer, contact form |
| `tabs.js` | The three code tabs of the Firm page |
| `scene.js` | The two scenes (first and last screens): reflections on the floor, glow and colours |
| `floor.js` | The trading floor itself: desks, screens, code wall, clocks, and the two points of view |
| `logo.js` | The RQT logo in 3D |
| `solids.js` | The four solids of the "Approach" panels |
| `luck.js` | The experiment "Could it be luck?": random strategies, simulated in the browser |
| `img/`, `fonts/` | RQT logo (`logo.svg`), icon, share image, still pictures of the two scenes (`overview.webp`, `contact.webp`) for browsers that cannot draw them, Host Grotesk and Fragment Mono fonts (open licence) |

Every push to `main` updates the live site through GitHub Pages.

The menu and the bottom of the page are written in each `.html` file: a new link goes into all of them.

**After changing a `.css` file, a `.js` file or a picture**, replace the number after `?v=` everywhere in the five `.html` files and in `style.css` (today's date works well). Browsers keep files for ten minutes: without a new number, a visitor could get the new page with the old style.

## The code samples

The three files shown on the Firm page are in `firm.html`, inside `<div class="files">`. The screens and the wall of the trading floor show the same code, from `PYTHON` in `floor.js`: change both together. They are short functions written for this site from published formulas. The real project stays private.

## Updating the Progress page

Everything is in `progress.html`.

- **Steps:** each `<li>` is one step. No class means done, `class="now"` means in progress, `class="next"` means still to come. Change the word in `<p class="state">` to match.
- **Figures:** each `<div>` in `<dl class="tiles">` is one figure: a name, a value, and a small ruler. In the ruler, `--of` is the number of ticks and `--on` how many are lit. For a win rate of 86%, that is `--of: 100; --on: 86`. The profit factor has two rulers, the money won above the money lost: for 1.23, that is 64 ticks above 64 / 1.23 = 52.
- **Backtest:** one `<tr>` per period. In each ruler of the table, the number after `calc(` is the figure itself. The notice beside the table (`<div class="notice">`) must stay next to the figures.
- **Demo results:** during the demo, set `--on` to the number of sessions done and replace `To come` with, for example, `12 of 60`. Once the 60 sessions are over, put the results there.

## Updating the Team page

Everything is in `team.html`. To add someone, copy the whole `<article>` and change the texts. In the timeline, `class="now"` marks what is still going on. The page has no script: it ends on the still picture of the trading floor.

Email addresses and phone numbers stay out of it: visitors use the contact form or LinkedIn.

## Legal notice

Change `legal.html` (both languages, and the date at the top of each) when the company is created (name, legal form, share capital, registered office, registration number), or when the site starts using a new service: visitor statistics, embedded videos, another form provider.

## Preview

To preview it on a computer, run this in the folder, then open http://localhost:8000:

```bash
python3 -m http.server 8000
```
