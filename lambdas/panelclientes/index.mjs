import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";
import { leerToken } from "./token.mjs";

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));

const responder = (statusCode, cuerpo) => ({ statusCode, body: JSON.stringify(cuerpo) });

export const handler = async (event) => {
  try {
    // 🔒 Solo vendedores
    const usuario = leerToken(event);
    if (!usuario) return responder(401, { message: "Inicia sesión" });
    if (usuario.rol !== "vendedor") return responder(403, { message: "Sin permiso" });

    const { name = "" } = JSON.parse(event.body || "{}");
    const nameUpper = name.normalize("NFC").toUpperCase();

    // La zona se lee al momento: si borran o reasignan al usuario, se nota sin esperar a que venza el token
    const { Item } = await ddb.send(new GetCommand({ TableName: "USUARIOS", Key: { user: usuario.username } }));
    if (!Item) return responder(401, { message: "Inicia sesión" });
    const zonaVendedor = (Item.zona || "").trim().normalize("NFC").toUpperCase();
    // Sin zona no hay clientes: nunca se devuelven todos
    if (!zonaVendedor) return responder(200, { clientes: [] });

    // 📅 Mes actual YYYY-MM, con hora de Colombia
    const yearMonthActual = new Date()
      .toLocaleDateString("en-CA", { timeZone: "America/Bogota" })
      .slice(0, 7);

    let clientes = [];
    let lastKey;

    do {
      const data = await ddb.send(new ScanCommand({
        TableName: "CLIENTES",
        FilterExpression: "contains(nombre, :name) AND zona = :zona",
        ExpressionAttributeValues: { ":name": nameUpper, ":zona": zonaVendedor },
        ExclusiveStartKey: lastKey
      }));

      clientes = clientes.concat(data.Items || []);
      lastKey = data.LastEvaluatedKey;
    } while (lastKey);

    return responder(200, {
      clientes: clientes.map((cliente) => ({
        codigo: cliente.CODIGO,
        nombre: cliente.nombre,
        zona: cliente.zona || "",
        direccion: cliente.direccion || "",
        ultimaVisita: cliente.ultimaVisita || null,
        visita: cliente.ultimaVisita?.slice(0, 7) === yearMonthActual ? "VISITADO" : "NO VISITADO"
      }))
    });
  } catch (error) {
    console.error("Error Lambda:", error);
    return responder(500, { message: "Error interno" });
  }
};
