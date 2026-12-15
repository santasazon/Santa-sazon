/* =====================================================================
   SANTA SAZÓN · SERVIDOR DEL PANEL (Cloudflare Worker)
   Solo atiende /api/*; el resto de la página lo sirve Cloudflare desde public/.
   - Las contraseñas no llegan nunca al servidor: el navegador las convierte con
     PBKDF2 (600.000 vueltas) y envía solo el resultado, que aquí se guarda con SHA-256.
   - La clave de GitHub vive solo aquí (secreto GITHUB_TOKEN).
   - Datos en D1 (enlace DB): personas, sesiones, intentos fallidos y ajustes.
   ===================================================================== */

const REPO = "santasazon/Santa-sazon";
const RAMA = "main";
const ITER_MIN = 100000, ITER_MAX = 5000000, ITER_FALSO = 600000;
const HORA = 3600, DIA = 86400;
const SESION_CORTA = 12 * HORA, SESION_LARGA = 30 * DIA;
const MAX_FALLOS_USUARIO = 5, BLOQUEO_USUARIO = 15 * 60;
const MAX_FALLOS_IP = 20, BLOQUEO_IP = HORA;
const COOKIE = "sesion";

const ESQUEMA = [
  `CREATE TABLE IF NOT EXISTS personas (usuario TEXT PRIMARY KEY, nombre TEXT NOT NULL, sal TEXT NOT NULL,
     iter INTEGER NOT NULL, verificador TEXT NOT NULL, creada INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sesiones (id TEXT PRIMARY KEY, usuario TEXT NOT NULL, expira INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS intentos (clave TEXT PRIMARY KEY, fallos INTEGER NOT NULL, hasta INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS ajustes (clave TEXT PRIMARY KEY, valor TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS eventos (dia TEXT NOT NULL, evento TEXT NOT NULL, sede TEXT NOT NULL, detalle TEXT NOT NULL,
     n INTEGER NOT NULL, valor INTEGER NOT NULL, PRIMARY KEY (dia, evento, sede, detalle))`,
  `CREATE TABLE IF NOT EXISTS limites (clave TEXT PRIMARY KEY, n INTEGER NOT NULL, hasta INTEGER NOT NULL)`
];

/* Estadísticas: solo se guardan conteos por día (sin datos de quién visitó) */
const EVENTOS = new Set(["Visitó la página", "Escribió por WhatsApp", "Cotizó un evento", "Sede: cómo llegar", "Abrió Instagram",
  "Hotel: vio fotos", "Hotel: escribió por WhatsApp", "Hotel: cómo llegar", "Hotel: abrió su página", "Vio un plato", "Vio una bebida",
  "Agregó al pedido", "Envió un pedido", "Buscó", "Tocó un aviso", "Escogió sede", "Abrió reseñas", "Instaló el menú", "Abrió en inglés"]);
const MAX_EVENTOS = 25;
/* Tope por conexión y por hora, para que nadie infle los números a propósito.
   Es alto porque muchos celulares comparten la misma conexión (datos móviles, wifi del restaurante). */
const TOPE_HORA = { visitas: 60, eventos: 600 };
const diaColombia = (ms = Date.now()) => new Date(ms - 5 * HORA * 1000).toISOString().slice(0, 10);
const corto = (v, n = 60) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);

/* ---------------- Utilidades ---------------- */
const enc = new TextEncoder();
const ahora = () => Math.floor(Date.now() / 1000);
const aB64 = u8 => btoa(String.fromCharCode(...u8));
const deB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const aHex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
const sha256 = async bytes => aHex(await crypto.subtle.digest("SHA-256", bytes));
const azar = n => crypto.getRandomValues(new Uint8Array(n));
function iguales(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
function bytesB64(s, largo) {
  try { const u = deB64(String(s)); return u.length === largo ? u : null; } catch { return null; }
}

class Fallo extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const json = (obj, status = 200, headers = {}) => new Response(JSON.stringify(obj), {
  status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers }
});

const usuarioValido = u => typeof u === "string" && /^[a-z0-9._-]{3,20}$/.test(u);
function datosClave(b) {
  const sal = bytesB64(b?.sal, 16), prueba = bytesB64(b?.prueba, 32), iter = Number(b?.iter);
  if (!sal || !prueba || !Number.isInteger(iter) || iter < ITER_MIN || iter > ITER_MAX) throw new Fallo(400, "Datos de contraseña no válidos.");
  return { sal: b.sal, iter, prueba };
}
function nombreValido(n) {
  const s = String(n ?? "").trim();
  if (!s || s.length > 40) throw new Fallo(400, "Escribe un nombre de máximo 40 letras.");
  return s;
}

/* ---------------- Base de datos ---------------- */
let preparada = false;
async function preparar(db) {
  if (preparada) return;
  await db.batch(ESQUEMA.map(s => db.prepare(s)));
  preparada = true;
}
async function pimienta(db) {
  const f = await db.prepare("SELECT valor FROM ajustes WHERE clave = 'pimienta'").first();
  if (f) return deB64(f.valor);
  const nueva = aB64(azar(32));
  await db.prepare("INSERT OR IGNORE INTO ajustes (clave, valor) VALUES ('pimienta', ?)").bind(nueva).run();
  return deB64((await db.prepare("SELECT valor FROM ajustes WHERE clave = 'pimienta'").first()).valor);
}

/* ---------------- Intentos fallidos ---------------- */
async function revisarBloqueo(db, claves) {
  const t = ahora();
  for (const c of claves) {
    const f = await db.prepare("SELECT hasta FROM intentos WHERE clave = ?").bind(c).first();
    if (f && f.hasta > t) throw new Fallo(429, `Demasiados intentos fallidos. Espera ${Math.ceil((f.hasta - t) / 60)} minutos y vuelve a intentar.`);
  }
}
/* hasta > 0: bloqueado hasta esa hora. hasta < 0: los fallos se cuentan hasta -hasta (ventana de 1 hora). */
async function anotarFallo(db, clave, max, bloqueo) {
  const t = ahora();
  const f = await db.prepare("SELECT fallos, hasta FROM intentos WHERE clave = ?").bind(clave).first();
  let fallos = (f && f.hasta < 0 && -f.hasta > t ? f.fallos : 0) + 1, hasta = -(t + HORA);
  if (fallos >= max) { hasta = t + bloqueo; fallos = 0; }
  await db.prepare("INSERT INTO intentos (clave, fallos, hasta) VALUES (?1, ?2, ?3) ON CONFLICT(clave) DO UPDATE SET fallos = ?2, hasta = ?3")
    .bind(clave, fallos, hasta).run();
}

/* ---------------- Sesiones ---------------- */
function leerCookie(req) {
  const m = (req.headers.get("Cookie") || "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([A-Za-z0-9_-]+)`));
  return m ? m[1] : null;
}
async function crearSesion(db, usuario, recordar) {
  const token = aB64(azar(32)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const dura = recordar ? SESION_LARGA : SESION_CORTA;
  await db.batch([
    db.prepare("DELETE FROM sesiones WHERE expira < ?").bind(ahora()),
    db.prepare("INSERT INTO sesiones (id, usuario, expira) VALUES (?, ?, ?)").bind(await sha256(enc.encode(token)), usuario, ahora() + dura)
  ]);
  return `${COOKIE}=${token}; Path=/api; HttpOnly; Secure; SameSite=Strict${recordar ? `; Max-Age=${dura}` : ""}`;
}
const borrarCookie = `${COOKIE}=; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
async function sesionActual(db, req) {
  const token = leerCookie(req);
  if (!token) return null;
  return db.prepare(`SELECT s.id, p.usuario, p.nombre FROM sesiones s JOIN personas p ON p.usuario = s.usuario
                     WHERE s.id = ? AND s.expira > ?`).bind(await sha256(enc.encode(token)), ahora()).first();
}

/* ---------------- GitHub ---------------- */
const RUTA_ESCRIBIBLE = /^\/contents\/public\/(data\/menu\.json|assets\/img\/(platos|platos\/mini|hoteles)\/[a-z0-9-]+\.(webp|jpg))$/;
async function github(req, env, url, s) {
  const sub = url.pathname.slice("/api/gh".length);
  const lectura = req.method === "GET" && (sub === "" || sub === "/commits" || sub.startsWith("/contents/"));
  const escritura = req.method === "PUT" && RUTA_ESCRIBIBLE.test(sub);
  if (!lectura && !escritura) throw new Fallo(403, "Esa operación no está permitida.");
  let body;
  if (escritura) {
    const b = await req.json().catch(() => null);
    if (!b || typeof b.content !== "string") throw new Fallo(400, "Falta el contenido.");
    body = JSON.stringify({
      message: String(b.message || "Cambio desde el panel").slice(0, 200),
      content: b.content, branch: RAMA, ...(b.sha ? { sha: String(b.sha) } : {}),
      author: { name: s.nombre, email: `${s.usuario}@panel.santasazon.com.co` }
    });
  }
  const r = await fetch(`https://api.github.com/repos/${REPO}${sub}${url.search}`, {
    method: req.method, body,
    headers: {
      Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "santa-sazon-panel",
      ...(env.GITHUB_TOKEN ? { Authorization: `Bearer ${env.GITHUB_TOKEN}` } : {}),
      ...(body ? { "Content-Type": "application/json" } : {})
    }
  });
  if (r.status === 401 || (r.status === 403 && escritura))
    throw new Fallo(502, "La clave de GitHub guardada en Cloudflare venció o no tiene permiso para guardar. Hay que poner una nueva en Cloudflare.");
  return new Response(r.body, { status: r.status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
}

/* ---------------- Rutas ---------------- */
async function atender(req, env) {
  const url = new URL(req.url);
  const ruta = url.pathname.replace(/\/+$/, "");
  /* Archivos de la página que no existen (p. ej. una foto que falta) */
  if (!url.pathname.startsWith("/api/")) return new Response("No encontrado", { status: 404 });
  const db = env.DB;
  if (!db) throw new Fallo(503, "Falta conectar la base de datos (D1) en Cloudflare.");
  await preparar(db);

  if (req.method !== "GET") {
    const origen = req.headers.get("Origin");
    if (origen && origen !== url.origin) throw new Fallo(403, "Solicitud no permitida.");
    if (ruta !== "/api/evento" && req.headers.get("X-Panel") !== "1") throw new Fallo(403, "Solicitud no permitida.");
  }
  const ip = req.headers.get("CF-Connecting-IP") || "local";
  const cuerpo = () => req.json().catch(() => { throw new Fallo(400, "Solicitud no válida."); });

  /* Sal de una persona (si no existe se responde una falsa, siempre la misma) */
  if (ruta === "/api/sal" && req.method === "GET") {
    const usuario = String(url.searchParams.get("usuario") || "").trim().toLowerCase();
    const p = usuarioValido(usuario) && await db.prepare("SELECT sal, iter FROM personas WHERE usuario = ?").bind(usuario).first();
    if (p) return json({ sal: p.sal, iter: p.iter });
    const llave = await crypto.subtle.importKey("raw", await pimienta(db), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const falsa = new Uint8Array(await crypto.subtle.sign("HMAC", llave, enc.encode("sal:" + usuario))).slice(0, 16);
    return json({ sal: aB64(falsa), iter: ITER_FALSO });
  }

  if (ruta === "/api/evento" && req.method === "POST") {
    const b = await req.json().catch(() => null);
    let lista = (Array.isArray(b?.eventos) ? b.eventos.slice(0, MAX_EVENTOS) : []).filter(x => EVENTOS.has(x?.e));
    if (!lista.length) return new Response(null, { status: 204 });
    /* La conexión se guarda como una huella (no la dirección IP) y se borra a la hora */
    const llave = await crypto.subtle.importKey("raw", await pimienta(db), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const huella = aB64(new Uint8Array(await crypto.subtle.sign("HMAC", llave, enc.encode("ev:" + ip))).slice(0, 12));
    const t = ahora();
    const contar = (tipo, cuantos) => db.prepare(
      `INSERT INTO limites (clave, n, hasta) VALUES (?, ?, ?)
       ON CONFLICT(clave) DO UPDATE SET n = CASE WHEN hasta < ? THEN excluded.n ELSE n + excluded.n END,
                                        hasta = CASE WHEN hasta < ? THEN excluded.hasta ELSE hasta END
       RETURNING n`).bind(`${tipo}:${huella}`, cuantos, t + HORA, t, t);
    const visitas = lista.filter(x => x.e === "Visitó la página").length;
    const [rv, re] = await db.batch([contar("v", visitas), contar("e", lista.length)]);
    if ((re.results[0]?.n || 0) > TOPE_HORA.eventos) lista = [];
    else if ((rv.results[0]?.n || 0) > TOPE_HORA.visitas) lista = lista.filter(x => x.e !== "Visitó la página");
    if (Math.random() < 0.02) await db.prepare("DELETE FROM limites WHERE hasta < ?").bind(t).run();
    const dia = diaColombia();
    const filas = lista.map(x => db.prepare(
      `INSERT INTO eventos (dia, evento, sede, detalle, n, valor) VALUES (?, ?, ?, ?, 1, ?)
       ON CONFLICT(dia, evento, sede, detalle) DO UPDATE SET n = n + 1, valor = valor + excluded.valor`)
      .bind(dia, x.e, corto(x.s, 40), x.e === "Buscó" ? corto(x.d, 40).toLowerCase() : corto(x.d),
        Math.max(0, Math.min(10000000, Math.round(Number(x.v) || 0)))));
    if (filas.length) await db.batch(filas);
    return new Response(null, { status: 204 });
  }

  if (ruta === "/api/entrar" && req.method === "POST") {
    const b = await cuerpo();
    const usuario = String(b.usuario || "").trim().toLowerCase();
    const cu = "u:" + usuario, ci = "ip:" + ip;
    await revisarBloqueo(db, [cu, ci]);
    const p = usuarioValido(usuario) && await db.prepare("SELECT usuario, nombre, verificador FROM personas WHERE usuario = ?").bind(usuario).first();
    const prueba = bytesB64(b.prueba, 32);
    const ok = !!(p && prueba && iguales(await sha256(prueba), p.verificador));
    if (!ok) {
      await anotarFallo(db, cu, MAX_FALLOS_USUARIO, BLOQUEO_USUARIO);
      await anotarFallo(db, ci, MAX_FALLOS_IP, BLOQUEO_IP);
      throw new Fallo(401, "Usuario o contraseña incorrectos.");
    }
    await db.prepare("DELETE FROM intentos WHERE clave = ?").bind(cu).run();
    return json({ usuario: p.usuario, nombre: p.nombre }, 200, { "Set-Cookie": await crearSesion(db, p.usuario, !!b.recordar) });
  }

  /* Primera vez: crea a la primera persona con el código inicial guardado en Cloudflare */
  if (ruta === "/api/configurar" && req.method === "POST") {
    const ci = "ip:" + ip;
    await revisarBloqueo(db, [ci]);
    const hay = await db.prepare("SELECT COUNT(*) AS n FROM personas").first();
    if (hay.n > 0) throw new Fallo(409, "El panel ya está configurado. Entra con tu usuario y contraseña.");
    if (!env.CODIGO_INICIAL) throw new Fallo(503, "Falta el código inicial en Cloudflare (CODIGO_INICIAL).");
    const b = await cuerpo();
    if (!iguales(await sha256(enc.encode(String(b.codigo || "").trim())), await sha256(enc.encode(env.CODIGO_INICIAL.trim())))) {
      await anotarFallo(db, ci, 5, BLOQUEO_IP);
      throw new Fallo(401, "El código inicial no es correcto.");
    }
    const usuario = String(b.usuario || "").trim().toLowerCase();
    if (!usuarioValido(usuario)) throw new Fallo(400, "El usuario debe tener de 3 a 20 letras o números, sin espacios ni tildes.");
    const nombre = nombreValido(b.nombre), c = datosClave(b);
    await db.prepare("INSERT INTO personas (usuario, nombre, sal, iter, verificador, creada) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(usuario, nombre, c.sal, c.iter, await sha256(c.prueba), ahora()).run();
    return json({ usuario, nombre }, 200, { "Set-Cookie": await crearSesion(db, usuario, true) });
  }

  /* Desde aquí, solo con sesión */
  const s = await sesionActual(db, req);
  if (!s) throw new Fallo(401, "Tu sesión terminó. Entra de nuevo.");

  if (ruta === "/api/yo" && req.method === "GET") return json({ usuario: s.usuario, nombre: s.nombre });

  if (ruta === "/api/salir" && req.method === "POST") {
    await db.prepare("DELETE FROM sesiones WHERE id = ?").bind(s.id).run();
    return json({ ok: true }, 200, { "Set-Cookie": borrarCookie });
  }

  if (ruta === "/api/personas" && req.method === "GET") {
    const { results } = await db.prepare("SELECT usuario, nombre FROM personas ORDER BY creada").all();
    return json(results);
  }
  if (ruta === "/api/personas" && req.method === "POST") {
    const b = await cuerpo();
    const usuario = String(b.usuario || "").trim().toLowerCase();
    if (!usuarioValido(usuario)) throw new Fallo(400, "El usuario debe tener de 3 a 20 letras o números, sin espacios ni tildes.");
    const nombre = nombreValido(b.nombre), c = datosClave(b);
    const r = await db.prepare("INSERT OR IGNORE INTO personas (usuario, nombre, sal, iter, verificador, creada) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(usuario, nombre, c.sal, c.iter, await sha256(c.prueba), ahora()).run();
    if (!r.meta.changes) throw new Fallo(409, "Ya existe una persona con ese usuario.");
    return json({ usuario, nombre });
  }
  const mq = ruta.match(/^\/api\/personas\/([a-z0-9._-]{3,20})$/);
  if (mq && req.method === "DELETE") {
    if (mq[1] === s.usuario) throw new Fallo(400, "No puedes quitarte el acceso a ti mismo.");
    await db.batch([
      db.prepare("DELETE FROM personas WHERE usuario = ?").bind(mq[1]),
      db.prepare("DELETE FROM sesiones WHERE usuario = ?").bind(mq[1])
    ]);
    return json({ ok: true });
  }

  if (ruta === "/api/mi-clave" && req.method === "POST") {
    const b = await cuerpo();
    const p = await db.prepare("SELECT verificador FROM personas WHERE usuario = ?").bind(s.usuario).first();
    const actual = bytesB64(b.actual, 32);
    if (!actual || !iguales(await sha256(actual), p.verificador)) {
      await anotarFallo(db, "u:" + s.usuario, MAX_FALLOS_USUARIO, BLOQUEO_USUARIO);
      throw new Fallo(401, "Tu contraseña actual no es correcta.");
    }
    const c = datosClave(b);
    await db.batch([
      db.prepare("UPDATE personas SET sal = ?, iter = ?, verificador = ? WHERE usuario = ?").bind(c.sal, c.iter, await sha256(c.prueba), s.usuario),
      db.prepare("DELETE FROM sesiones WHERE usuario = ? AND id <> ?").bind(s.usuario, s.id)
    ]);
    return json({ ok: true });
  }

  if (ruta === "/api/estadisticas" && req.method === "GET") {
    const dias = Math.max(1, Math.min(366, Number(url.searchParams.get("dias")) || 30));
    const desde = diaColombia(Date.now() - (dias - 1) * DIA * 1000), hasta = diaColombia();
    const q = (sql) => db.prepare(sql).bind(desde, hasta).all().then(r => r.results);
    const [porSede, detalles, porDia] = await Promise.all([
      q("SELECT evento, sede, SUM(n) AS n, SUM(valor) AS valor FROM eventos WHERE dia BETWEEN ? AND ? GROUP BY evento, sede"),
      q(`SELECT evento, detalle, SUM(n) AS n, SUM(valor) AS valor FROM eventos WHERE dia BETWEEN ? AND ? AND detalle <> ''
         GROUP BY evento, detalle ORDER BY n DESC LIMIT 400`),
      q(`SELECT dia, evento, SUM(n) AS n FROM eventos WHERE dia BETWEEN ? AND ?
         AND evento IN ('Visitó la página', 'Envió un pedido', 'Escribió por WhatsApp') GROUP BY dia, evento`)
    ]);
    return json({ desde, hasta, dias, porSede, detalles, porDia });
  }

  if (ruta === "/api/gh" || ruta.startsWith("/api/gh/")) return github(req, env, url, s);

  throw new Fallo(404, "No encontrado.");
}

export default {
  async fetch(req, env) {
    try { return await atender(req, env); }
    catch (e) {
      if (e instanceof Fallo) return json({ error: e.message }, e.status, e.status === 401 && e.message.startsWith("Tu sesión") ? { "Set-Cookie": borrarCookie } : {});
      console.error(e);
      return json({ error: "Error del servidor. Intenta de nuevo en un momento." }, 500);
    }
  }
};
