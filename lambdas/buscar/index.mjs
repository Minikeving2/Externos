import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, ScanCommand } from "@aws-sdk/lib-dynamodb";
import { leerToken } from "./token.mjs";

const ddbDocClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));

const responder = (statusCode, cuerpo) => ({ statusCode, body: JSON.stringify(cuerpo) });

export const handler = async (event) => {
    try {
        // 🔒 Cualquier usuario con sesión
        if (!leerToken(event)) return responder(401, { message: "Inicia sesión" });

        const { name } = JSON.parse(event.body);
        const nameUpper = name.normalize("NFC").toUpperCase();

        // Sin texto se devuelven todos (lo usa la lista del admin)
        const params = {
            TableName: "CLIENTES",
            ...(nameUpper && {
                FilterExpression: "contains(nombre, :name)",
                ExpressionAttributeValues: { ":name": nameUpper },
            }),
        };

        let data;
        let allItems = [];
        do {
            data = await ddbDocClient.send(new ScanCommand(params));
            allItems = allItems.concat(data.Items);
            params.ExclusiveStartKey = data.LastEvaluatedKey;
        } while (data.LastEvaluatedKey);

        if (allItems.length === 0) return responder(200, {});

        return responder(200, {
            clientes: allItems.map((cliente) => ({
                codigo: cliente.CODIGO,
                nombre: cliente.nombre,
                zona: cliente.zona,
                direccion: cliente.direccion,
                ultimaVisita: cliente.ultimaVisita,
            })),
        });
    } catch (error) {
        console.error(error);
        return responder(500, { message: "Error interno" });
    }
};
