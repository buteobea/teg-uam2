/* =====================================================================
   Añadir un año nuevo a la tabla de cuartiles (una vez al año, hacia mayo-junio,
   cuando SCImago publica el SJR del año anterior)
   ---------------------------------------------------------------------
   SCImago no deja descargar sus datos desde los servidores de GitHub, por eso la
   tabla herramientas/sjr-cuartiles.json se guarda en el repositorio.

   1. En https://www.scimagojr.com/journalrank.php elige el año y pulsa
      «Download data» (descarga un archivo .csv con todas las revistas).
   2. En un ordenador con Node instalado, dentro de la carpeta del repositorio:
        node herramientas/actualizar-sjr.mjs 2026 scimagojr\ 2026.csv
   3. Sube el archivo herramientas/sjr-cuartiles.json actualizado. Al mes siguiente
      la web ya usa los cuartiles nuevos.
   (Si falta algún año intermedio se rellena con «-».)
   ===================================================================== */
import fs from 'node:fs';
import { ruta } from './lib/comun.mjs';
import { leerSJR } from './auto-publicaciones-extra.mjs';

const [anio, csv] = process.argv.slice(2);
if (!/^\d{4}$/.test(anio || '') || !csv) { console.error('Uso: node herramientas/actualizar-sjr.mjs AÑO archivo.csv'); process.exit(1); }
const nuevo = leerSJR(fs.readFileSync(csv, 'utf8'));
if (Object.keys(nuevo).length < 1000) { console.error('El archivo no parece la descarga de SCImago (menos de 1000 revistas con cuartil).'); process.exit(1); }
const f = ruta('herramientas/sjr-cuartiles.json'); const T = JSON.parse(fs.readFileSync(f, 'utf8'));
const n = Object.values(T.issn)[0].length, pos = +anio - T.desde;
if (pos < 0) { console.error(`La tabla empieza en ${T.desde}.`); process.exit(1); }
const largo = Math.max(n, pos + 1);
for (const k of new Set([...Object.keys(T.issn), ...Object.keys(nuevo)])) {
  const s = (T.issn[k] || '').padEnd(largo, '-').split('');
  s[pos] = nuevo[k] ? nuevo[k][1] : (s[pos] || '-'); T.issn[k] = s.join('');
}
fs.writeFileSync(f, JSON.stringify(T));
console.log(`Añadido ${anio}: ${Object.keys(nuevo).length} revistas. La tabla cubre ${T.desde}–${T.desde + largo - 1}.`);
