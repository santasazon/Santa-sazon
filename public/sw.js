/* Menú instalado en el celular: guarda una copia para abrir rápido y funcionar con poca señal.
   - Página y menú (precios): siempre se piden nuevos; la copia solo se usa si no hay internet.
   - Estilos y código con ?v=N: no cambian, se usan de la copia.
   - Fotos: se muestra la copia y se actualiza por detrás (por si cambian la foto en el panel).
   El panel (/admin/) y el servidor (/api/) nunca pasan por aquí. */
const VERSION = "v1";
const PAGINAS = "ss-paginas-" + VERSION, FIJOS = "ss-fijos-" + VERSION, FOTOS = "ss-fotos-" + VERSION;
const MAX_FOTOS = 150;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  const sirven = [PAGINAS, FIJOS, FOTOS];
  for (const k of await caches.keys()) if (!sirven.includes(k)) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || r.headers.has("range")) return;
  const u = new URL(r.url);
  if (u.origin !== location.origin || u.pathname.startsWith("/api/") || u.pathname.startsWith("/admin")) return;
  if (r.mode === "navigate" || u.pathname.endsWith(".json")) e.respondWith(primeroRed(r, u));
  else if (u.searchParams.has("v") || u.pathname.startsWith("/assets/fonts/")) e.respondWith(primeroCopia(r));
  else if (/\.(webp|jpe?g|png|svg)$/i.test(u.pathname)) e.respondWith(copiaYActualiza(e, r));
});

/* La página y menu.json se guardan sin lo que va después de "?" (menu.json?t=… cambia cada vez) */
const llave = u => u.origin + u.pathname;

async function primeroRed(r, u) {
  const c = await caches.open(PAGINAS);
  try {
    const res = await fetch(r);
    if (res.ok) await c.put(llave(u), res.clone());
    return res;
  } catch (err) {
    const copia = await c.match(llave(u));
    if (copia) return copia;
    throw err;
  }
}

async function primeroCopia(r) {
  const c = await caches.open(FIJOS);
  const copia = await c.match(r);
  if (copia) return copia;
  const res = await fetch(r);
  if (res.ok) { await c.put(r, res.clone()); await recortar(c, 60); }
  return res;
}

async function copiaYActualiza(e, r) {
  const c = await caches.open(FOTOS);
  const copia = await c.match(r);
  const nueva = fetch(r).then(async res => {
    if (res.ok) { await c.put(r, res.clone()); await recortar(c, MAX_FOTOS); }
    return res;
  });
  if (copia) { e.waitUntil(nueva.catch(() => null)); return copia; }
  return nueva;
}

async function recortar(c, max) {
  const ks = await c.keys();
  for (let i = 0; i < ks.length - max; i++) await c.delete(ks[i]);
}
