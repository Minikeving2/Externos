// Sin importaciones: se prueba con Node
export const SIN_ASIGNAR = "SIN ASIGNAR";

const vendedores = (usuarios) => usuarios.filter((u) => u.rol === "vendedor");

export const vendedoresDe = (usuarios) =>
  vendedores(usuarios)
    .map((u) => [u.user, u.zona || u.nombre || u.user])
    .sort((a, b) => a[1].localeCompare(b[1]));

export const zonasDe = (usuarios) =>
  [
    ...new Set(
      vendedores(usuarios)
        .map((u) => u.zona)
        .filter(Boolean),
    ),
  ].sort();

// Con la lista de zonas, también cuenta las que ya no tiene ningún vendedor
export const sinAsignar = (cliente, zonas) =>
  !cliente.zona || cliente.zona === SIN_ASIGNAR || (zonas?.length > 0 && !zonas.includes(cliente.zona));
