/* =====================================================================
   PROYECTOS SUGERIDOS (una vez al mes)
   ---------------------------------------------------------------------
   Lee la financiación que declaran las publicaciones recientes del grupo
   (OpenAlex recoge el financiador y el código de cada ayuda de los
   agradecimientos, también de los proyectos LIFE y europeos).
   Las ayudas que no están todavía en PROYECTOS se listan en un aviso para la
   comisión (issue «Proyectos sugeridos»), que decide si añadirlas.
   No se añade nada solo: una ayuda citada en un artículo no siempre es un
   proyecto del grupo (puede ser de un coautor de otra institución).
   ===================================================================== */
import fs from 'node:fs';
import { cargar, ruta, norm, pedir, informe, esPrincipal } from './lib/comun.mjs';
import { terminar } from './lib/comun.mjs';

const MAIL = process.env.OPENALEX_EMAIL || '';
const AÑOS = 3;
const codigo = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

export async function main({ pedirFn = pedir } = {}) {
  const W = cargar(); const P = W.PROYECTOS || [];
  const conocidos = P.map(p => codigo(p.ref)).filter(c => c.length > 4);
  const yaEsta = c => { const k = codigo(c); return k.length > 4 && conocidos.some(x => x.includes(k) || k.includes(x)); };
  const ids = fs.existsSync(ruta('herramientas', 'autores-openalex.json')) ? JSON.parse(fs.readFileSync(ruta('herramientas', 'autores-openalex.json'), 'utf8')) : {};
  const autores = Object.entries(ids).filter(([n, v]) => v?.length && (W.MIEMBROS || []).some(m => m.nombre === n && !m.antiguo));
  const desde = `${new Date().getFullYear() - AÑOS}-01-01`;
  const ayudas = new Map();
  for (let i = 0; i < autores.length; i += 25) {
    const lote = autores.slice(i, i + 25);
    const filtro = `authorships.author.id:${lote.map(([, v]) => v[0]).join('|')},from_publication_date:${desde}`;
    let cursor = '*';
    for (let pag = 0; pag < 6 && cursor; pag++) {
      const j = await pedirFn(`https://api.openalex.org/works?filter=${filtro}&per-page=100&cursor=${cursor}&select=id,doi,title,publication_year,awards,authorships${MAIL ? '&mailto=' + encodeURIComponent(MAIL) : ''}`, { json: true });
      cursor = j?.meta?.next_cursor;
      for (const w of j?.results || []) {
        const quien = lote.filter(([, v]) => (w.authorships || []).some(a => a.author?.id?.endsWith(v[0]))).map(([n]) => n);
        const lista = [...(w.grants || []).map(g => ({ fin: g.funder_display_name, cod: g.award_id })), ...(w.awards || []).map(a => ({ fin: a.funder_display_name || a.funder?.display_name, cod: a.funder_award_id || a.award_id || a.display_name }))];
        for (const g of lista) {
          if (!g.cod || codigo(g.cod).length < 5 || yaEsta(g.cod) || /13039|^\s*5011\d+\s*$/.test(g.cod)) continue; // 10.13039/… es el identificador del financiador, no un proyecto
          const k = codigo(g.cod); const e = ayudas.get(k) || { cod: g.cod, fin: g.fin || '?', obras: [], quien: new Set() };
          if (!e.obras.some(o => o.id === w.id)) e.obras.push({ id: w.id, t: w.title, a: w.publication_year, doi: w.doi });
          quien.forEach(q => e.quien.add(q)); ayudas.set(k, e);
        }
      }
    }
  }
  const cordis = []; // CORDIS no permite buscar por investigador: los proyectos europeos llegan por los agradecimientos de los artículos
  const lista = [...ayudas.values()].filter(a => a.obras.length >= 2 || /LIFE|PID|PRTR|TED20|RTI20|CGL20|H2020|HORIZON|ERC/i.test(a.cod)).sort((a, b) => b.obras.length - a.obras.length).slice(0, 40);
  let aviso = '';
  if (lista.length || cordis.length) {
    aviso = `Revisión mensual de proyectos (${new Date().toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}). Ayudas que aparecen en publicaciones recientes del grupo (OpenAlex) o en CORDIS y que **no están** en la lista de proyectos de la web.\n\nNo todas son proyectos del grupo: algunas son de coautores de otras instituciones. Para añadir una, cópiala en \`PROYECTOS\` en \`datos.js\` (ver [EDITAR.md](../blob/main/EDITAR.md)). Si la lista está bien así, cierra este aviso.\n\n`;
    if (lista.length) aviso += `### Ayudas citadas en publicaciones (últimos ${AÑOS} años)\n\n| Código | Financiador | Publicaciones | Miembros |\n|---|---|---|---|\n${lista.map(a => `| \`${a.cod}\` | ${a.fin} | ${a.obras.slice(0, 3).map(o => `[${o.a}](${o.doi || o.id})`).join(', ')}${a.obras.length > 3 ? ` y ${a.obras.length - 3} más` : ''} | ${[...a.quien].join(', ')} |`).join('\n')}\n\n`;
    if (cordis.length) aviso += `### Proyectos europeos (CORDIS) con la UAM\n\n${cordis.map(c => `- [ ] **${c.acr || c.id}** — ${c.t} (${String(c.ini).slice(0, 4)}–${String(c.fin).slice(0, 4)}) · [CORDIS](https://cordis.europa.eu/project/id/${c.id}) · ${c.quien}`).join('\n')}\n`;
  }
  informe({ resumen: [`${lista.length} ayudas citadas y ${cordis.length} proyectos de CORDIS que no están en la web`], aviso });
  return { lista, cordis };
}
if (esPrincipal(import.meta.url)) main().catch(terminar);
