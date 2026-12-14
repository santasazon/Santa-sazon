-- Estructura de la base de datos D1 del panel.
-- El servidor (api/worker.js) la crea sola si no existe; este archivo es de referencia.

CREATE TABLE IF NOT EXISTS personas (usuario TEXT PRIMARY KEY, nombre TEXT NOT NULL, sal TEXT NOT NULL, iter INTEGER NOT NULL, verificador TEXT NOT NULL, creada INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sesiones (id TEXT PRIMARY KEY, usuario TEXT NOT NULL, expira INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS intentos (clave TEXT PRIMARY KEY, fallos INTEGER NOT NULL, hasta INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS ajustes (clave TEXT PRIMARY KEY, valor TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS eventos (dia TEXT NOT NULL, evento TEXT NOT NULL, sede TEXT NOT NULL, detalle TEXT NOT NULL, n INTEGER NOT NULL, valor INTEGER NOT NULL, PRIMARY KEY (dia, evento, sede, detalle));
CREATE TABLE IF NOT EXISTS limites (clave TEXT PRIMARY KEY, n INTEGER NOT NULL, hasta INTEGER NOT NULL);
