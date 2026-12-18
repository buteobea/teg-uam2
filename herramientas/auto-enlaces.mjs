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
async function prueba(u) {
  for (const metodo of ['HEAD', 'GET']) {
    try {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 25000);
      const r = await fetch(u, { method: metodo, redirect: 'follow', signal: ctl.signal, headers: { 'User-Agent': 'Mozilla/5.0 (TEG-UAM; revisión de enlaces; +https://teguam.es)', 'Accept': 'text/html,*/*' } });
      clearTimeout(t); try { await r.body?.cancel(); } catch {}
      if (r.ok || [401, 403, 405, 429, 999].includes(r.status) || r.status >= 500 && metodo === 'HEAD') { if (metodo === 'HEAD' && r.status >= 400) continue; return null; }
      if (metodo === 'GET') return `${r.status}`;
    } catch (e) { if (metodo === 'GET') return e.name === 'AbortError' ? 'no responde (tiempo agotado)' : 'no existe el servidor o no responde'; }
  }
  return null;
}
const lista = [...enlaces.keys()], rotos = [];
for (let i = 0; i < lista.length; i += 8) {
  const res = await Promise.all(lista.slice(i, i + 8).map(async u => [u, await prueba(u)]));
  for (const [u, e] of res) if (e) { await new Promise(r => setTimeout(r, 3000)); const e2 = await prueba(u); if (e2 && !/^5/.test(e2)) rotos.push([u, e2]); }
}
const aviso = rotos.length ? `Revisión mensual de los enlaces a otras webs que hay en \`datos.js\` (${lista.length} enlaces). Estos no funcionan:\n\n` +
  rotos.map(([u, e]) => `- [ ] ${u} — **${e}**\n  ${[...enlaces.get(u)].join('; ')}`).join('\n') +
  `\n\nPara arreglarlo, busca el enlace en \`datos.js\` y cámbialo por el nuevo o bórralo. Este aviso se actualiza solo cada mes; ciérralo cuando esté revisado.` : '';
informe({ resumen: [`${lista.length} enlaces revisados, ${rotos.length} rotos.`], aviso });
