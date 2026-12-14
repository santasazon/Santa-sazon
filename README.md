# Santa Sazón · Menú web y panel

Menú digital de **Santa Sazón Restaurante y Eventos** (sedes Abejorral e Itagüí · Mall Suramérica)
con pedidos por WhatsApp, promociones, avisos, hoteles aliados y un panel para que el restaurante
edite todo sin programar.

- Página: https://santasazon.com.co/
- Panel: https://santasazon.com.co/admin/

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
├─ wrangler.jsonc            configuración de Cloudflare (publica solo public/)
└─ README.md
```

Carpetas previstas para la migración a Cloudflare: `api/` (servidor: inicio de sesión,
guardado, estadísticas) y `db/` (estructura de la base de datos).

## Cómo funciona

- **Sin instalación ni compilación:** HTML, CSS y JavaScript puros.
- **El panel guarda en el repositorio** (API de GitHub) `public/data/menu.json` y las fotos
  en `public/assets/img/`. Cada guardado es un commit y dispara la publicación.
- **Publicación:** Cloudflare (Worker `santa-sazon`, cuenta del restaurante) está conectado
  al repositorio: cada commit en `main` se publica solo en https://santasazon.com.co en
  menos de un minuto. `wrangler.jsonc` indica que se publica únicamente `public/`.
  GitHub Pages y la dirección `workers.dev` están apagados.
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
