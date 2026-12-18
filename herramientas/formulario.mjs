/* =====================================================================
   Formularios de la web (pestaña Issues → New issue). Lo ejecuta
   .github/workflows/formularios.yml.
   · Al abrir o editar el formulario: comprueba los datos y comenta qué se va a cambiar.
   · Al marcar la casilla «Publicar en la web» (o poner la etiqueta «publicar»),
     alguien con permiso de escritura: aplica el cambio en datos.js.
   Tipos (por la etiqueta del formulario): form-ficha, form-proyecto,
   form-publicacion, form-noticia, form-foto.
   Uso: TIPO=form-ficha CUERPO="…" NUMERO=12 MODO=vista|publicar node herramientas/formulario.mjs
   Escribe en /tmp/teg-form/mensaje.md el comentario para la issue y, si hay
   fotos, en /tmp/teg-form/fotos.json la lista de descargas para foto.py.
   ===================================================================== */
import fs from 'node:fs'; import path from 'node:path';
import { DATOS, cargar, norm, slug, normDoi, limpio, linea, cambiarEntrada, anadirAlPrincipio, escribirLista, firmas } from './lib/comun.mjs';
import { leerFormulario } from './oferta-desde-issue.mjs';

const E = process.env, OUT = '/tmp/teg-form'; fs.mkdirSync(OUT, { recursive: true }); for (const x of ['mensaje.md', 'ok.md']) fs.rmSync(path.join(OUT, x), { force: true });
const W = cargar(DATOS); let src = fs.readFileSync(DATOS, 'utf8');
const f = leerFormulario(E.CUERPO || ''), v = k => (f[k] || '').trim(), errores = [], fotos = [], cambios = [];
const BORRAR = v => /^(-|—|borrar)$/i.test(v);
const MESES = ['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'sept.', 'oct.', 'nov.', 'dic.'];
/** Enlaces a imágenes subidas al formulario (arrastradas al recuadro). Solo se aceptan las alojadas en GitHub. */
const imagenes = t => [...String(t || '').matchAll(/https:\/\/(?:github\.com\/user-attachments\/assets\/[\w-]+|private-user-images\.githubusercontent\.com\/[^\s)"'>]+|user-images\.githubusercontent\.com\/[^\s)"'>]+)/g)].map(m => m[0]);
const lineasDe = t => (W.LINEAS || []).filter(l => String(t || '').includes(l.nombre)).map(l => l.id);
const url = (k, campo) => { const x = v(k); if (x && !BORRAR(x) && !/^https?:\/\/\S+$/.test(x)) errores.push(`«${campo || k}» debe ser un enlace que empiece por https://`); return x; };
/** «Juan Traba, Julia Zurdo» → nombres tal como están en MIEMBROS (si se reconocen). */
function personas(t) {
  return String(t || '').split(/[,;\n]| y /).map(s => s.trim()).filter(Boolean).map(s => {
    const n = norm(s), m = (W.MIEMBROS || []).find(m => norm(m.nombre) === n || norm(m.corto) === n || norm(m.nombre).startsWith(n + ' ') || firmas(m).some(f => norm(f) === n));
    return m ? m.nombre : s;
  });
}
const pon = (o, k, val) => { if (val === '' || val === undefined) return; if (BORRAR(val)) { if (k in o) { delete o[k]; cambios.push(`borra «${k}»`); } return; } if (o[k] !== val) { cambios.push(`${k}: ${String(val).length > 70 ? String(val).slice(0, 70) + '…' : val}`); o[k] = val; } };

const tipo = E.TIPO; let titulo = '';
if (tipo === 'form-ficha') {
  const nom = v('Tu nombre, tal como aparece en la web'), n = norm(nom);
  const m0 = (W.MIEMBROS || []).find(m => norm(m.nombre) === n) || (W.MIEMBROS || []).find(m => norm(m.corto) === n);
  if (!m0) errores.push(`no encuentro a «${nom}» en la web. Escribe el nombre completo tal como sale en su ficha`);
  else {
    const m = { ...m0 }; titulo = 'Ficha de ' + m.nombre;
    pon(m, 'puesto', v('Puesto')); pon(m, 'puesto_en', v('Puesto en inglés'));
    pon(m, 'bio', v('Biografía breve')); pon(m, 'bio_en', v('Biografía en inglés'));
    const ls = lineasDe(v('Líneas de investigación')); if (ls.length) pon(m, 'lineas', ls.join(' '));
    const orcid = v('ORCID').replace(/^https?:\/\/orcid\.org\//, ''); if (orcid && !BORRAR(orcid) && !/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(orcid)) errores.push('el ORCID debe tener la forma 0000-0002-1825-0097'); pon(m, 'orcid', orcid);
    pon(m, 'web', url('Web personal')); pon(m, 'rg', url('ResearchGate'));
    pon(m, 'despacho', v('Despacho')); pon(m, 'tel', v('Teléfono'));
    const fi = v('Cómo firmas tus artículos'); if (fi) pon(m, 'firma', fi.split(/[,;\n]/).map(s => s.trim()).filter(Boolean).join('|'));
    const img = imagenes(v('Foto'));
    if (img.length) { const dest = `img/personas/${slug(m.nombre)}.jpg`; fotos.push({ url: img[0], dest, modo: 'persona' }); if (m.foto !== dest) m.foto = dest; cambios.push('foto nueva'); }
    if (!cambios.length) errores.push('no has cambiado nada: rellena solo los campos que quieras actualizar');
    src = cambiarEntrada(src, 'MIEMBROS', 'nombre', m0.nombre, m);
  }
} else if (tipo === 'form-proyecto') {
  const t = v('Título del proyecto'); titulo = t;
  const ref = v('Referencia'), ini = +v('Año de inicio'), fin = +v('Año de fin');
  const p0 = (W.PROYECTOS || []).find(p => (ref && p.ref === ref) || limpio(p.t) === limpio(t));
  const p = p0 ? { ...p0 } : {};
  if (!t) errores.push('falta el título');
  if (!ini || ini < 1980 || ini > 2100) errores.push('el año de inicio debe ser un año (p. ej. 2026)');
  if (!fin || fin < ini) errores.push('el año de fin debe ser un año igual o posterior al de inicio');
  pon(p, 't', t); pon(p, 't_en', v('Título en inglés')); pon(p, 'ref', ref); pon(p, 'fin_', v('Financiador'));
  if (ini) { if (p.ini !== ini) cambios.push('ini: ' + ini); p.ini = ini; } if (fin) { if (p.fin !== fin) cambios.push('fin: ' + fin); p.fin = fin; }
  pon(p, 'ip', personas(v('Investigador/a principal (IP)')).join(' y '));
  const eq = personas(v('Equipo del TEG que participa')); if (eq.length) { p.equipo = eq; cambios.push('equipo: ' + eq.map(n => (W.MIEMBROS || []).some(m => m.nombre === n) ? n : n + ' (no está como miembro: saldrá como texto, sin ficha)').join(', ')); }
  const ls = lineasDe(v('Línea de investigación')); if (ls.length) pon(p, 'linea', ls[0]); else if (!p.linea) errores.push('elige una línea de investigación');
  const TIPOS = { 'LIFE': 'life', 'Plan Estatal u otro nacional o autonómico': 'nacional', 'Internacional': 'internacional', 'Contrato o convenio': 'contrato' };
  pon(p, 'tipo', TIPOS[v('Tipo de proyecto')] || p.tipo || 'nacional');
  pon(p, 'eur', v('Presupuesto')); pon(p, 'web', url('Web del proyecto'));
  pon(p, 'resumen', v('Resumen')); pon(p, 'resumen_en', v('Resumen en inglés'));
  titulo = (p0 ? 'Actualizar proyecto: ' : 'Nuevo proyecto: ') + (p.t || '');
  const orden = ['t', 't_en', 'ref', 'fin_', 'ini', 'fin', 'ip', 'equipo', 'linea', 'tipo', 'eur', 'web', 'resumen', 'resumen_en'];
  const q = Object.fromEntries([...orden.filter(k => k in p), ...Object.keys(p).filter(k => !orden.includes(k))].map(k => [k, p[k]]));
  src = p0 ? cambiarEntrada(src, 'PROYECTOS', 't', p0.t, q) : anadirAlPrincipio(src, 'PROYECTOS', q);
} else if (tipo === 'form-publicacion') {
  const a = +v('Año'), doi = normDoi(v('DOI'));
  const TIPOS = { 'Artículo': 'art', 'Libro o capítulo': 'cap', 'Divulgación': 'div', 'Nota, editorial o carta': 'nota', 'Prensa': 'prensa' };
  const p = { a, au: v('Autores').replace(/[\s.]+$/, ''), t: v('Título').replace(/[\s.]+$/, ''), r: v('Revista, libro o medio'), v: v('Volumen y páginas'), doi, tipo: TIPOS[v('Tipo')] || 'art' };
  const enl = url('Enlace (si no tiene DOI)'); if (enl && !doi) p.url = enl;
  if (v('¿Está en acceso abierto?') === 'Sí') p.oa = true;
  titulo = 'Publicación: ' + p.t;
  if (!a || a < 1950 || a > new Date().getFullYear() + 1) errores.push('el año no es válido');
  for (const [k, n] of [['au', 'los autores'], ['t', 'el título'], ['r', 'la revista o el libro']]) if (!p[k]) errores.push('faltan ' + n);
  if (v('DOI') && !/^10\.\d{4,}\/\S+$/.test(doi)) errores.push('el DOI debe empezar por 10. (p. ej. 10.1111/ibi.70013)');
  const dup = (W.PUBLICACIONES || []).find(x => (doi && normDoi(x.doi) === doi) || limpio(x.t) === limpio(p.t));
  if (dup) errores.push(`ya está en la web (${dup.a}, «${dup.t.slice(0, 80)}»)`);
  for (const k of Object.keys(p)) if (p[k] === '') delete p[k]; if (!p.doi) p.doi = '';
  cambios.push(`${p.au}. (${p.a}). ${p.t}. ${p.r}${p.v ? ' ' + p.v : ''}`);
  src = anadirAlPrincipio(src, 'PUBLICACIONES', p);
} else if (tipo === 'form-noticia') {
  const fe = v('Fecha (año y mes)'), mm = fe.match(/^(\d{4})-(\d{1,2})$/);
  if (!mm || +mm[2] < 1 || +mm[2] > 12) errores.push('la fecha debe tener la forma AAAA-MM (p. ej. 2026-12)');
  const n = { fecha: mm ? `${MESES[+mm[2] - 1]} ${mm[1]}` : fe, tipo: v('Tipo de noticia') || 'Investigación', t: v('Titular'), t_en: v('Titular en inglés'), txt: v('Texto breve'), txt_en: v('Texto en inglés'), url: url('Enlace a la noticia completa') };
  if (!n.t) errores.push('falta el titular'); if (!n.txt) errores.push('falta el texto');
  if ((W.NOVEDADES || []).some(x => limpio(x.t) === limpio(n.t) || (n.url && x.url === n.url))) errores.push('esta noticia ya está en la web');
  const img = imagenes(v('Foto (opcional)')); if (img.length) { n.img = `img/noticias/${slug(n.t).slice(0, 60)}.webp`; fotos.push({ url: img[0], dest: n.img, modo: 'noticia' }); }
  for (const k of Object.keys(n)) if (!n[k]) delete n[k];
  titulo = 'Noticia: ' + n.t; cambios.push(`${n.fecha} · ${n.tipo} · ${n.t}${n.img ? ' (con foto)' : ''}`);
  src = anadirAlPrincipio(src, 'NOVEDADES', n);
} else if (tipo === 'form-foto') {
  const img = imagenes(v('Foto o fotos')), pie = v('Pie de foto'), autor = v('Autor/a de la foto');
  if (!img.length) errores.push('no hay ninguna foto: arrástrala al recuadro «Foto o fotos» y espera a que termine de subir');
  if (!pie) errores.push('falta el pie de foto'); if (!autor) errores.push('falta quién hizo la foto');
  if (v('Permiso') && !/\[x\]/i.test(v('Permiso'))) errores.push('hace falta marcar que la persona autora da permiso para publicarla');
  const lin = lineasDe(v('Línea de investigación'))[0];
  titulo = 'Galería: ' + pie;
  img.slice(0, 6).map((u, i) => [u, i]).reverse().forEach(([u, i]) => {
    const g = { img: `img/galeria/${slug(pie).slice(0, 50)}${img.length > 1 ? '-' + (i + 1) : ''}.webp`, pie, pie_en: v('Pie en inglés'), autor, lugar: v('Lugar'), linea: lin };
    for (const k of Object.keys(g)) if (!g[k]) delete g[k];
    if ((W.GALERIA || []).some(x => x.img === g.img)) g.img = g.img.replace(/\.webp$/, `-${E.NUMERO || Date.now()}.webp`);
    fotos.push({ url: u, dest: g.img, modo: 'galeria' }); src = anadirAlPrincipio(src, 'GALERIA', g); cambios.push(g.img);
  });
  if (img.length > 6) errores.push('como mucho 6 fotos por formulario');
} else errores.push('tipo de formulario desconocido: ' + tipo);

const lista = cambios.map(c => '- ' + c).join('\n');
if (errores.length) {
  fs.writeFileSync(path.join(OUT, 'mensaje.md'), `⚠️ **No se puede publicar todavía** porque ${errores.join('; ')}.\n\nCorrige el formulario (menú **···** → **Edit**) y lo vuelvo a comprobar.`);
  console.log('ERROR: ' + errores.join('; ')); process.exit(2);
}
fs.writeFileSync(path.join(OUT, 'fotos.json'), JSON.stringify(fotos));
fs.writeFileSync(path.join(OUT, 'titulo.txt'), titulo);
if (E.MODO === 'publicar') {
  fs.writeFileSync(DATOS, src);
  fs.writeFileSync(path.join(OUT, 'ok.md'), `✅ **Publicado.** Aparecerá en la web en un par de minutos.\n\n${lista}`);
} else {
  fs.writeFileSync(path.join(OUT, 'mensaje.md'), `👀 **Comprobado, todo correcto.** Esto es lo que cambiará en la web:\n\n${lista}\n\nPara publicarlo, alguien de la comisión marca la casilla **Publicar en la web** de este formulario (o le pone la etiqueta \`publicar\`). Si editas el formulario, lo vuelvo a comprobar.`);
}
console.log(titulo + '\n' + lista);
