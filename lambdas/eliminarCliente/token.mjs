import { createHmac, timingSafeEqual } from 'node:crypto';

const firmar = (datos) =>
  createHmac('sha256', process.env.TOKEN_SECRET).update(datos).digest('base64url');

export const crearToken = (usuario) => {
  const datos = Buffer.from(
    JSON.stringify({ ...usuario, exp: Date.now() + 12 * 3600 * 1000 })
  ).toString('base64url');
  return `${datos}.${firmar(datos)}`;
};

export const leerToken = (event) => {
  const header = event.headers?.authorization ?? event.headers?.Authorization ?? '';
  const [datos, firma] = header.replace('Bearer ', '').split('.');
  if (!datos || !firma) return null;
  const a = Buffer.from(firma), b = Buffer.from(firmar(datos));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const usuario = JSON.parse(Buffer.from(datos, 'base64url'));
  return usuario.exp > Date.now() ? usuario : null;
};
