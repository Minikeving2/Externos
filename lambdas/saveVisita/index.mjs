import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { leerToken } from "./token.mjs";

const ddbDocClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));

const responder = (statusCode, cuerpo) => ({ statusCode, body: JSON.stringify(cuerpo) });

// Limpiar valores vacíos (IMPORTANTE para DynamoDB)
const limpiarObjeto = (obj) => {
  Object.keys(obj).forEach((key) => {
    if (obj[key] === "" || obj[key] === null || obj[key] === undefined) {
      delete obj[key];
    }
  });
};

export const handler = async (event) => {
  try {
    // 🔒 Solo vendedores
    const usuario = leerToken(event);
    if (!usuario) return responder(401, { message: "Inicia sesión" });
    if (usuario.rol !== "vendedor") return responder(403, { message: "Sin permiso" });

    const visitaData = JSON.parse(event.body);

    const { Item } = await ddbDocClient.send(new GetCommand({ TableName: "USUARIOS", Key: { user: usuario.username } }));
    if (!Item) return responder(401, { message: "Inicia sesión" });

    const { latitud, longitud } = visitaData;
    const valida = (n, max) => Number.isFinite(n) && Math.abs(n) <= max;
    if (!valida(latitud, 90) || !valida(longitud, 180)) {
      return responder(400, { message: "Falta la ubicación" });
    }

    // La fecha y la hora las pone el servidor: el reloj del celular se puede cambiar
    const ahora = new Date();
    const timeZone = "America/Bogota";
    visitaData.fecha = ahora.toLocaleDateString("en-CA", { timeZone });
    visitaData.hora = ahora.toLocaleTimeString("en-GB", { timeZone, hour: "2-digit", minute: "2-digit" });

    // Tomar el número y aumentar el contador en un solo paso
    const contador = await ddbDocClient.send(new UpdateCommand({
      TableName: "CONTADORES",
      Key: { id: "VISITA_COUNTER" },
      UpdateExpression: "SET VALOR = VALOR + :uno",
      ConditionExpression: "attribute_exists(VALOR)",
      ExpressionAttributeValues: { ":uno": 1 },
      ReturnValues: "UPDATED_OLD",
    }));
    const numero = contador.Attributes.VALOR;

    const visitaRegistro = {
      ...visitaData,
      id: numero.toString(),
      vendedor: usuario.username, // sale del token, no de la web
    };

    limpiarObjeto(visitaRegistro);

    await ddbDocClient.send(new PutCommand({ TableName: "VISITA", Item: visitaRegistro }));

    // Si el código no existe, se crea: administración los revisa después
    if (visitaRegistro.clienteCodigo) {
      try {
        await ddbDocClient.send(new UpdateCommand({
          TableName: "CLIENTES",
          Key: { CODIGO: visitaRegistro.clienteCodigo },
          UpdateExpression: "SET ultimaVisita = :fecha",
          ExpressionAttributeValues: { ":fecha": visitaRegistro.fecha },
        }));
      } catch (error) {
        // La visita ya quedó guardada: no fallar, para que no la guarden dos veces
        console.error("No se actualizó el cliente:", error);
      }
    }

    return responder(200, { RESULT: visitaRegistro, siguienteContador: numero + 1 });
  } catch (error) {
    console.error("Error:", error);
    return responder(500, { message: "Error interno" });
  }
};
