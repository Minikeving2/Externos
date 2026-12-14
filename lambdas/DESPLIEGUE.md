# Cómo subir los cambios a AWS

Región `sa-east-1`, API `https://re5gs22uz2.execute-api.sa-east-1.amazonaws.com`. **Sigue el orden:** la web se publica al final.

## 1. Revisar la tabla `USUARIOS`

En DynamoDB, cada vendedor necesita el campo `zona` **igual** (en mayúsculas) al `zona` de sus clientes en `CLIENTES`. A partir de ahora ese campo decide qué clientes ve.

| Usuario | Zona en la app | Zona en la Lambda anterior |
|---|---|---|
| V0009 | DAYANA | CAROLINA |
| V0020 | CARLOS | (no estaba: veía todos) |
| MF | MEDICAL FARMA | (no estaba: veía todos) |

- Si una zona no coincide, corrige el usuario o sus clientes.
- Un vendedor **sin zona no verá ningún cliente**, incluido MF si debía verlos todos.

## 2. Crear las Lambdas nuevas

Con el mismo runtime (Node.js) que las actuales. Cada una lleva dos archivos, `index.mjs` y `token.mjs`, la variable de entorno `TOKEN_SECRET` **con el mismo valor** que ya usa `login`, y el handler `index.handler`. Cada una usa su propio rol de ejecución (el que crea AWS), al que le añades los permisos de la tabla.

| Lambda | Carpeta | Ruta (POST) | Permisos de DynamoDB |
|---|---|---|---|
| `listarUsuarios` | `lambdas/listarUsuarios` | `/listarUsuarios` | `GetItem`, `Scan` en `USUARIOS` |
| `cambiarClave` | `lambdas/cambiarClave` | `/cambiarClave` | `GetItem`, `UpdateItem` en `USUARIOS` |
| `eliminarUsuario` | `lambdas/eliminarUsuario` | `/eliminarUsuario` | `GetItem`, `Scan`, `DeleteItem` en `USUARIOS`; `Scan`, `UpdateItem` en `CLIENTES` |

En `eliminarUsuario`, sube el **tiempo de espera a 30 segundos** (Configuración → General).

**Al eliminar un administrador:** deja de poder gestionar usuarios al instante, pero su sesión aún puede editar clientes y ver reportes hasta 12 horas. Para cortarla ya, cambia `TOKEN_SECRET` en todas las Lambdas (todos tendrán que volver a entrar).

## 3. Modificar las que ya existen

Reemplaza `index.mjs` (el `token.mjs` no cambia).

| Lambda | Carpeta | Qué cambia | Permiso nuevo |
|---|---|---|---|
| Crear usuario | `lambdas/crearUsuario` | Contraseña de 4 o más, zona automática y sin repetir | `GetItem`, `Scan` en `USUARIOS` (además de `PutItem`) |
| `panelclientes` | `lambdas/panelclientes` | La zona sale de `USUARIOS` | `GetItem` en `USUARIOS` |
| `saveVisita` | `lambdas/saveVisita` | Fecha y hora del servidor; exige ubicación | `GetItem` en `USUARIOS` |

La app llama a la de crear usuario en **`/saveUsuario`** (Lambda `saveUsuario`).

Las demás (`login`, `buscar`, `saveCliente`, `editarCliente`, `eliminarCliente`, `reporte`) **no se tocan**.

## 4. API Gateway

- Crea las rutas `POST` nuevas e intégralas con su Lambda.
- CORS igual que las actuales (cabeceras `content-type` y `authorization`). Si tu API usa CORS a nivel de API, ya queda cubierto.
- Recomendado: limita las peticiones de `/login` (Throttling de la ruta), para frenar a quien pruebe contraseñas.

## 5. Publicar la web

`npm run deploy` (o como la publiques hoy).

## 6. Probar con datos inventados

1. Crea el usuario `prueba` con rol Vendedor.
2. Crea un cliente de prueba y asígnaselo.
3. Entra como `prueba`: debe ver solo ese cliente. Guarda una visita.
4. Como administrador, mira el reporte: la hora debe ser la de Colombia.
5. Cambia la contraseña de `prueba` y entra con la nueva.
6. Elimina `prueba`: el cliente debe aparecer en **Sin asignar**.
7. Elimina el cliente de prueba.

Si algo falla, el detalle está en CloudWatch, en los registros de esa Lambda.
