# Web del TEG-UAM

Web del **Grupo de Investigación de Ecología y Conservación de Ecosistemas Terrestres (TEG-UAM)**, Departamento de Ecología, Universidad Autónoma de Madrid.

Web estática (HTML + CSS + JavaScript): sin PHP, WordPress ni base de datos, sin cookies. No requiere mantenimiento técnico ni actualizaciones de seguridad. Se publica gratis con GitHub Pages.

## Páginas

Los **textos fijos** de cada página (títulos, párrafos de la portada, contacto, formación…) están en `paginas/es/<página>.html` y `paginas/en/<página>.html`. La cabecera, el menú y el pie comunes están en `paginas/plantilla.html`, y la dirección de la web y la descripción para Google en `paginas/config.json`. Al guardar un cambio, `herramientas/generar-paginas.mjs` vuelve a montar los `.html` de la raíz y de `en/` (lo hace solo al publicar; en local: `node herramientas/generar-paginas.mjs`). **No edites los `.html` de la raíz ni de `en/`**: se sobrescriben. Los datos (personas, proyectos, noticias…) siguen en `datos.js`.

| Página | Contenido |
|---|---|
| `index.html` | Portada: espectrograma real (sin sonido), cifras clave, acceso a todas las secciones, red de colaboraciones, financiadores y colaboradores |
| `lineas.html` | Cinco tarjetas, una por línea; al elegir una se ve solo esa línea (`lineas#agraria`), con su equipo, proyectos en curso y publicaciones recientes |
| `equipo.html` | Diagrama de ordenación del equipo y listado con buscador |
| `miembro.html?id=…` | Ficha individual (se genera sola: publicaciones, proyectos y tesis de cada persona) |
| `proyectos.html` | Diagrama de Gantt de proyectos con filtros; los finalizados quedan plegados tras un botón |
| `proyecto.html?id=…` | Ficha de cada proyecto: resumen, financiación, IP, equipo y enlace a la web oficial |
| `mapa.html` | Mapa mundial y de España con las zonas de trabajo y colaboraciones |
| `publicaciones.html` | Evolución anual, impacto (citas e índice h), buscador y botón «Copiar cita» |
| `red.html` | Red de coautorías entre miembros y con otras instituciones, y países colaboradores |
| `galeria.html` | Galería de fotos de campo (aparece en el menú cuando hay fotos) |
| `tesis.html` | Calendario de defensas y listado de tesis |
| `novedades.html` | Novedades y presencia en medios |
| `ofertas.html` | Ofertas abiertas (contratos, TFG, TFM, tesis, prácticas), formas de entrar en el grupo, formación y estancias |
| `contacto.html` | Dirección, cómo llegar y coordinación |

Todas las páginas existen también en inglés en `en/` (botón **EN/ES** del menú). Los textos de `datos.js` se traducen con los campos terminados en `_en` (`bio_en`, `resumen_en`, `t_en`…); si faltan, se muestra el texto en español.

Las direcciones se escriben **sin `.html`** (`teguam.es/equipo`, `href="equipo"`): GitHub Pages las resuelve, y las que llevan `.html` siguen funcionando. `404.html` es la página de error y redirige las direcciones de la web anterior (lista `ANTIGUAS`); es el único `.html` de la raíz que se edita a mano.

## Cómo actualizar contenidos

👉 **Guía paso a paso para cualquier miembro del grupo: [EDITAR.md](EDITAR.md)** (recetas con ejemplos para noticias, miembros, proyectos, tesis, fotos, textos en inglés y qué hacer si algo falla).

**Todo el contenido está en `datos.js`.** No hace falta tocar ningún otro archivo.

1. En GitHub, abre `datos.js` y pulsa el lápiz (*Edit this file*).
2. Copia un elemento de la lista que quieras ampliar y cambia sus datos. Respeta comas, comillas y llaves.
3. Pulsa *Commit changes*. La web se actualiza sola en 1-2 minutos.

Cada bloque de `datos.js` lleva al principio un comentario que explica sus campos. Lo más habitual:

- **Publicaciones**: se añaden **solas** cada dos semanas (días 1 y 15) desde OpenAlex, ver abajo. Para añadir una a mano → `PUBLICACIONES`.
- **Miembro que deja la UAM** → añade `antiguo: true`; pasa a «Antiguos miembros».
- **Proyecto** → `PROYECTOS`; `resumen`/`resumen_en` para su ficha y `web` para el enlace oficial.
- **Nuevo miembro** → `MIEMBROS`. El campo `firma` (p. ej. `"Traba"` o `"Morales, M|M. B. Morales"`) sirve para enlazar sus publicaciones, proyectos y tesis automáticamente.
- **Años anteriores sin listado completo** → `ANUAL`, con el número total de artículos.
- **Nuevo lugar en el mapa** → `LUGARES`, con latitud y longitud en grados decimales.
- **Oferta de TFG/TFM/tesis** → `OFERTAS`.

## Imágenes

Las ilustraciones de las líneas y noticias se generan en el navegador (son vectoriales y se ven nítidas a cualquier tamaño). Para usar fotografías:

- Súbelas a `img/` (JPG de al menos 1600 px de ancho; retratos de 600 × 600 px).
- Indica la ruta en el campo `img` de la línea o la novedad, o en `foto` del miembro.

## Publicaciones automáticas

`.github/workflows/publicaciones.yml` ejecuta `herramientas/actualizar-publicaciones.mjs` los días 1 y 15 de cada mes. Busca en [OpenAlex](https://openalex.org) los trabajos nuevos de cada miembro (por ORCID o por nombre + afiliación UAM), descarta los duplicados y los guarda en `datos-auto.js`. Después, `herramientas/actualizar-citas.mjs` actualiza en `datos-citas.js` las citas de cada publicación, el índice h de cada miembro y las instituciones coautoras (para la página Red). Se puede lanzar a mano en *Actions → Actualizar publicaciones → Run workflow*. Si una persona sale mal identificada, corrige su id en `herramientas/autores-openalex.json`. Para pasar una publicación automática a la lista principal basta con moverla a `PUBLICACIONES`.

## Automatizaciones mensuales

Cada una es un archivo en `.github/workflows/` que ejecuta un script de `herramientas/` (la explicación completa está al principio de cada script). Todas se pueden lanzar a mano en *Actions → nombre → Run workflow*. Lo que es seguro se guarda solo; lo que necesita criterio se propone a la comisión como aviso (*issue*) con una etiqueta.

| Qué | Cuándo | Fuente | Resultado |
|---|---|---|---|
| Publicaciones, citas e índice h | días 1 y 15 | OpenAlex | `datos-auto.js`, `datos-citas.js` |
| Acceso abierto, cuartil y resumen de cada publicación | días 2 y 16 | OpenAlex + tabla de SCImago guardada en `herramientas/sjr-cuartiles.json` (se amplía una vez al año con `herramientas/actualizar-sjr.mjs`) | `datos-extra.js`, `resumenes.json` |
| Miembros: despacho, teléfono, correo y foto | día 2 | Directorio del Departamento de Ecología (UAM) | `datos.js` + aviso `revisar-miembros` con posibles altas y bajas; **al marcar una casilla se aplica sola** (`confirmar-miembros.yml`) |
| Tesis leídas | día 2 | Repositorio de la UAM (Biblos-e) | `TESIS` en `datos.js` (pasa de «en curso» a «leída» y añade el enlace) |
| Datos y código publicados | día 2 | DataCite (Zenodo, GBIF, Dryad, Figshare…) por ORCID | `datos-abiertos.js` (sección en Publicaciones y en cada ficha) |
| Noticias que mencionan al grupo | día 3 | Noticias de la UAM + Google News | un aviso `propuesta-noticia` por noticia; **para publicarla, marcar su casilla «Publicar en la web» o ponerle la etiqueta `publicar`**; cerrarlo la descarta |
| Proyectos sugeridos | día 3 | Financiación declarada en los artículos (OpenAlex) | aviso `revisar-proyectos` con las ayudas que no están en `PROYECTOS` |
| Espectrograma del mes | día 1 | Biblioteca de grabaciones de Xeno-canto | `espectrograma.js` |
| Enlaces rotos | día 5 | Los enlaces a otras webs de `datos.js` | aviso `enlaces-rotos` (no cambia nada) |
| CV del grupo | día 1 | Todo `datos.js` | Word con contraseña para descargar en *Actions* (no se publica); ver EDITAR.md |
| Ofertas caducadas | cada noche | `OFERTAS` | retira las que han pasado de plazo y cierra su formulario |


Limitaciones conocidas: TESEO no se puede consultar automáticamente (se usa el repositorio de la UAM); CORDIS no permite buscar por investigador (los proyectos se deducen de la financiación de los artículos); Xeno-canto bloquea los servidores de GitHub, por eso los espectrogramas se preparan antes y se guardan en una biblioteca. **Clave de OpenAlex (recomendada):** sin ella, el cupo diario gratuito de OpenAlex se comparte con todos los usuarios de GitHub y a veces se agota; entonces la automatización avisa con un triángulo amarillo y conserva los datos anteriores. Para tener cupo propio: pedir una clave gratuita en [openalex.org/settings/api](https://openalex.org/settings/api) y guardarla en *Settings → Secrets and variables → Actions → New repository secret* con el nombre `OPENALEX_API_KEY`. Algunas automatizaciones usan además la variable opcional `OPENALEX_EMAIL` (*Settings → Secrets and variables → Actions → Variables*).

## Espectrograma de la portada

Es una grabación real convertida en imagen, que avanza en tiempo real y marca los cantos de la especie; no se reproduce ningún sonido. Cada mes cambia a otra grabación de la biblioteca `herramientas/espectrogramas.json` (imágenes en `img/espectrogramas/`). Todas son de [Xeno-canto](https://xeno-canto.org) con licencia CC BY-NC-SA 4.0 (citar autoría, uso no comercial, compartir igual): la web muestra el crédito al pie. Para añadir una grabación a la biblioteca (necesita Python con numpy, scipy y Pillow, y ffmpeg para MP3/FLAC):

```
python3 herramientas/espectrograma.py grabacion.mp3 --desde 12 --hasta 52 \
  --especie "Chersophilus duponti" --comun "Alondra ricotí" --comun-en "Dupont's Lark" \
  --lugar "cerca de Layna (Soria)" --fecha 2025-04 --autor "Nombre Apellido" \
  --fuente XC123456 --clave ricoti --biblioteca
```

Mientras `espectrograma.js` valga `null`, la portada muestra una lámina ilustrada en su lugar.

## Estadísticas de visitas

Con [GoatCounter](https://www.goatcounter.com) (gratuito, sin cookies, no necesita banner de consentimiento): crea una cuenta, por ejemplo `teguam`, y escribe ese código en `CONFIG.goatcounter` en `datos.js`. Las estadísticas se consultan en `https://teguam.goatcounter.com`.

## Publicación y comprobación automática

`.github/workflows/publicar.yml` se ejecuta en cada cambio:

1. **Comprueba** `datos.js` con `herramientas/validar.mjs` (comas y comillas, campos obligatorios, años, líneas que existen, fotos que existen…). Si hay errores, marca el cambio con una ✗, indica la línea y **no publica**: sigue en línea la última versión correcta. También se puede ejecutar en local: `node herramientas/validar.mjs`.
2. **Publica** la web en GitHub Pages: monta las páginas desde `paginas/`, crea las fichas y las imágenes para compartir, genera `sitemap.xml` (para Google), reduce las fotos grandes de la galería y aligera la copia publicada (`herramientas/optimizar.mjs`).

Para que la comprobación bloquee la publicación hay que elegir, una sola vez, *Settings → Pages → Build and deployment → Source → **GitHub Actions***. Mientras siga en «Deploy from a branch», la web se publica directamente desde `main` y la comprobación solo avisa.

### Formularios

Además de las ofertas, hay formularios para actualizar una ficha, añadir un proyecto, una publicación, una noticia o fotos de la galería, y para avisar de un error (`.github/ISSUE_TEMPLATE/`). Los procesa `.github/workflows/formularios.yml` con `herramientas/formulario.mjs` (y `herramientas/foto.py` para las fotos): comenta qué cambiará y lo publica cuando alguien con permiso marca «Publicar en la web». Cómo usarlos: EDITAR.md, apartado 0.

### Ofertas con formulario

`.github/ISSUE_TEMPLATE/oferta.yml` es un formulario estandarizado (pestaña *Issues → New issue → Nueva oferta*). Al enviarlo, `.github/workflows/ofertas.yml` comprueba que quien lo envía tiene acceso al repositorio, convierte la oferta en una entrada de `OFERTAS` en `datos.js` (`herramientas/oferta-desde-issue.mjs`), la valida, la publica y responde en la issue. Editar la issue actualiza la oferta; cerrarla la retira. Las ofertas con fecha límite se ocultan solas al pasar el plazo.

### Plazas de la UAM

`.github/workflows/auto-ofertas-uam.yml` ejecuta `herramientas/auto-ofertas-uam.mjs` todos los lunes: lee las convocatorias abiertas de [empleo de la UAM](https://www.uam.es/uam/investigacion/ofertas-empleo), busca en los anexos las plazas cuyo investigador principal es miembro actual y las añade a `OFERTAS` con `"auto": "uam"`. Es semanal porque los plazos suelen durar unos 15 días. Si alguien del grupo aparece en un anexo pero no se puede leer la plaza, no se publica: se abre el aviso «Ofertas de la UAM: plazas del grupo por revisar».

### Vista previa al compartir

Cada página lleva etiquetas Open Graph y Twitter: al pegar el enlace en WhatsApp, LinkedIn, X, Slack, etc. aparece una tarjeta con la imagen `img/compartir.jpg`, el título y la descripción. La dirección de la web está en `sitio` de `paginas/config.json`; si la web cambia de dominio, basta con cambiarla ahí.
Para usar el dominio `teguam.es`: *Settings → Pages → Custom domain* y crear en el proveedor del dominio los registros DNS que indica GitHub.

## Fichas de personas y proyectos

Cada persona y cada proyecto tiene su propia página: `persona/nombre-apellido` e `investigacion/titulo-del-proyecto` (y las mismas en `en/`). No están en el repositorio: las crea `herramientas/fichas.mjs` al publicar, a partir de `datos.js`, y `herramientas/tarjetas.py` dibuja la imagen que sale al compartirlas. Las direcciones antiguas (`miembro?id=…`, `proyecto?id=…`) siguen funcionando. Para probarlas en local: `python3 herramientas/tarjetas.py && node herramientas/fichas.mjs`.

En Equipo, el grupo (profesorado, posdoctorales…) sale del campo `puesto`. Si alguien queda en el que no es, añade `"grupo"` a su línea de `MIEMBROS`: 0 coordinación, 1 profesorado, 2 posdoctorales, 3 contratados, 4 predoctorales, 5 otros.

## Qué se aligera al publicar

`herramientas/optimizar.mjs` prepara la copia que se publica, sin tocar los archivos del repositorio: las páginas que no muestran publicaciones cargan `datos-base.js` (`datos.js` sin ellas), los resúmenes se parten en trozos pequeños, las listas usan miniaturas de las fotos y el código se compacta. Si una página nueva necesita las publicaciones, no la añadas a `SIN_PUB`.

Si alguien cambia de nombre en la web, escribe el nombre nuevo en `"nombre"` y el de antes en `"antes"`: su dirección antigua llevará a la nueva. Cámbialo también en `herramientas/autores-openalex.json`.

## Índice de la carpeta `herramientas/`

Cada script explica al principio qué hace y cómo probarlo.

| Para qué | Archivos |
|---|---|
| Montar y publicar la web | `generar-paginas.mjs` (páginas desde `paginas/`), `fichas.mjs` (una página por persona y proyecto), `tarjetas.py` (imágenes para compartir y miniaturas), `sitemap.mjs`, `optimizar.mjs` (aligera la copia publicada), `validar.mjs` (comprueba `datos.js`) |
| Publicaciones | `actualizar-publicaciones.mjs`, `actualizar-citas.mjs`, `auto-publicaciones-extra.mjs`, `actualizar-sjr.mjs` (una vez al año) · datos: `autores-openalex.json`, `sjr-cuartiles.json`, `correcciones-texto.json` |
| Automatizaciones mensuales | `auto-miembros.mjs` y `confirmar-miembros.mjs`, `auto-tesis.mjs`, `auto-datos-abiertos.mjs`, `auto-proyectos.mjs`, `auto-noticias.mjs` y `publicar-noticia.mjs` (con `estado/noticias-vistas.json`), `auto-espectrograma.mjs` (con `espectrogramas.json`), `auto-enlaces.mjs`, `cv-grupo.mjs` |
| Ofertas | `oferta-desde-issue.mjs`, `auto-ofertas-uam.mjs` (con `ofertas-uam.json`), `caducar-ofertas.mjs` |
| Formularios | `formulario.mjs`, `foto.py` |
| A mano | `espectrograma.py` (prepara un espectrograma nuevo desde una grabación) |
| Común a todos | `lib/comun.mjs` (leer y escribir `datos.js`, normalizar nombres, avisos) |

## Dependencias

- D3 (`lib/d3-teg.min.js`, solo los módulos selection, force, drag y geo), contornos de países simplificados (`lib/mapa.json`, de `world-atlas@2.0.2`) y tipografías (Archivo e IBM Plex Mono): están en `lib/`, la web no pide nada a servidores de fuera.
- [OpenAlex](https://openalex.org) (API abierta y gratuita) para publicaciones nuevas, citas, índice h e instituciones coautoras.

