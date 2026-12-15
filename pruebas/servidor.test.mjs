/* Servidor del panel: acceso, sesiones, permisos y estadísticas.
   Levanta una copia local con una base de datos temporal y un código de prueba.
   No usa la base de datos real ni la clave de GitHub. Se corre con: npm test */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, execSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = fileURLToPath(new URL("..", import.meta.url)), PUERTO = 8799, BASE = `http://127.0.0.1:${PUERTO}`;
const CODIGO = randomBytes(12).toString("hex"), dir = mkdtempSync(join(tmpdir(), "santasazon-"));
const clave = () => ({ sal: randomBytes(16).toString("base64"), iter: 600000, prueba: randomBytes(32).toString("base64") });
const ana = { usuario: "ana", nombre: "Ana", ...clave() }, luis = { usuario: "luis", nombre: "Luis", ...clave() };
let srv, galleta = "";

async function pedir(ruta, { metodo = "GET", cuerpo, cookie = "", panel = true, origen } = {}) {
  const r = await fetch(BASE + "/api" + ruta, { method: metodo, body: cuerpo && JSON.stringify(cuerpo), headers: {
    ...(cuerpo ? { "Content-Type": "application/json" } : {}), ...(cookie ? { Cookie: cookie } : {}), ...(panel ? { "X-Panel": "1" } : {}), ...(origen ? { Origin: origen } : {}) } });
  const t = await r.text();
  return { estado: r.status, datos: t ? JSON.parse(t) : null, cabecera: r.headers.get("set-cookie") || "", cookie: (r.headers.get("set-cookie") || "").split(";")[0] };
}
const entrar = (p, prueba = p.prueba) => pedir("/entrar", { metodo: "POST", cuerpo: { usuario: p.usuario, prueba } });

before(async () => {
  writeFileSync(join(dir, "prueba.env"), `CODIGO_INICIAL=${CODIGO}\n`);
  srv = spawn(process.execPath, [join(RAIZ, "node_modules/wrangler/bin/wrangler.js"), "dev", "--port", String(PUERTO), "--ip", "127.0.0.1", "--persist-to", dir, "--env-file", join(dir, "prueba.env")],
    { cwd: RAIZ, stdio: "ignore", env: { ...process.env, CI: "1", WRANGLER_SEND_METRICS: "false" } });
  for (let i = 0; i < 120; i++) {
    try { if ((await fetch(BASE + "/api/yo")).status === 401) return; } catch { /* todavía no abre */ }
    await new Promise(r => setTimeout(r, 500));
  }
  throw new Error("El servidor local no abrió");
}, { timeout: 90000 });

after(async () => {
  if (process.platform === "win32") { try { execSync(`taskkill /pid ${srv.pid} /T /F`, { stdio: "ignore" }); } catch { /* ya cerró */ } } else srv.kill();
  await new Promise(r => setTimeout(r, 800));
  try { rmSync(dir, { recursive: true, force: true }); } catch { /* Windows la suelta después */ }
});

test("Configurar: rechaza un código equivocado y acepta el correcto una sola vez", async () => {
  assert.equal((await pedir("/configurar", { metodo: "POST", cuerpo: { ...ana, codigo: "equivocado" } })).estado, 401);
  assert.equal((await pedir("/configurar", { metodo: "POST", cuerpo: { ...ana, codigo: CODIGO } })).estado, 200);
  assert.equal((await pedir("/configurar", { metodo: "POST", cuerpo: { ...luis, codigo: CODIGO } })).estado, 409);
});

test("Entrar: contraseña correcta, cookie protegida y datos sin secretos", async () => {
  const r = await entrar(ana); galleta = r.cookie;
  assert.equal(r.estado, 200);
  for (const x of ["HttpOnly", "Secure", "SameSite=Strict"]) assert.ok(r.cabecera.includes(x), x);
  assert.deepEqual((await pedir("/yo", { cookie: galleta })).datos, { usuario: "ana", nombre: "Ana" });
});

test("Sin sesión no se puede ver ni cambiar nada del panel", async () => {
  for (const ruta of ["/yo", "/personas", "/estadisticas", "/gh/commits"]) assert.equal((await pedir(ruta)).estado, 401, ruta);
  assert.equal((await pedir("/personas", { metodo: "POST", cuerpo: luis })).estado, 401);
});

test("Rechaza solicitudes desde otra página o sin la marca del panel", async () => {
  assert.equal((await pedir("/personas", { metodo: "POST", cuerpo: luis, cookie: galleta, origen: "https://otra.example" })).estado, 403);
  assert.equal((await pedir("/personas", { metodo: "POST", cuerpo: luis, cookie: galleta, panel: false })).estado, 403);
});

test("La consulta de usuario no revela si existe", async () => {
  const a = await pedir("/sal?usuario=noexiste"), b = await pedir("/sal?usuario=noexiste");
  assert.equal(a.estado, 200); assert.deepEqual(a.datos, b.datos); assert.equal(a.datos.iter, 600000);
});

test("Personas: dar acceso, no repetir, no quitarse a uno mismo y cerrar sesiones al quitar", async () => {
  const crear = () => pedir("/personas", { metodo: "POST", cuerpo: luis, cookie: galleta });
  assert.equal((await crear()).estado, 200); assert.equal((await crear()).estado, 409);
  const l = await entrar(luis); assert.equal(l.estado, 200);
  assert.equal((await pedir("/personas/ana", { metodo: "DELETE", cookie: galleta })).estado, 400);
  assert.equal((await pedir("/personas/luis", { metodo: "DELETE", cookie: galleta })).estado, 200);
  assert.equal((await pedir("/yo", { cookie: l.cookie })).estado, 401, "la sesión de Luis debía cerrarse");
});

test("GitHub: solo deja escribir el menú y las fotos", async () => {
  for (const ruta of ["/contents/public/index.html", "/contents/api/worker.js", "/contents/public/data/otro.json", "/contents/public/assets/img/platos/../../js/x.webp"])
    assert.equal((await pedir("/gh" + ruta, { metodo: "PUT", cuerpo: { content: "eA==" }, cookie: galleta })).estado, 403, ruta);
  assert.equal((await pedir("/gh/contents/public/data/menu.json", { metodo: "DELETE", cookie: galleta })).estado, 403);
});

test("Estadísticas: cuenta los eventos conocidos e ignora los inventados", async () => {
  const r = await pedir("/evento", { metodo: "POST", panel: false, cuerpo: { eventos: [{ e: "Vio un plato", s: "Abejorral", d: "Festín Paisa" }, { e: "Inventado", d: "x" }] } });
  assert.equal(r.estado, 204);
  const { datos } = await pedir("/estadisticas?dias=1", { cookie: galleta });
  assert.deepEqual(datos.porSede, [{ evento: "Vio un plato", sede: "Abejorral", n: 1, valor: 0 }]);
});

test("Cambiar contraseña: exige la actual y cierra las otras sesiones", async () => {
  const otra = (await entrar(ana)).cookie, nueva = clave();
  assert.equal((await pedir("/mi-clave", { metodo: "POST", cookie: galleta, cuerpo: { ...nueva, actual: clave().prueba } })).estado, 401);
  assert.equal((await pedir("/mi-clave", { metodo: "POST", cookie: galleta, cuerpo: { ...nueva, actual: ana.prueba } })).estado, 200);
  assert.equal((await pedir("/yo", { cookie: otra })).estado, 401);
  assert.equal((await entrar(ana)).estado, 401, "la contraseña vieja ya no sirve");
  ana.prueba = nueva.prueba; assert.equal((await entrar(ana)).estado, 200);
});

test("Salir cierra la sesión", async () => {
  assert.equal((await pedir("/salir", { metodo: "POST", cookie: galleta })).estado, 200);
  assert.equal((await pedir("/yo", { cookie: galleta })).estado, 401);
});

test("Bloquea al usuario después de 5 intentos fallidos", async () => {
  for (let i = 0; i < 5; i++) assert.equal((await entrar(ana, clave().prueba)).estado, 401, "intento " + (i + 1));
  const r = await entrar(ana);
  assert.equal(r.estado, 429); assert.match(r.datos.error, /Espera 1[45] minutos/);
});
