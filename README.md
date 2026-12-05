# 9042 — capaul.com (static demo)

A static HTML/CSS/JS demo landing page for a teacher's personal site (English, history, timetabling), designed in a Swedish road-sign style ("Vägskylt"): deep blue `#1D2150`, signal yellow `#F2C230`, off-white `#F7F5EF`, Sofia Sans / Sofia Sans Condensed / JetBrains Mono (Google Fonts), hard offset shadows, road-sign components, dark mode, and reduced-motion support.

All copy and all images are original placeholder content.

## Run locally

Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Structure

- `index.html` — homepage markup
- `assets/css/style.css` — design system, components, responsive, dark mode, motion
- `assets/js/site.js` — burger menu and scroll-reveal animations (progressive enhancement)
- `assets/img/*.svg` — original illustrations, logo, favicon
