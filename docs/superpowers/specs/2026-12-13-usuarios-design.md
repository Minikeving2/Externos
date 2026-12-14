# Usuarios desde el administrador

## Intención
Que el administrador cree y elimine usuarios desde la app, sin modificar código cuando entra o sale alguien. De paso, corregir los problemas encontrados en las Lambdas.

## Enfoques
- **A:** ocultar el usuario. Los reportes antiguos conservan el nombre, pero el código queda ocupado.
- **B (elegido):** borrarlo de verdad. La tabla queda limpia; los reportes antiguos muestran el código en vez del nombre, y un código reutilizado mostrará las visitas anteriores con el nombre nuevo.

## Pantalla «Usuarios» (pestaña del administrador)
- Lista: usuario, nombre y rol.
- Crear: usuario, contraseña (mínimo 8 caracteres), nombre y rol.
- Cambiar contraseña: el administrador escribe la nueva (mínimo 8 caracteres), para cualquier usuario, incluido él mismo.
- Eliminar, con confirmación que avisa cuántos clientes quedarán sin asignar. Nadie puede eliminarse a sí mismo.
- La zona de un vendedor es su nombre en mayúsculas y no puede repetirse.

## Clientes sin asignar
- Al eliminar un vendedor, sus clientes pasan a la zona `SIN ASIGNAR`.
- En «Clientes» hay un filtro **Sin asignar** (incluye los que no tienen zona). Se reasignan uno por uno al editar.

## Listas dinámicas
`src/vendedores.js` se elimina. «Reporte» y «Clientes» leen los vendedores de `/listarUsuarios`.

## Lambdas
| Lambda | Cambio |
|---|---|
| `listarUsuarios` (nueva) | Solo admin. Nunca devuelve la contraseña ni la sal. |
| `eliminarUsuario` (nueva) | Solo admin. Primero pasa los clientes a `SIN ASIGNAR` y después borra el usuario, para que se pueda reintentar si falla. |
| `cambiarClave` (nueva) | Solo admin. Guarda hash y sal nuevos; exige que el usuario exista. |
| Crear usuario | Rechaza una zona repetida y una contraseña corta. |
| `panelclientes` | Lee la zona de `USUARIOS` (se quita la lista fija). Usuario borrado: 401. Vendedor sin zona: lista vacía, no todos. |
| `saveVisita` | Usuario borrado: 401. La fecha y la hora las pone el servidor (Colombia). Exige latitud y longitud. |

## Antes de publicar (a mano)
- Revisar que la zona de cada vendedor en `USUARIOS` coincida con la de sus clientes (V0009: Dayana o Carolina; V0020 y MF).
- API Gateway: rutas nuevas con CORS y límite de peticiones en `/login`.
- Permisos de DynamoDB: `Scan` y `DeleteItem` en `USUARIOS`, `Scan` y `UpdateItem` en `CLIENTES`, `GetItem` en `USUARIOS` para `panelclientes` y `saveVisita`.

## Fuera de alcance
Editar otros datos del usuario, que cada vendedor cambie su propia contraseña, cerrar las sesiones abiertas al cambiarla, limitar `buscar` por zona y guardar el nombre del vendedor en cada visita.

## Comprobación
Lint, compilación y pruebas de las Lambdas con DynamoDB simulado. En AWS, probar con un usuario y un cliente inventados.
