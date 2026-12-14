"""Revisa el menú antes de publicar: que menu.json sea válido y qué fotos faltan.

Uso (desde la carpeta del proyecto):  python scripts/revisar-menu.py
"""
import json
import pathlib
import sys

sys.stdout.reconfigure(encoding="utf-8")  # tildes y emojis bien en la consola de Windows

RAIZ = pathlib.Path(__file__).resolve().parent.parent / "public"
IMG = RAIZ / "assets" / "img"

try:
    datos = json.loads((RAIZ / "data" / "menu.json").read_text(encoding="utf-8"))
except (OSError, ValueError) as e:
    sys.exit(f"ERROR: public/data/menu.json no se puede leer: {e}")

faltan, sin_mini, precios = [], [], []
for seccion in datos.get("menu", []):
    for grupo in seccion.get("grupos", []):
        for plato in grupo.get("platos", []):
            nombre, foto = plato.get("nombre", "?"), plato.get("foto")
            if not foto or not (IMG / "platos" / foto).exists():
                faltan.append(nombre)
            elif not (IMG / "platos" / "mini" / foto).exists():
                sin_mini.append(nombre)
            if not plato.get("precio") and not plato.get("opciones"):
                precios.append(nombre)

fotos_hoteles = [f for h in datos.get("hoteles", []) for f in (h.get("fotos") or [])
                 if not f.startswith("http") and not (IMG / "hoteles" / f).exists()]

print(f"menu.json OK · {sum(1 for s in datos.get('menu', []) for g in s.get('grupos', []) for _ in g.get('platos', []))} platos")
for titulo, lista in [("Platos sin foto", faltan), ("Fotos sin copia pequeña (mini)", sin_mini),
                      ("Platos sin precio", precios), ("Fotos de hoteles que no existen", fotos_hoteles)]:
    print(f"\n{titulo}: {len(lista)}")
    for x in lista:
        print(f"  - {x}")
