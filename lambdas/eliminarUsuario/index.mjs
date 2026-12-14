import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, DeleteCommand, GetCommand, ScanCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { leerToken } from "./token.mjs";

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));

const responder = (statusCode, cuerpo) => ({ statusCode, body: JSON.stringify(cuerpo) });
const mayus = (t) => (typeof t === "string" ? t.trim().normalize("NFC").toUpperCase() : "");

const leerTodo = async (params) => {
    const items = [];
    let ultima;
    do {
        const data = await ddb.send(new ScanCommand({ ...params, ExclusiveStartKey: ultima }));
        items.push(...data.Items);
        ultima = data.LastEvaluatedKey;
    } while (ultima);
    return items;
};

export const handler = async (event) => {
    try {
        // 🔒 Solo el administrador
        const sesion = leerToken(event);
        if (!sesion) return responder(401, { message: "Inicia sesión" });
        if (sesion.rol !== "admin") return responder(403, { message: "Sin permiso" });
        // Un administrador eliminado no conserva el acceso hasta que venza su token
        const { Item: yo } = await ddb.send(new GetCommand({ TableName: "USUARIOS", Key: { user: sesion.username } }));
        if (yo?.rol !== "admin") return responder(401, { message: "Inicia sesión" });

        const { user } = JSON.parse(event.body);
        if (typeof user !== "string" || !user) return responder(400, { message: "Falta el usuario" });
        if (user === sesion.username) return responder(400, { message: "No puedes eliminar tu propio usuario" });

        const { Item } = await ddb.send(new GetCommand({ TableName: "USUARIOS", Key: { user } }));
        if (!Item) return responder(404, { message: "Ese usuario ya no existe" });

        // Primero se liberan los clientes: si algo falla, el usuario sigue ahí y se puede reintentar
        let liberados = 0;
        const zona = mayus(Item.zona);
        if (Item.rol === "vendedor" && zona) {
            const usuarios = await leerTodo({ TableName: "USUARIOS" });
            if (!usuarios.some((u) => u.user !== user && u.rol === "vendedor" && mayus(u.zona) === zona)) {
                const clientes = await leerTodo({
                    TableName: "CLIENTES",
                    FilterExpression: "zona = :zona",
                    ExpressionAttributeValues: { ":zona": zona },
                });
                for (let i = 0; i < clientes.length; i += 25) {
                    const hechos = await Promise.all(clientes.slice(i, i + 25).map(({ CODIGO }) => ddb.send(new UpdateCommand({
                        TableName: "CLIENTES",
                        Key: { CODIGO },
                        UpdateExpression: "SET zona = :libre",
                        // Si entretanto lo borraron o reasignaron, no se revive ni se pisa
                        ConditionExpression: "zona = :zona",
                        ExpressionAttributeValues: { ":libre": "SIN ASIGNAR", ":zona": zona },
                    })).then(() => 1, (error) => {
                        if (error.name !== "ConditionalCheckFailedException") throw error;
                        return 0;
                    })));
                    liberados += hechos.filter(Boolean).length;
                }
            }
        }

        await ddb.send(new DeleteCommand({ TableName: "USUARIOS", Key: { user } }));

        return responder(200, { message: "Usuario eliminado", liberados });
    } catch (error) {
        console.error(error);
        return responder(500, { message: "Error interno" });
    }
};
