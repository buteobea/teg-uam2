/* Retira de datos.js las ofertas cuyo plazo ya ha pasado (todos los días, .github/workflows/caducar-ofertas.yml).
   En la web ya se ocultaban solas al pasar la fecha; así además desaparecen del archivo y se cierra su formulario.
   Escribe en /tmp/teg-auto/issues.txt los números de los formularios que hay que cerrar. */
import fs from 'node:fs';
import { DATOS, cargar, escribirLista, informe } from './lib/comun.mjs';
const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date()); // AAAA-MM-DD en Madrid
const W = cargar(DATOS), todas = W.OFERTAS || [];
const fuera = todas.filter(o => o.plazo && o.plazo < hoy), siguen = todas.filter(o => !fuera.includes(o));
if (fuera.length) fs.writeFileSync(DATOS, escribirLista(fs.readFileSync(DATOS, 'utf8'), 'OFERTAS', siguen));
fs.mkdirSync('/tmp/teg-auto', { recursive: true });
fs.writeFileSync('/tmp/teg-auto/issues.txt', fuera.filter(o => o.issue).map(o => o.issue).join('\n'));
informe({ resumen: fuera.map(o => `Retirada (plazo ${o.plazo}): ${o.t}`) });
