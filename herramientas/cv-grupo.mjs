/* =====================================================================
   CV del grupo en Word (.docx) — para convocatorias, becas e informes.
   Lo genera .github/workflows/cv-grupo.yml el día 1 de cada mes (y cuando se
   lanza a mano) y queda para descargar en la pestaña Actions, solo para quien
   tiene acceso al repositorio. NO se publica en la web.
   Uso local: npm install docx && ANIOS=10 ANIOS_PUB=5 node herramientas/cv-grupo.mjs salida.docx
   ===================================================================== */
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, AlignmentType, ShadingType, BorderStyle,
  Footer, PageNumber, LevelFormat, ExternalHyperlink, PageBreak } = require('docx');

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const c = { window: {} }; vm.createContext(c);
for (const f of ['datos.js', 'datos-auto.js', 'datos-extra.js', 'datos-citas.js', 'datos-abiertos.js']) if (fs.existsSync(path.join(RAIZ, f))) vm.runInContext(fs.readFileSync(path.join(RAIZ, f), 'utf8'), c);
const W = c.window, HOY = new Date(), AÑO = HOY.getFullYear();
const AÑOS = Math.max(1, +(process.env.ANIOS || 10)), AÑOS_PUB = Math.max(1, +(process.env.ANIOS_PUB || 5));
const DESDE = AÑO - AÑOS + 1, DESDE_PUB = AÑO - AÑOS_PUB + 1, SALIDA = process.argv[2] || 'cv-teg-uam.docx';
const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const fecha = HOY.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

/* ---------- datos ---------- */
const MIEM = (W.MIEMBROS || []).filter(m => !m.antiguo);
const grupo = m => { const p = norm(m.puesto || ''); return m.grupo ?? (m.coord ? 0 : /predoc/.test(p) ? 4 : /catedra|profesor/.test(p) ? 1 : /cajal|atraccion de talento|cierva|curie|zambrano|nombela|posdoc|postdoc/.test(p) ? 2 : /contratad|tecnic/.test(p) ? 3 : 5); };
const GRUPOS = ['Coordinación', 'Profesorado', 'Personal investigador posdoctoral', 'Personal investigador contratado', 'Personal investigador predoctoral', 'Otros miembros'];
const PX = (W.PUB_EXTRA || {}).pubs || {}, nd = d => String(d || '').trim().toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//, '');
const pubs = (() => { const k = new Set(), out = []; for (const p of [...(W.PUBLICACIONES || []), ...(W.PUBLICACIONES_AUTO || [])]) {
  const ks = [p.doi && 'd' + nd(p.doi), 't' + norm(p.t).replace(/[^a-z0-9]/g, '').slice(0, 70)].filter(Boolean); if (ks.some(x => k.has(x))) continue; ks.forEach(x => k.add(x)); out.push(p); } return out; })();
const q = b => b.q || (PX[nd(b.doi)] || {}).q || '', oa = b => b.oa ?? (PX[nd(b.doi)] || {}).oa;
const citas = b => (((W.CITAS || {}).obras || {})['doi:' + nd(b.doi)] || [])[0] || 0;
const PP = pubs.filter(b => b.a >= DESDE_PUB && b.a <= AÑO).sort((a, b) => b.a - a.a || String(a.au).localeCompare(String(b.au)));
const ART = PP.filter(b => (b.tipo || 'art') === 'art');
const PROY = (W.PROYECTOS || []).filter(p => p.fin >= DESDE).sort((a, b) => b.ini - a.ini || b.fin - a.fin);
const TIPOS_P = [['life', 'Proyectos LIFE (Comisión Europea)'], ['internacional', 'Proyectos internacionales'], ['nacional', 'Proyectos nacionales y autonómicos'], ['contrato', 'Contratos y convenios con administraciones y empresas']];
const fechaT = t => { const m = String(t.fecha || '').match(/(\d{4})/); return m ? +m[1] : 0; };
const TL = (W.TESIS || []).filter(t => t.estado === 'leida' && fechaT(t) >= DESDE).sort((a, b) => fechaT(b) - fechaT(a));
const TC = (W.TESIS || []).filter(t => t.estado !== 'leida');
const PREM = (W.PREMIOS || []).filter(p => +p.a >= DESDE);
const DAT = ((W.DATOS_ABIERTOS || {}).items || []).filter(d => +d.a >= DESDE_PUB);

/* ---------- formato ---------- */
const F = 'Arial', VERDE = '4F6B1E', GRIS = '666666';
const t = (s, o = {}) => new TextRun({ text: String(s ?? ''), font: F, ...o });
const P = (cont, o = {}) => new Paragraph({ children: (Array.isArray(cont) ? cont : [cont]).map(x => typeof x === 'string' ? t(x) : x), spacing: { after: 100 }, ...o });
const H1 = s => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [t(s)] });
const H2 = s => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [t(s)] });
const nota = s => P(t(s, { italics: true, color: GRIS, size: 18 }));
const enlace = (txt, url) => new ExternalHyperlink({ link: url, children: [t(txt, { style: 'Hyperlink' })] });
const ANCHO = 9026; // A4 con márgenes de 2,54 cm
const borde = { style: BorderStyle.SINGLE, size: 4, color: 'BBBBBB' }, bordes = { top: borde, bottom: borde, left: borde, right: borde };
function tabla(cab, filas, anchos) {
  const tot = anchos.reduce((a, b) => a + b, 0), w = anchos.map(a => Math.round(a / tot * ANCHO)); w[w.length - 1] += ANCHO - w.reduce((a, b) => a + b, 0);
  const celda = (x, i, h) => new TableCell({ width: { size: w[i], type: WidthType.DXA }, borders: bordes, margins: { top: 60, bottom: 60, left: 90, right: 90 },
    ...(h ? { shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'E8EDDC' } } : {}),
    children: [new Paragraph({ children: [t(x, { bold: h, size: 17 })] })] });
  return new Table({ width: { size: ANCHO, type: WidthType.DXA }, columnWidths: w,
    rows: [new TableRow({ tableHeader: true, children: cab.map((x, i) => celda(x, i, true)) }), ...filas.map(f => new TableRow({ cantSplit: true, children: f.map((x, i) => celda(x, i, false)) }))] });
}
const vineta = cont => new Paragraph({ numbering: { reference: 'vinetas', level: 0 }, spacing: { after: 60 }, children: (Array.isArray(cont) ? cont : [cont]).map(x => typeof x === 'string' ? t(x) : x) });
const numerada = (cont, ref) => new Paragraph({ numbering: { reference: ref, level: 0 }, spacing: { after: 80 }, children: cont });

/* ---------- contenido ---------- */
const doc = [];
doc.push(new Paragraph({ spacing: { before: 2400, after: 200 }, children: [t('Currículum del grupo de investigación', { size: 24, color: GRIS })] }));
doc.push(new Paragraph({ heading: HeadingLevel.TITLE, children: [t('Grupo de Ecología y Conservación de Ecosistemas Terrestres (TEG-UAM)')] }));
doc.push(P([t('Departamento de Ecología · Universidad Autónoma de Madrid', { size: 24 })]));
doc.push(P([t(`Proyectos, tesis y premios: ${DESDE}–${AÑO} · Publicaciones: ${DESDE_PUB}–${AÑO}`, { color: GRIS })], { spacing: { before: 600, after: 100 } }));
doc.push(P([t(`Generado el ${fecha} a partir de los datos de `, { color: GRIS }), enlace('teguam.es', 'https://teguam.es'), t('. Documento interno del grupo: revisa las cifras antes de enviarlo.', { color: GRIS })]));
doc.push(new Paragraph({ children: [new PageBreak()] }));

// 1. En cifras
const q1 = ART.filter(b => q(b) === 'Q1').length, conQ = ART.filter(b => q(b)).length, abiertos = ART.filter(b => oa(b)).length;
const activos = (W.PROYECTOS || []).filter(p => p.ini <= AÑO && p.fin >= AÑO);
const doctores = MIEM.filter(m => grupo(m) <= 2 || /doctor/i.test(m.puesto || '')).length;
doc.push(H1('1. El grupo en cifras'));
doc.push(tabla(['Indicador', 'Valor'], [
  ['Miembros actuales', `${MIEM.length} (${GRUPOS.map((g, i) => [g, MIEM.filter(m => grupo(m) === i).length]).filter(x => x[1]).map(x => `${x[1]} ${x[0].toLowerCase()}`).join('; ')})`],
  ['Líneas de investigación', String((W.LINEAS || []).length)],
  [`Proyectos y contratos vigentes en ${AÑO}`, String(activos.length)],
  [`Proyectos y contratos ${DESDE}–${AÑO}`, `${PROY.length} (${TIPOS_P.map(([k, n]) => [n.split(' ')[0] === 'Proyectos' ? n.replace('Proyectos ', '') : 'contratos y convenios', PROY.filter(p => p.tipo === k).length]).filter(x => x[1]).map(x => `${x[1]} ${x[0].replace(/\s*\(.*\)/, '')}`).join('; ')})`],
  [`Publicaciones ${DESDE_PUB}–${AÑO}`, `${PP.length}, de ellas ${ART.length} artículos`],
  ['Artículos en revistas Q1 (SCImago)', conQ ? `${q1} de ${conQ} con cuartil (${Math.round(q1 / conQ * 100)} %)` : '—'],
  ['Artículos en acceso abierto', ART.length ? `${abiertos} (${Math.round(abiertos / ART.length * 100)} %)` : '—'],
  [`Citas recibidas por los artículos ${DESDE_PUB}–${AÑO} (OpenAlex)`, ART.reduce((s, b) => s + citas(b), 0).toLocaleString('es-ES')],
  [`Tesis doctorales leídas ${DESDE}–${AÑO}`, String(TL.length)],
  ['Tesis doctorales en curso', String(TC.length)],
  [`Premios ${DESDE}–${AÑO}`, String(PREM.length)],
], [5, 7]));
doc.push(nota(`Citas e índices según OpenAlex (${(W.CITAS || {}).fecha || 's. f.'}); cuartiles según SCImago (${(W.PUB_EXTRA || {}).sjr || 's. f.'}).`));

// 2. Líneas
doc.push(H1('2. Líneas de investigación'));
for (const l of W.LINEAS || []) { doc.push(H2(l.nombre)); doc.push(P(l.texto)); if (l.claves?.length) doc.push(P([t('Palabras clave: ', { bold: true, size: 20 }), t(l.claves.join(', '), { size: 20 })])); }

// 3. Miembros
doc.push(H1('3. Miembros'));
GRUPOS.forEach((g, i) => { const ms = MIEM.filter(m => grupo(m) === i).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')); if (!ms.length) return;
  doc.push(H2(`${g} (${ms.length})`)); doc.push(tabla(['Nombre', 'Puesto', 'ORCID'], ms.map(m => [m.nombre, m.puesto || '', m.orcid || '']), [4, 6, 3])); });

// 4. Proyectos
doc.push(H1(`4. Proyectos y contratos (${DESDE}–${AÑO})`));
for (const [k, n] of TIPOS_P) { const ps = PROY.filter(p => p.tipo === k); if (!ps.length) continue;
  doc.push(H2(`${n} (${ps.length})`));
  doc.push(tabla(['Título', 'Referencia', 'Financiador', 'Años', 'IP', 'Importe'], ps.map(p => [p.t, p.ref || '', p.fin_ || '', p.ini === p.fin ? String(p.ini) : `${p.ini}–${p.fin}`, p.ip || '', p.eur || '']), [6, 3, 3.4, 2.1, 3, 2.6])); }

// 5. Tesis
doc.push(H1('5. Tesis doctorales'));
doc.push(H2(`Leídas (${DESDE}–${AÑO}): ${TL.length}`));
TL.forEach(x => doc.push(numerada([t(x.autor, { bold: true }), t(`. ${x.t}. `), t(`Dir.: ${x.dir || '—'}. ${x.prog || ''}. ${x.fecha || ''}.`, { color: GRIS })], 'tesis')));
doc.push(H2(`En curso: ${TC.length}`));
TC.forEach(x => doc.push(vineta([t(x.autor, { bold: true }), t(`. ${x.t}. `), t(`Dir.: ${x.dir || '—'}${x.prog ? '. ' + x.prog : ''}${x.fecha ? '. Defensa prevista: ' + x.fecha : ''}.`, { color: GRIS })])));

// 6. Premios
if (PREM.length) { doc.push(H1(`6. Premios y distinciones (${DESDE}–${AÑO})`)); PREM.sort((a, b) => b.a - a.a).forEach(p => doc.push(vineta([t(`${p.a}. `, { bold: true }), t(`${p.quien}: ${p.t}.`)]))); }

// 7. Publicaciones
doc.push(H1(`7. Publicaciones (${DESDE_PUB}–${AÑO})`));
doc.push(nota('Incluye las publicaciones de los miembros del grupo, también las anteriores a su incorporación, tal como aparecen en la web. Q = cuartil SCImago; OA = acceso abierto.'));
const TP = [['art', 'Artículos'], ['cap', 'Libros y capítulos'], ['nota', 'Notas, editoriales y cartas'], ['div', 'Divulgación'], ['prensa', 'Prensa']];
for (const [k, n] of TP) { const ps = PP.filter(b => (b.tipo || 'art') === k); if (!ps.length) continue;
  doc.push(H2(`${n} (${ps.length})`));
  ps.forEach(b => { const ex = [q(b), oa(b) ? 'OA' : ''].filter(Boolean).join(' · ');
    doc.push(numerada([t(`${String(b.au || '').replace(/[\s.]+$/, '')}. (${b.a}). `), t(`${String(b.t).replace(/[\s.]+$/, '')}. `), t(b.r || '', { italics: true }), t(b.v ? ` ${b.v}.` : '.'),
      ...(b.doi ? [t(' '), enlace('doi:' + nd(b.doi), 'https://doi.org/' + nd(b.doi))] : []), ...(ex ? [t(`  [${ex}]`, { color: VERDE, bold: true, size: 18 })] : [])], 'pub-' + k)); }); }

// 8. Datos
if (DAT.length) { doc.push(H1(`8. Datos y código publicados (${DESDE_PUB}–${AÑO})`));
  DAT.sort((a, b) => b.a - a.a).forEach(d => doc.push(vineta([t(`${String(d.au || '').replace(/[\s.;]+$/, '')}. (${d.a}). ${d.t}. `), t(d.repo || '', { italics: true }), ...(d.doi ? [t('. '), enlace('doi:' + d.doi, 'https://doi.org/' + d.doi)] : [])]))); }

/* ---------- documento ---------- */
const lista = ref => ({ reference: ref, levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 500, hanging: 500 } } } }] });
const d = new Document({
  creator: 'TEG-UAM', title: 'CV del grupo TEG-UAM', description: `Generado el ${fecha}`,
  styles: { default: { document: { run: { font: F, size: 21 } } },
    paragraphStyles: [
      { id: 'Title', name: 'Title', basedOn: 'Normal', run: { font: F, size: 48, bold: true, color: '1F2A12' }, paragraph: { spacing: { before: 0, after: 200 } } },
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: F, size: 30, bold: true, color: '1F2A12' }, paragraph: { spacing: { before: 360, after: 140 }, keepNext: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: F, size: 24, bold: true, color: VERDE }, paragraph: { spacing: { before: 240, after: 100 }, keepNext: true, outlineLevel: 1 } }] },
  numbering: { config: [{ reference: 'vinetas', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 260 } } } }] },
    lista('tesis'), ...TP.map(([k]) => lista('pub-' + k))] },
  sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [t(`CV TEG-UAM · ${fecha} · página `, { size: 16, color: GRIS }), new TextRun({ children: [PageNumber.CURRENT], font: F, size: 16, color: GRIS })] })] }) },
    children: doc }] });
fs.writeFileSync(SALIDA, await Packer.toBuffer(d));
console.log(`✓ ${SALIDA}: ${MIEM.length} miembros, ${PROY.length} proyectos, ${TL.length}+${TC.length} tesis, ${PP.length} publicaciones.`);
