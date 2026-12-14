# Santa Sazón · Menú web y panel

Menú digital de **Santa Sazón Restaurante y Eventos** (sedes Abejorral e Itagüí · Mall Suramérica)
con pedidos por WhatsApp, promociones, avisos, hoteles aliados y un panel para que el restaurante
edite todo sin programar.

- Página: https://juand123-marker.github.io/Santa-sazon/
- Panel: https://juand123-marker.github.io/Santa-sazon/admin/

## Estructura

```
santa-sazon/
├─ public/                    ← LO ÚNICO QUE SE PUBLICA EN INTERNET
│  ├─ index.html              página del menú
│  ├─ admin/
│  │  ├─ index.html           panel del restaurante
│  │  └─ accesos.json         accesos del panel (cifrados; sale de aquí en la fase 4)
│  ├─ data/menu.json          todos los datos: platos, precios, sedes, avisos, hoteles…
│  └─ assets/
│     ├─ css/                 menu.css · avisos.css (compartido) · panel.css
│     ├─ js/                  comun.js (compartido) · menu.js · panel.js
│     └─ img/                 marca/ · platos/ (+ mini/) · hoteles/
├─ docs/                      manual del panel, pendientes (privado, no se publica)
├─ scripts/                   herramientas de mantenimiento
├─ .github/workflows/         publicación automática de public/
└─ README.md
```

Carpetas previstas para la migración a Cloudflare: `api/` (servidor: inicio de sesión,
guardado, estadísticas) y `db/` (estructura de la base de datos).

## Cómo funciona

- **Sin instalación ni compilación:** HTML, CSS y JavaScript puros.
- **El panel guarda en el repositorio** (API de GitHub) `public/data/menu.json` y las fotos
  en `public/assets/img/`. Cada guardado es un commit y dispara la publicación.
- **Publicación:** `.github/workflows/publicar.yml` revisa que `menu.json` sea válido y
  publica solo `public/` en GitHub Pages (Settings → Pages → Source: *GitHub Actions*).
  **Importante:** ese ajuste de Pages se cambia ANTES de unir esta estructura a `main`;
  si no, Pages sigue publicando la raíz (que ya no tiene index.html) y la página queda en 404.
- **Caché:** al cambiar un CSS o JS hay que subir el número `?v=N` donde se carga
  (`public/index.html` y `public/admin/index.html`).

## Probar en el computador

```bash
cd public
python -m http.server 8765
```

Abrir http://localhost:8765/ (menú) y http://localhost:8765/admin/ (panel, con
"Probar sin conectar" para no tocar la página real).

## Seguridad

- Nunca se suben claves, tokens ni contraseñas (ver `.gitignore`).
- El token de GitHub del panel va cifrado con la contraseña de cada persona (AES-GCM + PBKDF2)
  y solo se descifra en el navegador de quien entra.
- Todo lo que está fuera de `public/` no se publica.
