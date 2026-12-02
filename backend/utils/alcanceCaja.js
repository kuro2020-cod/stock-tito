import { esRolAdmin } from './roles.js';

/**
 * Cada usuario opera y ve solo su propia caja (cada PC entra con su usuario).
 * ADMIN puede pedir `?todas=1` para consultar el total de todas las cajas.
 */
export function verTodasLasCajas(req) {
  if (!esRolAdmin(req.user?.rol)) return false;
  const v = String(req.query?.todas ?? '').trim().toLowerCase();
  return v === '1' || v === 'true';
}

/** `usuario_id` para filtrar listados de caja, o null si se piden todas. */
export function usuarioIdDeCaja(req) {
  if (verTodasLasCajas(req)) return null;
  return req.user?.id ?? -1;
}
