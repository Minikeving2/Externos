import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { simular, evento } from "./dynamo.mjs";

const panel = (await import("../panelclientes/index.mjs")).handler;
const visita = (await import("../saveVisita/index.mjs")).handler;
const yo = { username: "V0030", rol: "vendedor" };
const con = (usuario) => simular((c) =>
  c === "Get" ? { Item: usuario } : c === "Update" ? { Attributes: { VALOR: 7 } } : { Items: [] });
const datos = { clienteNombre: "X", clienteCodigo: "1", fecha: "01/01/2020", hora: "00:00", latitud: 4.6, longitud: -74 };

test("panel: usuario borrado responde 401", async () => {
  con(undefined);
  assert.equal((await panel(evento({}, yo))).statusCode, 401);
});

test("panel: filtra por la zona de USUARIOS, normalizada", async () => {
  const llamadas = con({ zona: " dayana " });
  await panel(evento({ name: "" }, yo));
  assert.equal(llamadas.find((l) => l.comando === "Scan").input.ExpressionAttributeValues[":zona"], "DAYANA");
});

test("panel: vendedor sin zona recibe lista vacía y no hace Scan", async () => {
  const llamadas = con({ zona: "" });
  const res = await panel(evento({}, yo));
  assert.deepEqual(JSON.parse(res.body), { clientes: [] });
  assert.ok(!llamadas.some((l) => l.comando === "Scan"));
});

test("visita: usuario borrado responde 401 y no consume el contador", async () => {
  const llamadas = con(undefined);
  assert.equal((await visita(evento(datos, yo))).statusCode, 401);
  assert.ok(!llamadas.some((l) => l.comando === "Update" || l.comando === "Put"));
});

test("visita: fecha y hora son las de Colombia, no las enviadas", async () => {
  mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-12-14T03:30:00Z") });
  const llamadas = con({ zona: "A" });
  await visita(evento(datos, yo));
  mock.timers.reset();
  const { Item } = llamadas.find((l) => l.comando === "Put").input;
  assert.equal(Item.fecha, "2026-12-13");
  assert.equal(Item.hora, "22:30");
});

test("visita: sin latitud o longitud numérica responde 400", async () => {
  for (const mal of [{ latitud: undefined }, { latitud: "4.6" }, { latitud: 91 }, { longitud: 181 }]) {
    const llamadas = con({ zona: "A" });
    const res = await visita(evento({ ...datos, ...mal }, yo));
    assert.equal(res.statusCode, 400, JSON.stringify(mal));
    assert.ok(!llamadas.some((l) => l.comando === "Update"));
  }
});
