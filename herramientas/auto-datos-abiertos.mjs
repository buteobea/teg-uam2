/* =====================================================================
   DATOS Y CÓDIGO (una vez al mes)
   ---------------------------------------------------------------------
   Busca en DataCite (el registro de DOI de Zenodo, Dryad, Figshare, GBIF,
   e-cienciaDatos y la mayoría de repositorios de datos) los conjuntos de datos
   y el software publicados por miembros del grupo, identificados por su ORCID.
   Escribe datos-abiertos.js, que la web muestra en «Publicaciones → Datos y
   código» y en la ficha de cada persona. Las versiones de un mismo depósito
   (Zenodo crea un DOI por versión) se agrupan en una sola entrada.
   ===================================================================== */
import fs from 'node:fs';
import { cargar, textoPlano, ruta, limpio, pedir, hoy, informe, esPrincipal } from './lib/comun.mjs';

const TIPOS = 'dataset,software';
/** Devuelve una función que cambia cada palabra con «?» por la palabra conocida que encaja (misma longitud y letras),
    tomada de los nombres de miembros, firmas y autores de PUBLICACIONES; y aplica herramientas/correcciones-texto.json. */
export function arregladorDeTexto(W) {
  let fijas = {}; try { fijas = JSON.parse(fs.readFileSync(ruta('herramientas/correcciones-texto.json'), 'utf8')); delete fijas._; } catch (e) { /* sin correcciones */ }
  const conocidas = new Set();
  const txt = [...(W.MIEMBROS || []).flatMap(m => [m.nombre, m.firma, m.corto]), ...(W.PUBLICACIONES || []).map(p => p.au)].filter(Boolean).join(' ');
  for (const w of txt.split(/[\s,;.|()]+/)) if (/[^\x00-\x7f]/.test(w) && w.length > 2) conocidas.add(w);
  return s => {
    if (!s || !s.includes('?')) return s;
    for (const [mal, bien] of Object.entries(fijas)) s = s.split(mal).join(bien);
    return s.replace(/[\p{L}-]*\?[\p{L}?-]*/gu, w => {
      if (!/\p{L}/u.test(w)) return w;
      const re = new RegExp('^' + w.replace(/\?/g, '.') + '$', 'u');
      const c = [...conocidas].filter(k => re.test(k)); return c.length === 1 ? c[0] : w;
    });
  };
}

export async function main({ pedirFn = pedir, escribir = true } = {}) {
  const W = cargar(); const M = (W.MIEMBROS || []).filter(m => m.orcid);
  const porClave = new Map();
  for (const m of M) {
    const q = encodeURIComponent(`creators.nameIdentifiers.nameIdentifier:"https://orcid.org/${m.orcid}"`);
    let j; try { j = await pedirFn(`https://api.datacite.org/dois?query=${q}&resource-type-id=${TIPOS}&page[size]=100`, { json: true }); } catch (e) { console.warn(`DataCite no respondió para ${m.nombre}`); continue; }
    for (const d of j?.data || []) {
      const a = d.attributes || {}; const t = textoPlano(a.titles?.[0]?.title || '').replace(/\s+/g, ' ').trim(); if (!t) continue;
      const pub = typeof a.publisher === 'object' ? a.publisher?.name : a.publisher;
      const clave = limpio(t) + '|' + limpio(pub);
      // versión «concepto» de Zenodo (la que agrupa todas): la que no es «IsVersionOf» de otra
      const esVersion = (a.relatedIdentifiers || []).some(r => r.relationType === 'IsVersionOf');
      const previo = porClave.get(clave);
      const entrada = previo || { doi: d.id, t, tipo: a.types?.resourceTypeGeneral === 'Software' ? 'software' : 'datos', repo: pub || '', a: a.publicationYear || null,
        au: (a.creators || []).map(c => c.familyName ? `${c.familyName}, ${(c.givenName || '').split(/\s+/).map(x => x[0] ? x[0] + '.' : '').join('')}` : c.name).join('; '), miembros: [] };
      if (previo && !esVersion) entrada.doi = d.id; // se prefiere el DOI que agrupa las versiones
      if (a.publicationYear && (!entrada.a || a.publicationYear > entrada.a)) entrada.a = a.publicationYear;
      if (!entrada.miembros.includes(m.nombre)) entrada.miembros.push(m.nombre);
      porClave.set(clave, entrada);
    }
  }
  // letras mal guardadas en el repositorio de origen («Due?as» por «Dueñas»): se corrigen con los nombres que ya están bien en la web
  const arreglar = arregladorDeTexto(W);
  for (const e of porClave.values()) { e.t = arreglar(e.t); e.au = arreglar(e.au); }
  const lista = [...porClave.values()].sort((x, y) => (y.a || 0) - (x.a || 0) || x.t.localeCompare(y.t));
  const antes = cargar(ruta('datos-abiertos.js')).DATOS_ABIERTOS?.items || [];
  const nuevos = lista.filter(x => !antes.some(y => y.doi === x.doi));
  if (escribir) fs.writeFileSync(ruta('datos-abiertos.js'), '/* Datos y software publicados por miembros del grupo (DataCite, por ORCID). Se actualiza solo una vez al mes\n   (herramientas/auto-datos-abiertos.mjs). No hace falta editarlo. */\nwindow.DATOS_ABIERTOS = ' + JSON.stringify({ fecha: hoy(), items: lista }) + ';\n');
  informe({ resumen: [`${lista.length} conjuntos de datos y programas de ${M.length} miembros con ORCID`, ...nuevos.map(x => `Nuevo: ${x.t} (${x.repo}, ${x.a})`)] });
  return lista;
}
if (esPrincipal(import.meta.url)) main().catch(e => { console.error(e.message); process.exit(1); });
