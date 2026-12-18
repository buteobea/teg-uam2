"""Crea la imagen que sale al compartir la ficha de cada persona (1200×630, foto + nombre + puesto), en img/tarjetas/, y las miniaturas de las fotos.
Se ejecuta sola al publicar. Para probarlo: pip install pillow fonttools brotli && python3 herramientas/tarjetas.py"""
import io, json, pathlib, subprocess
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont, ImageOps

RAIZ = pathlib.Path(__file__).resolve().parent.parent
SAL = RAIZ / 'img/tarjetas'; SAL.mkdir(parents=True, exist_ok=True)
t = TTFont(RAIZ / 'lib/fuentes/archivo.woff2'); t.flavor = None; b = io.BytesIO(); t.save(b); TTF = b.getvalue()
EJES = [a.axisTag for a in t['fvar'].axes]

def letra(tam, peso, ancho=100):
    f = ImageFont.truetype(io.BytesIO(TTF), tam); f.set_variation_by_axes([{'wght': peso, 'wdth': ancho}[e] for e in EJES]); return f

def lineas(d, txt, f, w):
    out, act = [], ''
    for p in txt.split():
        if act and d.textlength(act + ' ' + p, font=f) > w: out.append(act); act = p
        else: act = (act + ' ' + p).strip()
    return out + [act]

def iniciales(n):
    p = [x for x in n.split() if x[0].isupper()]; return (p[0][0] + p[1][0]) if len(p) > 1 else p[0][0]

logo = Image.open(RAIZ / 'img/logo.png').convert('RGBA'); logo = logo.resize((176, round(logo.height * 176 / logo.width)), Image.LANCZOS)
PIE = {'es': ('Grupo de Ecología y Conservación de Ecosistemas Terrestres', ''), 'en': ('Terrestrial Ecology Group', '-en')}
personas = json.loads(subprocess.check_output(['node', str(RAIZ / 'herramientas/fichas.mjs'), '--datos']))
for p in personas:
    for idi, (pie, suf) in PIE.items():
        im = Image.new('RGB', (1200, 630), '#12170E'); d = ImageDraw.Draw(im)
        d.rectangle((0, 0, 14, 630), fill='#93A832')
        D = 360; m = Image.new('L', (D * 3, D * 3), 0); ImageDraw.Draw(m).ellipse((0, 0, D * 3, D * 3), fill=255); m = m.resize((D, D), Image.LANCZOS)
        foto = RAIZ / p['foto'] if p['foto'] else None
        if foto and foto.exists(): c = ImageOps.fit(ImageOps.exif_transpose(Image.open(foto)).convert('RGB'), (D, D), Image.LANCZOS)
        else:
            c = Image.new('RGB', (D, D), '#93A832'); ImageDraw.Draw(c).text((D / 2, D / 2), iniciales(p['nombre']), font=letra(140, 750), fill='#12170E', anchor='mm')
        d.ellipse((74, 99, 86 + D, 111 + D), fill='#93A832'); im.paste(c, (80, 105), m)
        x, w = 500, 640
        for tam in (72, 64, 56, 50, 44):
            f = letra(tam, 800, 112); ls = lineas(d, p['nombre'], f, w)
            if len(ls) <= 3 and max(d.textlength(l, font=f) for l in ls) <= w: break
        f2 = letra(30, 500); l2 = lineas(d, p[idi], f2, w)[:3]
        alto = len(ls) * tam * 1.06 + 22 + len(l2) * 40; y = 285 - alto / 2
        for l in ls: d.text((x, y), l, font=f, fill='#EEF1E5'); y += tam * 1.06
        y += 22
        for l in l2: d.text((x, y), l, font=f2, fill='#E3D58A'); y += 40
        caja = Image.new('RGB', (logo.width + 20, logo.height + 12), 'white'); caja.paste(logo, (10, 6), logo); caja = caja.resize((round(caja.width * 76 / caja.height), 76), Image.LANCZOS)
        mk = Image.new('L', caja.size, 0); ImageDraw.Draw(mk).rounded_rectangle((0, 0, *caja.size), 10, fill=255); im.paste(caja, (500, 505), mk)
        xt = 500 + caja.width + 22
        for k, l in enumerate(lineas(d, pie, letra(22, 600), 1150 - xt)[:2] + ['Universidad Autónoma de Madrid']): d.text((xt, 506 + k * 27), l, font=letra(22, 600 if l != 'Universidad Autónoma de Madrid' else 400), fill='#D6DBCB')
        im.save(SAL / f"{p['id']}{suf}.jpg", quality=84, optimize=True, progressive=True)
# miniaturas de las fotos para las listas (se ven a 44 px)
(SAL / 'mini').mkdir(exist_ok=True)
for p in personas:
    f = RAIZ / p['foto'] if p['foto'] else None
    if f and f.exists(): ImageOps.fit(ImageOps.exif_transpose(Image.open(f)).convert('RGB'), (132, 132), Image.LANCZOS).save(SAL / 'mini' / f'{f.stem}.webp', quality=80, method=6)
# miniaturas de la galería (la foto grande solo se carga al abrirla)
(SAL / 'gal').mkdir(exist_ok=True)
for g in (RAIZ / 'img/galeria').glob('*.*'):
    im = ImageOps.exif_transpose(Image.open(g)).convert('RGB'); im.thumbnail((760, 760), Image.LANCZOS); im.save(SAL / 'gal' / f'{g.stem}.webp', quality=78, method=6)
print(f'✓ {len(personas) * 2} imágenes para compartir')
