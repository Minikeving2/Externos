# Editar y eliminar clientes desde el admin

## Intención
El administrador puede corregir o borrar un cliente desde la página, sin entrar a la consola de DynamoDB.

## Enfoques
- **A (elegido):** dos Lambdas, `/editarCliente` y `/eliminarCliente`. Igual que las actuales y difícil borrar por error. Más que configurar.
- **B:** una Lambda `/cliente` con `accion`. Menos configuración, pero mezcla dos operaciones.

## Frontend
- Pestañas en el admin: **Reporte** y **Clientes**.
- **Clientes:** buscador (usa `/buscar`), lista de resultados y, al tocar uno, formulario con código (no editable), nombre y zona (lista con los mismos nombres de `VENDEDORES`).
- Al entrar se listan todos los clientes, con filtro por vendedor. Orden: visita más reciente primero; sin `ultimaVisita`, al final como "No visitado".
- **Guardar** y **Eliminar cliente**. Eliminar pide confirmación con el nombre y el código.
- Se muestran los errores de la API, como en el resto de la app.

## Backend (AWS)
Tabla `CLIENTES`, clave `CODIGO` (texto). Ambas Lambdas: POST, `leerToken`, solo `rol === "admin"` (401 / 403).

- `/editarCliente` recibe `{ codigo, nombre, zona }`. Usa `UpdateCommand` sobre `nombre` y `zona`, así conserva `ultimaVisita`. Exige que el cliente exista (404). Nombre y zona no vacíos (400). Guarda el nombre en mayúsculas y normalizado NFC.
- `/eliminarCliente` recibe `{ codigo }`. Usa `DeleteCommand`. Exige que el cliente exista (404).
- `/buscar` devuelve además `zona` y `ultimaVisita`, y con `name` vacío devuelve todos.
- Configuración: rutas en API Gateway, CORS igual que las actuales y permisos `dynamodb:UpdateItem` / `dynamodb:DeleteItem`.

## Fuera de alcance
- Crear clientes desde la página.
- Cambiar el código de un cliente.
- Filtrar `/buscar` por zona (queda como hoy).
- Tocar las visitas ya registradas.

## Comprobación
`npm run lint` y `npm run build`. Probar en AWS con un cliente inventado, nunca con uno real.
