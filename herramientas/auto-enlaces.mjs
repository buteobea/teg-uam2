/* =====================================================================
   Enlaces rotos — una vez al mes (.github/workflows/auto-enlaces.yml).
   Revisa los enlaces a otras webs que hay en datos.js (fichas, proyectos,
   noticias, ofertas, galería, tesis, financiadores…; no los DOI de las
   publicaciones, que gestiona doi.org) y abre o actualiza un aviso
   «Enlaces rotos» con los que no responden. No cambia nada en la web.
   Solo cuenta como roto lo que falla dos veces seguidas con 404, 410 o sin
   servidor; un 403 o 429 suele ser una web que bloquea robots y se ignora.
   ===================================================================== */
import { DATOS, cargar, informe } from './lib/comun.mjs';

const W = cargar(DATOS), enlaces = new Map();
for (const nombre of Object.keys(W)) {
  if (!Array.isArray(W[nombre]) || nombre === 'PUBLICACIONES') continue;
  W[nombre].forEach(o => { if (!o || typeof o !== 'object') return;
    for (const [k, v] of Object.entries(o)) for (const u of String(typeof v === 'string' ? v : '').match(/https?:\/\/[^\s"'<>)\]]+/g) || []) {
      if (/^https?:\/\/(doi\.org|dx\.doi\.org|orcid\.org|news\.google\.com|github\.com\/teg-uam)/.test(u)) continue;
      const donde = `${nombre}: ${o.nombre || o.t || o.n || o.autor || o.pie || o.img || ''}`.slice(0, 90);
      if (!enlaces.has(u)) enlaces.set(u, new Set()); enlaces.get(u).add(`${donde} («${k}»)`);
    } });
}
/** Una petición con tiempo máximo garantizado (algunas webs aceptan la conexión y no responden nunca). */
function pedir(u, metodo) {
  const ctl = new AbortController();
  return Promise.race([
    fetch(u, { method: metodo, redirect: 'follow', signal: ctl.signal, headers: { 'User-Agent': 'Mozilla/5.0 (TEG-UAM; revisión de enlaces; +https://teguam.es)', 'Accept': 'text/html,*/*' } })
      .then(r => { ctl.abort(); return r.status; }),
    new Promise(res => setTimeout(() => { ctl.abort(); res('tiempo'); }, 15000))
  ]).catch(e => 'red');
}
async function prueba(u) {
  let s = await pedir(u, 'HEAD');
  if (s === 'tiempo' || s === 'red' || s >= 400) s = await pedir(u, 'GET');  // hay servidores que no aceptan HEAD
  if (typeof s === 'number') return s < 400 || [401, 403, 405, 429, 999].includes(s) || s >= 500 ? null : String(s);
  return s === 'tiempo' ? 'no responde (tiempo agotado)' : 'no existe el servidor o no responde';
}
const lista = [...enlaces.keys()], rotos = [];
const tanda = async us => { const out = []; for (let i = 0; i < us.length; i += 16) out.push(...await Promise.all(us.slice(i, i + 16).map(async u => [u, await prueba(u)]))); return out; };
const fallan = (await tanda(lista)).filter(([u, e]) => { console.log(e ? '✗' : '✓', u, e || ''); return e; }).map(([u]) => u);
await new Promise(r => setTimeout(r, 5000));
for (const [u, e] of await tanda(fallan)) if (e) rotos.push([u, e]);   // solo cuenta lo que falla dos veces
const aviso = rotos.length ? `Revisión mensual de los enlaces a otras webs que hay en \`datos.js\` (${lista.length} enlaces). Estos no funcionan:\n\n` +
  rotos.map(([u, e]) => `- [ ] ${u} — **${e}**\n  ${[...enlaces.get(u)].join('; ')}`).join('\n') +
  `\n\nPara arreglarlo, busca el enlace en \`datos.js\` y cámbialo por el nuevo o bórralo. Este aviso se actualiza solo cada mes; ciérralo cuando esté revisado.` : '';
informe({ resumen: [`${lista.length} enlaces revisados, ${rotos.length} rotos.`], aviso });
process.exit(0); // no esperar a conexiones que se quedan abiertas
