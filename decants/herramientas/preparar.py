"""
Essence & Co · decants
Pone el dominio en la página y genera el QR final.

Uso (desde la carpeta decants):
    python herramientas/preparar.py

Antes:
    1. Escribe tu URL definitiva en herramientas/config.json  ("url": "https://tudominio.com/decants/")
    2. Instala la librería del QR una sola vez:  python -m pip install segno pillow

Qué hace:
    - Cambia el dominio en las 3 etiquetas de index.html marcadas con data-dominio
      (canonical, og:url y og:image), para que el link se vea bonito al compartirlo.
    - Crea qr/qr-decants.svg y qr/qr-decants.png (1000 x 1000 px):
      QR negro sobre cuadro crema, corrección de errores Q.

Opciones:
    --nivel M        usa corrección M en vez de Q (QR un poco menos denso)
    --url URL        usa esta URL en vez de la de config.json (solo para pruebas)
    --salida CARPETA guarda el QR en otra carpeta (solo para pruebas)
    --solo-qr        no toca index.html
"""
import argparse
import json
import re
import sys
from pathlib import Path

DECANTS = Path(__file__).resolve().parent.parent
CONFIG = DECANTS / "herramientas" / "config.json"
INDEX = DECANTS / "index.html"

NEGRO = "#000000"
CREMA = "#F4EEE2"
PX = 1000
MARGEN = 4  # módulos de margen blanco (zona de silencio) que piden los lectores


def leer_url(arg_url):
    datos = json.loads(CONFIG.read_text(encoding="utf-8"))
    url = (arg_url or datos.get("url", "")).strip()
    if "[PONER DOMINIO]" in url or not url.startswith("https://"):
        sys.exit(
            "Falta el dominio. Abre herramientas/config.json y cambia\n"
            '  "url": "https://[PONER DOMINIO]/decants/"\n'
            'por tu dirección real, por ejemplo  "url": "https://essenceyco.com/decants/"'
        )
    if not url.endswith("/"):
        url += "/"
    return url, bool(datos.get("qr_con_src"))


def aplicar_dominio(url):
    html = INDEX.read_text(encoding="utf-8")
    patron = re.compile(r'(<(?:link|meta)\b[^>]*?\s(?:href|content)=")[^"]*("[^>]*\sdata-dominio="([^"]*)")')
    nuevo, n = patron.subn(lambda m: m.group(1) + url + m.group(3) + m.group(2), html)
    if n != 3:
        sys.exit(f"No encontré las 3 etiquetas con data-dominio en index.html (encontré {n}). No cambié nada.")
    INDEX.write_text(nuevo, encoding="utf-8")
    print(f"index.html: dominio puesto en {n} etiquetas -> {url}")


def generar_qr(contenido, carpeta, nivel):
    try:
        import segno
    except ImportError:
        sys.exit("Falta la librería del QR. Instálala con:  python -m pip install segno pillow")

    qr = segno.make(contenido, error=nivel, micro=False, boost_error=False)
    carpeta.mkdir(parents=True, exist_ok=True)
    svg = carpeta / "qr-decants.svg"
    png = carpeta / "qr-decants.png"

    qr.save(str(svg), kind="svg", scale=10, border=MARGEN, dark=NEGRO, light=CREMA, xmldecl=False)

    modulos = qr.symbol_size(scale=1, border=MARGEN)[0]
    escala = PX // modulos
    tmp = carpeta / "_tmp_qr.png"
    qr.save(str(tmp), kind="png", scale=escala, border=MARGEN, dark=NEGRO, light=CREMA)
    try:
        from PIL import Image
        img = Image.open(tmp).convert("RGB")
        lienzo = Image.new("RGB", (PX, PX), CREMA)
        lienzo.paste(img, ((PX - img.width) // 2, (PX - img.height) // 2))
        lienzo.save(png, optimize=True)
        tmp.unlink()
    except ImportError:
        tmp.replace(png)
        print("(Sin Pillow el PNG queda de", modulos * escala, "px; instala pillow para 1000 px exactos.)")

    print(f"QR ({nivel.upper()}, versión {qr.version}, {qr.symbol_size(scale=1, border=0)[0]} módulos) -> {contenido}")
    print(f"  {svg}")
    print(f"  {png}")


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    ap = argparse.ArgumentParser(description="Pone el dominio y genera el QR de la página de decants.")
    ap.add_argument("--nivel", choices=["M", "Q", "m", "q"], default="Q")
    ap.add_argument("--url")
    ap.add_argument("--salida")
    ap.add_argument("--solo-qr", action="store_true")
    a = ap.parse_args()

    url, con_src = leer_url(a.url)
    if not a.solo_qr:
        aplicar_dominio(url)
    contenido = url + ("?src=qr" if con_src else "")
    generar_qr(contenido, Path(a.salida) if a.salida else DECANTS / "qr", a.nivel.lower())
    print("\nSiguiente: sube la carpeta, abre la URL en el celular y escanea el QR impreso a 2 cm con 2 o 3 teléfonos.")


if __name__ == "__main__":
    main()
