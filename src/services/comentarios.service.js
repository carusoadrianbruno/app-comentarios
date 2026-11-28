export class ComentariosService {
  constructor(db) {
    this.db = db;
  }

  crearComentario({ autor, contenido }) {
    if (!autor || typeof autor !== 'string' || autor.trim() === '') {
      throw new Error('RN-004: El autor es obligatorio.');
    }
    if (!contenido || typeof contenido !== 'string' || contenido.trim() === '') {
      throw new Error('RN-002: El contenido no puede estar vacío.');
    }
    if (contenido.length > 500) {
      throw new Error('RN-001: El mensaje no puede superar los 500 caracteres.');
    }

    const fecha = new Date().toISOString();
    const stmt = this.db.prepare(
      'INSERT INTO comentarios (autor, contenido, fecha, parent_id) VALUES (?, ?, ?, NULL)'
    );
    const res = stmt.run(autor.trim(), contenido.trim(), fecha);
    return {
      id: Number(res.lastInsertRowid),
      autor: autor.trim(),
      contenido: contenido.trim(),
      fecha,
      parent_id: null
    };
  }

  crearRespuesta({ parent_id, autor, contenido }) {
    if (!autor || typeof autor !== 'string' || autor.trim() === '') {
      throw new Error('RN-004: El autor es obligatorio.');
    }
    if (!contenido || typeof contenido !== 'string' || contenido.trim() === '') {
      throw new Error('RN-002: El contenido no puede estar vacío.');
    }
    if (contenido.length > 500) {
      throw new Error('RN-001: El mensaje no puede superar los 500 caracteres.');
    }
    if (!parent_id) {
      throw new Error('F-RES-001: Debe especificarse un comentario padre.');
    }

    // Validación de existencia y restricción de nivel único (RN-003)
    const stmtPadre = this.db.prepare('SELECT id, parent_id FROM comentarios WHERE id = ?');
    const padre = stmtPadre.get(parent_id);
    if (!padre) {
      throw new Error('F-RES-001: El comentario padre no existe.');
    }
    if (padre.parent_id !== null) {
      throw new Error('RN-003: No se permite responder a una respuesta. Solo se admite un nivel de anidamiento.');
    }

    const fecha = new Date().toISOString();
    const stmt = this.db.prepare(
      'INSERT INTO comentarios (autor, contenido, fecha, parent_id) VALUES (?, ?, ?, ?)'
    );
    const res = stmt.run(autor.trim(), contenido.trim(), fecha, parent_id);
    return {
      id: Number(res.lastInsertRowid),
      autor: autor.trim(),
      contenido: contenido.trim(),
      fecha,
      parent_id
    };
  }

  listar() {
    const stmtComentarios = this.db.prepare(
      'SELECT * FROM comentarios WHERE parent_id IS NULL ORDER BY id DESC'
    );
    const comentarios = stmtComentarios.all();

    const stmtRespuestas = this.db.prepare(
      'SELECT * FROM comentarios WHERE parent_id IS NOT NULL ORDER BY id ASC'
    );
    const respuestas = stmtRespuestas.all();

    return comentarios.map(c => ({
      ...c,
      respuestas: respuestas.filter(r => r.parent_id === c.id)
    }));
  }
}
