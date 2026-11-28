import { DomainError, parsePositiveId, validarMensaje } from '../models/comentario.model.js';

export class ComentariosService {
  constructor(db) {
    this.db = db;
  }

  crearComentario({ autor, contenido } = {}) {
    const { autor: autorLimpio, contenido: contenidoLimpio } = validarMensaje({ autor, contenido });
    const fecha = new Date().toISOString();

    const stmt = this.db.prepare(
      'INSERT INTO comentarios (autor, contenido, fecha, parent_id) VALUES (?, ?, ?, NULL)'
    );
    const res = stmt.run(autorLimpio, contenidoLimpio, fecha);

    return {
      id: Number(res.lastInsertRowid),
      autor: autorLimpio,
      contenido: contenidoLimpio,
      fecha,
      parent_id: null
    };
  }

  crearRespuesta({ parent_id, autor, contenido } = {}) {
    const { autor: autorLimpio, contenido: contenidoLimpio } = validarMensaje({ autor, contenido });
    const pid = parsePositiveId(parent_id);
    if (pid === null) {
      throw new DomainError('F-RES-001', 'Debe especificarse un comentario padre válido.', 400);
    }

    const padre = this.db.prepare('SELECT id, parent_id FROM comentarios WHERE id = ?').get(pid);
    if (!padre) {
      throw new DomainError('F-RES-001', 'El comentario padre no existe.', 404);
    }
    if (padre.parent_id !== null) {
      throw new DomainError(
        'RN-003',
        'No se permite responder a una respuesta. Solo se admite un nivel de anidamiento.',
        400
      );
    }

    const fecha = new Date().toISOString();
    const stmt = this.db.prepare(
      'INSERT INTO comentarios (autor, contenido, fecha, parent_id) VALUES (?, ?, ?, ?)'
    );
    const res = stmt.run(autorLimpio, contenidoLimpio, fecha, pid);

    return {
      id: Number(res.lastInsertRowid),
      autor: autorLimpio,
      contenido: contenidoLimpio,
      fecha,
      parent_id: pid
    };
  }

  listar() {
    const comentarios = this.db
      .prepare('SELECT * FROM comentarios WHERE parent_id IS NULL ORDER BY fecha DESC, id DESC')
      .all();

    const respuestas = this.db
      .prepare('SELECT * FROM comentarios WHERE parent_id IS NOT NULL ORDER BY fecha ASC, id ASC')
      .all();

    const respuestasPorPadre = new Map();
    for (const r of respuestas) {
      const item = { ...r };
      const grupo = respuestasPorPadre.get(item.parent_id);
      if (grupo) {
        grupo.push(item);
      } else {
        respuestasPorPadre.set(item.parent_id, [item]);
      }
    }

    return comentarios.map((c) => ({
      ...c,
      respuestas: respuestasPorPadre.get(c.id) ?? []
    }));
  }

  eliminar(id, rol) {
    if (rol !== 'Moderador') {
      throw new DomainError(
        'RN-005',
        'Se requiere el header X-Role: Moderador para eliminar comentarios.',
        403
      );
    }

    const cid = parsePositiveId(id);
    if (cid === null) {
      throw new DomainError('F-MOD-001', 'Debe especificarse un ID de comentario válido.', 400);
    }

    const existente = this.db.prepare('SELECT id FROM comentarios WHERE id = ?').get(cid);
    if (!existente) {
      throw new DomainError('F-MOD-001', 'El comentario no existe.', 404);
    }

    const row = this.db
      .prepare('SELECT COUNT(*) AS total FROM comentarios WHERE parent_id = ?')
      .get(cid);

    this.db.prepare('DELETE FROM comentarios WHERE id = ?').run(cid);

    return {
      id: cid,
      respuestasEliminadas: Number(row.total)
    };
  }
}
