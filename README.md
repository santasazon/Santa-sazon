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
│  │  └─ index.html           panel del restaurante
│  ├─ data/menu.json          todos los datos: platos, precios, sedes, avisos, hoteles…
│  └─ assets/
│     ├─ css/                 menu.css · avisos.css (compartido) · panel.css
│     ├─ js/                  comun.js (compartido) · menu.js · panel.js
│     └─ img/                 marca/ · platos/ (+ mini/) · hoteles/
├─ api/worker.js             servidor del panel (/api): entrar, personas, guardar en GitHub
├─ db/esquema.sql             estructura de la base de datos D1 (el servidor la crea sola)
├─ docs/                      manual del panel, pendientes (privado, no se publica)
├─ scripts/                   herramientas de mantenimiento
├─ wrangler.jsonc            configuración de Cloudflare (publica solo public/)
└─ README.md
```

Siguiente: estadísticas propias en `api/` y `db/`.

## Cómo funciona

- **Sin instalación ni compilación:** HTML, CSS y JavaScript puros.
- **El panel guarda a través del servidor** (`/api/gh`), que escribe en GitHub
  `public/data/menu.json` y las fotos en `public/assets/img/` (no deja escribir nada más).
  Cada guardado es un commit con el nombre de quien lo hizo y dispara la publicación.
- **Cloudflare guarda:** `GITHUB_TOKEN` (clave de GitHub, Contents: Read and write) y
  `CODIGO_INICIAL` (solo para crear a la primera persona) como secretos del Worker,
  y la base de datos D1 `santa-sazon` (personas, sesiones, intentos fallidos).
- **Publicación:** Cloudflare (Worker `santa-sazon`, cuenta del restaurante) está conectado
  al repositorio: cada commit en `main` se publica solo en https://santasazon.com.co en
  menos de un minuto. `wrangler.jsonc` indica que se publica únicamente `public/`.
  GitHub Pages y la dirección `workers.dev` están apagados.
- **Caché:** al cambiar un CSS o JS hay que subir el número `?v=N` donde se carga
  (`public/index.html` y `public/admin/index.html`).

## Probar en el computador

```bash
npm install
npx wrangler dev --port 8787
```

Abrir http://localhost:8787/ (menú) y http://localhost:8787/admin/ (panel). Usa una
base de datos local; el código inicial de prueba va en `.dev.vars` (no se sube):
`CODIGO_INICIAL=...`. Sin `GITHUB_TOKEN` el panel lee de GitHub pero no puede publicar.
"Probar sin conectar" funciona también con `python -m http.server 8765 --directory public`.

## Seguridad

- Nunca se suben claves, tokens ni contraseñas (ver `.gitignore`).
- La clave de GitHub vive solo en Cloudflare; nunca llega al navegador.
- La contraseña no sale del navegador: se convierte con PBKDF2-SHA256 (600.000 vueltas) y el
  servidor guarda solo el SHA-256 de ese resultado. 5 fallos → 15 min de bloqueo por usuario;
  20 fallos por conexión → 1 hora.
- Sesión en cookie `HttpOnly; Secure; SameSite=Strict` (12 horas, o 30 días con "No cerrar
  sesión"). Quitar a una persona le cierra todas sus sesiones al instante.
- Todo lo que está fuera de `public/` no se publica.
