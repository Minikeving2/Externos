# IMPACTOS

Aplicación web para registrar visitas comerciales a clientes. Cumple dos objetivos:

1. **Comprobar las visitas:** cada registro lleva fecha, hora y ubicación GPS.
2. **Cubrir la cartera:** se ve qué clientes faltan por visitar en el mes.

## Funciones

**Vendedor** (desde el celular)

- Registrar una visita: cliente buscado en la base o escrito a mano, tipo de impacto y observación opcionales, y ubicación obligatoria.
- Ver sus clientes y cuáles están pendientes o visitados este mes.
- Conservar el borrador de la visita si vence la sesión o se recarga la página.

**Administrador** (desde el computador)

- Consultar visitas por vendedor y rango de fechas, abrirlas en Google Maps y exportarlas a Excel.
- Crear, editar, reasignar y eliminar clientes.
- Actualizar los clientes desde un Excel con las columnas `CODIGO`, `nombre`, `direccion` y `zona` (las dos últimas opcionales; una celda vacía deja al cliente sin asignar): crea los nuevos, actualiza los existentes y **elimina los que no estén**. Antes muestra los cambios y al confirmar descarga un respaldo.
- Crear usuarios, cambiar contraseñas y eliminarlos. Al eliminar un vendedor, sus clientes quedan **sin asignar**.

No hay modo sin conexión: guardar una visita requiere internet y GPS.

## Tecnologías

| Capa | Tecnología |
|---|---|
| Interfaz | React 19, React Router 7, CSS propio, tipografía Figtree |
| Construcción | Vite 6 |
| Excel | `xlsx` |
| Servidor | AWS Lambda (Node.js) y API Gateway, región `sa-east-1` |
| Base de datos | Amazon DynamoDB |
| Publicación | Cloudflare |

## Estructura

```
src/
  App.jsx           Rutas y protección de navegación por rol
  api.js            Llamadas al servidor y sesión
  formato.js        Formato de textos y fechas
  usuarios.js       Vendedores, zonas y clientes sin asignar
  estilos.css       Estilos
  components/       Pantallas y piezas visuales
lambdas/
  <operación>/      index.mjs (lógica) y token.mjs (firma de la sesión)
  pruebas/          Pruebas con DynamoDB simulado
public/             Iconos
```

## Instalación

Requiere Node.js 22 o posterior y npm.

```bash
npm install
npm run dev
```

| Comando | Para qué |
|---|---|
| `npm run dev` | Abrir la aplicación en modo desarrollo |
| `npm run lint` | Revisar el código |
| `npm test` | Ejecutar las pruebas (no tocan AWS) |
| `npm run build` | Generar la versión de producción en `dist/` |
| `npm run preview` | Probar la versión de producción |

La URL de la API está fija en `src/api.js`. En local se usa **la misma API de producción**: no pruebes con datos reales.

## API

Todas las operaciones son `POST` con cuerpo JSON. Salvo `/login`, requieren `Authorization: Bearer <token>`.

| Ruta | Rol | Entrada | Respuesta |
|---|---|---|---|
| `/buscar` | Con sesión | `{name}` (vacío devuelve todos) | `{clientes}` |
| `/panelclientes` | Vendedor | `{name}` | Clientes de su zona, con estado del mes |
| `/saveVisita` | Vendedor | `{clienteNombre, clienteCodigo, tipoVisita, observacion, latitud, longitud}` | `{RESULT, siguienteContador}` |
| `/editarCliente` | Admin | `{codigo, nombre, zona}` | `{message}` |
| `/eliminarCliente` | Admin | `{codigo}` | `{message}` |
| `/saveUsuario` | Admin | `{user, password, nombre, rol}` | `{message}` |
| `/listarUsuarios` | Admin | `{}` | `{usuarios}` |
| `/cambiarClave` | Admin | `{user, password}` | `{message}` |
| `/eliminarUsuario` | Admin | `{user}` | `{message, liberados}` |

Códigos: `200`/`201` correcto, `400` datos no válidos, `401` sin sesión, `403` sin permiso, `404` no existe, `409` ya existe, `500` error interno.

### Lambdas que no están en este repositorio

`/login`, `/saveCliente` y `/reporte` están desplegadas en AWS, pero su código no está aquí. Esto es lo que la web envía y espera:

| Ruta | Entrada | Respuesta esperada |
|---|---|---|
| `/login` | `{username, password}` | `{username, rol, zona, token}` |
| `/saveCliente` | `{Hoja1: [{CODIGO, nombre, zona}]}` | Sobrescribe si el código ya existe |
| `/reporte` | `{vendedor, fechaInicio, fechaFin}` en DD/MM/AAAA | `{visita1, visita2, ...}` |

## Modelo de datos

| Tabla | Clave | Otros campos |
|---|---|---|
| `USUARIOS` | `user` | `password` (hash `scrypt`), `salt`, `nombre`, `rol` (`admin` o `vendedor`), `zona` |
| `CLIENTES` | `CODIGO` | `nombre`, `zona` (o `SIN ASIGNAR`), `direccion`, `ultimaVisita` |
| `VISITA` | `id` | `fecha`, `hora`, `vendedor`, `clienteCodigo`, `clienteNombre`, `tipoVisita`, `observacion`, `latitud`, `longitud` |
| `CONTADORES` | `id` | `VALOR` (siguiente número de visita) |

- Un vendedor ve los clientes cuya `zona` es igual a la suya. Sin zona no ve ninguno.
- La fecha y la hora de cada visita las pone el servidor, en hora de Colombia.

## Despliegue en AWS

Sigue el orden: la web se publica al final.

1. **Tablas.** Crea las cuatro de arriba. En `CONTADORES` debe existir el registro `VISITA_COUNTER` con `VALOR` numérico.
2. **Lambdas.** Cada una lleva `index.mjs` y `token.mjs`, handler `index.handler` y la variable `TOKEN_SECRET`, con el mismo valor en todas (también en `login`).

   | Carpeta | Permisos de DynamoDB |
   |---|---|
   | `buscar` | `Scan` en CLIENTES |
   | `panelclientes` | `GetItem` en USUARIOS; `Scan` en CLIENTES |
   | `saveVisita` | `GetItem` en USUARIOS; `UpdateItem` en CONTADORES y CLIENTES; `PutItem` en VISITA |
   | `editarCliente` | `UpdateItem` en CLIENTES |
   | `eliminarCliente` | `DeleteItem` en CLIENTES |
   | `crearUsuario` (en AWS: `saveUsuario`) | `GetItem`, `Scan`, `PutItem` en USUARIOS |
   | `listarUsuarios` | `GetItem`, `Scan` en USUARIOS |
   | `cambiarClave` | `GetItem`, `UpdateItem` en USUARIOS |
   | `eliminarUsuario` (tiempo de espera 30 s) | `GetItem`, `Scan`, `DeleteItem` en USUARIOS; `Scan`, `UpdateItem` en CLIENTES |

3. **API Gateway.** Una ruta `POST` por operación, CORS con las cabeceras `content-type` y `authorization`, y límite de peticiones en `/login`.
4. **Web.** En Cloudflare: comando de compilación `npm run build`, carpeta de salida `dist`.
5. **Prueba con datos inventados:** crea un vendedor y un cliente, guarda una visita, revisa que salga en el reporte y elimina ambos.

Para poder revertir, anota antes la versión de cada Lambda y el commit de la web.

## Seguridad

- Las contraseñas se guardan con `scrypt` y sal aleatoria.
- La sesión es un token firmado con HMAC SHA-256 que vence a las 12 horas. Los permisos los valida cada Lambda; la protección de rutas en el navegador solo sirve para navegar.
- Un administrador eliminado pierde de inmediato la gestión de usuarios, pero su token sigue sirviendo para editar clientes hasta que venza. Para cortarlo ya, cambia `TOKEN_SECRET` en todas las Lambdas.
- Los datos se almacenan en AWS, en Brasil. Los términos y el tratamiento de datos (Ley 1581 de 2012) están en la ruta `/terminos` de la aplicación.

## Autor

Creado por Kevin García.
