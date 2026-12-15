/* Reglas del menú: festivos, horarios, promociones, agotados y traducciones.
   Se corre con: npm test */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const leer = r => readFileSync(new URL("../public/" + r, import.meta.url), "utf8");
const ctx = vm.createContext({ window: {}, Intl, Date, console });
for (const f of ["comun", "ingles"]) vm.runInContext(leer(`assets/js/${f}.js`), ctx);
const SS = vm.runInContext("window.SS", ctx), tr = vm.runInContext("window.SS_INGLES", ctx).traductor({});
const datos = JSON.parse(leer("data/menu.json"));
const momento = (fecha, hora) => { const [h, m] = hora.split(":").map(Number); return { fecha, dia: new Date(fecha + "T12:00:00Z").getUTCDay(), minutos: h * 60 + m }; };

test("Festivos de Colombia de 2026 y 2027", () => {
  const esperados = {
    2026: ["01-01", "01-12", "03-23", "04-02", "04-03", "05-01", "05-18", "06-08", "06-15", "06-29", "07-20", "08-07", "08-17", "10-12", "11-02", "11-16", "12-08", "12-25"],
    2027: ["01-01", "01-11", "03-22", "03-25", "03-26", "05-01", "05-10", "05-31", "06-07", "07-05", "07-20", "08-07", "08-16", "10-18", "11-01", "11-15", "12-08", "12-25"]
  };
  for (const a in esperados) assert.deepEqual([...SS.festivos(Number(a))].sort(), esperados[a].map(d => `${a}-${d}`));
});

test("Categoría solo para fin de semana", () => {
  const c = { horario: { dias: [6, 0] } }, ok = (f, h) => SS.categoriaDisponible(c, momento(f, h)).ok;
  assert.equal(ok("2026-12-18", "12:00"), false, "viernes");
  assert.equal(ok("2026-12-19", "12:00"), true, "sábado");
  assert.equal(ok("2026-12-20", "12:00"), true, "domingo");
  assert.equal(ok("2027-01-11", "12:00"), false, "lunes festivo sin marcar festivos");
  c.horario.festivos = true;
  assert.equal(ok("2027-01-11", "12:00"), true, "lunes festivo con festivos marcados");
});

test("Categoría con horas: entra al abrir y sale en la hora final", () => {
  const c = { horario: { desde: "08:00", hasta: "11:00" } }, ok = h => SS.categoriaDisponible(c, momento("2026-12-16", h)).ok;
  assert.deepEqual(["07:59", "08:00", "10:59", "11:00"].map(ok), [false, true, true, false]);
  assert.equal(SS.categoriaDisponible(c, momento("2026-12-16", "11:00")).texto, "Se pide de 8:00 a.m. a 11:00 a.m.");
});

test("Abierto o cerrado según el día, la hora y los festivos", () => {
  const dia = { abre: "09:00", cierra: "20:30" }, corto = { abre: "08:00", cierra: "16:00" };
  const sede = { horas: { semana: [corto, dia, dia, dia, dia, dia, dia], festivos: corto } };
  assert.equal(SS.estadoSede(sede, momento("2026-12-16", "12:00")).abierta, true);
  assert.equal(SS.estadoSede(sede, momento("2026-12-16", "08:30")).abierta, false);
  assert.equal(SS.estadoSede(sede, momento("2026-12-16", "20:30")).abierta, false);
  assert.equal(SS.estadoSede(sede, momento("2026-12-25", "17:00")).abierta, false, "festivo usa su propio horario");
});

test("Promociones: precio, 2x1, días y fechas", () => {
  assert.equal(SS.precioPromo(29000, { tipo: "porcentaje", valor: 20 }), 23200);
  assert.equal(SS.precioPromo(29000, { tipo: "pesos", valor: 4000 }), 25000);
  assert.deepEqual([1, 2, 3, 4].map(n => SS.pagaPor(n, true)), [1, 1, 2, 2]);
  const martes = { tipo: "2x1", dias: [2] };
  assert.equal(SS.estadoPromo(martes, "abejorral", momento("2026-12-15", "12:00")).estado, "activa");
  assert.equal(SS.estadoPromo(martes, "abejorral", momento("2026-12-16", "12:00")).estado, "otro-dia");
  assert.equal(SS.estadoPromo({ tipo: "2x1", hasta: "2026-12-15" }, "abejorral", momento("2026-12-16", "12:00")).estado, "vencida");
});

test("Agotado solo vale por el día marcado", () => {
  const p = { agotadoHoy: { abejorral: "2026-12-16" } };
  assert.equal(SS.agotadoEn(p, "abejorral", "2026-12-16"), true);
  assert.equal(SS.agotadoEn(p, "abejorral", "2026-12-17"), false);
});

test("Enlaces: acepta direcciones seguras y rechaza las peligrosas", () => {
  assert.equal(SS.urlEnlace("http://ejemplo.com"), "https://ejemplo.com");
  assert.equal(SS.urlEnlace("/abejorral/"), "/abejorral/");
  for (const malo of ["javascript:alert(1)", "//otro.com", "data:text/html,x", 'https://a.com/"onclick="x']) assert.equal(SS.urlEnlace(malo), "", malo);
});

test("Textos automáticos en inglés", () => {
  assert.equal(tr("Se pide sábados, domingos y festivos"), "Available Saturdays, Sundays and holidays");
  assert.equal(tr("Se pide de 8:00 a.m. a 11:00 a.m."), "Available from 8:00 a.m. to 11:00 a.m.");
});

test("menu.json: todo plato tiene nombre y precio, y sus opciones existen", () => {
  const ids = new Set();
  for (const c of datos.menu) {
    assert.ok(c.titulo && c.id && !ids.has(c.id), "categoría repetida o sin nombre: " + c.titulo); ids.add(c.id);
    for (const g of c.grupos) for (const p of g.platos) {
      assert.ok(p.nombre, "plato sin nombre en " + c.titulo);
      const ops = (p.opciones || []).map(o => typeof o === "string" ? datos.opcionesComunes[o] : o);
      assert.ok(ops.every(Boolean), p.nombre + ": opción que no existe");
      assert.ok(p.precio > 0 || ops.some(o => o.valores.some(v => v.precio > 0)), p.nombre + ": sin precio");
    }
  }
  for (const s of datos.negocio.sedes) assert.match(s.whatsapp, /^57\d{10}$/);
});
