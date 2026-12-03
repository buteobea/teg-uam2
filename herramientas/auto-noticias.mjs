/* =====================================================================
   NOTICIAS PROPUESTAS (una vez al mes)
   ---------------------------------------------------------------------
   Revisa las noticias de la Facultad de Ciencias, del Departamento de
   Ecología y del CIBC-UAM, y Google Noticias, buscando las que mencionan
   al TEG o a alguno de sus miembros.
   Por cada noticia nueva abre una propuesta (issue con la etiqueta
   «propuesta-noticia») con el texto ya preparado. La comisión decide:
     · añadir la etiqueta «publicar»  → la noticia entra sola en la web;
     · cerrar la propuesta            → se descarta y no se vuelve a proponer.
   Las ya vistas se guardan en herramientas/estado/noticias-vistas.json.
   ===================================================================== */
import fs from 'node:fs';
import { cargar, ruta, norm, pedir, textoPlano, decodificar, informe, esPrincipal } from './lib/comun.mjs';

const LISTADOS = [
  'https://www.uam.es/ciencias/facultad/departamentos/ecologia/noticias',
  'https://www.uam.es/ciencias/facultad/noticias',
  'https://www.uam.es/uam/cibc/investigacion/publicaciones'
];
const ESTADO = ruta('herramientas', 'estado', 'noticias-vistas.json');
const MESES = ['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'sep.', 'oct.', 'nov.', 'dic.'];

const enlacesUAM = html => [...new Set([...String(html).matchAll(/href=['"]([^'"]+)['"]/g)].map(m => m[1]).filter(u => /^https:\/\/www\.uam\.es\/.+\/(noticias|publicaciones)\/[a-z0-9-]+$/.test(u)))];
export function leerNoticiaUAM(html, url) {
  const titulo = textoPlano((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || (html.match(/<title>([^<|]+)/i) || [])[1] || '');
  const cuerpo = textoPlano((html.match(/<main[\s\S]*?<\/main>/i) || [html])[0]);
  const i = cuerpo.indexOf('Compartir en: pinterest'); const texto = i >= 0 ? cuerpo.slice(i + 23) : cuerpo;
  const fecha = (html.match(/(\d{2})\/(\d{2})\/(\d{4})/) || []);
  const cuando = fecha[0] ? new Date(+fecha[3], +fecha[2] - 1, +fecha[1]) : null;
  const img = (html.match(/<img[^>]+src="(https:\/\/www\.uam\.es\/[^"]+\/media\/img\/[^"]+\.(?:jpg|jpeg|png))"/i) || [])[1] || '';
  return { url, t: titulo, texto, fecha: fecha[0] ? `${MESES[+fecha[2] - 1]} ${fecha[3]}` : '', cuando, img };
}
/** Quién del grupo aparece en el texto (nombre completo o «Nombre Apellido»). */
export function quienAparece(texto, miembros) {
  const n = norm(texto); const out = [];
  for (const m of miembros) { const p = norm(m.nombre).split(' '); const corto = p.length > 2 ? `${p[0]} ${p[p.length - 2]}` : p.join(' ');
    if (n.includes(norm(m.nombre)) || n.includes(corto) || n.includes(`${p[0]} ${p[1]}`)) out.push(m.nombre); }
  if (/\bTEG\b|Ecosistemas Terrestres|Grupo de Ecolog[ií]a Terrestre/i.test(texto)) out.unshift('TEG-UAM');
  return [...new Set(out)];
}

export async function main({ pedirFn = pedir, escribir = true } = {}) {
  const W = cargar(); const M = (W.MIEMBROS || []).filter(m => !m.antiguo);
  const primeraVez = !fs.existsSync(ESTADO);
  const vistas = primeraVez ? {} : JSON.parse(fs.readFileSync(ESTADO, 'utf8'));
  // la primera vez solo se proponen noticias de los últimos 90 días (el resto se da por visto)
  const reciente = f => !primeraVez || (f && Date.now() - f.getTime() < 90 * 864e5);
  const yaEnWeb = new Set((W.NOVEDADES || []).map(n => n.url).filter(Boolean));
  const titulosWeb = (W.NOVEDADES || []).map(n => norm(n.t).slice(0, 40));
  const propuestas = [];
  // 1. noticias de la UAM
  for (const l of LISTADOS) {
    let html; try { html = await pedirFn(l); } catch (e) { console.warn('No pude leer ' + l); continue; }
    for (const u of enlacesUAM(html)) {
      if (vistas[u] || yaEnWeb.has(u) || /\/pag-\d+\/?$|\/noticias\/?$/.test(u)) continue; // páginas del listado, no noticias
      let n; try { n = leerNoticiaUAM(await pedirFn(u), u); } catch (e) { continue; }
      vistas[u] = new Date().toISOString().slice(0, 10);
      const quien = quienAparece(n.texto, M);
      if (quien.length && reciente(n.cuando) && !titulosWeb.includes(norm(n.t).slice(0, 40))) propuestas.push({ ...n, quien, fuente: 'UAM' });
    }
  }
  // 2. Google Noticias (prensa): el grupo y cada miembro con «UAM» o «Autónoma»
  const consultas = ['"TEG-UAM"', '"Grupo de Ecología Terrestre" UAM', ...M.filter(m => !/predoctoral|técnic/i.test(m.puesto || '')).map(m => `"${m.nombre.split(' ').slice(0, -1).join(' ')}" "Universidad Autónoma"`)];
  for (const q of consultas) {
    let rss; try { rss = await pedirFn(`https://news.google.com/rss/search?q=${encodeURIComponent(q + ' when:60d')}&hl=es&gl=ES&ceid=ES:es`); } catch (e) { continue; }
    for (const it of String(rss || '').split('<item>').slice(1)) {
      const g = k => decodificar((it.match(new RegExp(`<${k}[^>]*>([\\s\\S]*?)</${k}>`)) || [])[1] || '').replace(/<!\[CDATA\[|\]\]>/g, '').trim();
      const url = g('link'), t = g('title'), medio = g('source'), f = new Date(g('pubDate'));
      if (!url || vistas[url] || yaEnWeb.has(url)) continue;
      vistas[url] = new Date().toISOString().slice(0, 10);
      const quien = quienAparece(t + ' ' + textoPlano(g('description')), M);
      if ((!quien.length && !/TEG/.test(q)) || !reciente(isNaN(f) ? null : f)) continue;
      propuestas.push({ url, t: t.replace(new RegExp(`\\s+-\\s+${medio.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`), ''), texto: '', fecha: isNaN(f) ? '' : `${MESES[f.getMonth()]} ${f.getFullYear()}`, img: '', quien: quien.length ? quien : ['TEG-UAM'], fuente: medio || 'Prensa' });
    }
  }
  if (escribir) { fs.mkdirSync(ruta('herramientas', 'estado'), { recursive: true }); fs.writeFileSync(ESTADO, JSON.stringify(vistas, null, 1)); }
  // la misma noticia puede llegar por la UAM y por la prensa: una sola propuesta por título
  const unicas = new Set();
  const finales = propuestas.filter(p => { const k = norm(p.t).replace(/[^a-z0-9 ]/g, '').slice(0, 50);
    if (k.length < 12 || unicas.has(k)) return false; unicas.add(k); return true; });
  propuestas.splice(0, propuestas.length, ...finales);
  // una propuesta (issue) por noticia, con la entrada ya preparada para NOVEDADES
  const dir = (process.env.SALIDA || '/tmp/teg-auto') + '/propuestas'; fs.mkdirSync(dir, { recursive: true });
  propuestas.slice(0, 15).forEach((p, i) => {
    const entrada = { fecha: p.fecha, tipo: p.fuente === 'UAM' ? 'Investigación' : 'Prensa', t: p.t, txt: (p.texto || '').trim().split(/(?<=\.)\s/).slice(0, 2).join(' ').slice(0, 280) || `${p.quien.join(', ')} en ${p.fuente}.`, url: p.url, img: /logo|escudo|favicon|icon/i.test(p.img || '') ? '' : p.img }; // el logo de la web no sirve como foto
    const cuerpo = `**${p.t}**\n\n${p.fuente} · ${p.fecha} · [abrir la noticia](${p.url})\n\nMenciona a: ${p.quien.join(', ')}\n\n` +
      `- [ ] **Publicar en la web** (marca la casilla y se publica sola en un par de minutos) <!-- publicar-noticia -->\n\nOtras formas:\n- Para **publicarla**, también puedes añadir la etiqueta \`publicar\`, o copiar el bloque de abajo al principio de \`NOVEDADES\` en \`datos.js\`. Si quieres, antes edita el texto de abajo (menú ··· → Edit): se publica tal cual.\n- Para **descartarla**, cierra esta propuesta.\n\n` +
      '```json\n' + JSON.stringify(entrada, null, 2) + '\n```\n';
    fs.writeFileSync(`${dir}/${String(i).padStart(2, '0')}.md`, `${p.t.slice(0, 90)}\n${cuerpo}`);
  });
  informe({ resumen: propuestas.length ? propuestas.slice(0, 15).map(p => `Propuesta: ${p.t} (${p.fuente})`) : [] });
  return propuestas;
}
if (esPrincipal(import.meta.url)) main().catch(e => { console.error(e.message); process.exit(1); });
