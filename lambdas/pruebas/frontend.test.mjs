import { test } from "node:test";
import assert from "node:assert/strict";
import { sinAsignar, vendedoresDe, zonasDe } from "../../src/usuarios.js";

const usuarios = [{ user: "A1", rol: "admin" }, { user: "V2", rol: "vendedor", zona: "ZOE" },
  { user: "V1", rol: "vendedor", zona: "", nombre: "ANA" }];

test("vendedores: solo ese rol, etiquetados por zona o nombre y ordenados", () => {
  assert.deepEqual(vendedoresDe(usuarios), [["V1", "ANA"], ["V2", "ZOE"]]);
  assert.deepEqual(vendedoresDe([]), []);
});

test("zonas: solo las reales, para no asignar clientes a quien no los vería", () => {
  assert.deepEqual(zonasDe(usuarios), ["ZOE"]);
});

test("sin asignar: incluye zonas que ya no tiene ningún vendedor", () => {
  assert.equal(sinAsignar({ zona: "CAROLINA" }, ["ZOE"]), true);
  assert.equal(sinAsignar({ zona: "ZOE" }, ["ZOE"]), false);
  assert.equal(sinAsignar({ zona: "CAROLINA" }, []), false); // sin lista no se sabe
});

test("sin asignar: sin zona o marcado como libre", () => {
  assert.deepEqual([{}, { zona: "" }, { zona: "SIN ASIGNAR" }, { zona: "ANA" }].map(sinAsignar), [true, true, true, false]);
});
