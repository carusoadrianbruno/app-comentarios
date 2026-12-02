import { listar, crear, sendJson } from './comentarios.controller.js';
import { eliminar } from './moderacion.controller.js';

const DELETE_COMMENT_RE = /^\/api\/comentarios\/([^/]+)$/;

export async function handleApiRoute(req, res, { pathname, service, readJsonBody }) {
  if (req.method === 'GET' && pathname === '/api/comentarios') {
    listar(req, res, { service });
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/comentarios') {
    const body = await readJsonBody(req);
    crear(req, res, { service, body });
    return true;
  }

  if (req.method === 'DELETE') {
    const match = pathname.match(DELETE_COMMENT_RE);
    if (match) {
      eliminar(req, res, { service, params: { id: match[1] } });
      return true;
    }
  }

  if (pathname === '/api' || pathname.startsWith('/api/')) {
    sendJson(res, 404, {
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'Ruta no encontrada.'
      }
    });
    return true;
  }

  return false;
}
