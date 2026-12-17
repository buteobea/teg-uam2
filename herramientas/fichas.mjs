/* Crea una página por cada miembro (persona/nombre-apellido) y por cada proyecto (investigacion/titulo),
   en español y en inglés, a partir de miembro.html y proyecto.html. Así, al compartir una ficha por
   WhatsApp, LinkedIn o correo, y en Google, sale su nombre, su texto y su imagen.
   Se ejecuta solo al publicar. Para probarlo: node herramientas/fichas.mjs
   Con --datos solo escribe la lista de personas en JSON (la usa tarjetas.py).  */
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const c = { window: {} }; vm.createContext(c); vm.runInContext(leer('datos.js'), c); const W = c.window;
const SITE = JSON.parse(leer('paginas/config.json')).sitio.replace(/\/?$/, '/');
const slug = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const limpio = s => String(s ?? '').replace(/\*\*|\[|\]\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
const corta = (s, n = 155) => s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…';
const PUESTO_EN = (() => { const m = leer('app.js').match(/const PUESTO_EN = (\{[^}]*\})/); return m ? vm.runInNewContext('(' + m[1] + ')') : {}; })();
const tr = (o, k, en) => en && o[k + '_en'] ? o[k + '_en'] : o[k] || '';
const puesto = (m, en) => m.antiguo ? (en ? 'Former member' : 'Antiguo miembro') : en && m.puesto_en ? m.puesto_en : String(m.puesto || '').split(' · ').filter(Boolean).map(x => en ? PUESTO_EN[x] || x : x).join(' · ') || (en ? 'Member' : 'Miembro');
const personas = (W.MIEMBROS || []).map(m => ({ id: slug(m.nombre), nombre: m.nombre, foto: m.foto && !/^https?:/.test(m.foto) ? m.foto : '', es: puesto(m, false), en: puesto(m, true) }));
if (process.argv.includes('--datos')) { console.log(JSON.stringify(personas)); process.exit(0); }

const fichas = [
  ...(W.MIEMBROS || []).map((m, i) => ({ dir: 'persona', base: 'miembro', id: personas[i].id, o: m,
    titulo: () => m.nombre + ' · TEG-UAM', desc: en => [puesto(m, en), tr(m, 'bio', en) || (en ? 'Terrestrial Ecology Group, Universidad Autónoma de Madrid' : 'Grupo de Ecología y Conservación de Ecosistemas Terrestres, Universidad Autónoma de Madrid')].join('. '),
    img: en => `img/tarjetas/${personas[i].id}${en ? '-en' : ''}.jpg`, h1: () => m.nombre,
    ld: en => ({ '@context': 'https://schema.org', '@type': 'Person', name: m.nombre, jobTitle: puesto(m, en), url: `${SITE}${en ? 'en/' : ''}persona/${personas[i].id}`, ...(personas[i].foto ? { image: SITE + personas[i].foto } : {}),
      ...(m.antiguo ? {} : { affiliation: { '@type': 'Organization', name: 'Universidad Autónoma de Madrid' } }), ...(m.orcid ? { sameAs: ['https://orcid.org/' + m.orcid] } : {}) }) })),
  ...(W.PROYECTOS || []).map(p => ({ dir: 'investigacion', base: 'proyecto', id: slug(p.t), o: p,
    titulo: en => limpio(tr(p, 't', en)).split(':')[0] + ' · TEG-UAM', desc: en => [limpio(tr(p, 't', en)), tr(p, 'resumen', en) || `${p.fin_ || ''} (${p.ini}–${p.fin})`].join('. '), h1: en => tr(p, 't', en) }))
];
for (const d of ['persona', 'investigacion', 'en/persona', 'en/investigacion']) { fs.rmSync(path.join(RAIZ, d), { recursive: true, force: true }); fs.mkdirSync(path.join(RAIZ, d), { recursive: true }); }
const cambia = (h, re, v) => { if (!re.test(h)) throw new Error('fichas.mjs: la plantilla ha cambiado y no se encuentra ' + re); return h.replace(re, () => v); };
// dirección anterior de quien ha cambiado de nombre en la web («antes» en MIEMBROS): lleva a la nueva
for (const m of W.MIEMBROS || []) if (m.antes) for (const p of ['', 'en/']) { const u = `${SITE}${p}persona/${slug(m.nombre)}`;
  fs.writeFileSync(path.join(RAIZ, p, 'persona', slug(m.antes) + '.html'), `<!DOCTYPE html><html lang="${p ? 'en' : 'es'}"><head><meta charset="utf-8"><title>${esc(m.nombre)} · TEG-UAM</title><link rel="canonical" href="${u}"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${slug(m.nombre)}"></head><body><a href="${slug(m.nombre)}">${esc(m.nombre)}</a></body></html>\n`); }
const vistas = new Set(); let n = 0;
for (const f of fichas) {
  const ruta = `${f.dir}/${f.id}`; if (vistas.has(ruta)) continue; vistas.add(ruta);
  for (const en of [false, true]) {
    const t = esc(f.titulo(en)), d = esc(corta(limpio(f.desc(en)))), u = SITE + (en ? 'en/' : '') + ruta, img = f.img && fs.existsSync(path.join(RAIZ, f.img(en))) ? f.img(en) : '';
    let h = leer((en ? 'en/' : '') + f.base + '.html');
    h = cambia(h, /<meta charset="utf-8">/, '<meta charset="utf-8">\n<base href="../">');
    h = cambia(h, /<title>[^<]*<\/title>/, `<title>${t}</title>`);
    h = cambia(h, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${d}">`);
    h = cambia(h, /<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${t}">`);
    h = cambia(h, /<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${d}">`);
    h = cambia(h, /<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${u}">`);
    h = cambia(h, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${u}">`);
    h = cambia(h, /hreflang="es" href="[^"]*"/, `hreflang="es" href="${SITE}${ruta}"`);
    h = cambia(h, /hreflang="en" href="[^"]*"/, `hreflang="en" href="${SITE}en/${ruta}"`);
    h = cambia(h, /hreflang="x-default" href="[^"]*"/, `hreflang="x-default" href="${SITE}${ruta}"`);
    if (img) { h = cambia(h, /<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${SITE}${img}">`); h = cambia(h, /<meta property="og:image:alt" content="[^"]*">/, `<meta property="og:image:alt" content="${esc(f.h1(en))} · TEG-UAM">`); }
    if (f.ld) h = cambia(h, /<\/head>/, `<script type="application/ld+json">${JSON.stringify(f.ld(en)).replace(/</g, '\\u003c')}</script>\n</head>`);
    h = cambia(h, /<body data-page="([^"]*)">/, `<body data-page="${f.base}" data-ficha="${ruta}">`);
    h = cambia(h, /(<h1 id="(?:mname|ptitle)"[^>]*>)<\/h1>/, (h.match(/<h1 id="(?:mname|ptitle)"[^>]*>/) || [''])[0] + esc(f.h1(en)) + '</h1>');
    fs.writeFileSync(path.join(RAIZ, en ? 'en' : '', ruta + '.html'), h); n++;
  }
}
console.log(`✓ ${n} fichas (${vistas.size} en español y en inglés).`);
