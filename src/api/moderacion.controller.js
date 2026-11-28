import { sendJson } from './comentarios.controller.js';

export function eliminar(req, res, ctx) {
  const rol = req.headers?.['x-role'];
  const data = ctx.service.eliminar(ctx.params?.id, rol);
  sendJson(res, 200, { success: true, data });
}
