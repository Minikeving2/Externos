import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, DeleteCommand } from "@aws-sdk/lib-dynamodb";
import { leerToken } from "./token.mjs";

const ddbDocClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));

const responder = (statusCode, cuerpo) => ({ statusCode, body: JSON.stringify(cuerpo) });

export const handler = async (event) => {
    try {
        // 🔒 Solo el administrador
        const usuario = leerToken(event);
        if (!usuario) return responder(401, { message: "Inicia sesión" });
        if (usuario.rol !== "admin") return responder(403, { message: "Sin permiso" });

        const { codigo } = JSON.parse(event.body);
        if (typeof codigo !== "string" || !codigo) return responder(400, { message: "Falta el código" });

        await ddbDocClient.send(new DeleteCommand({
            TableName: "CLIENTES",
            Key: { CODIGO: codigo },
            ConditionExpression: "attribute_exists(CODIGO)",
        }));

        return responder(200, { message: "Cliente eliminado" });
    } catch (error) {
        if (error.name === "ConditionalCheckFailedException") {
            return responder(404, { message: "Ese cliente ya no existe" });
        }
        console.error(error);
        return responder(500, { message: "Error interno" });
    }
};
