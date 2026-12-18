/* Aligera la copia que se publica (carpeta _site). Los archivos del repositorio no cambian.
   Se ejecuta solo al publicar: node herramientas/optimizar.mjs _site
   1. datos-base.js: datos.js sin las publicaciones (tres cuartas partes del peso), para las páginas que no las usan.
   2. resumenes/N.json: los resúmenes en trozos pequeños, para no bajar todos al abrir uno.
   3. Quita espacios y comentarios de los .js y .css (si esbuild está instalado).  */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { execFileSync } from 'node:child_process';
const D = path.resolve(process.argv[2] || '_site'), f = (...p) => path.join(D, ...p), leer = x => fs.readFileSync(f(x), 'utf8');
if (!fs.existsSync(f('index.html')) || fs.existsSync(f('.git'))) { console.error('Indica la carpeta de la copia que se va a publicar.'); process.exit(1); }
const SIN_PUB = ['equipo', 'proyecto', 'mapa', 'tesis', 'galeria', 'ofertas', 'contacto'], PARTES = 48;

const c = { window: {} }; vm.createContext(c); vm.runInContext(leer('datos.js'), c); const W = c.window;
const minis = [...(W.MIEMBROS || []).map(m => m.foto), ...(W.GALERIA || []).map(g => g.img)].filter(x => x && fs.existsSync(f(x.startsWith('img/galeria/') ? 'img/tarjetas/gal' : 'img/tarjetas/mini', path.parse(x).name + '.webp')));
const escribe = (nombre, omitir) => fs.writeFileSync(f(nombre), Object.entries(W).filter(([k]) => !omitir.includes(k)).map(([k, v]) => `window.${k}=${JSON.stringify(v)};`).join('\n') + `\nwindow.RESUMENES_PARTES=${PARTES};window.MINIS=${JSON.stringify(minis)};\n`);
escribe('datos-base.js', ['PUBLICACIONES']); escribe('datos.js', []);

const todas = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? todas(path.join(d, e.name)) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []);
let n = 0;
for (const h of todas(D)) { const s = fs.readFileSync(h, 'utf8'), pg = (s.match(/<body data-page="([^"]*)"/) || [])[1]; if (!SIN_PUB.includes(pg)) continue;
  const t = s.replace(/src="((?:\.\.\/)?)datos\.js"/, 'src="$1datos-base.js"').replace(/<script src="(?:\.\.\/)?datos-auto\.js"><\/script>\n?/, ''); if (t !== s) { fs.writeFileSync(h, t); n++; } }

const R = JSON.parse(leer('resumenes.json')), T = Array.from({ length: PARTES }, () => ({}));
const trozo = d => { let h = 0; for (const ch of d) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % PARTES; }; // igual que en app.js
for (const [k, v] of Object.entries(R)) T[trozo(k)][k] = v;
fs.mkdirSync(f('resumenes'), { recursive: true }); T.forEach((t, i) => fs.writeFileSync(f('resumenes', i + '.json'), JSON.stringify(t))); fs.rmSync(f('resumenes.json'));

let antes = 0, despues = 0;
try { for (const x of ['app.js', 'laminas.js', 'espectrograma.js', 'styles.css']) { const a = leer(x), b = execFileSync('esbuild', [f(x), '--minify', '--charset=utf8', '--log-level=error'], { encoding: 'utf8', maxBuffer: 1e8 });
  if (b.length < 500 || b.length > a.length) continue; fs.writeFileSync(f(x), b); antes += a.length; despues += b.length; } }
catch { console.log('::warning::No se ha podido compactar el código; se publica tal cual.'); }
console.log(`✓ ${n} páginas sin las publicaciones; resúmenes en ${PARTES} trozos; código de ${Math.round(antes / 1024)} a ${Math.round(despues / 1024)} KB.`);
