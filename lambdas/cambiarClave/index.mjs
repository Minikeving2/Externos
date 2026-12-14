import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { randomBytes, scryptSync } from "crypto";
import { leerToken } from "./token.mjs";

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));

const responder = (statusCode, cuerpo) => ({ statusCode, body: JSON.stringify(cuerpo) });

export const handler = async (event) => {
    try {
        // 🔒 Solo el administrador
        const sesion = leerToken(event);
        if (!sesion) return responder(401, { message: "Inicia sesión" });
        if (sesion.rol !== "admin") return responder(403, { message: "Sin permiso" });
        // Un administrador eliminado no conserva el acceso hasta que venza su token
        const { Item: yo } = await ddb.send(new GetCommand({ TableName: "USUARIOS", Key: { user: sesion.username } }));
        if (yo?.rol !== "admin") return responder(401, { message: "Inicia sesión" });

        const { user, password } = JSON.parse(event.body);
        if (typeof user !== "string" || !user) return responder(400, { message: "Falta el usuario" });
        if (typeof password !== "string" || password.length < 8) return responder(400, { message: "La contraseña debe tener al menos 8 caracteres" });

        const salt = randomBytes(16).toString("hex");

        await ddb.send(new UpdateCommand({
            TableName: "USUARIOS",
            Key: { user },
            UpdateExpression: "SET #p = :clave, #s = :sal",
            ConditionExpression: "attribute_exists(#u)",
            ExpressionAttributeNames: { "#p": "password", "#s": "salt", "#u": "user" },
            ExpressionAttributeValues: { ":clave": scryptSync(password, salt, 64).toString("hex"), ":sal": salt },
        }));

        return responder(200, { message: "Contraseña cambiada" });
    } catch (error) {
        if (error.name === "ConditionalCheckFailedException") {
            return responder(404, { message: "Ese usuario ya no existe" });
        }
        console.error(error);
        return responder(500, { message: "Error interno" });
    }
};
