/* =====================================================================
   PUBLICACIONES MÁS COMPLETAS (una vez al mes)
   ---------------------------------------------------------------------
   Para cada publicación con DOI (datos.js y datos-auto.js):
     · acceso abierto: si se puede leer gratis y el enlace a la versión abierta
       (OpenAlex, que usa los datos de Unpaywall);
     · resumen (abstract), que la web muestra al pulsar «Resumen»;
     · cuartil de la revista según SCImago (SJR) en el año de publicación,
       solo si en datos.js no se ha puesto ya a mano. Los cuartiles salen de
       herramientas/sjr-cuartiles.json (todas las revistas, desde 1999): SCImago
       no deja descargar desde los servidores de GitHub, así que esa tabla se
       añade a mano una vez al año con herramientas/actualizar-sjr.mjs.
   Escribe datos-extra.js (acceso abierto y cuartil) y resumenes.json
   (resúmenes; la web solo lo descarga si alguien abre uno). Lo que está
   escrito a mano en datos.js siempre tiene prioridad.
   ===================================================================== */
import fs from 'node:fs';
import { cargar, ruta, normDoi, pedir, hoy, informe, esPrincipal } from './lib/comun.mjs';
import { terminar } from './lib/comun.mjs';

const MAIL = process.env.OPENALEX_EMAIL || '';
const resumenDe = inv => { if (!inv) return ''; const p = []; for (const [w, pos] of Object.entries(inv)) for (const i of pos) p[i] = w; return p.join(' ').replace(/\s+/g, ' ').trim(); };

/** Cuartiles de SCImago: { issn → 'Q1' } a partir de su descarga pública (CSV separado por ;). */
export function leerSJR(csv) {
  const out = {}; const lineas = String(csv || '').split(/\r?\n/); if (lineas.length < 2) return out;
  const cab = lineas[0].split(';').map(s => s.replace(/"/g, '').trim()); const iI = cab.findIndex(c => /^issn$/i.test(c)), iQ = cab.findIndex(c => /best quartile/i.test(c));
  if (iI < 0 || iQ < 0) return out;
  for (const l of lineas.slice(1)) { const c = l.match(/("([^"]|"")*"|[^;]*)(;|$)/g)?.map(x => x.replace(/;$/, '').replace(/^"|"$/g, '').replace(/""/g, '"')) || [];
    const q = (c[iQ] || '').trim(); if (!/^Q[1-4]$/.test(q)) continue;
    for (const issn of String(c[iI] || '').split(',').map(s => s.trim().replace(/-/g, '').toUpperCase()).filter(Boolean)) out[issn] = q; }
  return out;
}

/** Tabla de cuartiles: { desde, n, issn: { '00280836': '111111111' } } (una cifra por año; - = sin dato). */
export function tablaSJR() {
  try { const t = JSON.parse(fs.readFileSync(ruta('herramientas/sjr-cuartiles.json'), 'utf8')); t.n = Object.values(t.issn)[0]?.length || 0; return t; }
  catch (e) { return { desde: 2017, n: 0, issn: {} }; }
}
/** Mejor cuartil de la revista en el año de publicación. Si ese año no consta, vale el más cercano hasta 2 años de distancia:
    más lejos no se pone, porque la revista no estaba en SCImago cuando salió el artículo. */
export function cuartil(T, issns, anio) {
  if (!T.n) return null; const ult = T.desde + T.n - 1;
  const y = Math.min(Math.max(+anio || ult, T.desde), ult);
  for (const issn of issns) { const s = T.issn[issn]; if (!s) continue;
    for (let k = 0; k <= 2; k++) for (const yy of [y - k, y + k]) { if (yy < T.desde || yy > ult) continue; const c = s[yy - T.desde]; if (/[1-4]/.test(c)) return { q: 'Q' + c, anio: yy }; } }
  return null;
}

export async function main({ pedirFn = pedir, escribir = true } = {}) {
  const W = cargar(), A = cargar(ruta('datos-auto.js'));
  const pubs = [...(W.PUBLICACIONES || []), ...(A.PUBLICACIONES_AUTO || [])].filter(p => p.doi);
  const dois = [...new Set(pubs.map(p => normDoi(p.doi)))];
  const extra = {}, resumenes = {}, issnDe = {}, anioDe = {};
  for (let i = 0; i < dois.length; i += 40) {
    const lote = dois.slice(i, i + 40);
    const j = await pedirFn(`https://api.openalex.org/works?filter=doi:${lote.map(encodeURIComponent).join('|')}&per-page=50&select=doi,publication_year,open_access,best_oa_location,primary_location,abstract_inverted_index${MAIL ? '&mailto=' + encodeURIComponent(MAIL) : ''}`, { json: true });
    for (const w of j?.results || []) {
      const d = normDoi(w.doi); const oa = w.open_access || {}; anioDe[d] = w.publication_year;
      extra[d] = { oa: !!oa.is_oa };
      const url = w.best_oa_location?.pdf_url || w.best_oa_location?.landing_page_url || oa.oa_url;
      if (oa.is_oa && url) extra[d].oa_url = url;
      const ab = resumenDe(w.abstract_inverted_index); if (ab.length > 80) resumenes[d] = ab.slice(0, 4000);
      const src = w.primary_location?.source; if (src) issnDe[d] = [src.issn_l, ...(src.issn || [])].filter(Boolean).map(s => s.replace(/-/g, '').toUpperCase());
    }
  }
  // cuartiles (SCImago) del año de publicación, desde la tabla guardada en el repositorio
  const T = tablaSJR(); const anterior = cargar(ruta('datos-extra.js')).PUB_EXTRA || {};
  const anioPub = Object.fromEntries(pubs.map(p => [normDoi(p.doi), +p.a]));
  let nQ = 0;
  for (const d of Object.keys(extra)) {
    const r = cuartil(T, issnDe[d] || [], anioPub[d] || anioDe[d]);
    if (r) { extra[d].q = r.q; extra[d].q_fuente = `SJR ${r.anio}`; nQ++; }
    else if (anterior.pubs?.[d]?.q) { extra[d].q = anterior.pubs[d].q; extra[d].q_fuente = anterior.pubs[d].q_fuente; }
  }
  const anioSJR = T.desde + T.n - 1;
  const nOA = Object.values(extra).filter(x => x.oa).length;
  if (escribir) {
    fs.writeFileSync(ruta('datos-extra.js'), '/* Acceso abierto y cuartil de cada publicación (OpenAlex y SCImago). Se actualiza solo una vez al mes\n   (herramientas/auto-publicaciones-extra.mjs). No hace falta editarlo: lo escrito en datos.js tiene prioridad. */\nwindow.PUB_EXTRA = ' + JSON.stringify({ fecha: hoy(), sjr: anioSJR, pubs: extra }) + ';\n');
    fs.writeFileSync(ruta('resumenes.json'), JSON.stringify(resumenes));
  }
  informe({ resumen: [`${Object.keys(extra).length} publicaciones revisadas en OpenAlex: ${nOA} en acceso abierto, ${Object.keys(resumenes).length} con resumen`, anioSJR ? `${nQ} cuartiles según SCImago ${anioSJR}` : 'SCImago no respondió: se mantienen los cuartiles anteriores'] });
  return { extra, resumenes };
}
if (esPrincipal(import.meta.url)) main().catch(terminar);
