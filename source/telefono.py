"""Imágenes de casas y de fachadas al tamaño que usa el celular: dist/casas/telefono y dist/edificios/telefono.
    uv run --with pillow python source/telefono.py      (lo corre source/al_dia.mjs cuando cambia una original)
Abrir la original para reducirla en el celular pide de golpe toda su memoria (50 MB sólo pieles.webp) y iOS cierra la página en
esos picos. El computador sigue usando las originales. Las casas van a la mitad del lado; las fachadas, a 1024 como mucho.
"""
import shutil
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from PIL import Image
D = Path(__file__).resolve().parents[1] / 'dist'
TOPE = 1024


def reducir(im, ancho, alto):
    # Cada canal por aparte: al pesar el color por la transparencia, lo transparente queda negro y ensucia el borde de las letras.
    return Image.merge(im.mode, [c.resize((ancho, alto), Image.LANCZOS) for c in im.split()])


def hacer(f):
    s = f.parent / 'telefono' / f.name
    im = Image.open(f)
    w, h = im.size
    # method=6 tarda cincuenta veces más y pesa lo mismo.
    if f.name.startswith('pieles'):
        # Cada casilla de 512 se reduce sola: juntas, el borde de una piel se mezclaba con la vecina.
        r = Image.new('RGB', (w // 2, h // 2))
        for y in range(0, h, 512):
            for x in range(0, w, 512):
                r.paste(reducir(im.convert('RGB').crop((x, y, x + 512, y + 512)), 256, 256), (x // 2, y // 2))
        r.save(s, quality=90, method=4)
        return
    casa = f.parent.name == 'casas'
    k = .5 if casa else TOPE / max(w, h)
    if k >= 1:
        shutil.copyfile(f, s)
        return
    reducir(im.convert('RGBA'), max(1, round(w * k)), max(1, round(h * k))).save(
        s, quality=90 if casa else 82, alpha_quality=100, method=4, exact=True)


if __name__ == '__main__':
    fuentes = []
    for c in ('casas', 'edificios'):
        (D / c / 'telefono').mkdir(exist_ok=True)
        hojas = sorted((D / c).glob('*.webp'))
        for s in (D / c / 'telefono').glob('*.webp'):
            if not (D / c / s.name).exists():
                s.unlink()
        fuentes += hojas
    with ProcessPoolExecutor(6) as ex:
        list(ex.map(hacer, fuentes, chunksize=4))
    for c in ('casas', 'edificios'):
        L = list((D / c / 'telefono').glob('*.webp'))
        print(c, len(L), 'archivos', sum(f.stat().st_size for f in L) // 1024, 'KB')
