import { DomainError, parsePositiveId } from '../models/comentario.model.js';

export function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function isPlainObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function listar(req, res, ctx) {
  const data = ctx.service.listar();
  sendJson(res, 200, { success: true, data });
}

export function crear(req, res, ctx) {
  const { body, service } = ctx;
  if (!isPlainObject(body)) {
    throw new DomainError('BAD_JSON', 'El cuerpo debe ser un objeto JSON válido.', 400);
  }

  let data;
  if (body.parent_id === undefined || body.parent_id === null) {
    data = service.crearComentario({
      autor: body.autor,
      contenido: body.contenido
    });
  } else {
    const pid = parsePositiveId(body.parent_id);
    if (pid === null) {
      throw new DomainError('F-RES-001', 'Debe especificarse un comentario padre válido.', 400);
    }
    data = service.crearRespuesta({
      parent_id: pid,
      autor: body.autor,
      contenido: body.contenido
    });
  }

  sendJson(res, 201, { success: true, data });
}
