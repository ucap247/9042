#!/usr/bin/env node
/* ============================================================
   build.mjs – statischer Generator (zero dependencies)
   Quelle: content/posts/*.md  →  generiert:
     - beitraege/<slug>.html   (Artikel-Seiten)
     - blog.html               (Alle Beiträge)
     - feed.xml                (RSS-Feed)
     - Block NEUESTE in index.html (3 neueste Beiträge)
   Aufruf:  node build.mjs
   ============================================================ */
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const POSTS_DIR = join(ROOT, 'content', 'posts');

/* ---------- Frontmatter + Markdown (minimal) ---------- */

function parsePost(file) {
  const raw = readFileSync(join(POSTS_DIR, file), 'utf8');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`Kein Frontmatter in ${file}`);
  const data = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) data[kv[1]] = kv[2];
  }
  return { file, data, body: m[2].trim() };
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function inline(s) {
  return escapeHtml(s)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a class="textlink" href="$2">$1</a>');
}

function mdToHtml(md) {
  const lines = md.split('\n');
  const out = [];
  let list = null; // 'ul' | 'ol'
  const closeList = () => { if (list) { out.push(`</${list}>`); list = null; } };
  for (const line of lines) {
    const h = line.match(/^(#{1,3})\s+(.*)$/);
    const ul = line.match(/^-\s+(.*)$/);
    const ol = line.match(/^\d+\.\s+(.*)$/);
    if (h) {
      closeList();
      const level = h[1].length; // # -> h1, ## -> h2 (Titel der Seite ist das h1)
      out.push(`<h${level}>${inline(h[2])}</h${level}>`);
    } else if (ul) {
      if (list !== 'ul') { closeList(); out.push('<ul>'); list = 'ul'; }
      out.push(`<li>${inline(ul[1])}</li>`);
    } else if (ol) {
      if (list !== 'ol') { closeList(); out.push('<ol>'); list = 'ol'; }
      out.push(`<li>${inline(ol[1])}</li>`);
    } else if (line.trim() === '') {
      closeList();
    } else {
      closeList();
      out.push(`<p>${inline(line)}</p>`);
    }
  }
  closeList();
  return out.join('\n        ');
}

/* ---------- Gemeinsame Seitenteile ---------- */

const NAV = [
  ['blog.html', 'Blog'],
  ['wissen.html', 'Wissen'],
  ['stundenplan.html', 'Stundenplan'],
  ['projekte.html', 'Projekte'],
  ['ueber-mich.html', 'Über mich'],
];

function head({ title, description, canonical, prefix = '', ogImage }) {
  return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="https://example.com/${canonical}">
  <meta property="og:type" content="${canonical.startsWith('beitraege/') ? 'article' : 'website'}">
  <meta property="og:site_name" content="capaul.com">
  <meta property="og:locale" content="de_DE">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="https://example.com/${canonical}">
  ${ogImage ? `<meta property="og:image" content="${prefix}${ogImage}">` : ''}
  <link rel="icon" type="image/svg+xml" href="${prefix}assets/img/favicon.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Sofia+Sans:ital,wght@0,400..800;1,400..800&family=Sofia+Sans+Condensed:wght@800;900&family=JetBrains+Mono:wght@700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="${prefix}assets/css/style.css">
  <script>document.documentElement.classList.add('js');</script>
</head>`;
}

function header(prefix, active) {
  const nav = NAV.map(([href, label]) =>
    `        <a href="${prefix}${href}"${label === active ? ' class="active"' : ''}>${label}</a>`
  ).join('\n');
  return `
  <header class="topbar">
    <div class="bar">
      <a class="brand" href="${prefix}index.html"><img width="48" height="48" src="${prefix}assets/img/logo.svg" alt=""><span class="name">capaul.com<span class="claim">Urs Capaul</span></span></a>
      <button class="burger" aria-label="Menü" aria-expanded="false" aria-controls="mainmenu"><span></span></button>
      <nav class="menu" id="mainmenu" aria-label="Hauptmenü">
${nav}
      </nav>
    </div>
  </header>`;
}

function footer(prefix) {
  return `
  <footer class="site-footer">
    <div class="wrap breit">
      <ul class="modelle" aria-label="Themen"><li>TEACHER</li><li>ENGLISH</li><li>HISTORY</li><li>TIMETABLING</li></ul>
      <div class="foot">
        <div>
          <div class="marke"><img width="44" height="44" src="${prefix}assets/img/logo.svg" alt="">capaul.com</div>
          <p class="marke-text">Englisch, Geschichte und Stundenplanung: Notizen aus dem Klassenzimmer seit 2021.</p>
          <div class="social">
            <a href="https://www.youtube.com/" target="_blank" rel="noopener noreferrer" aria-label="YouTube"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23 12s0-3.2-.4-4.7a2.5 2.5 0 0 0-1.8-1.8C19.3 5 12 5 12 5s-7.3 0-8.8.5A2.5 2.5 0 0 0 1.4 7.3 26 26 0 0 0 1 12c0 1.6 0 3.2.4 4.7a2.5 2.5 0 0 0 1.8 1.8C4.7 19 12 19 12 19s7.3 0 8.8-.5a2.5 2.5 0 0 0 1.8-1.8c.4-1.5.4-4.7.4-4.7zM10 15V9l5 3z"/></svg></a>
            <a href="https://www.linkedin.com/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.98 3.5C4.98 4.88 3.87 6 2.5 6S0 4.88 0 3.5 1.12 1 2.5 1 4.98 2.12 4.98 3.5zM0 8h5v16H0V8zm7.5 0H12v2.2h.07c.63-1.2 2.17-2.46 4.46-2.46C21.4 7.74 24 10 24 14.6V24h-5v-8.4c0-2-.04-4.6-2.8-4.6-2.8 0-3.23 2.18-3.23 4.44V24h-5V8z"/></svg></a>
          </div>
          <p style="margin-top:20px"><a class="textlink" href="${prefix}english.html">Looking for the English version?</a></p>
        </div>
        <div>
          <h2>Inhalte</h2>
          <nav aria-label="Inhalte">
            <a href="${prefix}blog.html">Beiträge</a>
            <a href="${prefix}wissen.html">Wissen</a>
            <a href="${prefix}stundenplan.html">Stundenplan</a>
            <a href="${prefix}unterrichts-guide.html">Unterrichts-Guide</a>
            <a href="${prefix}ueber-mich.html">Über mich</a>
          </nav>
        </div>
        <div>
          <h2>Mehr</h2>
          <nav aria-label="Mehr">
            <a href="${prefix}projekte.html">Projekte</a>
            <a href="${prefix}mediadaten.html">Mediadaten</a>
            <a href="${prefix}kontakt.html">Kontakt</a>
            <a href="${prefix}feed.xml">RSS-Feed</a>
          </nav>
        </div>
      </div>
      <div class="foot-legal">
        <span>© 2026 CAPAUL.COM</span>
        <nav aria-label="Rechtliches"><a href="${prefix}impressum.html">Impressum</a><a href="${prefix}datenschutz.html">Datenschutz</a></nav>
      </div>
    </div>
  </footer>

  <script src="${prefix}assets/js/site.js" defer></script>
</body>
</html>`;
}

const ARROW = '<svg viewBox="0 0 48 48"><path d="M8 24 H38 M27 13 L38 24 L27 35" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function skylt(band) {
  return `      <div class="skylt-kopf anim">
        <div class="skylt-feld" aria-hidden="true">${ARROW}</div>
        <div class="skylt-band">${band}</div>
      </div>`;
}

/* ---------- Beitrags-Karte ---------- */

function card(p, prefix) {
  return `        <li class="karte">
          <a href="${prefix}beitraege/${p.data.slug}.html">
            <div class="bild"><img width="800" height="500" loading="lazy" src="${prefix}${p.data.image}" alt="${p.data.imageAlt}"></div>
            <ul class="tags"><li class="modell">${p.data.subject}</li><li class="zeit">${p.data.minutes} Min.</li></ul>
            <h3>${p.data.title}</h3>
            <p>${p.data.excerpt}</p>
            <span class="mehr">Lesen</span>
          </a>
        </li>`;
}

/* ---------- Artikel-Seite ---------- */

function articlePage(p) {
  const d = p.data;
  const prefix = '../';
  return `${head({
    title: `${d.title} | capaul.com`,
    description: d.excerpt,
    canonical: `beitraege/${d.slug}.html`,
    prefix,
    ogImage: d.image,
  })}
<body>
${header(prefix, 'Blog')}

  <main>
    <article class="inhalt wrap breit">
${skylt(d.subject.toUpperCase())}
      <h1>${d.title}</h1>
      <ul class="tags meta-zeile"><li class="modell">${d.subject}</li><li class="zeit">${d.minutes} Min. Lesezeit</li></ul>

      <figure class="artikel-bild">
        <img width="800" height="500" src="${prefix}${d.image}" alt="${d.imageAlt}">
      </figure>

      <div class="artikel">
        ${mdToHtml(p.body)}
      </div>

      <p class="weiter-link"><a class="btn btn-secondary" href="${prefix}blog.html">Alle Beiträge ansehen <span class="pf" aria-hidden="true">&rarr;</span></a></p>
    </article>
  </main>
${footer(prefix)}`;
}

/* ---------- Blog-Übersicht ---------- */

function blogPage(posts) {
  const cards = posts.map((p) => card(p, '')).join('\n');
  return `${head({
    title: 'Alle Beiträge | capaul.com',
    description: 'Alle Beiträge von capaul.com: Englisch, Geschichte und Stundenplanung – Notizen und Praxiswissen aus dem Klassenzimmer.',
    canonical: 'blog.html',
  })}
<body>
${header('', 'Blog')}

  <main>
    <section class="inhalt wrap breit">
${skylt('Blog')}
      <h1>Alle Beiträge</h1>
      <p class="lead">Alles, was ich hier veröffentliche: Praxisberichte aus dem Englisch- und Geschichtsunterricht und Einblicke in die Stundenplanung an der Kantonsschule am Burggraben.</p>

      <div class="section" style="padding-bottom:0">
        <ul class="karten anim staffel">
${cards}
        </ul>
      </div>
    </section>
  </main>
${footer('')}`;
}

/* ---------- RSS-Feed ---------- */

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function rssDate(dateStr) {
  const d = new Date(dateStr + 'T09:00:00+01:00');
  const p = (n) => String(n).padStart(2, '0');
  return `${DAYS[d.getUTCDay()]}, ${p(d.getUTCDate())} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:00 GMT`;
}

function feedXml(posts) {
  const items = posts.map((p) => `    <item>
      <title>${p.data.title}</title>
      <link>https://example.com/beitraege/${p.data.slug}.html</link>
      <guid isPermaLink="true">https://example.com/beitraege/${p.data.slug}.html</guid>
      <pubDate>${rssDate(p.data.date)}</pubDate>
      <description>${p.data.excerpt}</description>
    </item>`).join('\n');
  const latest = posts[0] ? rssDate(posts[0].data.date) : '';
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>capaul.com | Englisch, Geschichte und Stundenplanung</title>
    <link>https://example.com/</link>
    <description>Notizen aus dem Klassenzimmer: Englisch, Geschichte und Stundenplanung an der Kantonsschule am Burggraben St. Gallen.</description>
    <language>de-DE</language>
    <lastBuildDate>${latest}</lastBuildDate>
${items}
  </channel>
</rss>
`;
}

/* ---------- index.html: Neueste Beiträge ---------- */

function injectNewest(posts) {
  const file = join(ROOT, 'index.html');
  let html = readFileSync(file, 'utf8');
  const cards = posts.slice(0, 3).map((p) => card(p, '')).join('\n');
  const re = /(<!-- NEUESTE:START[^>]*-->\n)[\s\S]*?(<!-- NEUESTE:END -->)/;
  if (!re.test(html)) throw new Error('NEUESTE-Marker in index.html nicht gefunden');
  html = html.replace(re, `$1${cards}\n        $2`);
  writeFileSync(file, html);
}

/* ---------- Hauptlauf ---------- */

const posts = readdirSync(POSTS_DIR)
  .filter((f) => f.endsWith('.md'))
  .map(parsePost)
  .sort((a, b) => (a.data.date < b.data.date ? 1 : -1)); // neueste zuerst

mkdirSync(join(ROOT, 'beitraege'), { recursive: true });
for (const p of posts) {
  writeFileSync(join(ROOT, 'beitraege', `${p.data.slug}.html`), articlePage(p));
}
writeFileSync(join(ROOT, 'blog.html'), blogPage(posts));
writeFileSync(join(ROOT, 'feed.xml'), feedXml(posts));
injectNewest(posts);

console.log(`build.mjs: ${posts.length} Beiträge generiert:`);
for (const p of posts) console.log(`  - beitraege/${p.data.slug}.html (${p.data.date})`);
console.log('  - blog.html, feed.xml, index.html (Neueste Beiträge) aktualisiert');
