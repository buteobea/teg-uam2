/* =====================================================================
   Aplica las altas y bajas que la comisión confirma en el aviso «Revisión de miembros»
   (lo ejecuta .github/workflows/confirmar-miembros.yml al editar ese aviso)
   ---------------------------------------------------------------------
   En el aviso, cada posible alta o baja tiene una casilla. Al marcarla:
   · ALTA: se añade la persona a MIEMBROS con los datos de su ficha de la UAM
     (puesto, despacho, teléfono, correo, foto y enlace). Las líneas de investigación
     se toman de quienes dirigen su tesis, si está en la lista del grupo.
   · BAJA: se marca "antiguo": true (pasa a «Antiguos miembros»; no se borra nada).
   La línea marcada pasa a «✅ hecho» en el aviso. Cuando no queda nada por decidir,
   el aviso se cierra solo. Lo que no se marque no se toca.
   Uso local: CUERPO="$(cat aviso.md)" node herramientas/confirmar-miembros.mjs
   ===================================================================== */
import fs from 'node:fs';
import { cargar, DATOS, ruta, slug, pedir, cambiarEntrada, anadirAlPrincipio, esPrincipal } from './lib/comun.mjs';
import { leerFicha, mismaPersona } from './auto-miembros.mjs';

const hoy = () => new Date().toLocaleDateString('es-ES');
// categoría de la UAM → puesto legible
const puestoDe = c => /F\.?P\.?I|PIF|PRE20|predoc|Doctorado Industrial/i.test(c) ? 'Investigador/a predoctoral' : /Ayudante Doctor/i.test(c) ? 'Profesor/a Ayudante Doctor/a' : /Titular/i.test(c) ? 'Profesor/a Titular de Universidad' : /Catedr/i.test(c) ? 'Catedrático/a de Universidad' : /Postdoc|Juan de la Cierva|Ram[oó]n y Cajal|Mar[ií]a Zambrano|Margarita Salas/i.test(c) ? 'Investigador/a postdoctoral' : c;

export async function main({ cuerpo = process.env.CUERPO || '', pedirFn = pedir, escribir = true } = {}) {
  const W = cargar(); let src = fs.readFileSync(DATOS, 'utf8'); const M = W.MIEMBROS || [];
  let nuevo = cuerpo; const hechos = [];
  // ALTAS marcadas: - [x] … <!-- alta:URL|Nombre -->
  for (const m of cuerpo.matchAll(/^- \[[xX]\] .*<!-- alta:(\S+)\|(.+?) -->.*$/gm)) {
    const [linea, url, nombre] = m;
    if (M.some(x => mismaPersona(x.nombre, nombre))) { nuevo = nuevo.replace(linea, `- ✅ **${nombre}** ya estaba en la web`); continue; }
    const html = await pedirFn(url); const f = html ? leerFicha(html) : {};
    const tesis = (W.TESIS || []).find(t => mismaPersona(t.autor, nombre));
    const lineas = [...new Set(M.filter(x => !x.antiguo && tesis?.dir && x.firma && x.firma.split('|').some(fi => fi.length > 3 && tesis.dir.includes(fi.replace(/,.*$/, '').trim()))).flatMap(x => (x.lineas || '').split(/\s+/)).filter(Boolean))].slice(0, 2).join(' ');
    const pal = nombre.split(' '); const e = { nombre, corto: pal.length > 3 ? `${pal[0]} ${pal[1][0]}. ${pal[2]}` : `${pal[0]} ${pal[1]}` }; // revisable a mano
    if (f.email) e.email = f.email;
    if (lineas) e.lineas = lineas;
    if (f.categoria) e.puesto = puestoDe(f.categoria);
    e.uam = url;
    if (f.despacho) e.despacho = f.despacho;
    if (f.tel) e.tel = f.tel;
    if (f.foto) { try { const r = await fetch(new URL(f.foto, url)); if (r.ok) { const dest = `img/personas/${slug(nombre)}.jpg`; if (escribir) fs.writeFileSync(ruta(dest), Buffer.from(await r.arrayBuffer())); e.foto = dest; } } catch (err) { /* sin foto */ } }
    src = anadirAlPrincipio(src, 'MIEMBROS', e);
    nuevo = nuevo.replace(linea, `- ✅ **${nombre}** dado/a de alta el ${hoy()}${lineas ? '' : ' (falta asignarle líneas de investigación en `datos.js`)'}`);
    hechos.push(`Alta: ${nombre}`);
  }
  // BAJAS marcadas: - [x] … <!-- baja:Nombre -->
  for (const m of cuerpo.matchAll(/^- \[[xX]\] .*<!-- baja:(.+?) -->.*$/gm)) {
    const [linea, nombre] = m; const x = M.find(y => y.nombre === nombre);
    if (x && !x.antiguo) { src = cambiarEntrada(src, 'MIEMBROS', 'nombre', nombre, { ...x, antiguo: true }); hechos.push(`Baja: ${nombre}`); }
    nuevo = nuevo.replace(linea, `- ✅ **${nombre}** pasa a antiguos miembros (${hoy()})`);
  }
  if (escribir && hechos.length) fs.writeFileSync(DATOS, src);
  const salida = process.env.SALIDA || '/tmp/teg-auto'; fs.mkdirSync(salida, { recursive: true });
  fs.writeFileSync(`${salida}/cuerpo.md`, nuevo);
  fs.writeFileSync(`${salida}/resumen.md`, hechos.join('\n'));
  fs.writeFileSync(`${salida}/pendientes.txt`, String((nuevo.match(/^- \[ \] .*<!-- (alta|baja):/gm) || []).length));
  console.log(hechos.length ? hechos.join('\n') : 'No hay casillas nuevas marcadas.');
  return { hechos, cuerpo: nuevo };
}
if (esPrincipal(import.meta.url)) main().catch(e => { console.error(e.message); process.exit(1); });
