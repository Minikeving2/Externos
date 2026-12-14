import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";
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

        const usuarios = [];
        let ultima;
        do {
            const data = await ddb.send(new ScanCommand({ TableName: "USUARIOS", ExclusiveStartKey: ultima }));
            // Campo por campo: la contraseña y la sal nunca salen
            usuarios.push(...data.Items.map(({ user, nombre = "", zona = "", rol }) => ({ user, nombre, zona, rol })));
            ultima = data.LastEvaluatedKey;
        } while (ultima);

        return responder(200, { usuarios });
    } catch (error) {
        console.error(error);
        return responder(500, { message: "Error interno" });
    }
};
