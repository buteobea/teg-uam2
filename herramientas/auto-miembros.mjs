/* =====================================================================
   MIEMBROS (una vez al mes)
   ---------------------------------------------------------------------
   1. Lee los listados de personal del Departamento de Ecología de la UAM
      (PDI, PDIF y otro personal investigador).
   2. Para cada miembro del grupo que aparece en ellos, copia de su ficha de la UAM
      el despacho, el teléfono, el correo y el enlace a la ficha, y descarga su foto
      si en la web no tiene ninguna.
   3. Avisa a la comisión (abre o actualiza un aviso en GitHub) de:
      · posibles ALTAS: personas del departamento que no están en la web y cuya ficha
        menciona el TEG o el grupo de Ecología Terrestre, o que firman tesis del grupo;
      · posibles BAJAS: miembros activos que ya no aparecen en ningún listado.
   Altas y bajas no se aplican solas: la comisión marca las casillas del aviso y
   herramientas/confirmar-miembros.mjs las aplica (alta con sus datos de la UAM, o "antiguo": true).
   ===================================================================== */
import fs from 'node:fs';
import { cargar, DATOS, ruta, norm, slug, pedir, textoPlano, cambiarEntrada, informe, esPrincipal } from './lib/comun.mjs';

const BASE = 'https://www.uam.es/ciencias/facultad/departamentos/ecologia/';
const LISTADOS = ['listado-pdi', 'listado-pdif', 'listado-otro-investigador'];
const PISTA = /\bTEG\b|Ecosistemas Terrestres|Ecolog[ií]a Terrestre|Terrestrial Ecology/i;

// «Apellidos, Nombre» → «Nombre Apellidos»
const darVuelta = s => { const [ap, nom] = String(s).split(',').map(x => x.trim()); return nom ? `${nom} ${ap}` : ap; };
const fichas = s => norm(s).replace(/[^a-z ]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !['del', 'los', 'las', 'dos'].includes(w));
// misma persona si coinciden el nombre de pila y casi todos los apellidos (tolera tildes y erratas como Bengochea/Bengoechea)
export const parecido = (a, b) => { const x = fichas(a), y = fichas(b); return x.filter(w => y.includes(w)).length / Math.max(x.length, y.length); };
export const mismaPersona = (a, b) => { const x = fichas(a), y = fichas(b); if (!x.length || !y.length) return false; const comun = x.filter(w => y.includes(w)).length; return comun >= Math.max(2, Math.min(x.length, y.length) - 1); };

export function leerFicha(html) {
  const dd = k => { const m = html.match(new RegExp(`<dt[^>]*>\\s*${k}\\s*</dt>\\s*<dd[^>]*>([\\s\\S]*?)</dd>`, 'i')); return m ? textoPlano(m[1]) : ''; };
  const foto = (html.match(/<img[^>]+src="([^"]+)"[^>]*alt="Fotograf[ií]a[^"]*"/i) || html.match(/<img[^>]+alt="Fotograf[ií]a[^"]*"[^>]*src="([^"]+)"/i) || [])[1] || '';
  const edificio = dd('Edificio'), despacho = dd('Despacho');
  return {
    categoria: dd('Categor[ií]a Profesional'), despacho: [despacho, edificio && `Edificio de ${edificio}`].filter(Boolean).join(' · '),
    email: (dd('Correo electr[oó]nico').match(/([\w.+-]+)@uam\.es/i) || [])[1] || '', tel: dd('Tel[eé]fono').replace(/^(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3'),
    foto, cv: textoPlano((html.match(/Curriculum Vitae<\/h2>([\s\S]{0,6000}?)<h2/i) || [])[1] || '')
  };
}

export async function main({ pedirFn = pedir, escribir = true } = {}) {
  const W = cargar(); let src = fs.readFileSync(DATOS, 'utf8');
  const M = W.MIEMBROS || [];
  // 1. listados del departamento
  const personas = new Map();
  for (const l of LISTADOS) {
    const html = await pedirFn(BASE + l); if (!html) continue;
    for (const m of html.matchAll(/<a[^>]+href=['"](https:\/\/www\.uam\.es\/ciencias\/facultad\/dpto-ecologia\/[a-z0-9-]+)['"][^>]*>([^<]+)<\/a>/gi))
      personas.set(m[1], { url: m[1], nombre: darVuelta(textoPlano(m[2])), listado: l });
  }
  if (personas.size < 20) throw new Error(`Solo encuentro ${personas.size} personas en los listados del departamento: la web de la UAM ha podido cambiar. No toco nada.`);
  const resumen = [], altas = [], bajas = [];
  // la persona del listado que mejor coincide (su ficha enlazada, o el nombre más parecido)
  const enLista = m => { const ps = [...personas.values()]; const porUrl = ps.find(p => p.url === m.uam); if (porUrl) return porUrl;
    return ps.filter(p => mismaPersona(p.nombre, m.nombre)).sort((a, b) => parecido(b.nombre, m.nombre) - parecido(a.nombre, m.nombre))[0]; };
  // 2. datos de contacto de los miembros
  for (const m of M) {
    const p = enLista(m);
    // quien tiene su ficha en otro departamento (p. ej. Biología) no sale en estos listados: no es una baja
    if (!p) { if (!m.antiguo && !(m.uam && !m.uam.includes('dpto-ecologia'))) bajas.push(m); continue; }
    const html = await pedirFn(p.url); if (!html) continue;
    const f = leerFicha(html), nuevo = { ...m }, cambios = [];
    if (!m.uam) { nuevo.uam = p.url; cambios.push('ficha UAM'); }
    if (f.despacho && f.despacho !== m.despacho) { nuevo.despacho = f.despacho; cambios.push('despacho'); }
    if (f.tel && f.tel.replace(/\s/g, '') !== String(m.tel || '').replace(/\s/g, '')) { nuevo.tel = f.tel; cambios.push('teléfono'); }
    if (f.email && f.email !== m.email) { nuevo.email = f.email; cambios.push('correo'); }
    if (f.foto && (!m.foto || !fs.existsSync(ruta(m.foto)))) {
      try {
        const r = await fetch(new URL(f.foto, p.url)); if (r.ok) {
          const dest = `img/personas/${slug(m.nombre)}.jpg`;
          if (escribir) fs.writeFileSync(ruta(dest), Buffer.from(await r.arrayBuffer()));
          nuevo.foto = dest; cambios.push('foto');
        }
      } catch (e) { /* sin foto */ }
    }
    if (m.antiguo) { /* sigue en el departamento, pero el grupo lo marcó como antiguo: se respeta */ }
    if (cambios.length) { src = cambiarEntrada(src, 'MIEMBROS', 'nombre', m.nombre, nuevo); resumen.push(`${m.nombre}: ${cambios.join(', ')} actualizados desde su ficha de la UAM`); }
  }
  // 3. posibles altas
  const conocidos = new Set(M.map(m => norm(m.nombre)));
  const doctorandos = (W.TESIS || []).map(t => t.autor);
  for (const p of personas.values()) {
    if (M.some(m => mismaPersona(m.nombre, p.nombre)) || conocidos.has(norm(p.nombre))) continue;
    const html = await pedirFn(p.url); if (!html) continue;
    const f = leerFicha(html);
    const motivo = PISTA.test(f.cv) ? 'su ficha de la UAM menciona al grupo' : doctorandos.some(a => mismaPersona(a, p.nombre)) ? 'tiene una tesis en la lista del grupo' : '';
    if (motivo) altas.push({ ...p, ...f, motivo });
  }
  if (escribir) fs.writeFileSync(DATOS, src);
  let aviso = '';
  if (altas.length || bajas.length) {
    aviso = `Revisión mensual de miembros (${new Date().toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}). Comparación automática con los listados de personal del [Departamento de Ecología](${BASE}).\n\n`;
    if (altas.length) aviso += `### ¿Altas?\nPersonas del departamento que no están en la web y que podrían ser del grupo:\n\n${altas.map(a => `- [ ] **${a.nombre}** (${a.categoria || a.listado}) — ${a.motivo}. [Ficha UAM](${a.url}) <!-- alta:${a.url}|${a.nombre} -->`).join('\n')}\n\n**Marca la casilla de quien sí es del grupo** y se dará de alta sola en un par de minutos, con su puesto, despacho, teléfono, correo y foto de la UAM.\n\n`;
    if (bajas.length) aviso += `### ¿Bajas?\nMiembros activos que ya no aparecen en ningún listado del departamento:\n\n${bajas.map(m => `- [ ] **${m.nombre}**${m.puesto ? ` (${m.puesto})` : ''} <!-- baja:${m.nombre} -->`).join('\n')}\n\n**Marca la casilla de quien ya no está en el grupo** y pasará sola a «Antiguos miembros» (no se borra nada). Si alguien sigue aunque no aparezca en la UAM, deja su casilla sin marcar.\n\nEste aviso se cierra solo cuando no queda nada por decidir; también puedes cerrarlo tú.\n`;
  }
  informe({ resumen, aviso });
  return { resumen, altas, bajas };
}
if (esPrincipal(import.meta.url)) main().catch(e => { console.error(e.message); process.exit(1); });
