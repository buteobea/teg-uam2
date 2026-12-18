# Cómo editar la web del TEG-UAM

Esta guía es para cualquier miembro del grupo. No hace falta saber programar ni instalar nada: todo se hace desde el navegador, en GitHub.

> **Resumen en una línea:** abre `datos.js` → pulsa el lápiz ✏️ → copia un bloque parecido al que quieres añadir y cambia los textos → *Commit changes*. En 1-2 minutos está publicado.

---

## Índice

0. [La forma fácil: formularios](#0-la-forma-fácil-formularios)
1. [Antes de empezar (solo la primera vez)](#1-antes-de-empezar-solo-la-primera-vez)
2. [Cómo se edita, paso a paso](#2-cómo-se-edita-paso-a-paso)
3. [Las 5 reglas para no romper nada](#3-las-5-reglas-para-no-romper-nada)
4. [Recetas: qué cambiar para cada cosa](#4-recetas-qué-cambiar-para-cada-cosa)
5. [Subir una foto](#5-subir-una-foto)
6. [Textos en inglés](#6-textos-en-inglés)
   · [Cambiar los textos fijos de una página](#cambiar-los-textos-fijos-de-una-página)
7. [Lo que se actualiza solo](#7-lo-que-se-actualiza-solo)
8. [Si algo sale mal](#8-si-algo-sale-mal)
9. [Preguntas frecuentes](#9-preguntas-frecuentes)

---

## 0. La forma fácil: formularios

Para lo más habitual no hace falta tocar `datos.js`: rellena un formulario. Solo necesitas una cuenta de GitHub (no hace falta ser colaborador/a).

| Para… | Formulario |
|---|---|
| Cambiar tu foto, puesto, biografía, líneas, ORCID, despacho… | [👤 Actualizar mi ficha](https://github.com/teg-uam/teg-uam/issues/new?template=ficha.yml) |
| Añadir un proyecto o el equipo que participa | [🔬 Añadir o actualizar un proyecto](https://github.com/teg-uam/teg-uam/issues/new?template=proyecto.yml) |
| Añadir un libro, capítulo o divulgación | [📄 Añadir una publicación](https://github.com/teg-uam/teg-uam/issues/new?template=publicacion.yml) |
| Proponer una noticia | [📰 Proponer una noticia](https://github.com/teg-uam/teg-uam/issues/new?template=noticia.yml) |
| Enviar fotos a la galería | [📷 Enviar fotos a la galería](https://github.com/teg-uam/teg-uam/issues/new?template=foto.yml) |
| Publicar una oferta (TFG, TFM, tesis, contrato) | [📢 Nueva oferta](https://github.com/teg-uam/teg-uam/issues/new?template=oferta.yml) |
| Avisar de un error | [🐞 Avisar de un error](https://github.com/teg-uam/teg-uam/issues/new?template=error.yml) |

Al enviarlo, en un minuto aparece un comentario con lo que cambiará en la web (o con lo que falta corregir). **Se publica cuando alguien de la comisión marca la casilla «Publicar en la web»** del formulario; entonces se aplica, se comprueba y el formulario se cierra solo. Las fotos se reducen y se les quitan los datos de la cámara (también el GPS). Las ofertas de miembros colaboradores se publican sin esperar, como hasta ahora.

### CV del grupo (para convocatorias)

Cada día 1 de mes se genera un **CV de todo el grupo en Word**: cifras, líneas, miembros, proyectos con financiador e importe, tesis, premios, publicaciones y datos publicados. **No está en la web**; solo puede descargarlo quien tiene acceso al repositorio:

1. Abre la pestaña **Actions** → **CV del grupo** y entra en la ejecución más reciente.
2. Abajo, en **Artifacts**, pulsa **CV-TEG-UAM**. Se descarga un .zip; dentro hay otro .zip con el Word, **protegido con la contraseña del grupo** (pídesela a la comisión). En Windows se abre con 7-Zip; en Mac, con Keka o The Unarchiver.

Para uno al momento o con otros años (por defecto, 10 años de proyectos y tesis y 5 de publicaciones): **Run workflow**, cambia los años y pulsa el botón verde. Tarda un minuto. Revisa las cifras antes de enviarlo: salen de lo que hay en la web.

La contraseña es el secreto `CV_CLAVE` del repositorio (Settings → Secrets and variables → Actions). Como el repositorio es público, sin ella cualquiera con cuenta de GitHub podría descargar el CV; si falta, no se genera.

## 1. Antes de empezar (solo la primera vez)

1. Crea una cuenta gratuita en [github.com](https://github.com/signup) (sirve el correo de la UAM).
2. Pide a quien administra la web que te añada como colaborador/a del repositorio. Te llegará un correo de invitación: acéptalo.
3. Guarda en favoritos el archivo de datos: **https://github.com/teg-uam/teg-uam/blob/main/datos.js**

## 2. Cómo se edita, paso a paso

1. Abre `datos.js` (el enlace de arriba).
2. Pulsa el icono del **lápiz ✏️** (*Edit this file*), arriba a la derecha.
3. Busca la sección que quieres tocar con **Ctrl + F** (Cmd + F en Mac). Cada sección empieza con un comentario en mayúsculas que explica sus campos, por ejemplo `/* NOVEDADES ... */`.
4. Haz el cambio (ver las [recetas](#4-recetas-qué-cambiar-para-cada-cosa)).
5. Pulsa el botón verde **Commit changes…**. En el cuadro que aparece, escribe en *Commit message* una frase corta sobre lo que has hecho (p. ej. «Añade noticia premio SEO») y vuelve a pulsar **Commit changes**.
6. Espera 1-2 minutos y recarga la web (si no ves el cambio, pulsa Ctrl + Shift + R para saltarte la caché).

## 3. Las 5 reglas para no romper nada

Cada elemento de una lista es un bloque entre llaves `{ ... }`. Al copiar uno:

1. **Cada bloque termina en coma**: `},`
2. **Los textos van entre comillas dobles**: `"así"`. Si un texto lleva comillas dentro, usa las tipográficas «así» o escribe `\"`.
3. **Entre campos, coma**: `"t": "Título", "a": 2026`
4. **Los números y `true`/`false` van sin comillas**: `"a": 2026`, `"oa": true`
5. **No borres la línea `window.ALGO = [` ni el `];` final** de cada lista.

Ejemplo correcto (fíjate en las comas y comillas):

```js
  { "fecha": "2026", "tipo": "Premio", "t": "Título de la noticia", "txt": "Texto breve." },
```

## 4. Recetas: qué cambiar para cada cosa

En todas: **copia un bloque existente de la misma lista y pégalo justo debajo**, y luego cambia sus datos. Los campos que no necesites puedes borrarlos (salvo los marcados como obligatorios).

### Añadir una noticia → `NOVEDADES`

Las noticias van **de más reciente a más antigua**: pega la nueva **la primera** de la lista. Las tres primeras salen en la portada.

```js
  { "fecha": "dic. 2026", "tipo": "Proyecto", "t": "Título corto", "txt": "Una o dos frases.",
    "t_en": "Short title", "txt_en": "One or two sentences." },
```

`tipo` es una etiqueta libre: Premio, Proyecto, Ciencia abierta, Divulgación, Prensa…

### Añadir una persona → `MIEMBROS`

```js
  { "nombre": "Nombre Apellido Apellido", "corto": "Nombre Apellido", "email": "nombre.apellido", "lineas": "vertebrados agraria",
    "puesto": "Investigadora predoctoral", "firma": "Apellido, N|N. Apellido",
    "orcid": "0000-0000-0000-0000", "foto": "img/personas/nombre-apellido.jpg",
    "bio": "Dos o tres frases.", "bio_en": "Two or three sentences." },
```

- **Obligatorios:** `nombre`, `lineas`.
- `corto`: cómo apareces en las listas rápidas (líneas, ruta de navegación…), p. ej. `Juan E. Malo` o `Julia Gómez-Catasús`. Si no lo pones, se usan las dos primeras palabras del nombre, que falla con los nombres compuestos.
- `email`: solo lo que va antes de `@uam.es`.
- `lineas`: una o varias de estas, separadas por un espacio: `vertebrados`, `agraria`, `pastizales`, `evaluacion`, `biogeografia`.
- `firma`: cómo aparece tu apellido en las autorías de los artículos. Con esto, tus publicaciones, proyectos y tesis salen solos en tu ficha. Si firmas de varias formas, sepáralas con `|`.
- `orcid`: muy recomendable, porque con él tus publicaciones nuevas se añaden solas (ver [apartado 7](#7-lo-que-se-actualiza-solo)).
- Otros campos opcionales: `despacho`, `tel`, `uam` (enlace a tu ficha en la web de la UAM), `rg` (ResearchGate), `scholar` (Google Scholar), `web` (página personal), `coord: true` (coordinación).

### Cambiar tu ficha (bio, foto, despacho…) → `MIEMBROS`

Busca tu nombre con Ctrl + F y cambia el campo. Para añadir un campo que no tienes, añádelo dentro de tus llaves con su coma: `, "tel": "914 978 000"`.

### Alguien deja el grupo → `MIEMBROS`

**No lo borres.** Añade `"antiguo": true` en su bloque. Pasará a la sección «Antiguos miembros» y sus publicaciones seguirán enlazadas.

```js
  { "nombre": "Nombre Apellido", "antiguo": true, ... },
```

### Añadir un proyecto → `PROYECTOS`

```js
  { "t": "Título del proyecto", "ref": "PID2026-000000OB-I00", "fin_": "MICIU · Plan Estatal",
    "ini": 2026, "fin": 2029, "ip": "Nombre Apellido", "linea": "agraria", "tipo": "nacional",
    "eur": "150.000 €", "web": "https://web-oficial-del-proyecto.org",
    "resumen": "Qué estudia el proyecto en 2-4 frases.", "resumen_en": "What the project studies." },
```

- **Obligatorios:** `t`, `ini`, `fin`, `tipo`.
- `tipo`: `life`, `nacional`, `internacional` o `contrato` (decide el color en el diagrama).
- `fin_`: el financiador. `ini`/`fin`: años de inicio y fin (sin comillas).
- Cuando pasa el año de `fin`, el proyecto se pliega solo en «Ver los proyectos finalizados».
- Cada proyecto tiene su propia página, que se crea sola. `resumen` y `web` aparecen en ella.
- `equipo` (opcional): quién más participa, además del IP, con el nombre exacto de `MIEMBROS`, por ejemplo `"equipo": ["Julia Zurdo Jordá", "Israel Hervás Bengochea"]`. Salen con su foto en la página del proyecto, y el proyecto aparece en sus fichas. Los nombres que no están en `MIEMBROS` salen como texto en «También participan».

### Añadir una publicación a mano → `PUBLICACIONES`

Normalmente **no hace falta**: se añaden solas cada dos semanas. Úsalo para libros, capítulos, divulgación o algo que no aparezca.

```js
  { "a": 2026, "au": "Apellido, N.; Otro, A.", "t": "Título", "r": "Revista o editorial",
    "v": "12(3): 45-67", "doi": "10.xxxx/xxxxx", "q": "Q1", "oa": true, "tipo": "art" },
```

`tipo`: `art` (artículo), `cap` (libro o capítulo), `div` (divulgación), `nota` (editorial, carta o nota), `prensa`. Para el DOI, pon solo el código, sin `https://doi.org/`.

### Añadir una tesis → `TESIS`

```js
  { "estado": "curso", "autor": "Nombre Apellido", "t": "Título de la tesis",
    "dir": "J. Traba y A. Barrero", "fecha": "2029", "prog": "Doctorado en Ecología (UAM)" },
```

`estado`: `curso` (en marcha) o `leida`. Cuando se defienda, cambia a `leida` y pon la fecha exacta (`"28/05/2029"`).

### Añadir un premio → `PREMIOS`

```js
  { "a": 2026, "quien": "Nombre Apellido", "t": "Nombre del premio", "t_en": "Award name" },
```

### Añadir un congreso, jornada o curso → `ACTIVIDADES`

```js
  { "fecha": "mayo 2026", "t": "Nombre de la actividad", "lugar": "UAM, Madrid",
    "quien": "Organiza", "t_en": "Activity name" },
```

### Publicar una oferta de TFG, TFM, tesis o contrato → `OFERTAS`

**Lo más fácil: el formulario.** No hace falta tocar `datos.js`.

1. En el repositorio, abre la pestaña **Issues → New issue → «📢 Nueva oferta»** (o entra directamente en [este enlace](https://github.com/teg-uam/teg-uam/issues/new?template=oferta.yml); también está en la web, al final de «Ofertas abiertas»).
2. Rellena los campos: tipo, título, descripción, una o dos líneas de investigación, quién dirige, correo, fecha límite (AAAA-MM-DD), inicio, duración, si es remunerada y un enlace a la convocatoria. Los campos en inglés son opcionales.
3. Pulsa **Submit new issue**. En un par de minutos la oferta aparece en la web (página «Ofertas», aviso en la portada y en la ficha de quien la dirige) y GitHub te deja un comentario confirmándolo. Si falta algo o la fecha está mal escrita, el comentario te dice qué corregir.

- **Corregirla:** en la issue, menú **···** → **Edit**, cambia lo que sea y guarda. La web se actualiza sola.
- **Retirarla** (plaza cubierta): pulsa **Close issue**. Si pusiste fecha límite, también se oculta sola al día siguiente.
- Solo publica automáticamente quien tiene acceso al repositorio. Si otra persona usa el formulario, no se publica nada.

**Los contratos de la UAM salen solos.** Cada lunes se revisan las convocatorias de empleo de la UAM y se publican las plazas de gente del grupo, con su plazo. Se puede corregir el título o el texto en `datos.js`: el cambio se respeta. Para que una plaza no salga, añade su código a `excluir` en `herramientas/ofertas-uam.json`.

**A mano**, si lo prefieres, en `datos.js`:

```js
window.OFERTAS = [
  { "tipo": "TFM", "t": "Uso del espacio de la ganga ortega", "txt": "Trabajo de campo en primavera y análisis en R.",
    "lineas": "vertebrados agraria", "dirige": "Juan Traba, Adrián Barrero", "contacto": "juan.traba@uam.es",
    "plazo": "2027-03-31", "inicio": "septiembre 2027", "duracion": "1 curso", "remunerada": "No" },
];
```

### Añadir un lugar al mapa → `LUGARES`

```js
  { "n": "Nombre del sitio", "pais": "España", "lat": 41.23, "lon": -2.45, "tipo": "campo",
    "linea": "vertebrados", "txt": "Qué hacemos allí.", "n_en": "Site name", "txt_en": "What we do there." },
```

- `tipo`: `campo` (trabajo de campo), `colab` (colaboración) o `sede`.
- Coordenadas: en Google Maps, clic derecho sobre el sitio → copia los dos números (el primero es `lat`, el segundo `lon`).
- `pais` en español y con el nombre habitual (España, Brasil, Chile…).

### Añadir un financiador → `FINANCIADORES`

```js
  { "n": "Nombre de la entidad", "n_en": "Name in English", "tipo": "publico", "url": "https://web-de-la-entidad.org",
    "logo": "img/logos/entidad.png", "buscar": "Nombre corto|Sigla" },
```

- `tipo`: `publico`, `internacional` o `empresa` (las empresas aparecen marcadas como «Transferencia» y al final).
- `buscar`: palabras que aparecen en el campo `fin_` de sus proyectos, separadas por `|`. Sirve para que la web cuente sola cuántos proyectos ha financiado.
- `logo` es opcional: sin logo se muestra el nombre. Sube los logos a `img/logos/` (PNG o SVG con fondo transparente).

### Añadir un colaborador → `COLABORADORES`

```js
  { "n": "Nombre de la institución", "pais": "Portugal", "url": "https://..." },
```

Son las instituciones con las que el grupo colabora de forma estable. Las coautorías con otras instituciones salen solas en la página **Red**.

### Añadir fotos a la galería → `GALERIA`

1. Sube las fotos a la carpeta `img/galeria/` (ver [Subir una foto](#5-subir-una-foto)). Pueden ser grandes: la web las reduce sola al publicar.
2. Añade un bloque por foto:

```js
window.GALERIA = [
  { "img": "img/galeria/anillamiento-2026.jpg", "pie": "Anillamiento de alondras en Layna", "pie_en": "Ringing larks in Layna",
    "autor": "Nombre Apellido", "fecha": "abril 2026", "lugar": "Soria", "linea": "vertebrados" },
];
```

- `autor` es obligatorio: hay que indicar siempre quién hizo la foto. Sube solo fotos propias o con permiso, y evita que se reconozca a personas que no hayan dado su consentimiento.
- La página **Galería** aparece sola en el menú en cuanto hay al menos una foto.

### Activar las estadísticas de visitas → `CONFIG`

Escribe el código de la cuenta de GoatCounter entre las comillas: `goatcounter: "teguam"`.

## 5. Subir una foto

1. Prepara la foto: **cuadrada**, de unos **600 × 600 px**, en **JPG**. Ponle un nombre sin tildes, eñes ni espacios: `nombre-apellido.jpg`.
2. En GitHub, entra en la carpeta `img/personas/`.
3. Pulsa **Add file → Upload files**, arrastra la foto y pulsa **Commit changes**.
4. En tu bloque de `MIEMBROS`, pon `"foto": "img/personas/nombre-apellido.jpg"`.

Si no hay foto, la web muestra tus iniciales.

## 6. Textos en inglés

La web tiene versión en inglés (botón **EN** del menú). Casi todos los campos de texto tienen su gemelo terminado en `_en`: `bio_en`, `resumen_en`, `t_en`, `txt_en`, `tema_en`, `n_en`…

- Si rellenas el `_en`, se usa en la versión inglesa.
- Si lo dejas sin poner, la versión inglesa muestra el texto en español. No se rompe nada.

Los títulos de publicaciones y tesis no se traducen.

### Cambiar los textos fijos de una página

Los textos que no son datos (la presentación de la portada, «Formación», «Contacto», los títulos de cada sección…) están en la carpeta **`paginas/`**: `paginas/es/` en español y `paginas/en/` en inglés, un archivo por página (`index.html` es la portada, `contacto.html` incluye Formación y «Únete al grupo», etc.).

1. Abre el archivo, pulsa el lápiz y cambia **solo el texto** entre las etiquetas: en `<p>Texto</p>`, cambia «Texto» y deja `<p>` y `</p>` como están.
2. Las líneas de arriba entre `---` son el título de la pestaña y la descripción para Google: también se pueden cambiar.
3. Guarda (**Commit changes**). En 2 minutos la página está actualizada. Si algo queda mal, la comprobación automática lo avisa y no publica.
4. Cambia también la versión inglesa (`paginas/en/…`) si el cambio afecta a las dos.

⚠️ No edites los `.html` que hay fuera de `paginas/` (en la raíz y en `en/`): se generan solos y tus cambios se perderían.

## 7. Lo que se actualiza solo

- **Publicaciones:** los días 1 y 15 de cada mes, la web busca en [OpenAlex](https://openalex.org) los artículos nuevos de cada miembro y los añade (archivo `datos-auto.js`; no lo edites a mano). Funciona mucho mejor si cada persona tiene su `orcid` en `MIEMBROS`. Para lanzarlo en el momento: pestaña **Actions → Actualizar publicaciones → Run workflow**.
- **Citas, índice h y red de colaboraciones:** se actualizan a la vez que las publicaciones, también desde OpenAlex (archivo `datos-citas.js`; no lo edites a mano).
- **Gráficas, cifras de la portada, fichas personales y páginas de proyecto:** se calculan solas a partir de `datos.js`.
- **Acceso abierto, cuartil y resumen de cada publicación:** dos veces al mes (botón «Resumen» en cada artículo).
- **Despacho, teléfono, correo y foto de cada miembro:** una vez al mes, desde el directorio de la UAM. Si alguien nuevo aparece en el departamento o alguien desaparece de él, se abre un aviso **«Revisión de miembros»** en la pestaña **Issues**. **Marca la casilla** de cada alta o baja que sea correcta y se aplica sola en un par de minutos (el alta, con su puesto, despacho, teléfono, correo y foto de la UAM; la baja, pasando a «Antiguos miembros»). Lo que no marques no se toca. No se da de alta ni de baja a nadie sin que una persona lo marque.
- **Tesis leídas:** una vez al mes, desde el repositorio de la UAM; la tesis pasa a «leída» con su fecha y el enlace al texto completo.
- **Datos y código publicados** (Zenodo, GBIF, Dryad…): una vez al mes, por el ORCID de cada miembro.
- **Proyectos:** una vez al mes se abre un aviso **«Proyectos sugeridos»** con las ayudas que aparecen en los artículos y no están en la web. Para añadirlos, sigue la receta de `PROYECTOS`.
- **Noticias:** una vez al mes, cada noticia que menciona al grupo o a sus miembros se abre como aviso **«Noticia: …»**. Para publicarla, ábrela y **marca la casilla «Publicar en la web»** (antes puedes corregir el texto con ··· → Edit); también vale ponerle la etiqueta **`publicar`** o copiarla a mano en `NOVEDADES`. Si no interesa, ciérrala.
- **Enlaces rotos:** el día 5 de cada mes se revisan los enlaces a otras webs y, si alguno falla, se abre o actualiza el aviso **«Enlaces rotos en la web»** con dónde está cada uno. No cambia nada solo.
- **Ofertas caducadas:** cada noche se retiran las ofertas cuyo plazo ha terminado y se cierra su formulario.
- **Espectrograma de la portada:** cambia cada mes a otra grabación real de Xeno-canto (licencia CC BY-NC-SA 4.0, sin sonido). Para añadir grabaciones, ver el `README.md`.

## 8. Si algo sale mal

**La web comprueba sola cada cambio.** Al guardar `datos.js`, GitHub revisa el archivo en un minuto:

- ✅ **Tic verde:** todo bien, la web se actualiza.
- ❌ **Cruz roja:** hay un error y **la web no se actualiza** (sigue publicada la última versión buena, así que nadie ve la web rota). Para ver qué pasa, pulsa la ✗ (junto al nombre del último cambio, en la página principal del repositorio) → **Details**. Verás un mensaje en español con la línea exacta, por ejemplo:
  > datos.js línea 76: Proyecto «LIFE Iber-Ricotí…»: "ini" y "fin" deben ser años sin comillas.
- Los **avisos** (triángulo amarillo, p. ej. «falta la traducción al inglés») no impiden publicar.

**Para arreglar un error:** abre `datos.js`, pulsa el lápiz, ve a la línea indicada (o a la anterior) y revísala con [las 5 reglas](#3-las-5-reglas-para-no-romper-nada).
- **Deshacerlo:** en `datos.js`, pulsa **History** (arriba a la derecha), abre la versión anterior a tu cambio, pulsa **…** → **View file**, copia el contenido y pégalo en el editor. Nada se pierde: GitHub guarda todas las versiones y quién hizo cada cambio.

**No veo mi cambio:** espera 2 minutos y recarga con Ctrl + Shift + R. En la pestaña **Actions** se ve si la publicación ha terminado (tic verde).

**Una publicación automática está mal asignada:** muévela de `datos-auto.js` a `PUBLICACIONES` corregida, o avisa a quien administra la web para corregir `herramientas/autores-openalex.json`.

## 9. Preguntas frecuentes

**¿Puedo estropear la web de forma permanente?** No. Cualquier cambio se puede deshacer desde *History*.

**¿Tengo que tocar los archivos `.html`, `app.js` o `styles.css`?** No. Solo `datos.js` (y fotos en `img/`). Los demás archivos son el diseño.

**¿Tengo que escribir mis publicaciones?** No, salvo libros, capítulos o divulgación que no aparezcan en OpenAlex.

**¿Dónde cambio los textos fijos (portada, contacto…)?** Están en los `.html`, que se generan con una herramienta. Pide el cambio a quien administra la web.

**¿Quién administra la web?** Beatriz Cortés Caballero (Investigadora predoctoral, línea de vertebrados).
