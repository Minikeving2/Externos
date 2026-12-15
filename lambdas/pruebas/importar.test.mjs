import { test } from "node:test";
import assert from "node:assert/strict";
import * as XLSX from "xlsx";
import { comparar, leerExcel } from "../../src/importar.js";

const libro = (filas) => {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(filas), "Hoja1");
  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
};
const leer = (filas) => leerExcel(XLSX, libro(filas));

test("lee el Excel: encabezados con tilde, códigos largos o con ceros; zona vacía es sin asignar", () => {
  const conCeros = { t: "n", v: 45, z: "00000" };
  assert.deepEqual(leer([["Código", "Nombre", "Zona"], [900123456789, " josé ", "zoe"], [conCeros, "Ana", ""], []]), [
    { codigo: "900123456789", nombre: "JOSÉ", zona: "ZOE" },
    { codigo: "00045", nombre: "ANA", zona: "SIN ASIGNAR" },
  ]);
  assert.deepEqual(leer([["CODIGO", "nombre"], ["A1", "Uno"]]), [{ codigo: "A1", nombre: "UNO", zona: "" }]);
});

test("rechaza el archivo entero si algo haría borrar clientes por error", () => {
  assert.throws(() => leer([["cod", "nombre"], ["1", "A"]]), /columnas/);
  assert.throws(() => leer([["CODIGO", "nombre"]]), /ningún cliente/);
  assert.throws(() => leer([["CODIGO", "nombre"], ["", "A"]]), /fila 2/);
  assert.throws(() => leer([["CODIGO", "nombre"], ["1", ""]]), /fila 2/);
  assert.throws(() => leer([["CODIGO", "nombre"], ["1", "A"], ["1", "B"]]), /repetido/);
});

test("compara: crea los nuevos, actualiza solo lo que cambió y elimina los ausentes", () => {
  const actuales = [
    { codigo: "1", nombre: "IGUAL", zona: "ZOE" },
    { codigo: "2", nombre: "VIEJO", zona: "ZOE" },
    { codigo: "3", nombre: "SE VA", zona: "ANA" },
    { codigo: "4", nombre: "SIN ZONA" },
  ];
  const excel = [
    { codigo: "1", nombre: "IGUAL", zona: "" },
    { codigo: "2", nombre: "NUEVO NOMBRE", zona: "" },
    { codigo: "4", nombre: "SIN ZONA", zona: "" },
    { codigo: "5", nombre: "ALTA", zona: "" },
  ];
  assert.deepEqual(comparar(actuales, excel), {
    crear: [{ codigo: "5", nombre: "ALTA", zona: "SIN ASIGNAR" }],
    actualizar: [{ codigo: "2", nombre: "NUEVO NOMBRE", zona: "ZOE" }],
    eliminar: [actuales[2]],
  });
});

test("compara: la zona del Excel manda, y un código guardado con espacios no se borra", () => {
  const actuales = [{ codigo: " 7 ", nombre: "A", zona: "ZOE" }];
  assert.deepEqual(comparar(actuales, [{ codigo: "7", nombre: "A", zona: "ANA" }]), {
    crear: [], actualizar: [{ codigo: " 7 ", nombre: "A", zona: "ANA" }], eliminar: [],
  });
});

test("compara: zona vacía en el Excel quita el vendedor, sin contar cambios que no lo son", () => {
  const actuales = [{ codigo: "1", nombre: "A", zona: "ZOE" }, { codigo: "2", nombre: "B" }];
  const excel = leer([["CODIGO", "nombre", "zona"], ["1", "A", ""], ["2", "B", ""]]);
  assert.deepEqual(comparar(actuales, excel).actualizar, [{ codigo: "1", nombre: "A", zona: "SIN ASIGNAR" }]);
});
