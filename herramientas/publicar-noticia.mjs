/* =====================================================================
   Publica una noticia propuesta (la ejecuta .github/workflows/publicar-noticia.yml)
   ---------------------------------------------------------------------
   Las propuestas las abre cada mes herramientas/auto-noticias.mjs como avisos
   (issues) con la etiqueta «propuesta-noticia». Cada una lleva un bloque ```json
   con la entrada de NOVEDADES lista para usar. Se puede editar el aviso para
   corregir el texto antes de aprobarlo. Al ponerle la etiqueta «publicar», este
   script toma el bloque y lo añade al principio de NOVEDADES en datos.js.
   Uso local: CUERPO="$(cat propuesta.md)" node herramientas/publicar-noticia.mjs
   ===================================================================== */
import fs from 'node:fs';
import { DATOS, cargar, anadirAlPrincipio } from './lib/comun.mjs';

const cuerpo = process.env.CUERPO || '';
// El bloque va entre ```json y ```; al editarlo en GitHub es fácil que se cuelen comillas
// invertidas (`) o espacios. Se toma desde la primera { hasta la última } y se limpian.
const ini = cuerpo.indexOf('```json'); const resto = ini < 0 ? '' : cuerpo.slice(ini + 7);
const a = resto.indexOf('{'), b = resto.lastIndexOf('}');
if (a < 0 || b < a) { console.error('La propuesta no tiene bloque ```json con la noticia.'); process.exit(1); }
const bloque = resto.slice(a, b + 1).replace(/`/g, '');
let n; try { n = JSON.parse(bloque); } catch (e) { console.error('El bloque json no es válido (revisa comas y comillas): ' + e.message); process.exit(1); }
for (const k of Object.keys(n)) if (typeof n[k] === 'string') n[k] = n[k].trim();
for (const k of ['fecha', 't']) if (!n[k]) { console.error(`Falta "${k}" en el bloque json.`); process.exit(1); }
const W = cargar(DATOS);
if ((W.NOVEDADES || []).some(x => (n.url && x.url === n.url) || x.t === n.t)) { console.log('Esta noticia ya estaba en NOVEDADES.'); process.exit(0); }
fs.writeFileSync(DATOS, anadirAlPrincipio(fs.readFileSync(DATOS, 'utf8'), 'NOVEDADES', n));
console.log('Añadida: ' + n.t);
