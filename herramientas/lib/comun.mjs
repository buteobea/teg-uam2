/* Funciones comunes de las automatizaciones mensuales (herramientas/auto-*.mjs).
   Leen y escriben datos.js sin cambiar su formato: una entrada por línea, con la misma
   puntuación que el resto del archivo, para que siga siendo fácil de editar a mano. */
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import { fileURLToPath } from 'node:url';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const ruta = (...p) => path.join(RAIZ, ...p);
export const DATOS = ruta('datos.js');

/** Ejecuta un archivo window.X = … y devuelve el objeto window. */
export function cargar(archivo = DATOS) {
  const c = { window: {} }; vm.createContext(c);
  if (fs.existsSync(archivo)) vm.runInContext(fs.readFileSync(archivo, 'utf8'), c, { filename: archivo });
  return c.window;
}
export const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const limpio = s => norm(s).replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
export const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
export const firmas = m => String(m.firma || '').split('|').map(s => s.trim()).filter(Boolean);
export const normDoi = d => String(d || '').trim().toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//, '');
export const hoy = () => new Date().toISOString().slice(0, 10);

/** Una entrada con el mismo estilo que el resto de datos.js: {"clave": valor, …} */
export const linea = o => '{' + Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v)).join(', ') + '}';

/** Localiza el bloque «window.NOMBRE = [ … ];» y devuelve [inicio, fin] del texto. */
function bloque(src, nombre) {
  const ini = src.indexOf(`window.${nombre} = [`); if (ini < 0) throw new Error(`No encuentro window.${nombre} en datos.js`);
  const resto = src.slice(ini); const m = resto.match(new RegExp(`^window\\.${nombre} = \\[\\s*\\];|^window\\.${nombre} = \\[[\\s\\S]*?\\n\\];`));
  if (!m) throw new Error(`No encuentro el final de window.${nombre} en datos.js`);
  return [ini, ini + m[0].length];
}
/** Reescribe por completo una lista de datos.js (una entrada por línea). */
export function escribirLista(src, nombre, lista) {
  const [a, b] = bloque(src, nombre);
  const nuevo = lista.length ? `window.${nombre} = [\n` + lista.map(o => '  ' + linea(o)).join(',\n') + '\n];' : `window.${nombre} = [];`;
  return src.slice(0, a) + nuevo + src.slice(b);
}
/** Sustituye solo la línea de una entrada (la identifica un campo único), sin tocar el resto. */
export function cambiarEntrada(src, nombre, campo, valor, nueva) {
  const [a, b] = bloque(src, nombre); const parte = src.slice(a, b);
  const clave = JSON.stringify(campo) + ': ' + JSON.stringify(valor);
  const lineas = parte.split('\n'); const i = lineas.findIndex(l => l.includes(clave));
  if (i < 0) return src;
  const coma = lineas[i].trimEnd().endsWith(',') ? ',' : '';
  lineas[i] = '  ' + linea(nueva) + coma;
  return src.slice(0, a) + lineas.join('\n') + src.slice(b);
}
/** Añade una entrada al principio de una lista. */
export function anadirAlPrincipio(src, nombre, nueva) {
  const [a, b] = bloque(src, nombre); const parte = src.slice(a, b);
  if (/= \[\];$/.test(parte)) return src.slice(0, a) + `window.${nombre} = [\n  ${linea(nueva)}\n];` + src.slice(b);
  const cab = `window.${nombre} = [\n`;
  return src.slice(0, a) + cab + '  ' + linea(nueva) + ',\n' + parte.slice(cab.length) + src.slice(b);
}

/** fetch con reintentos y tiempo máximo; devuelve texto o JSON. */
export async function pedir(url, { json = false, intentos = 3, cabeceras = {} } = {}) {
  url = conClaveOpenAlex(url);
  let error;
  for (let i = 0; i < intentos; i++) {
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 30000);
      const r = await fetch(url, { signal: ctl.signal, headers: { 'User-Agent': 'TEG-UAM web (+https://github.com/buteobea/teg-uam2)', ...cabeceras } });
      clearTimeout(t);
      if (r.status === 404) return null;
      if (!r.ok) { const e = new Error(`${r.status} ${url.replace(/api_key=[^&]+/, 'api_key=***')}`); if (esCuota(r.status, url)) { e.cuota = true; throw e; } throw e; }
      return json ? await r.json() : await r.text();
    } catch (e) { if (e.cuota) throw e; error = e; await new Promise(r => setTimeout(r, 1500 * (i + 1))); }
  }
  throw error;
}
export const decodificar = s => String(s || '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&([a-z])(acute|tilde|uml|grave|circ|cedil);/gi, (m, l, k) => ({ acute: '́', tilde: '̃', uml: '̈', grave: '̀', circ: '̂', cedil: '̧' }[k] ? (l + { acute: '́', tilde: '̃', uml: '̈', grave: '̀', circ: '̂', cedil: '̧' }[k]).normalize('NFC') : m))
  .replace(/&ordm;/g, 'º').replace(/&ordf;/g, 'ª').replace(/&iexcl;/g, '¡').replace(/&iquest;/g, '¿').replace(/&laquo;/g, '«').replace(/&raquo;/g, '»').replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n));
export const textoPlano = html => decodificar(String(html || '').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

/** Deja un informe para el flujo de GitHub: resumen de cambios y, si hace falta, el cuerpo de un aviso (issue). */
export function informe({ resumen = [], aviso = '' } = {}) {
  const dir = process.env.SALIDA || '/tmp/teg-auto'; fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'resumen.md'), resumen.length ? resumen.map(l => '- ' + l).join('\n') + '\n' : '');
  fs.writeFileSync(path.join(dir, 'aviso.md'), aviso || '');
  console.log(resumen.length ? resumen.join('\n') : 'Sin cambios.');
  if (aviso) console.log('\n--- aviso para la comisión ---\n' + aviso);
}
export const esPrincipal = url => process.argv[1] && fileURLToPath(url) === path.resolve(process.argv[1]);

/* OpenAlex: sin clave, todas las webs que usan los servidores de GitHub comparten un cupo diario
   gratuito y a veces se agota (error 401 o 429). Con una clave gratuita propia
   (https://openalex.org/settings/api), guardada como secreto OPENALEX_API_KEY del repositorio
   (Settings → Secrets and variables → Actions → New repository secret), el grupo tiene su propio cupo. */
export function conClaveOpenAlex(url) {
  const k = process.env.OPENALEX_API_KEY;
  return k && url.includes('api.openalex.org') && !url.includes('api_key=') ? url + (url.includes('?') ? '&' : '?') + 'api_key=' + encodeURIComponent(k) : url;
}
export const esCuota = (status, url) => (status === 401 || status === 429) && String(url).includes('api.openalex.org');
/** Si OpenAlex no da servicio por cupo, se avisa y se termina sin error: los datos del mes anterior se mantienen. */
export function terminar(e) {
  if (e.cuota || /^(401|429) https:\/\/api\.openalex\.org/.test(e.message || '')) {
    console.log(`::warning::OpenAlex no ha dado servicio (cupo diario agotado). Se mantienen los datos anteriores y se reintentará en la próxima ejecución. Solución definitiva: guardar una clave gratuita de OpenAlex como secreto OPENALEX_API_KEY (ver README).`);
    process.exit(0);
  }
  console.error(e.message || e); process.exit(1);
}
