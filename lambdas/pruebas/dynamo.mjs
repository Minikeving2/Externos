// DynamoDB simulado: ninguna prueba sale a AWS
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { crearToken } from "../buscar/token.mjs";

process.env.TOKEN_SECRET = "prueba";

export const simular = (responder = () => ({})) => {
  const llamadas = [];
  DynamoDBDocumentClient.prototype.send = async ({ constructor, input }) => {
    const llamada = { comando: constructor.name.replace("Command", ""), input: structuredClone(input) };
    llamadas.push(llamada);
    return responder(llamada.comando, llamada.input) ?? {};
  };
  return llamadas;
};

export const evento = (cuerpo, usuario) => ({
  headers: usuario ? { authorization: `Bearer ${crearToken(usuario)}` } : {},
  body: JSON.stringify(cuerpo),
});
