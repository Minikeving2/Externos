// Actualizar clientes desde Excel: lectura del archivo y comparación. Se prueba con Node.
import { normal } from "./formato.js";
import { SIN_ASIGNAR } from "./usuarios.js";

const limpio = (t = "") => t.trim().normalize("NFC").toUpperCase();

// Lo que no está en el archivo se elimina: ante cualquier duda se rechaza entero
export const leerExcel = (XLSX, datos) => {
  const libro = XLSX.read(datos);
  const hoja = libro.Sheets[libro.SheetNames[0]];
  const opciones = { header: 1, defval: "" };
  const crudas = XLSX.utils.sheet_to_json(hoja, opciones);
  const vistas = XLSX.utils.sheet_to_json(hoja, { ...opciones, raw: false });
  // El valor real evita "9E+11"; el texto visible conserva los ceros a la izquierda
  const [titulos = [], ...filas] = crudas.map((fila, i) =>
    fila.map((v, j) => (/^0\d/.test(vistas[i][j]) ? vistas[i][j] : String(v)).trim()),
  );

  const [codigo, nombre, zona, direccion] = ["CODIGO", "NOMBRE", "ZONA", "DIRECCION"].map((t) => titulos.findIndex((x) => normal(x) === t));
  if (codigo < 0 || nombre < 0) throw new Error("La primera fila debe tener las columnas CODIGO y nombre.");

  const vistos = new Set();
  const clientes = [];
  filas.forEach((f, i) => {
    if (f.every((v) => !v)) return;
    const c = { codigo: f[codigo], nombre: limpio(f[nombre]), zona: "" };
    // Celda vacía = sin vendedor; si no hay columna zona, se conserva la actual
    if (zona >= 0) c.zona = limpio(f[zona]) || SIN_ASIGNAR;
    if (!c.codigo || !c.nombre) throw new Error(`Falta el código o el nombre en la fila ${i + 2}.`);
    if (vistos.has(c.codigo)) throw new Error(`El código ${c.codigo} está repetido en el archivo.`);
    if (limpio(f[direccion])) c.direccion = limpio(f[direccion]);
    vistos.add(c.codigo);
    clientes.push(c);
  });
  if (!clientes.length) throw new Error("El archivo no tiene ningún cliente.");
  return clientes;
};

export const comparar = (actuales, excel) => {
  const porCodigo = new Map(excel.map((c) => [c.codigo, c]));
  const existentes = new Set();
  const actualizar = [];
  const eliminar = [];
  for (const c of actuales) {
    const clave = c.codigo.trim();
    const nuevo = porCodigo.get(clave);
    if (!nuevo) {
      eliminar.push(c);
      continue;
    }
    existentes.add(clave);
    if (
      nuevo.nombre !== c.nombre ||
      (nuevo.zona && nuevo.zona !== (c.zona || SIN_ASIGNAR)) ||
      (nuevo.direccion && nuevo.direccion !== c.direccion)
    ) {
      // Se envía el código tal como está guardado: es la clave
      actualizar.push({
        codigo: c.codigo,
        nombre: nuevo.nombre,
        zona: nuevo.zona || c.zona || SIN_ASIGNAR,
        ...(nuevo.direccion && { direccion: nuevo.direccion }),
      });
    }
  }
  const crear = excel.filter((c) => !existentes.has(c.codigo)).map((c) => ({ ...c, zona: c.zona || SIN_ASIGNAR }));
  return { crear, actualizar, eliminar };
};
