// Formato de textos y fechas que comparten varias pantallas.

// Sin tildes y en mayúsculas, para buscar "jose" y encontrar "JOSÉ"
export const normal = (t = "") => t.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase();

// AAAA-MM-DD -> DD/MM/AAAA
export const fecha = (iso) => iso.split("-").reverse().join("/");

// Hasta dos letras para el círculo de cada tarjeta
export const iniciales = (nombre = "") =>
  nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
