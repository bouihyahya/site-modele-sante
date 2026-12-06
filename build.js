#!/usr/bin/env node
/*
 * Génère le site à partir de client.config.json et content/<langue>.json.
 * Usage : node build.js
 * Sortie : index.html + mentions-legales.html (langue par défaut, à la racine)
 *          <langue>/index.html + <langue>/mentions-legales.html (autres langues)
 *          sitemap.xml + robots.txt
 * Aucune dépendance : seulement Node.js.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'client.config.json'), 'utf8'));
const { site, cabinet, theme, images } = config;
const langs = site.languages;
const contents = Object.fromEntries(langs.map((l) => [l, JSON.parse(fs.readFileSync(path.join(ROOT, 'content', `${l}.json`), 'utf8'))]));

/* ---------- helpers ---------- */
const attr = (s) => String(s).replace(/&(?!(amp|lt|gt|quot|#\d+);)/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const text = (s) => String(s).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
const dirOf = (lang) => (lang === site.defaultLanguage ? '' : `${lang}/`);
const pageUrl = (lang, page = '') => site.url + dirOf(lang) + page;
const ltr = (s) => `<span dir="ltr">${s}</span>`;
const v = site.assetVersion ? `?v=${site.assetVersion}` : '';
const wa = (msg) => `https://wa.me/${cabinet.whatsapp}${msg ? `?text=${encodeURIComponent(msg)}` : ''}`;
const tel = `tel:${cabinet.phone}`;
const mapsLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cabinet.mapsQuery)}`;
const mapsEmbed = `https://www.google.com/maps?q=${encodeURIComponent(cabinet.mapsQuery)}&z=15&output=embed`;

const FONTS = {
  ltr: 'https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..500;1,9..144,300..500&family=Inter:wght@400;500;600&display=swap',
  rtl: 'https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400..600&family=IBM+Plex+Sans+Arabic:wght@300;400;500;600&display=swap',
};

const themeCss = `:root{--bg:${theme.bg};--bg-2:${theme.bg2};--ink:${theme.ink};--ink-soft:${theme.inkSoft};--accent:${theme.accent};--accent-light:${theme.accentLight};--dark:${theme.dark};--light:${theme.bg}}`;

const logoSvg = '<svg class="logo__mark" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="7.5"/><path d="M16 1.5v5M16 25.5v5"/></svg>';
const favicon = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='${theme.ink}'/><circle cx='32' cy='32' r='11' fill='none' stroke='${theme.bg}' stroke-width='4'/></svg>`)}`;

function head(c, { title, description, page, noindex }) {
  const p = c.lang === site.defaultLanguage ? '' : '../';
  const alternates = langs.map((l) => `  <link rel="alternate" hreflang="${l}" href="${pageUrl(l, page)}">`).join('\n');
  return `<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${text(title)}</title>
  <meta name="description" content="${attr(text(description))}">
  ${noindex ? '<meta name="robots" content="noindex">' : ''}
  <meta name="theme-color" content="${theme.bg}">
  <link rel="canonical" href="${pageUrl(c.lang, page)}">
${alternates}
  <link rel="alternate" hreflang="x-default" href="${pageUrl(site.defaultLanguage, page)}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${attr(text(c.meta.ogTitle))}">
  <meta property="og:description" content="${attr(text(c.meta.ogDescription))}">
  <meta property="og:image" content="${site.url}${images.hero.src}">
  <meta property="og:locale" content="${c.locale}">
  <link rel="icon" href="${favicon}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="${FONTS[c.dir]}" rel="stylesheet">
  ${page ? '' : `<link rel="preload" as="image" href="${p}${images.hero.src}">`}
  <link rel="stylesheet" href="${p}styles.css${v}">
  <style>${themeCss}</style>`;
}

function jsonLd(c) {
  const data = {
    '@context': 'https://schema.org',
    '@type': cabinet.schemaType,
    name: c.brand,
    description: text(c.meta.description),
    url: pageUrl(c.lang),
    image: site.url + images.hero.src,
    telephone: cabinet.phone,
    inLanguage: c.lang,
    address: {
      '@type': 'PostalAddress',
      streetAddress: cabinet.address.street,
      postalCode: cabinet.address.postalCode,
      addressLocality: cabinet.address.city,
      addressRegion: cabinet.address.region,
      addressCountry: cabinet.address.country,
    },
    openingHoursSpecification: cabinet.openingHours.map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: h.days, opens: h.opens, closes: h.closes })),
  };
  return `  <script type="application/ld+json">\n${JSON.stringify(data, null, 2)}\n  </script>`;
}

function langSwitch(c, page, cls) {
  return langs.filter((l) => l !== c.lang).map((l) => {
    const o = contents[l];
    const href = (c.lang === site.defaultLanguage ? '' : '../') + dirOf(l) + page;
    return `<a class="${cls}" href="${href || './'}" hreflang="${l}" lang="${l}" aria-label="${attr(c.ui.switchTo)}">${o.switchLabel}</a>`;
  }).join('');
}

function header(c) {
  const n = c.ui.nav;
  return `  <header class="header" data-header>
    <a class="logo" href="#top" aria-label="${attr(c.ui.homeLabel)}">
      ${logoSvg}
      <span class="logo__name">${c.logoName}</span>
      <span class="logo__sub">${c.ui.profession}</span>
    </a>
    <nav class="nav" aria-label="${attr(c.ui.navLabel)}">
      <a href="#soins">${n.soins}</a>
      <a href="#parcours">${n.parcours}</a>
      <a href="#cabinet">${n.cabinet}</a>
      <a href="#infos">${n.infos}</a>
      <a href="#faq">${n.faq}</a>
    </nav>
    ${langSwitch(c, '', 'lang')}
    <a class="btn btn--small" href="#rdv" data-magnetic><span>${c.ui.cta}</span></a>
    <button class="burger" type="button" aria-label="${attr(c.ui.openMenu)}" data-label-open="${attr(c.ui.openMenu)}" data-label-close="${attr(c.ui.closeMenu)}" aria-expanded="false" aria-controls="menu" data-burger>
      <span></span><span></span>
    </button>
  </header>

  <div class="menu" id="menu" data-menu hidden>
    <nav aria-label="${attr(c.ui.menuLabel)}">
      <a href="#soins">${n.soins}</a>
      <a href="#parcours">${n.parcours}</a>
      <a href="#cabinet">${n.cabinet}</a>
      <a href="#infos">${n.infos}</a>
      <a href="#faq">${n.faq}</a>
      <a href="#rdv">${n.rdv}</a>
    </nav>
    <p class="menu__foot">${c.ui.district} · <a href="${tel}">${ltr(cabinet.phoneDisplay)}</a> · ${langSwitch(c, '', 'menu__lang')}</p>
  </div>`;
}

function homePage(c) {
  const p = c.lang === site.defaultLanguage ? '' : '../';
  const img = (o) => `src="${p}${o.src}" width="${o.width}" height="${o.height}"`;
  const marqueeRow = c.marquee.map((m) => `<span>${m}</span><i></i>`).join('');
  const services = c.services.items.map((s, i) => {
    const im = images.services[i] || images.services[0];
    return `        <li class="soin" data-reveal data-img="${p}${im.src}">
          <span class="soin__num">${String(i + 1).padStart(2, '0')}</span>
          <h3 class="soin__title">${s.title}</h3>
          <p class="soin__desc">${s.desc}</p>
          <img class="soin__thumb" ${img(im)} alt="" loading="lazy">
        </li>`;
  }).join('\n');
  const steps = c.parcours.steps.map((s, i) => `        <li class="step" data-reveal>
          <span class="step__num">${String(i + 1).padStart(2, '0')}</span>
          <div>
            <h3>${s.title}</h3>
            <p>${s.text}</p>
          </div>
        </li>`).join('\n');
  const facts = c.praticien.facts.map((f) => `          <li><span>${f.label}</span>${f.value}</li>`).join('\n');
  const hours = c.infos.hours.map((h) => `            <dt>${h.days}</dt><dd>${h.time}</dd>`).join('\n');
  const faq = c.faq.items.map((f) => `        <div class="q" data-reveal>
          <button class="q__btn" type="button" aria-expanded="false">${f.q}<span class="q__icon" aria-hidden="true"></span></button>
          <div class="q__panel"><div><p>${f.a}</p></div></div>
        </div>`).join('\n');

  return `<!DOCTYPE html>
<html lang="${c.lang}" dir="${c.dir}" class="no-js">
${head(c, { title: c.meta.title, description: c.meta.description, page: '' })}
${jsonLd(c)}
</head>
<body>
  <a class="skip" href="#contenu">${c.ui.skip}</a>

  <div class="intro" aria-hidden="true">
    <div class="intro__mark"><span>${c.logoName}</span></div>
  </div>

${header(c)}

  <main id="contenu">
    <section class="hero" id="top">
      <div class="hero__text">
        <p class="eyebrow" data-reveal>${c.hero.eyebrow}</p>
        <h1 class="hero__title" data-split>${c.hero.title}</h1>
        <p class="hero__lead" data-reveal style="--d:.5s">${c.hero.lead}</p>
        <div class="hero__actions" data-reveal style="--d:.65s">
          <a class="btn" href="#rdv" data-magnetic><span>${c.ui.cta}</span></a>
          <a class="link" href="#soins">${c.hero.secondary} <span aria-hidden="true">${c.ui.arrowDown}</span></a>
        </div>
      </div>
      <figure class="hero__media">
        <div class="hero__img" data-parallax="0.08">
          <img ${img(images.hero)} alt="${attr(c.hero.imageAlt)}" fetchpriority="high">
        </div>
        <figcaption class="hero__meta">
${c.hero.meta.map((m) => `          <span>${m}</span>`).join('\n')}
        </figcaption>
      </figure>
    </section>

    <div class="marquee" aria-hidden="true">
      <div class="marquee__track">
        ${marqueeRow}
        ${marqueeRow}
      </div>
    </div>

    <section class="manifesto">
      <p class="eyebrow" data-reveal>${c.manifesto.eyebrow}</p>
      <p class="manifesto__text" data-scrub>${c.manifesto.text}</p>
    </section>

    <section class="soins" id="soins">
      <div class="section-head">
        <p class="eyebrow" data-reveal>${c.services.eyebrow}</p>
        <h2 class="h2" data-split>${c.services.title}</h2>
      </div>
      <ul class="soins__list" data-soins>
${services}
      </ul>
      <div class="soins__preview" aria-hidden="true" data-preview><img alt=""></div>
    </section>

    <section class="band" id="cabinet">
      <div class="band__img" data-parallax="0.1">
        <img ${img(images.cabinet)} alt="${attr(c.cabinet.imageAlt)}" loading="lazy">
      </div>
      <div class="band__caption">
        <p class="eyebrow eyebrow--light" data-reveal>${c.cabinet.eyebrow}</p>
        <h2 class="h2 h2--light" data-split>${c.cabinet.title}</h2>
        <p data-reveal style="--d:.3s">${c.cabinet.text}</p>
      </div>
    </section>

    <section class="parcours" id="parcours" data-parcours>
      <div class="parcours__aside">
        <p class="eyebrow" data-reveal>${c.parcours.eyebrow}</p>
        <h2 class="h2" data-split>${c.parcours.title}</h2>
        <figure class="parcours__img" data-reveal>
          <img ${img(images.parcours)} alt="${attr(c.parcours.imageAlt)}" loading="lazy">
        </figure>
      </div>
      <ol class="parcours__steps">
${steps}
      </ol>
    </section>

    <section class="praticien">
      <figure class="praticien__img" data-reveal>
        <div data-parallax="0.06"><img ${img(images.praticien)} alt="${attr(c.praticien.imageAlt)}" loading="lazy"></div>
      </figure>
      <div class="praticien__text">
        <p class="eyebrow" data-reveal>${c.praticien.eyebrow}</p>
        <h2 class="h2" data-split>${c.praticien.title}</h2>
        <p data-reveal>${c.praticien.bio}</p>
        <ul class="facts" data-reveal>
${facts}
        </ul>
      </div>
    </section>

    <section class="infos" id="infos">
      <div class="section-head">
        <p class="eyebrow" data-reveal>${c.infos.eyebrow}</p>
        <h2 class="h2" data-split>${c.infos.title}</h2>
      </div>
      <div class="infos__grid">
        <div class="info" data-reveal>
          <h3>${c.infos.addressTitle}</h3>
          <p>${c.infos.addressLines.join('<br>')}</p>
          <a class="link" href="${mapsLink}" target="_blank" rel="noopener">${c.infos.directions} <span aria-hidden="true">${c.ui.arrowOut}</span></a>
        </div>
        <div class="info" data-reveal style="--d:.08s">
          <h3>${c.infos.hoursTitle}</h3>
          <dl class="hours">
${hours}
          </dl>
        </div>
        <div class="info" data-reveal style="--d:.16s">
          <h3>${c.infos.coverageTitle}</h3>
          <p>${c.infos.coverage}</p>
        </div>
        <div class="info info--map" data-reveal style="--d:.24s" data-map data-src="${attr(mapsEmbed)}" data-title="${attr(c.infos.mapTitle)}">
          <div class="map__placeholder">
            <button class="btn btn--small" type="button" data-map-load><span>${c.infos.mapButton}</span></button>
            <p>${c.infos.mapNotice}</p>
          </div>
        </div>
      </div>
    </section>

    <section class="faq" id="faq">
      <div class="section-head">
        <p class="eyebrow" data-reveal>${c.faq.eyebrow}</p>
        <h2 class="h2" data-split>${c.faq.title}</h2>
      </div>
      <div class="faq__list" data-faq>
${faq}
      </div>
    </section>

    <section class="rdv" id="rdv">
      <p class="eyebrow eyebrow--light" data-reveal>${c.rdv.eyebrow}</p>
      <h2 class="rdv__title" data-split>${c.rdv.title}</h2>
      <p class="rdv__lead" data-reveal>${c.rdv.lead}</p>
      <div class="rdv__actions" data-reveal>
        <a class="btn btn--light" href="${tel}" data-magnetic><span>${c.rdv.callButton.replace('{phone}', ltr(cabinet.phoneDisplay))}</span></a>
        <a class="btn btn--ghost" href="${attr(wa(c.rdv.whatsappMessage))}" target="_blank" rel="noopener" data-magnetic><span>${c.rdv.whatsappButton}</span></a>
      </div>
    </section>
  </main>

${footer(c, p)}

  <div class="mbar" data-mbar>
    <a href="${tel}">${c.ui.call}</a>
    <a href="${attr(wa(c.rdv.whatsappMessage))}" target="_blank" rel="noopener">${c.ui.whatsapp}</a>
  </div>

  <script src="https://cdn.jsdelivr.net/npm/lenis@1.1.20/dist/lenis.min.js" defer></script>
  <script src="${p}main.js${v}" defer></script>
</body>
</html>
`;
}

function footer(c, p) {
  return `  <footer class="footer">
    <div class="footer__top">
      <a class="logo logo--light" href="#top" aria-label="${attr(c.ui.backToTop)}">
        ${logoSvg}
        <span class="logo__name">${c.logoName}</span>
      </a>
      <p>${c.footer.disclaimer}</p>
    </div>
    <div class="footer__bottom">
      <span>© <span data-year>${new Date().getFullYear()}</span> ${c.brand}</span>
      <a href="mentions-legales.html">${c.footer.legalLink}</a>
      ${site.demo ? `<span class="footer__demo">${c.footer.demo}</span>` : ''}
    </div>
  </footer>`;
}

function legalPage(c) {
  const p = c.lang === site.defaultLanguage ? '' : '../';
  const sections = c.legal.sections.map((s) => `${s.title ? `    <h2>${s.title}</h2>\n` : ''}    ${s.html}`).join('\n\n');
  return `<!DOCTYPE html>
<html lang="${c.lang}" dir="${c.dir}">
${head(c, { title: c.legal.metaTitle, description: c.meta.description, page: 'mentions-legales.html', noindex: true })}
</head>
<body class="page-legal">
  <header class="header is-scrolled">
    <a class="logo" href="./" aria-label="${attr(c.ui.homeLabel)}">
      ${logoSvg}
      <span class="logo__name">${c.logoName}</span>
    </a>
    ${langSwitch(c, 'mentions-legales.html', 'lang')}
    <a class="link" href="./">${c.ui.back}</a>
  </header>
  <main class="legal">
    <h1>${c.legal.title}</h1>
${sections}
  </main>
</body>
</html>
`;
}

/* ---------- write ---------- */
const written = [];
const write = (rel, content) => {
  const file = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  written.push(rel);
};

for (const lang of langs) {
  const c = contents[lang];
  write(dirOf(lang) + 'index.html', homePage(c));
  write(dirOf(lang) + 'mentions-legales.html', legalPage(c));
}

const today = new Date().toISOString().slice(0, 10);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${langs.map((l) => `  <url>
    <loc>${pageUrl(l)}</loc>
    <lastmod>${today}</lastmod>
${langs.map((a) => `    <xhtml:link rel="alternate" hreflang="${a}" href="${pageUrl(a)}"/>`).join('\n')}
  </url>`).join('\n')}
</urlset>
`);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site.url}sitemap.xml\n`);

console.log(`Site généré (${langs.join(', ')}) :\n  ${written.join('\n  ')}`);
