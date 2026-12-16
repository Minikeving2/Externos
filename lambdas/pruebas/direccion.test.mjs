import { test } from "node:test";
import assert from "node:assert/strict";
import * as XLSX from "xlsx";
import { comparar, leerExcel } from "../../src/importar.js";
import { simular, evento } from "./dynamo.mjs";

const { handler: editar } = await import("../editarCliente/index.mjs");
const { handler: buscar } = await import("../buscar/index.mjs");
const { handler: panel } = await import("../panelclientes/index.mjs");
const admin = { username: "jefe", rol: "admin" };

const leer = (filas) => {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(filas), "Hoja1");
  return leerExcel(XLSX, XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
};

test("la dirección se lee del Excel y cuenta como cambio; vacía no borra la guardada", () => {
  const excel = leer([["CODIGO", "NOMBRE", "DIRECCIÓN"], ["1", "A", " cl 1 "], ["2", "B", ""], ["3", "C", "cl 3"]]);
  const actuales = [{ codigo: "1", nombre: "A" }, { codigo: "2", nombre: "B", direccion: "CL 2" }];
  assert.deepEqual(comparar(actuales, excel), {
    crear: [{ codigo: "3", nombre: "C", direccion: "CL 3", zona: "SIN ASIGNAR" }],
    actualizar: [{ codigo: "1", nombre: "A", zona: "SIN ASIGNAR", direccion: "CL 1" }],
    eliminar: [],
  });
});

test("editarCliente guarda la dirección solo si llega", async () => {
  const llamadas = simular();
  const base = { codigo: "1", nombre: "A", zona: "ZOE" };
  await editar(evento({ ...base, direccion: " cl 1 " }, admin));
  await editar(evento(base, admin));
  const [con, sin] = llamadas.map((l) => l.input);
  assert.match(con.UpdateExpression, /direccion = :direccion/);
  assert.equal(con.ExpressionAttributeValues[":direccion"], "CL 1");
  assert.doesNotMatch(sin.UpdateExpression, /direccion/);
});

test("buscar devuelve la dirección", async () => {
  simular(() => ({ Items: [{ CODIGO: "1", nombre: "A", direccion: "CL 1" }] }));
  const r = await buscar(evento({ name: "" }, admin));
  assert.equal(JSON.parse(r.body).clientes[0].direccion, "CL 1");
});

test("panelclientes devuelve la dirección al vendedor", async () => {
  simular(() => ({ Item: { zona: "ZOE" }, Items: [{ CODIGO: "1", nombre: "A", zona: "ZOE", direccion: "CL 1" }] }));
  const r = await panel(evento({ name: "" }, { username: "zoe", rol: "vendedor" }));
  assert.equal(JSON.parse(r.body).clientes[0].direccion, "CL 1");
});
