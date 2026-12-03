/* =====================================================================
   TESIS (una vez al mes)
   ---------------------------------------------------------------------
   Busca en el repositorio institucional de la UAM (Biblos-e Archivo,
   repositorio.uam.es) las tesis doctorales dirigidas o tutorizadas por
   miembros del grupo.
   · Si una tesis «en curso» de la web aparece ya depositada, pasa sola a
     «leída», con su fecha de lectura y el enlace al texto completo.
   · Si aparece una tesis del grupo leída desde 2018 que no estaba en la web,
     se añade.
   Las tesis leídas en otras universidades (Brasil, Paraguay…) no están en este
   repositorio: esas se siguen añadiendo a mano.
   ===================================================================== */
import fs from 'node:fs';
import { cargar, DATOS, norm, pedir, cambiarEntrada, anadirAlPrincipio, informe, esPrincipal } from './lib/comun.mjs';
import { mismaPersona } from './auto-miembros.mjs';

const API = 'https://repositorio.uam.es/server/api/discover/search/objects';
const DESDE = 2018;
const darVuelta = s => { const [ap, nom] = String(s).split(',').map(x => x.trim()); return nom ? `${nom} ${ap}` : ap; };
const fechaES = iso => { const [y, m, d] = String(iso).split('-'); return d ? `${d}/${m}/${y}` : m ? `${m}/${y}` : y; };
const abrevia = n => { const p = n.split(' '); return p.length > 1 ? `${p[0][0]}. ${p.slice(1).join(' ')}` : n; };

export async function buscarTesis(nombreApellidos, pedirFn = pedir) {
  // «Juan Traba Díaz» → consulta por apellidos en el campo de director/a
  const partes = nombreApellidos.split(' '); const ap = partes.slice(-2).join(' ');
  const q = encodeURIComponent(`dc.contributor.advisor:"${ap}" OR dc.contributor.tutor:"${ap}"`);
  const j = await pedirFn(`${API}?query=${q}&dsoType=ITEM&size=100&sort=dc.date.issued,DESC`, { json: true });
  const objs = j?._embedded?.searchResult?._embedded?.objects || [];
  return objs.map(o => { const m = o._embedded.indexableObject.metadata || {}; const g = k => (m[k] || []).map(x => x.value);
    return { tipo: g('dc.type')[0] || '', autor: darVuelta(g('dc.contributor.author')[0] || ''), t: (g('dc.title')[0] || '').trim(), fecha: g('dc.date.issued')[0] || '',
      directores: [...g('dc.contributor.advisor'), ...g('dc.contributor.tutor')].map(darVuelta), url: g('dc.identifier.uri')[0] || '', prog: g('dc.contributor.other').join(' · ') }; })
    .filter(t => /doctoral thesis|tesis doctoral/i.test(t.tipo) && t.directores.some(d => mismaPersona(d, nombreApellidos)));
}

export async function main({ pedirFn = pedir, escribir = true } = {}) {
  const W = cargar(); let src = fs.readFileSync(DATOS, 'utf8');
  const M = (W.MIEMBROS || []), T = W.TESIS || [];
  const vistas = new Map();
  for (const m of M) { try { for (const t of await buscarTesis(m.nombre, pedirFn)) vistas.set(t.url || t.t, t); } catch (e) { console.warn(`No pude buscar las tesis de ${m.nombre}: ${e.message}`); } }
  const resumen = [];
  for (const t of vistas.values()) {
    // la misma tesis puede estar con otro título (traducido) o con la fecha escrita de otra forma: basta con el mismo autor
    // y el mismo año (o una tesis en curso o sin año); solo si no, es una tesis distinta
    const año = f => (String(f || '').match(/(19|20)\d\d/) || [])[0];
    const ya = T.find(x => mismaPersona(x.autor, t.autor) && (norm(x.t).slice(0, 25) === norm(t.t).slice(0, 25) || x.estado === 'curso' || !año(x.fecha) || Math.abs(año(x.fecha) - año(t.fecha)) <= 1));
    if (ya) {
      if (ya.estado === 'curso' || !ya.url) {
        const nuevo = { ...ya, estado: 'leida', fecha: ya.estado === 'curso' ? fechaES(t.fecha) : ya.fecha, url: t.url };
        if (ya.estado === 'curso' && /provisional/i.test(ya.t)) nuevo.t = t.t;
        src = cambiarEntrada(src, 'TESIS', 't', ya.t, nuevo); // por título: un autor puede tener más de una entrada
        resumen.push(ya.estado === 'curso' ? `Tesis de ${ya.autor}: pasa a leída (${fechaES(t.fecha)})` : `Tesis de ${ya.autor}: enlace al texto completo`);
      }
      continue;
    }
    if (+String(t.fecha).slice(0, 4) < DESDE) continue;
    const nueva = { estado: 'leida', autor: t.autor, t: t.t, dir: t.directores.map(abrevia).join(' y '), fecha: fechaES(t.fecha), prog: 'Doctorado (UAM)', url: t.url };
    src = anadirAlPrincipio(src, 'TESIS', nueva);
    resumen.push(`Nueva tesis leída: ${t.autor}, «${t.t.slice(0, 80)}» (${fechaES(t.fecha)})`);
  }
  if (escribir) fs.writeFileSync(DATOS, src);
  informe({ resumen });
  return { resumen, vistas: [...vistas.values()] };
}
if (esPrincipal(import.meta.url)) main().catch(e => { console.error(e.message); process.exit(1); });
