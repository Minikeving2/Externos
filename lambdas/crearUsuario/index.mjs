import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";
import { randomBytes, scryptSync } from "crypto";
import { leerToken } from "./token.mjs";

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));

const responder = (statusCode, cuerpo) => ({ statusCode, body: JSON.stringify(cuerpo) });
const texto = (t) => (typeof t === "string" ? t.trim().normalize("NFC") : "");

// La zona une al vendedor con sus clientes: no puede haber dos iguales
const zonaOcupada = async (zona) => {
    let ultima;
    do {
        const data = await ddb.send(new ScanCommand({ TableName: "USUARIOS", ExclusiveStartKey: ultima }));
        if (data.Items.some((u) => u.rol === "vendedor" && texto(u.zona).toUpperCase() === zona)) return true;
        ultima = data.LastEvaluatedKey;
    } while (ultima);
    return false;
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

        const datos = JSON.parse(event.body);
        const { password, rol } = datos;
        const user = texto(datos.user);
        const nombre = texto(datos.nombre);
        const zona = rol === "vendedor" ? nombre.toUpperCase() : "";

        if (!user || /\s/.test(user)) return responder(400, { message: "El usuario no puede estar vacío ni tener espacios" });
        if (typeof password !== "string" || password.length < 8) return responder(400, { message: "La contraseña debe tener al menos 8 caracteres" });
        if (!["admin", "vendedor"].includes(rol)) return responder(400, { message: "El rol no es admin ni vendedor" });
        if (!nombre || zona === "SIN ASIGNAR") return responder(400, { message: "Escribe un nombre válido" });
        if (zona && await zonaOcupada(zona)) return responder(409, { message: "Ya hay un vendedor con ese nombre" });

        const salt = randomBytes(16).toString("hex");

        await ddb.send(new PutCommand({
            TableName: "USUARIOS",
            Item: { user, password: scryptSync(password, salt, 64).toString("hex"), salt, nombre, zona, rol },
            // No pisar un usuario que ya existe
            ConditionExpression: "attribute_not_exists(#u)",
            ExpressionAttributeNames: { "#u": "user" },
        }));

        return responder(201, { message: "Usuario creado correctamente" });
    } catch (error) {
        if (error.name === "ConditionalCheckFailedException") {
            return responder(409, { message: "Ese usuario ya existe" });
        }
        console.error(error);
        return responder(500, { message: "Error interno" });
    }
};
