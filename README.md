# Santa Sazón · Menú digital y panel

Menú digital de **Santa Sazón Restaurante y Eventos** (Abejorral, Antioquia), con pedidos por
WhatsApp, menú en inglés, promociones, avisos, hoteles aliados y un panel para que el restaurante
edite todo sin programar.

- Página: https://santasazon.com.co/
- Panel: https://santasazon.com.co/admin/

## Estructura

```
santa-sazon/
├─ public/                    ← lo único que se publica como página
│  ├─ index.html              menú
│  ├─ admin/                  panel del restaurante
│  ├─ abejorral/              página de la sede
│  ├─ privacidad/             aviso de privacidad (texto fijo)
│  ├─ data/menu.json          todos los datos: platos, precios, sedes, avisos, hoteles, traducciones
│  ├─ sw.js                   copia para abrir el menú sin conexión
│  └─ assets/
│     ├─ css/                 menu · avisos (compartido) · panel · sede · fuentes
│     ├─ js/                  comun (reglas compartidas) · menu · panel · sede · ingles
│     └─ img/                 marca/ · platos/ (+ mini/) · hoteles/
├─ api/worker.js              servidor (/api): entrar, personas, estadísticas, guardar en GitHub
├─ db/esquema.sql             tablas de la base D1 (el servidor las crea solo)
├─ pruebas/                   pruebas automáticas
├─ scripts/revisar-menu.py    revisa menu.json y las fotos que faltan
├─ docs/                      manual en texto y pendientes
├─ CHANGELOG.md               historial de versiones
└─ wrangler.jsonc             configuración de Cloudflare
```

> Si el repositorio es público, **todo** lo que se suba se puede leer, también `docs/`.
> No subir datos de clientes, cuentas, claves ni documentos firmados.

## Cómo funciona

- **Sin compilación:** HTML, CSS y JavaScript puros.
- **El panel guarda a través del servidor** (`/api/gh`), que escribe en GitHub
  `public/data/menu.json` y las fotos en `public/assets/img/` (no deja escribir nada más).
  Cada guardado es un commit con el nombre de quien lo hizo y dispara la publicación.
- **Cloudflare guarda** los secretos `GITHUB_TOKEN` (Contents: Read and write) y `CODIGO_INICIAL`
  (solo para crear a la primera persona), y la base D1 `santa-sazon` (personas, sesiones,
  intentos fallidos y estadísticas).
- **Publicación:** cada commit en `main` se publica solo en https://santasazon.com.co,
  normalmente en 1 o 2 minutos. No hay ambiente de prueba en internet.
- **Caché:** al cambiar un CSS o JS hay que subir el número `?v=N` en todas las páginas que lo
  cargan (`index.html`, `admin/`, `abejorral/` y `privacidad/`).

## Probar en el computador

```bash
npm install
npm run dev -- --port 8787
```

Abrir http://localhost:8787/ (menú) y http://localhost:8787/admin/ (panel). Usa una base de datos
local; el código inicial de prueba va en `.dev.vars` (no se sube): `CODIGO_INICIAL=...`.
Sin `GITHUB_TOKEN` el panel no puede publicar. "Probar sin conectar" permite editar sin guardar.

## Pruebas automáticas

```bash
npm test
```

Revisan festivos, horarios, promociones, agotados, `menu.json`, acceso al panel, sesiones,
permisos y estadísticas. Usan una base de datos temporal y no tocan nada real.

## Cambiar el código

1. `git pull --rebase origin main` (el panel también publica en `main`).
2. Hacer el cambio y correr `npm test`.
3. Subir `?v=N` si cambió un CSS o JS, y anotar el cambio en `CHANGELOG.md`.
4. Subir a `main` y comprobar la página y el panel.

## Seguridad

- Nunca se suben claves, tokens ni contraseñas (ver `.gitignore`).
- La clave de GitHub vive solo en Cloudflare; nunca llega al navegador.
- La contraseña no sale del navegador: se convierte con PBKDF2-SHA256 (600.000 vueltas) y el
  servidor guarda solo el SHA-256 de ese resultado. 5 fallos → 15 min de bloqueo por usuario;
  20 fallos por conexión → 1 hora.
- Sesión en cookie `HttpOnly; Secure; SameSite=Strict` (12 horas, o 30 días con "No cerrar
  sesión"). Quitar a una persona le cierra todas sus sesiones al instante.
