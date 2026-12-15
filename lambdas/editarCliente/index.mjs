import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { leerToken } from "./token.mjs";

const ddbDocClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));

const responder = (statusCode, cuerpo) => ({ statusCode, body: JSON.stringify(cuerpo) });
const limpio = (t) => (typeof t === "string" ? t.trim().normalize("NFC").toUpperCase() : "");

export const handler = async (event) => {
    try {
        // 🔒 Solo el administrador
        const usuario = leerToken(event);
        if (!usuario) return responder(401, { message: "Inicia sesión" });
        if (usuario.rol !== "admin") return responder(403, { message: "Sin permiso" });

        const datos = JSON.parse(event.body);
        const { codigo } = datos;
        const nombre = limpio(datos.nombre);
        const zona = limpio(datos.zona);
        const direccion = limpio(datos.direccion); // opcional: si no llega, se conserva
        if (typeof codigo !== "string" || !codigo || !nombre || !zona) {
            return responder(400, { message: "Faltan el código, el nombre o la zona" });
        }

        // Update (no Put) para conservar ultimaVisita; la condición evita crear clientes nuevos
        await ddbDocClient.send(new UpdateCommand({
            TableName: "CLIENTES",
            Key: { CODIGO: codigo },
            UpdateExpression: "SET nombre = :nombre, zona = :zona" + (direccion ? ", direccion = :direccion" : ""),
            ConditionExpression: "attribute_exists(CODIGO)",
            ExpressionAttributeValues: { ":nombre": nombre, ":zona": zona, ...(direccion && { ":direccion": direccion }) },
        }));

        return responder(200, { message: "Cliente actualizado" });
    } catch (error) {
        if (error.name === "ConditionalCheckFailedException") {
            return responder(404, { message: "Ese cliente ya no existe" });
        }
        console.error(error);
        return responder(500, { message: "Error interno" });
    }
};
