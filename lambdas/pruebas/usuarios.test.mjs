import { test } from "node:test";
import assert from "node:assert/strict";
import { scryptSync } from "node:crypto";
import { simular as simularDynamo, evento } from "./dynamo.mjs";

const simular = (responder = () => ({}), yo = { user: "jefe", rol: "admin" }) =>
  simularDynamo((c, i) => (c === "Get" && i.Key.user === "jefe" ? { Item: yo } : responder(c, i)));

const cargar = async (n) => (await import(`../${n}/index.mjs`)).handler;
const [listar, crear, cambiar, eliminar] = await Promise.all(
  ["listarUsuarios", "crearUsuario", "cambiarClave", "eliminarUsuario"].map(cargar));
const admin = { username: "jefe", rol: "admin" };
const pedir = async (fn, cuerpo, quien = admin) => {
  const r = await fn(evento(cuerpo, quien));
  return { estado: r.statusCode, ...JSON.parse(r.body) };
};
const nuevo = { user: "V0050", password: "12345678", nombre: " Zoé ", rol: "vendedor" };

test("las cuatro exigen admin", async () => {
  simular();
  for (const fn of [listar, crear, cambiar, eliminar]) {
    assert.equal((await pedir(fn, {}, null)).estado, 401);
    assert.equal((await pedir(fn, {}, { username: "v", rol: "vendedor" })).estado, 403);
  }
});

test("listar no devuelve password ni salt y junta las páginas", async () => {
  let pagina = 0;
  simular(() => pagina++ === 0
    ? { Items: [{ user: "a", password: "h", salt: "s", rol: "admin" }], LastEvaluatedKey: { user: "a" } }
    : { Items: [{ user: "b", nombre: "B", zona: "B", rol: "vendedor" }] });
  assert.deepEqual((await pedir(listar, {})).usuarios,
    [{ user: "a", nombre: "", zona: "", rol: "admin" }, { user: "b", nombre: "B", zona: "B", rol: "vendedor" }]);
});

test("crear: datos inválidos dan 400 sin guardar", async () => {
  const llamadas = simular(() => ({ Items: [] }));
  for (const mal of [{ password: "1234567" }, { user: "v 0050" }, { nombre: "sin asignar" }, { rol: "jefe" }, { nombre: "  " }]) {
    assert.equal((await pedir(crear, { ...nuevo, ...mal })).estado, 400, JSON.stringify(mal));
  }
  assert.ok(!llamadas.some((l) => l.comando === "Put"));
});

test("crear: la zona sale del nombre en mayúsculas; admin queda con zona vacía", async () => {
  const llamadas = simular(() => ({ Items: [] }));
  assert.equal((await pedir(crear, nuevo)).estado, 201);
  await pedir(crear, { ...nuevo, rol: "admin" });
  assert.deepEqual(llamadas.filter((l) => l.comando === "Put").map((l) => l.input.Item.zona), ["ZOÉ", ""]);
});

test("crear: nombre repetido entre vendedores da 409", async () => {
  simular(() => ({ Items: [{ user: "V1", zona: "zoé", rol: "vendedor" }] }));
  assert.equal((await pedir(crear, nuevo)).estado, 409);
});

test("cambiar clave: el hash nuevo verifica con la sal nueva", async () => {
  const llamadas = simular();
  assert.equal((await pedir(cambiar, { user: "a", password: "claveNueva1" })).estado, 200);
  const v = llamadas.find((l) => l.comando === "Update").input.ExpressionAttributeValues;
  assert.equal(scryptSync("claveNueva1", v[":sal"], 64).toString("hex"), v[":clave"]);
  assert.equal((await pedir(cambiar, { user: "a", password: "corta" })).estado, 400);
});

test("cambiar clave: usuario inexistente da 404", async () => {
  simular(() => { throw Object.assign(new Error(), { name: "ConditionalCheckFailedException" }); });
  assert.equal((await pedir(cambiar, { user: "x", password: "claveNueva1" })).estado, 404);
});

// Tabla simulada para eliminar: dos páginas de clientes
const base = ({ otros = [], fallaUpdate = false } = {}) => simular((c, i) => {
  if (c === "Get") return i.Key.user === "V1" ? { Item: { user: "V1", zona: "ANA", rol: "vendedor" } } : {};
  if (c === "Scan" && i.TableName === "USUARIOS") return { Items: [{ user: "V1", zona: "ANA", rol: "vendedor" }, ...otros] };
  if (c === "Scan") return i.ExclusiveStartKey ? { Items: [{ CODIGO: "2" }] } : { Items: [{ CODIGO: "1" }], LastEvaluatedKey: { CODIGO: "1" } };
  if (c === "Update" && fallaUpdate) throw new Error("falla");
});

test("eliminar: a sí mismo 400; inexistente 404 sin mirar CLIENTES", async () => {
  const llamadas = base();
  assert.equal((await pedir(eliminar, { user: "jefe" })).estado, 400);
  assert.equal((await pedir(eliminar, { user: "nadie" })).estado, 404);
  assert.ok(!llamadas.some((l) => l.input.TableName === "CLIENTES"));
});

test("eliminar: libera los clientes de dos páginas y borra al final", async () => {
  const llamadas = base();
  assert.equal((await pedir(eliminar, { user: "V1" })).liberados, 2);
  const cambios = llamadas.filter((l) => l.comando === "Update");
  assert.deepEqual(cambios.map((l) => l.input.ExpressionAttributeValues[":libre"]), ["SIN ASIGNAR", "SIN ASIGNAR"]);
  assert.equal(llamadas.at(-1).comando, "Delete");
});

test("eliminar: si otro usuario tiene la misma zona, no libera clientes", async () => {
  const llamadas = base({ otros: [{ user: "V2", zona: "ANA", rol: "vendedor" }] });
  assert.equal((await pedir(eliminar, { user: "V1" })).liberados, 0);
  assert.ok(!llamadas.some((l) => l.comando === "Update"));
});

test("eliminar: si falla un Update, no borra el usuario", async () => {
  const llamadas = base({ fallaUpdate: true });
  assert.equal((await pedir(eliminar, { user: "V1" })).estado, 500);
  assert.ok(!llamadas.some((l) => l.comando === "Delete"));
});

test("un administrador ya eliminado no puede usar su token", async () => {
  const llamadas = simular(() => ({ Items: [] }), undefined);
  simularDynamo(() => ({}));
  for (const fn of [listar, crear, cambiar, eliminar]) {
    assert.equal((await pedir(fn, { ...nuevo })).estado, 401);
  }
});

test("eliminar: un cliente borrado o reasignado entretanto no se toca ni detiene el proceso", async () => {
  const llamadas = simular((c, i) => {
    if (c === "Get") return { Item: { user: "V1", zona: "ANA", rol: "vendedor" } };
    if (c === "Scan") return { Items: i.TableName === "USUARIOS" ? [] : [{ CODIGO: "1" }] };
    if (c === "Update") throw Object.assign(new Error(), { name: "ConditionalCheckFailedException" });
  });
  const res = await pedir(eliminar, { user: "V1" });
  assert.equal(res.estado, 200);
  assert.equal(res.liberados, 0);
  assert.match(llamadas.find((l) => l.comando === "Update").input.ConditionExpression, /zona = :zona/);
});
