/* =====================================================================
   PUBLICACIONES MÁS COMPLETAS (una vez al mes)
   ---------------------------------------------------------------------
   Para cada publicación con DOI (datos.js y datos-auto.js):
     · acceso abierto: si se puede leer gratis y el enlace a la versión abierta
       (OpenAlex, que usa los datos de Unpaywall);
     · resumen (abstract), que la web muestra al pulsar «Resumen»;
     · cuartil de la revista según SCImago (SJR), solo si en datos.js no
       se ha puesto ya a mano.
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

export async function main({ pedirFn = pedir, escribir = true } = {}) {
  const W = cargar(), A = cargar(ruta('datos-auto.js'));
  const pubs = [...(W.PUBLICACIONES || []), ...(A.PUBLICACIONES_AUTO || [])].filter(p => p.doi);
  const dois = [...new Set(pubs.map(p => normDoi(p.doi)))];
  const extra = {}, resumenes = {}, issnDe = {};
  for (let i = 0; i < dois.length; i += 40) {
    const lote = dois.slice(i, i + 40);
    const j = await pedirFn(`https://api.openalex.org/works?filter=doi:${lote.map(encodeURIComponent).join('|')}&per-page=50&select=doi,open_access,best_oa_location,primary_location,abstract_inverted_index${MAIL ? '&mailto=' + encodeURIComponent(MAIL) : ''}`, { json: true });
    for (const w of j?.results || []) {
      const d = normDoi(w.doi); const oa = w.open_access || {};
      extra[d] = { oa: !!oa.is_oa };
      const url = w.best_oa_location?.pdf_url || w.best_oa_location?.landing_page_url || oa.oa_url;
      if (oa.is_oa && url) extra[d].oa_url = url;
      const ab = resumenDe(w.abstract_inverted_index); if (ab.length > 80) resumenes[d] = ab.slice(0, 4000);
      const src = w.primary_location?.source; if (src) issnDe[d] = [src.issn_l, ...(src.issn || [])].filter(Boolean).map(s => s.replace(/-/g, '').toUpperCase());
    }
  }
  // cuartiles (SCImago): se intenta con el último año disponible; si la descarga falla, se dejan los anteriores
  let sjr = {}, anioSJR = null; const anterior = cargar(ruta('datos-extra.js')).PUB_EXTRA || {};
  for (let y = new Date().getFullYear() - 1; y >= new Date().getFullYear() - 3 && !anioSJR; y--) {
    try { const csv = await pedirFn(`https://www.scimagojr.com/journalrank.php?out=xls&year=${y}`); const t = leerSJR(csv); if (Object.keys(t).length > 1000) { sjr = t; anioSJR = y; } } catch (e) { /* siguiente año */ }
  }
  let nQ = 0;
  for (const d of Object.keys(extra)) {
    const q = (issnDe[d] || []).map(i => sjr[i]).find(Boolean);
    if (q) { extra[d].q = q; extra[d].q_fuente = `SJR ${anioSJR}`; nQ++; }
    else if (anterior.pubs?.[d]?.q) { extra[d].q = anterior.pubs[d].q; extra[d].q_fuente = anterior.pubs[d].q_fuente; }
  }
  const nOA = Object.values(extra).filter(x => x.oa).length;
  if (escribir) {
    fs.writeFileSync(ruta('datos-extra.js'), '/* Acceso abierto y cuartil de cada publicación (OpenAlex y SCImago). Se actualiza solo una vez al mes\n   (herramientas/auto-publicaciones-extra.mjs). No hace falta editarlo: lo escrito en datos.js tiene prioridad. */\nwindow.PUB_EXTRA = ' + JSON.stringify({ fecha: hoy(), sjr: anioSJR, pubs: extra }) + ';\n');
    fs.writeFileSync(ruta('resumenes.json'), JSON.stringify(resumenes));
  }
  informe({ resumen: [`${Object.keys(extra).length} publicaciones revisadas en OpenAlex: ${nOA} en acceso abierto, ${Object.keys(resumenes).length} con resumen`, anioSJR ? `${nQ} cuartiles según SCImago ${anioSJR}` : 'SCImago no respondió: se mantienen los cuartiles anteriores'] });
  return { extra, resumenes };
}
if (esPrincipal(import.meta.url)) main().catch(terminar);
