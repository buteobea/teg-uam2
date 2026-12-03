/* =====================================================================
   ESPECTROGRAMA DE LA PORTADA (una vez al mes)
   ---------------------------------------------------------------------
   Cambia el espectrograma de la portada por el siguiente de la biblioteca
   herramientas/espectrogramas.json (once grabaciones reales de aves esteparias
   de Xeno-canto, todas con licencia CC BY-NC-SA y su crédito). Cada mes sale
   una especie distinta y el ciclo vuelve a empezar.
   Para añadir una grabación propia a la biblioteca:
     python3 herramientas/espectrograma.py grabacion.wav … --biblioteca
   (ver README). Para dejar una fija, borra las demás de la biblioteca.
   ===================================================================== */
import fs from 'node:fs';
import { ruta, informe, esPrincipal } from './lib/comun.mjs';

export function elegir(biblio, fecha = new Date()) {
  const usables = biblio.filter(e => e.img && fs.existsSync(ruta(e.img)));
  if (!usables.length) throw new Error('La biblioteca de espectrogramas está vacía.');
  const n = fecha.getFullYear() * 12 + fecha.getMonth();
  return usables[n % usables.length];
}
export function main({ fecha = new Date(), escribir = true } = {}) {
  const biblio = JSON.parse(fs.readFileSync(ruta('herramientas', 'espectrogramas.json'), 'utf8'));
  const e = { ...elegir(biblio, fecha) }; delete e.clave;
  if (escribir) fs.writeFileSync(ruta('espectrograma.js'), `/* Espectrograma de la portada: ${e.especie_comun || e.especie} (${e.fuente || 'grabación propia'}). Lo cambia cada mes\n   herramientas/auto-espectrograma.mjs a partir de herramientas/espectrogramas.json. */\nwindow.ESPECTROGRAMA = ${JSON.stringify(e, null, 1)};\n`);
  informe({ resumen: [`Espectrograma del mes: ${e.especie_comun || ''} (${e.especie}), ${e.fuente || ''}`] });
  return e;
}
if (esPrincipal(import.meta.url)) { try { main(); } catch (e) { console.error(e.message); process.exit(1); } }
