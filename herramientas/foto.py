"""Descarga y prepara las fotos de los formularios (lo ejecuta .github/workflows/formularios.yml).
Lee /tmp/teg-form/fotos.json: [{"url", "dest", "modo"}]. Modos: persona (280×280, recortada al centro),
noticia (1200 px de ancho como mucho) y galeria (1800 px como mucho). Quita los datos de la cámara (GPS incluido)."""
import io, json, os, pathlib, re, sys, urllib.request
from PIL import Image, ImageOps
RAIZ = pathlib.Path(__file__).resolve().parent.parent
fotos = json.load(open('/tmp/teg-form/fotos.json'))
for f in fotos:
    u = f['url']
    if not re.fullmatch(r'img/(personas|noticias|galeria)/[a-z0-9-]+\.(jpg|webp)', f['dest']): sys.exit('Destino de foto no permitido: ' + f['dest'])
    if not u.startswith(('https://github.com/user-attachments/', 'https://private-user-images.githubusercontent.com/', 'https://user-images.githubusercontent.com/')): sys.exit('Enlace de foto no permitido: ' + u)
    req = urllib.request.Request(u, headers={'User-Agent': 'TEG-UAM', **({'Authorization': 'Bearer ' + os.environ['GH_TOKEN']} if os.environ.get('GH_TOKEN') and u.startswith('https://github.com/') else {})})
    datos = urllib.request.urlopen(req, timeout=60).read(30_000_001)
    if len(datos) > 30_000_000: sys.exit('La foto pesa más de 30 MB.')
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(datos))).convert('RGB')
    dest = RAIZ / f['dest']; dest.parent.mkdir(parents=True, exist_ok=True)
    if f['modo'] == 'persona':
        lado = min(im.size); x = (im.width - lado) // 2; y = max(0, min(im.height - lado, (im.height - lado) // 3))  # algo más arriba del centro: la cara
        im.crop((x, y, x + lado, y + lado)).resize((280, 280), Image.LANCZOS).save(dest, quality=88, optimize=True)
    else:
        im.thumbnail((1200 if f['modo'] == 'noticia' else 1800,) * 2, Image.LANCZOS)
        im.save(dest, quality=82, method=6)
    print('✓', f['dest'], im.size)
