/* =====================================================================
   GENERADOR DE PÁGINAS
   ---------------------------------------------------------------------
   Los textos fijos de cada página (titulares, párrafos, botones…) están en
   la carpeta paginas/, uno por página y idioma:

     paginas/es/contacto.html   →  contacto.html      (versión en español)
     paginas/en/contacto.html   →  en/contacto.html   (versión en inglés)

   Cada archivo empieza con una cabecera entre «---»:
     titulo:      lo que sale en la pestaña del navegador y al compartir
     descripcion: el resumen que muestran Google y las redes sociales
     scripts:     (opcional) archivos extra que necesita la página, separados por comas
     datos:       (opcional) datos automáticos que usa: datos-citas.js (citas y red),
                  datos-extra.js (acceso abierto y cuartil), datos-abiertos.js (datos y código)
   y debajo va el HTML del contenido. La parte común (menú, pie, estilos,
   etiquetas para compartir) está en paginas/plantilla.html, y la dirección de
   la web en paginas/config.json.

   Lo que cambia solo (miembros, publicaciones, proyectos…) NO está aquí: está
   en datos.js. Aquí solo hay los textos que no cambian.

   No hace falta ejecutarlo a mano: al guardar un cambio en paginas/, GitHub
   regenera las páginas y publica la web. Para probarlo en tu ordenador:
     node herramientas/generar-paginas.mjs
   ===================================================================== */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const P = path.join(RAIZ, 'paginas');

const lista = s => (s || '').split(',').map(x => x.trim()).filter(Boolean);
export function leerPagina(texto, archivo = '') {
  const m = texto.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) throw new Error(`${archivo}: falta la cabecera entre «---» (titulo, descripcion).`);
  const cab = {}; for (const l of m[1].split(/\r?\n/)) { const i = l.indexOf(':'); if (i > 0) cab[l.slice(0, i).trim()] = l.slice(i + 1).trim(); }
  if (!cab.titulo) throw new Error(`${archivo}: falta «titulo:» en la cabecera.`);
  if (!cab.descripcion) throw new Error(`${archivo}: falta «descripcion:» en la cabecera.`);
  return { titulo: cab.titulo, descripcion: cab.descripcion, scripts: lista(cab.scripts), datos: lista(cab.datos), cuerpo: texto.slice(m[0].length) };
}

export function generar({ escribir = true } = {}) {
  const cfg = JSON.parse(fs.readFileSync(path.join(P, 'config.json'), 'utf8'));
  const plantilla = fs.readFileSync(path.join(P, 'plantilla.html'), 'utf8').replace(/^<!--[\s\S]*?-->\n/, '');
  const SITE = cfg.sitio.replace(/\/?$/, '/');
  const ld = '\n<script type="application/ld+json">' + JSON.stringify({ ...cfg.datos_estructurados, url: SITE, logo: SITE + 'img/logo.png' }) + '</script>';
  const paginas = fs.readdirSync(path.join(P, 'es')).filter(f => f.endsWith('.html')).map(f => f.slice(0, -5));
  const errores = [], escritos = [];
  for (const k of paginas) {
    for (const lang of ['es', 'en']) {
      const f = path.join(P, lang, k + '.html');
      if (!fs.existsSync(f)) { errores.push(`Falta paginas/${lang}/${k}.html (cada página necesita su versión en ${lang === 'en' ? 'inglés' : 'español'}).`); continue; }
      let pg; try { pg = leerPagina(fs.readFileSync(f, 'utf8'), `paginas/${lang}/${k}.html`); } catch (e) { errores.push(e.message); continue; }
      const R = lang === 'es' ? '' : '../', ruta = k === 'index' ? '' : k;
      const vals = {
        title: pg.titulo, desc: pg.descripcion, page: (cfg.modulo || {})[k] || k, LANG: lang, R, UES: SITE + ruta, UEN: SITE + 'en/' + ruta,
        URL: SITE + (lang === 'es' ? '' : 'en/') + ruta, SITE, LOC: lang === 'es' ? 'es_ES' : 'en_GB', IMGALT: cfg.imagen_alt[lang], LD: k === 'index' ? ld : '',
        datos: pg.datos.map(s => `<script src="${R}${s}"></script>\n`).join(''), extra: pg.scripts.map(s => `<script src="${R}${s}"></script>\n`).join(''), CONTENIDO: pg.cuerpo
      };
      const html = plantilla.replace(/\{(title|desc|page|LANG|R|UES|UEN|URL|SITE|LOC|IMGALT|LD|datos|extra|CONTENIDO)\}/g, (_, n) => vals[n]);
      const destino = path.join(RAIZ, lang === 'es' ? '' : 'en', k + '.html');
      if (escribir) { fs.mkdirSync(path.dirname(destino), { recursive: true }); if (!fs.existsSync(destino) || fs.readFileSync(destino, 'utf8') !== html) { fs.writeFileSync(destino, html); escritos.push(path.relative(RAIZ, destino)); } }
    }
  }
  for (const f of fs.readdirSync(path.join(P, 'en')).filter(f => f.endsWith('.html')))
    if (!paginas.includes(f.slice(0, -5))) errores.push(`paginas/en/${f} no tiene versión en español (paginas/es/${f}).`);
  return { paginas, escritos, errores };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const r = generar({ escribir: !process.argv.includes('--comprobar') });
  for (const e of r.errores) console.log('✗ ' + e);
  console.log(r.errores.length ? `\n✗ ${r.errores.length} error(es) en paginas/.` : `✓ ${r.paginas.length} páginas en español y en inglés${r.escritos.length ? `; actualizadas: ${r.escritos.join(', ')}` : ' (sin cambios)'}.`);
  process.exit(r.errores.length ? 1 : 0);
}
