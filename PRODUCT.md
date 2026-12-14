# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Vendedor:** registra cada visita comercial en la calle, desde su celular, y revisa cuáles de sus clientes ya visitó en el mes.
- **Administrador:** desde un computador, consulta las visitas, las exporta a Excel y mantiene la lista de clientes.

## Product Purpose

Impactos registra las visitas comerciales a clientes. Tiene dos objetivos de igual peso:

1. **Comprobar las visitas:** saber que el vendedor estuvo donde dice, con fecha, hora y ubicación.
2. **Cubrir la cartera:** que cada cliente sea visitado en el mes y se vea quién falta.

## Operating Context

- El vendedor elige el cliente (de la base o escrito a mano), marca opcionalmente el tipo (recaudo cartera, cliente contado, cliente nuevo, check list u otro), escribe una observación y guarda. La ubicación del dispositivo es obligatoria.
- El administrador filtra por vendedor y rango de fechas, abre cada ubicación en Google Maps y descarga el reporte en Excel.
- El administrador crea, edita, reasigna y elimina clientes.

## Capabilities and Constraints

- React + Vite, con backend en AWS (API Gateway, Lambda, DynamoDB). El inicio de sesión usa un token y los roles son `admin` y `vendedor`.
- Guardar una visita requiere conexión y GPS. No hay modo sin conexión.
- Cada cliente tiene código, nombre y zona (la zona es el vendedor asignado). La lista de vendedores está fija en `src/vendedores.js`.
- Terminología: «visita», «impacto», «cliente», «vendedor», «zona».
- Interfaz en español; las fechas usan formato `es-CO` (DD/MM/AAAA).

## Brand Commitments

Se conservan el nombre **IMPACTOS**, el color azul actual y la tipografía Figtree (`src/estilos.css`, `src/assets/fonts/`).

## Evidence on Hand

- Aplicación en funcionamiento en `src/`.
- Maquetas de acceso, vendedor y administrador en `docs/maquetas.html`.
- No hay testimonios, métricas ni casos de estudio; no inventarlos.

## Product Principles

_Inferidos del código; pendientes de confirmar._

1. Registrar una visita debe tomar pocos toques en el celular.
2. El registro debe servir como prueba: fecha, hora y ubicación no se escriben a mano.
3. Lo pendiente del mes debe verse tan claro como lo ya visitado.
4. Las acciones que borran datos piden confirmación.
5. Los errores de conexión, GPS o servidor se explican en lenguaje claro y dicen qué hacer.
