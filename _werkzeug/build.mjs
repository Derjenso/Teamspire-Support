#!/usr/bin/env node
// Baut die Teamspire-Webseite (statisches HTML, DE/EN) aus den Bausteinen in _werkzeug/inhalt/.
//
//   node _werkzeug/build.mjs                       Seiten neu erzeugen
//   node _werkzeug/build.mjs --legal <legal.ts>    zuerst Datenschutz, Nutzungsbedingungen und
//                                                  Impressum aus der App (src/data/legal.ts) übernehmen
//
// Nichts installieren nötig (nur Node ≥ 18). Ausgabe landet direkt im Repo-Ordner, den GitHub Pages
// ausliefert. Alle Links sind relativ, die Seite läuft also unter der eigenen Domain https://www.teamspire.de/
// genauso wie unter https://derjenso.github.io/Teamspire-Support/ (leitet nach dem Umzug weiter). SITE unten bestimmt Vorschaubilder, canonical,
// sitemap.xml und die Links der 404-Seite – siehe _werkzeug/LIESMICH.md.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(HERE, '..');
const INHALT = path.join(HERE, 'inhalt');

// ---------------------------------------------------------------------------------------------
// Einstellungen
// ---------------------------------------------------------------------------------------------
/** Volle Adresse der Seite mit / am Ende (eigene Domain seit dem Umzug, Datei CNAME im Repo). */
const SITE = 'https://www.teamspire.de/';
/** Start im App Store (Europe/Berlin). Vorher zeigt die Seite den Countdown. */
const LAUNCH = '2026-12-22T20:00:00+01:00'; // App seit 22.12. abends im App Store
/** Ab hier gilt die normale Gratiszeit (2 Wochen) statt „Zum Start 1 Monat gratis“ (Abschluss bis 07.01.2027). */
const PAID = '2027-01-08T00:00:00+01:00';
/** App-Store-Link, z. B. 'https://apps.apple.com/de/app/id1234567890' (Apple-ID aus App Store Connect). Leer = kein Link. */
const APP_STORE_URL = 'https://apps.apple.com/de/app/teamspire-coach-community/id6830522981';
/** Apple-ID aus dem Link, für das Safari-Banner „Laden“ auf iPhone und iPad. */
const APP_ID = (APP_STORE_URL.match(/id(\d+)/) || [])[1] || '';
/** Start von Teamspire – Player im App Store (Europe/Berlin), z. B. '2027-01-20T00:00:00+01:00'. Leer = Seite /player/ zeigt „Bald“. */
const PLAYER_LAUNCH = '';
/** App-Store-Link von Teamspire – Player. Leer = nach dem Start Hinweis „Im App Store suchen“. */
const PLAYER_STORE_URL = '';
const CONTACT = 'support@teamspire.de';
const INSTAGRAM = 'https://www.instagram.com/teamspireapp/';
/** Fester Teil im Dateinamen von CSS/JS, damit Browser nach Änderungen neu laden. */
const VERSION = crypto.createHash('md5')
  .update(fs.readFileSync(path.join(OUT, 'assets/site.css')) + fs.readFileSync(path.join(OUT, 'assets/site.js')))
  .digest('hex').slice(0, 8);

// ---------------------------------------------------------------------------------------------
// Hilfen
// ---------------------------------------------------------------------------------------------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const both = (de, en, tag = 'span', cls = '') =>
  `<${tag} lang="de"${cls ? ` class="${cls}"` : ''}>${de}</${tag}><${tag} lang="en"${cls ? ` class="${cls}"` : ''}>${en}</${tag}>`;

function readPart(file) {
  const src = fs.readFileSync(path.join(INHALT, file), 'utf8');
  const m = src.match(/^<!--meta\n([\s\S]*?)\n-->\n/);
  if (!m) throw new Error(`${file}: <!--meta … --> fehlt`);
  const meta = JSON.parse(m[1]);
  const rest = src.slice(m[0].length);
  const part = (name) => {
    const i = rest.indexOf(`<!--${name}-->`);
    if (i < 0) return '';
    const after = rest.slice(i + name.length + 7);
    const j = after.search(/<!--(head|body|scripts)-->/);
    return (j < 0 ? after : after.slice(0, j)).trim();
  };
  return { meta, head: part('head'), body: part('body'), scripts: part('scripts'), raw: src };
}

// ---------------------------------------------------------------------------------------------
// Gemeinsame Teile
// ---------------------------------------------------------------------------------------------
const ICON = {
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
};

const NAV = [
  { id: 'funktionen', href: 'funktionen/', de: 'Funktionen', en: 'Features' },
  { id: 'player', href: 'player/', de: 'Player', en: 'Player' },
  { id: 'abos', href: 'abos/', de: 'Abos', en: 'Plans' },
  { id: 'neuigkeiten', href: 'neuigkeiten/', de: 'Neuigkeiten', en: 'News' },
  { id: 'support', href: 'support/', de: 'Support', en: 'Support' },
];

/** Knopf zum App Store: vor dem Start Hinweis, danach Link (oder Name, solange APP_STORE_URL leer ist). */
function storeButton(R, cls = '') {
  const pre = `<a class="store soon ${cls}" href="${R}#start" data-ph="pre">${ICON.download}<span>${both('<small>Ab 23. Dezember</small><strong>im App Store</strong>', '<small>From December 23</small><strong>on the App Store</strong>')}</span></a>`;
  const live = APP_STORE_URL
    ? `<a class="store ${cls}" href="${APP_STORE_URL}" rel="noopener" data-ph="free paid">${ICON.download}<span>${both('<small>Jetzt laden im</small><strong>App Store</strong>', '<small>Download on the</small><strong>App Store</strong>')}</span></a>`
    : `<span class="store ${cls}" data-ph="free paid">${ICON.download}<span>${both('<small>Im App Store suchen:</small><strong>Teamspire - Coach</strong>', '<small>Search the App Store for</small><strong>Teamspire - Coach</strong>')}</span></span>`;
  return pre + live;
}

/** Knopf zum App Store für Teamspire – Player (Seite /player/, Umschaltung über data-pl). */
function playerStoreButton() {
  const soon = `<span class="store soon" data-pl="soon">${ICON.download}<span>${both('<small>Bald</small><strong>im App Store</strong>', '<small>Coming soon</small><strong>to the App Store</strong>')}</span></span>`;
  const live = PLAYER_STORE_URL
    ? `<a class="store" href="${PLAYER_STORE_URL}" rel="noopener" data-pl="live">${ICON.download}<span>${both('<small>Jetzt laden im</small><strong>App Store</strong>', '<small>Download on the</small><strong>App Store</strong>')}</span></a>`
    : `<span class="store" data-pl="live">${ICON.download}<span>${both('<small>Im App Store suchen:</small><strong>Teamspire - Player</strong>', '<small>Search the App Store for</small><strong>Teamspire - Player</strong>')}</span></span>`;
  return soon + live;
}

const LANG_JS = `(function(){var d=document.documentElement,l,q;try{q=new URLSearchParams(location.search);l=q.get('lang')}catch(e){}
if(l!=='de'&&l!=='en'){try{l=localStorage.getItem('coachly-lang')}catch(e){}}
if(l!=='de'&&l!=='en'){var ls=navigator.languages||[navigator.language||''];l='en';for(var i=0;i<ls.length;i++){var c=String(ls[i]).slice(0,2).toLowerCase();if(c==='de'||c==='en'){l=c;break}}}
d.setAttribute('data-lang',l);d.lang=l;
var n=Date.now(),p=n<Date.parse(d.getAttribute('data-launch'))?'pre':n<Date.parse(d.getAttribute('data-paid'))?'free':'paid',o=q&&q.get('phase');
if(o==='pre'||o==='free'||o==='paid')p=o;d.setAttribute('data-phase',p);})();`;

const PHASE_CSS = ['pre', 'free', 'paid']
  .map((p) => `html[data-phase="${p}"] [data-ph]:not([data-ph~="${p}"])`)
  .join(',') + '{display:none!important}';

function layout({ meta, head = '', body, scripts = '' }, depth, opts = {}) {
  const R = opts.base ? new URL(SITE).pathname : '../'.repeat(depth);
  const fill = (s) => s.replaceAll('{{ROOT}}', R).replaceAll('{{IMG}}', `${R}assets/img/`).replaceAll('{{SITE}}', SITE)
    .replaceAll('{{CONTACT}}', CONTACT).replaceAll('{{STORE_URL}}', APP_STORE_URL).replaceAll('{{STORE}}', storeButton(R)).replaceAll('{{STORE_BIG}}', storeButton(R, 'big'))
    .replaceAll('{{PLAYER_LAUNCH}}', PLAYER_LAUNCH).replaceAll('{{PLAYER_STORE}}', playerStoreButton());
  const nav = NAV.map((n) => `<a href="${R}${n.href}"${meta.nav === n.id ? ' aria-current="page"' : ''}>${both(n.de, n.en)}</a>`).join('');
  const canonical = meta.path === undefined ? '' : `<link rel="canonical" href="${SITE}${meta.path}">\n`;
  const og = /og:title/.test(head) ? '' : `<meta property="og:type" content="website">
<meta property="og:site_name" content="Teamspire">
<meta property="og:title" content="${esc(meta.titleDe)}">
<meta property="og:description" content="${esc(meta.descDe)}">
<meta property="og:image" content="${SITE}og-image.png">
`;
  return `<!doctype html>
<html lang="de" data-lang="de" data-phase="pre" data-launch="${LAUNCH}" data-paid="${PAID}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(meta.titleDe)}</title>
<meta name="title-de" content="${esc(meta.titleDe)}">
<meta name="title-en" content="${esc(meta.titleEn)}">
<meta name="description" content="${esc(meta.descDe)}">
<meta name="theme-color" content="#0A0E13">${APP_ID ? `\n<meta name="apple-itunes-app" content="app-id=${APP_ID}">` : ''}
<meta name="color-scheme" content="dark">
${canonical}<link rel="icon" type="image/png" href="${R}favicon.png">
<link rel="apple-touch-icon" href="${R}apple-touch-icon.png">
<link rel="preload" href="${R}assets/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${R}assets/site.css?v=${VERSION}">
<style>${PHASE_CSS}</style>
${og}${fill(head)}
<script>${LANG_JS}</script>
</head>
<body>
<a class="skip" href="#inhalt">${both('Zum Inhalt', 'Skip to content')}</a>
<header class="top"><div class="wrap">
<a class="brand" href="${R}"><img class="logo" src="${R}assets/img/logo.svg" alt="" width="34" height="34"><b>team<span>spire</span></b></a>
<nav class="main" aria-label="Hauptmenü">${nav}</nav>
<div class="spacer"></div>
<div class="langs" role="group" aria-label="Sprache / Language"><a href="?lang=de" data-set="de" hreflang="de">DE</a><a href="?lang=en" data-set="en" hreflang="en">EN</a></div>
<a class="btn small cta" href="${R}#start" data-ph="pre">${both('Start am 23.12.', 'Launch Dec 23')}</a>
<a class="btn small cta" href="${APP_STORE_URL || `${R}#start`}" data-ph="free paid">${both('App laden', 'Get the app')}</a>
<button class="menu-btn" type="button" aria-expanded="false" aria-label="Menü / Menu">${ICON.menu}</button>
</div></header>
<main id="inhalt"${opts.mainClass ? ` class="${opts.mainClass}"` : ''}>
${fill(body)}
</main>
<footer class="site"><div class="wrap">
<div class="cols">
<div><a class="brand" href="${R}"><img class="logo" src="${R}assets/img/logo.svg" alt="" width="34" height="34"><b>team<span>spire</span></b></a>
${both('Dein Trainerbüro in der Hosentasche. Für iPhone, iPad und Apple Watch.', 'Your coaching office in your pocket. For iPhone, iPad and Apple Watch.', 'p')}
<p><a href="${INSTAGRAM}" rel="noopener">Instagram @teamspireapp</a></p></div>
<div><h4>${both('Teamspire', 'Teamspire')}</h4><ul>
<li><a href="${R}funktionen/">${both('Funktionen', 'Features')}</a></li>
<li><a href="${R}funktionen/#watch">${both('Apple Watch', 'Apple Watch')}</a></li>
<li><a href="${R}player/">${both('Teamspire – Player', 'Teamspire – Player')}</a></li>
<li><a href="${R}abos/">${both('Abos', 'Plans')}</a></li>
<li><a href="${R}neuigkeiten/">${both('Neuigkeiten', 'News')}</a></li></ul></div>
<div><h4>${both('Hilfe', 'Help')}</h4><ul>
<li><a href="${R}support/">${both('Support &amp; FAQ', 'Support &amp; FAQ')}</a></li>
<li><a href="${R}support/#ich-habe-mein-passwort-vergessen">${both('Passwort vergessen', 'Forgot password')}</a></li>
<li><a href="mailto:${CONTACT}">${CONTACT}</a></li></ul></div>
<div><h4>${both('Rechtliches', 'Legal')}</h4><ul>
<li><a href="${R}datenschutz/">${both('Datenschutz', 'Privacy')}</a></li>
<li><a href="${R}nutzungsbedingungen/">${both('Nutzungsbedingungen', 'Terms of use')}</a></li>
<li><a href="${R}impressum/">${both('Impressum', 'Legal notice')}</a></li></ul></div>
</div>
<div class="fine"><span>© 2027 Teamspire · Höfer2 Digital GbR</span>${both('Apple, iPhone, iPad und Apple Watch sind Marken der Apple Inc.', 'Apple, iPhone, iPad and Apple Watch are trademarks of Apple Inc.')}</div>
</div></footer>
<script src="${R}assets/site.js?v=${VERSION}" defer></script>
${fill(scripts)}
</body>
</html>
`;
}

// ---------------------------------------------------------------------------------------------
// Rechtstexte aus der App übernehmen (--legal)
// ---------------------------------------------------------------------------------------------
function importLegal(legalPath) {
  const src = fs.readFileSync(legalPath, 'utf8');
  const start = src.indexOf('const DOCS: LegalDocSource[] = ');
  const end = src.indexOf('];', src.indexOf('export interface LegalSection') - 40);
  if (start < 0 || end < 0) throw new Error('DOCS in legal.ts nicht gefunden');
  // eslint-disable-next-line no-new-func
  const DOCS = new Function(`return ${src.slice(start + 'const DOCS: LegalDocSource[] = '.length, end + 1)};`)();
  const DRAFT = /export const LEGAL_DRAFT = true/.test(src);
  const UPDATED = (src.match(/LEGAL_UPDATED = '([\d-]+)'/) || [])[1] || '';
  const marks = (html) => {
    let out = '', depth = 0;
    for (const ch of html) {
      if (ch === '[') { if (depth === 0) out += '<mark class="ph">'; depth++; out += ch; }
      else if (ch === ']' && depth > 0) { out += ch; depth--; if (depth === 0) out += '</mark>'; }
      else out += ch;
    }
    return out + (depth > 0 ? '</mark>' : '');
  };
  const rich = (text) => text.split('\n\n').map((para) => {
    const lines = para.split('\n');
    const li = (l) => `<li>${marks(esc(l.slice(2)))}</li>`;
    if (lines.every((l) => l.startsWith('• '))) return `<ul>${lines.map(li).join('')}</ul>`;
    const fb = lines.findIndex((l) => l.startsWith('• '));
    if (fb > 0 && lines.slice(fb).every((l) => l.startsWith('• ')))
      return `<p>${lines.slice(0, fb).map((l) => marks(esc(l))).join('<br>')}</p><ul>${lines.slice(fb).map(li).join('')}</ul>`;
    return `<p>${lines.map((l) => marks(esc(l))).join('<br>')}</p>`;
  }).join('\n');
  const fmt = (iso, l) => {
    const [y, m, d] = iso.split('-').map(Number);
    return l === 'de' ? `${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.${y}`
      : new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
  };
  for (const id of ['datenschutz', 'nutzungsbedingungen', 'impressum']) {
    const d = DOCS.find((x) => x.id === id);
    if (!d) throw new Error(`${id} fehlt in legal.ts`);
    const body = `<div class="legal">
${both(esc(d.title.de), esc(d.title.en), 'h1')}
${UPDATED ? both(`Stand: ${fmt(UPDATED, 'de')}`, `Last updated: ${fmt(UPDATED, 'en')}`, 'p', 'meta') : ''}
<div style="height:16px"></div>
${DRAFT ? both('Entwurf: Hervorgehobene Angaben in [eckigen Klammern] werden noch ergänzt.', 'Draft: highlighted details in [square brackets] are still being completed.', 'div', 'draft') : ''}
${both(rich(d.intro.de), rich(d.intro.en), 'div')}
${d.sections.map((s) => `<section>${both(marks(esc(s.heading.de)), marks(esc(s.heading.en)), 'h2')}${both(rich(s.body.de), rich(s.body.en), 'div')}</section>`).join('\n')}
</div>`;
    const file = `${id}.html`;
    const p = readPart(file);
    const out = p.raw.replace(/<!--body-->[\s\S]*?(?=<!--scripts-->|$)/, `<!--body-->\n${body}\n`);
    fs.writeFileSync(path.join(INHALT, file), out);
    console.log('Rechtstext übernommen:', file);
  }
}

// ---------------------------------------------------------------------------------------------
// Seiten schreiben
// ---------------------------------------------------------------------------------------------
const li = process.argv.indexOf('--legal');
if (li > 0) importLegal(process.argv[li + 1]);

const write = (rel, html) => {
  const f = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, html);
  console.log('geschrieben', rel);
};

const PAGES = [
  ['start.html', '', {}],
  ['funktionen.html', 'funktionen/', {}],
  ['player.html', 'player/', {}],
  ['abos.html', 'abos/', {}],
  ['neuigkeiten.html', 'neuigkeiten/', {}],
  ['support.html', 'support/', {}],
  ['datenschutz.html', 'datenschutz/', { mainClass: 'page' }],
  ['nutzungsbedingungen.html', 'nutzungsbedingungen/', { mainClass: 'page' }],
  ['impressum.html', 'impressum/', { mainClass: 'page' }],
  ['teilen.html', 'teilen/', { mainClass: 'page' }],
  ['einladung.html', 'einladung/', { mainClass: 'page' }],
  ['reset-password.html', 'reset-password/', { mainClass: 'page' }],
  ['confirm-email.html', 'confirm-email/', { mainClass: 'page' }],
];
const sitemap = [];
for (const [file, rel, opts] of PAGES) {
  const p = readPart(file);
  const depth = rel ? rel.split('/').filter(Boolean).length : 0;
  if (opts.mainClass === 'page') p.body = `<div class="wrap narrow">\n${p.body}\n</div>`;
  write(`${rel}index.html`, layout(p, depth, opts));
  if (!/noindex/.test(p.head)) sitemap.push(SITE + rel);
}
// 404: wird unter jeder Tiefe ausgeliefert, daher Links ab der Wurzel der Seite (Pfad aus SITE)
write('404.html', layout(readPart('404.html'), 0, { base: true, mainClass: 'page' }));
// Englische Kurzadressen
for (const [alias, target] of [['privacy', 'datenschutz'], ['terms', 'nutzungsbedingungen'], ['legal-notice', 'impressum']]) {
  write(`${alias}/index.html`, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Teamspire</title><meta http-equiv="refresh" content="0; url=../${target}/?lang=en"><link rel="canonical" href="${SITE}${target}/"></head><body style="background:#0A0E13;color:#F2F5F8;font-family:sans-serif"><p><a style="color:#3CE87A" href="../${target}/?lang=en">Continue</a></p></body></html>\n`);
}
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /intern/\nSitemap: ${SITE}sitemap.xml\n`);
