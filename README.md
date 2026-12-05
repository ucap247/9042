# 9042 — capaul.com (static demo)

A static HTML/CSS/JS demo landing page for a teacher's personal site (English, history, timetabling), designed in a Swedish road-sign style ("Vägskylt"): deep blue `#1D2150`, signal yellow `#F2C230`, off-white `#F7F5EF`, Sofia Sans / Sofia Sans Condensed / JetBrains Mono (Google Fonts), hard offset shadows, road-sign components, dark mode, and reduced-motion support.

All copy and all images are original placeholder content.

## Run locally

Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Adding a new blog post

Posts live as Markdown files in `content/posts/`. To publish one:

1. Create `content/posts/<slug>.md` with frontmatter (see existing posts for the format: `slug`, `title`, `subject`, `minutes`, `date`, `image`, `imageAlt`, `excerpt`) and the body in Markdown.
2. Run `node build.mjs` (zero dependencies, Node 18+).
3. Commit and push.

The build regenerates **do not edit by hand**:

- `beitraege/<slug>.html` — one article page per post
- `blog.html` — overview of all posts
- `feed.xml` — RSS feed
- the `NEUESTE` block in `index.html` — the three newest posts on the homepage

`.github/workflows/pages.yml` deploys the branch to GitHub Pages on every push.

## Structure

- `index.html` — homepage markup (the `NEUESTE` block is generated)
- `*.html` — static pages (hand-written)
- `content/posts/*.md` — blog posts (source of truth)
- `build.mjs` — static site generator (zero dependencies)
- `assets/css/style.css` — design system, components, responsive, dark mode, motion
- `assets/js/site.js` — burger menu and scroll-reveal animations (progressive enhancement)
- `assets/img/*.svg` — original illustrations, logo, favicon
