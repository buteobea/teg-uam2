/* =====================================================================
   OFERTAS DE CONTRATO DE LA UAM (una vez por semana)
   ---------------------------------------------------------------------
   Lee las convocatorias abiertas de https://www.uam.es/uam/investigacion/ofertas-empleo,
   busca en sus anexos (PDF) las plazas cuyo investigador principal es miembro
   actual del grupo y las publica en OFERTAS (datos.js) con "auto": "uam".
   · Si la convocatoria se lee entera, la plaza se publica sola.
   · Si aparece alguien del grupo pero falta algún dato básico, no se publica:
     se abre un aviso para la comisión con el enlace.
   · Las plazas se retiran al acabar el plazo. Lo que se corrija a mano en una
     plaza ya publicada (título, texto…) se respeta; el plazo se actualiza.
   · Para que una plaza no salga, añade su código a "excluir" en
     herramientas/ofertas-uam.json.
   Es semanal y no mensual porque los plazos suelen durar unos 15 días.
   Necesita pdftotext (paquete poppler-utils).
   ===================================================================== */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { cargar, ruta, DATOS, limpio, firmas, norm, hoy, pedir, decodificar, textoPlano, escribirLista, informe, esPrincipal } from './lib/comun.mjs';

const BASE = 'https://www.uam.es', LISTA = BASE + '/uam/investigacion/ofertas-empleo';
const MAX_PAGINAS = 40;   // el listado va de la más reciente a la más antigua
const espera = ms => new Promise(r => setTimeout(r, ms));
const iso = s => { const m = String(s || '').match(/(\d{1,2})\s*[/.-]\s*(\d{1,2})\s*[/.-]\s*(\d{4})/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; };

/** Enlaces a convocatorias del listado, sin repetir y en su orden. */
export function enlacesConvocatorias(html) {
  const out = [];
  for (const m of String(html).matchAll(/href="([^"]*\/investigacion\/ofertas-empleo\/[^"#?]+)"/g)) {
    const u = new URL(decodificar(m[1]), BASE).href; if (!/\/en\//.test(u) && !/\.pdf$/i.test(u) && !out.includes(u)) out.push(u);
  }
  return out;
}
/** Fin del plazo de solicitud (AAAA-MM-DD) según el texto de la página: «del 14/12/2026 al 28/12/2026». */
export function finPlazo(texto) {
  const i = norm(texto).indexOf('plazo de solicitud'); const t = i < 0 ? texto : texto.slice(i);
  const m = t.match(/(\d{1,2}\/\d{1,2}\/\d{4})\s*(?:al?|hasta(?: el)?|-|–|—)\s*(\d{1,2}\/\d{1,2}\/\d{4})/i);
  return m ? iso(m[2]) : '';
}
export const enlacesPdf = html => [...new Set([...String(html).matchAll(/href="([^"]+\.pdf)"/gi)].map(m => new URL(decodificar(m[1]), BASE).href))].filter(u => /\/media\/doc\//.test(u) && !/\/bases|resoluci|logo/i.test(u));

const ROTULOS = [['proyecto', 'T[IÍ]TULO\\s+(?:DEL\\s+)?PROYECTO'], ['ref', 'REFERENCIA'], ['plaza', 'C[OÓ]DIGO\\s+(?:DE\\s+(?:LA\\s+)?)?PLAZA'], ['ip', 'INVESTIGADOR(?:/A|A)?\\s+PRINCIPAL'],
  ['depto', 'Departamento\\s+de\\s+destino(?:\\s+del\\s+trabajador(?:/a)?)?'], ['centro', 'Centro\\s+de\\s+destino(?:\\s+del\\s+trabajador(?:/a)?)?'], ['titulacion', 'Titulaci[oó]n\\s+requerida'],
  ['funciones', 'Funciones\\s+a\\s+desarrollar'], ['meritos', 'M[eé]ritos\\s+a\\s+valorar'], ['n', 'N\\.?\\s*[ºo°]\\s*de\\s+plazas'], ['personal', 'Tipo\\s+de\\s+personal'], ['modalidad', 'Modalidad\\s+de\\s+contrataci[oó]n'],
  ['diaria', 'Jornada\\s+diaria\\s+prevista'], ['jornada', 'Jornada'], ['salario', 'Retribuci[oó]n\\s+mensual\\s+bruta'], ['horas', 'Horas\\s+semanales'],
  ['inicio', 'Fecha\\s+(?:de\\s+)?inicio\\s+de\\s+contrato(?:,?\\s*a\\s+partir\\s+de)?'], ['fin', 'Fecha\\s+estimada\\s+de\\s+finalizaci[oó]n\\s+de\\s+contrato']];
const RE = new RegExp('(?:^|\\n)[ \\t]*(?:' + ROTULOS.map(([k, r]) => `(?<${k}>${r})`).join('|') + ')[ \\t]*:?', 'gi');

/** Texto del anexo → una ficha por plaza, con los rótulos del PDF como claves. */
export function leerAnexo(texto) {
  const t = String(texto).replace(/\r|\f/g, '\n').replace(/^.*P[aá]gina\s+\d+\s*\/\s*\d+.*$/gim, '').replace(/^\s*(?:C[oó]digo Seguro de Verificaci[oó]n|C\.?S\.?V\.?|Url de [Vv]erificaci[oó]n|Firmado por|Este documento|https?:\/\/sede\.uam).*$/gim, '');
  const marcas = [...t.matchAll(RE)].map(m => ({ k: Object.keys(m.groups).find(g => m.groups[g] !== undefined), a: m.index, b: m.index + m[0].length }));
  const fichas = []; let f = null;
  marcas.forEach((m, i) => {
    if (m.k === 'proyecto') { f = {}; fichas.push(f); }
    if (!f || f[m.k] !== undefined) return;
    f[m.k] = t.slice(m.b, i + 1 < marcas.length ? marcas[i + 1].a : t.length).trim();
  });
  for (const x of fichas) {
    // en algunos anexos «referencia» y «código plaza» vienen cambiados
    const c = [x.plaza, x.ref].map(v => String(v || '').match(/\bPR\s?\d+\/\d+\/\d{4}\b/i)?.[0]).find(Boolean);
    if (c && !String(x.plaza).includes(c)) x.ref = x.plaza;
    x.plaza = (c || x.plaza || '').replace(/\s+/g, ''); x.ip = String(x.ip || '').split('\n')[0].trim();
  }
  return fichas;
}
/** Miembro actual que coincide: todas las palabras de un nombre están en el otro (mínimo dos) y aparece el apellido con el que firma. */
export function quien(nombre, miembros) {
  const pal = x => limpio(x).split(' ').filter(w => w.length > 2), a = pal(nombre); if (a.length < 2) return null;
  return miembros.find(m => { const b = pal(m.nombre), ap = firmas(m).flatMap(pal);
    return (a.every(w => b.includes(w)) || b.every(w => a.includes(w))) && (!ap.length ? a.length > 2 : ap.some(w => a.includes(w) && w !== b[0])); }) || null;
}
const una = s => String(s || '').replace(/\s+/g, ' ').trim();
const vinetas = s => { const p = String(s || '').split(/\n?\s*[•●▪➢\uf0b7]\s*|\n\s*[-–]\s+/).map(una).filter(Boolean); return (p.length > 1 ? p : [una(s)]).map(x => x.replace(/[.;,]+$/, '')); };
const numero = s => { const m = una(s).match(/\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/); return m ? +m[0].replace(/\./g, '').replace(',', '.') : null; };
const frase = s => { const t = una(s); return t === t.toUpperCase() ? t.charAt(0) + t.slice(1).toLowerCase() : t; };
/** «TÍTULO LARGO - SIGLAS» → siglas, si el título las lleva al final. */
const siglas = s => { const m = una(s).match(/\s[-–—]\s*([^-–—]{3,30}(?:-[^-–—\s]{2,20})?)$/); return m ? m[1].trim() : ''; };

/** Ficha del anexo → entrada de OFERTAS; "falta" dice qué datos básicos no se han podido leer. */
export function construir(f, { miembro, plazo, url, proyectos = [] }) {
  const s = siglas(f.proyecto), clave = limpio(s || '').replace(/ /g, '');
  const p = clave.length > 4 ? proyectos.find(x => limpio(x.t).replace(/ /g, '').includes(clave)) : null;
  const proy = p ? p.t.split(':')[0] : s || frase(f.proyecto).slice(0, 80), tipo = una(f.personal) || 'Contrato', sal = numero(f.salario);
  const o = { auto: 'uam', plaza: f.plaza, tipo: 'Contrato', t: `${tipo} · ${proy}`, t_en: `${/^investigador/i.test(tipo) ? 'Researcher' : /^t[eé]cnic/i.test(tipo) ? 'Research support technician' : 'Contract'} · ${proy}`,
    txt: vinetas(f.funciones).map(x => '- ' + x).join('\n'), requisitos: una(f.titulacion), lineas: p?.linea || undefined, dirige: miembro.nombre, plazo,
    inicio: iso(f.inicio) || undefined, fin: iso(f.fin) || undefined, salario: sal || undefined, jornada: una(f.jornada).split(/[\s,.]/)[0].toLowerCase() || undefined, enlace: url };
  const falta = [['el código de la plaza', o.plaza], ['el plazo', o.plazo], ['las funciones', una(f.funciones)], ['la titulación', o.requisitos], ['el tipo de personal', una(f.personal)]].filter(x => !x[1]).map(x => x[0]);
  return { o, falta };
}
export function pdfATexto(buf) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'anexo-')), f = path.join(d, 'a.pdf');
  try { fs.writeFileSync(f, buf); return execFileSync('pdftotext', ['-layout', f, '-'], { maxBuffer: 5e7 }).toString('utf8'); } finally { fs.rmSync(d, { recursive: true, force: true }); }
}
async function bajarPdf(url) {
  const r = await fetch(url, { headers: { 'User-Agent': 'TEG-UAM web (+https://github.com/teg-uam/teg-uam)' }, signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error(`${r.status} ${url}`); return pdfATexto(Buffer.from(await r.arrayBuffer()));
}

export async function main({ pedirFn = pedir, pdfFn = bajarPdf, dia = hoy(), pausa = 400, escribir = true } = {}) {
  const src = fs.readFileSync(DATOS, 'utf8'), W = cargar(), miembros = (W.MIEMBROS || []).filter(m => !m.antiguo);
  const fCfg = ruta('herramientas', 'ofertas-uam.json'), excluir = new Set(fs.existsSync(fCfg) ? JSON.parse(fs.readFileSync(fCfg, 'utf8')).excluir || [] : []);
  const urls = enlacesConvocatorias(await pedirFn(LISTA)).slice(0, MAX_PAGINAS);
  if (!urls.length) throw new Error('No encuentro convocatorias en ' + LISTA + ': puede que la UAM haya cambiado la página.');
  const nuevas = [], avisos = [], fallos = []; let abiertas = 0;
  for (const url of urls) {
    let html; try { html = await pedirFn(url); } catch (e) { fallos.push(`${url} (${e.message})`); continue; } finally { await espera(pausa); }
    if (!html) continue;
    const plazo = finPlazo(textoPlano(html)); if (plazo && plazo < dia) continue;
    if (!plazo && !/plazo de solicitud abierto/i.test(textoPlano(html))) continue;
    abiertas++;
    for (const pdf of enlacesPdf(html)) {
      let texto; try { texto = await pdfFn(pdf); } catch (e) { fallos.push(`${pdf} (${e.message})`); continue; }
      const fichas = leerAnexo(texto), vistos = new Set();
      for (const f of fichas) {
        const m = quien(f.ip, miembros); if (!m) continue; vistos.add(m.nombre);
        const { o, falta } = construir(f, { miembro: m, plazo, url, proyectos: W.PROYECTOS });
        if (excluir.has(o.plaza)) continue;
        if (falta.length) avisos.push(`- **${m.nombre}**${o.plaza ? ` (${o.plaza})` : ''}: no he podido leer ${falta.join(', ')}. [Convocatoria](${url}) · [anexo](${pdf})`);
        else if (!nuevas.some(x => x.plaza === o.plaza)) nuevas.push(o);
      }
      const t = limpio(texto);
      for (const m of miembros) if (!vistos.has(m.nombre) && t.includes(limpio(m.nombre))) avisos.push(`- **${m.nombre}** aparece en el [anexo](${pdf}) de [esta convocatoria](${url}), pero no como investigador principal de una plaza que sepa leer.`);
    }
  }
  const antes = W.OFERTAS || [], resumen = [];
  const auto = nuevas.map(o => { const v = antes.find(x => x.auto === 'uam' && x.plaza === o.plaza); if (!v) resumen.push(`Nueva: ${o.t} (${o.plaza}), de ${o.dirige}, hasta el ${o.plazo}`); else if (v.plazo !== o.plazo) resumen.push(`Plazo cambiado en ${o.plaza}: ${o.plazo}`); return v ? { ...o, ...v, plazo: o.plazo } : o; });
  // las que no se han vuelto a ver se conservan hasta que acabe su plazo (la UAM puede fallar un día)
  for (const v of antes) if (v.auto === 'uam' && !auto.some(o => o.plaza === v.plaza)) { if (v.plazo >= dia && !excluir.has(v.plaza)) auto.push(v); else resumen.push(`Retirada: ${v.plaza}`); }
  const lista = [...antes.filter(o => o.auto !== 'uam'), ...auto];
  const nuevo = escribirLista(src, 'OFERTAS', lista); if (escribir && resumen.length && nuevo !== src) fs.writeFileSync(DATOS, nuevo);
  console.log(`${urls.length} convocatorias revisadas, ${abiertas} abiertas, ${nuevas.length} plazas del grupo.`); if (fallos.length) console.log('::warning::No he podido leer: ' + fallos.join(' · '));
  informe({ resumen, aviso: avisos.length ? 'Estas convocatorias abiertas de la UAM mencionan a gente del grupo, pero no las he publicado solas. Si procede, añádelas con el formulario **Nueva oferta** y cierra este aviso.\n\n' + [...new Set(avisos)].join('\n') + '\n' : '' });
  return { lista, avisos, resumen };
}
if (esPrincipal(import.meta.url)) main().catch(e => { console.error(e.message || e); process.exit(1); });
