import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { initDb } from '../src/db/db.js';
import { ComentariosService } from '../src/services/comentarios.service.js';
import { DomainError } from '../src/models/comentario.model.js';

console.log('--- Iniciando suite de reglas de dominio (test_reglas.js) ---');

const db = initDb(':memory:');
const service = new ComentariosService(db);

try {
  // 1. 500 emojis '😀' (1000 UTF-16 code units, 500 code points) debe pasar tanto JS como SQLite CHECK
  const emojis500 = '😀'.repeat(500);
  const cEmoji500 = service.crearComentario({
    autor: 'UnicodeUser',
    contenido: emojis500
  });
  assert.equal(Array.from(cEmoji500.contenido).length, 500);
  console.log('✔ Regla 1 PASÓ: 500 emojis 😀 aceptados en modelo y SQLite CHECK');

  // 2. 501 emojis '😀' debe fallar con RN-001 (status 400)
  assert.throws(
    () => service.crearComentario({ autor: 'UnicodeUser', contenido: '😀'.repeat(501) }),
    (err) => err instanceof DomainError && err.code === 'RN-001' && err.status === 400
  );
  console.log('✔ Regla 2 PASÓ: 501 emojis 😀 rechazados con RN-001 (400)');

  // 3. 498 chars + 5 espacios alrededor debe pasar tras trim()
  const cTrimOk = service.crearComentario({
    autor: '  Caru  ',
    contenido: `  ${'x'.repeat(498)}   `
  });
  assert.equal(cTrimOk.autor, 'Caru');
  assert.equal(cTrimOk.contenido.length, 498);
  console.log('✔ Regla 3 PASÓ: 498 caracteres + 5 espacios aceptados tras trim()');

  // 4. Autor vacío o > 80 caracteres -> RN-004 (400), y contenido vacío en crearComentario -> RN-002 (400)
  for (const autorInvalido of ['', '   ', null, undefined, 'a'.repeat(81), '😀'.repeat(81)]) {
    assert.throws(
      () => service.crearComentario({ autor: autorInvalido, contenido: 'Texto válido' }),
      (err) => err instanceof DomainError && err.code === 'RN-004' && err.status === 400
    );
  }
  for (const contenidoInvalido of ['', '   ', null, undefined, 123]) {
    assert.throws(
      () => service.crearComentario({ autor: 'Caru', contenido: contenidoInvalido }),
      (err) => err instanceof DomainError && err.code === 'RN-002' && err.status === 400
    );
  }
  const cAutor80 = service.crearComentario({ autor: '😀'.repeat(80), contenido: 'Autor 80 ok' });
  assert.equal(Array.from(cAutor80.autor).length, 80);
  console.log('✔ Regla 4 PASÓ: Validaciones RN-004 (autor obligatorio/máx 80) y RN-002 (contenido no vacío)');

  // 5. Eliminar sin rol Moderador -> RN-005 (403)
  assert.throws(
    () => service.eliminar(cEmoji500.id, undefined),
    (err) => err instanceof DomainError && err.code === 'RN-005' && err.status === 403
  );
  assert.throws(
    () => service.eliminar(cEmoji500.id, 'Lector'),
    (err) => err instanceof DomainError && err.code === 'RN-005' && err.status === 403
  );
  console.log('✔ Regla 5 PASÓ: Eliminación sin rol Moderador rechazada con RN-005 (403)');

  // 6. Eliminar con rol Moderador borra comentario + respuestas en cascada (SELECT COUNT(*) = 0)
  const cPadre = service.crearComentario({ autor: 'ModTest', contenido: 'Comentario a borrar' });
  service.crearRespuesta({ parent_id: cPadre.id, autor: 'Resp1', contenido: 'Respuesta 1' });
  service.crearRespuesta({ parent_id: cPadre.id, autor: 'Resp2', contenido: 'Respuesta 2' });

  const borrado = service.eliminar(cPadre.id, 'Moderador');
  assert.equal(borrado.id, cPadre.id);
  assert.equal(borrado.respuestasEliminadas, 2);

  const countRow = db
    .prepare('SELECT COUNT(*) AS total FROM comentarios WHERE id = ? OR parent_id = ?')
    .get(cPadre.id, cPadre.id);
  assert.equal(Number(countRow.total), 0);
  console.log('✔ Regla 6 PASÓ: Eliminación en cascada con Moderador borra padre e hijas');

  // 7. listar() ordena por fecha DESC (más reciente primero)
  db.exec('DELETE FROM comentarios');
  const cViejo = service.crearComentario({ autor: 'Primero', contenido: 'Más antiguo' });
  const cNuevo = service.crearComentario({ autor: 'Segundo', contenido: 'Más reciente' });
  // Forzar fechas explícitas: cViejo posterior en ID no, pero si invertimos fechas verificamos ORDER BY fecha DESC
  db.prepare('UPDATE comentarios SET fecha = ? WHERE id = ?').run('2026-01-01T10:00:00.000Z', cNuevo.id);
  db.prepare('UPDATE comentarios SET fecha = ? WHERE id = ?').run('2026-01-02T10:00:00.000Z', cViejo.id);

  const lista = service.listar();
  assert.equal(lista.length, 2);
  assert.equal(lista[0].id, cViejo.id);
  assert.equal(lista[1].id, cNuevo.id);
  console.log('✔ Regla 7 PASÓ: listar() ordena comentarios por fecha DESC');

  // 8. eliminar() con ID inválido -> 400 F-MOD-001, ID inexistente -> 404 F-MOD-001
  assert.throws(
    () => service.eliminar('abc', 'Moderador'),
    (err) => err instanceof DomainError && err.code === 'F-MOD-001' && err.status === 400
  );
  assert.throws(
    () => service.eliminar(99999, 'Moderador'),
    (err) => err instanceof DomainError && err.code === 'F-MOD-001' && err.status === 404
  );

  // 9. initDb con ruta en disco crea carpeta padre e inicializa esquema idempotente
  const tmpDiskDir = mkdtempSync(join(tmpdir(), 'app-comentarios-db-'));
  const diskDbPath = join(tmpDiskDir, 'nested', 'comentarios.db');
  const diskDb = initDb(diskDbPath);
  try {
    assert.equal(existsSync(diskDbPath), true);
  } finally {
    diskDb.close();
    rmSync(tmpDiskDir, { recursive: true, force: true });
  }
  console.log('✔ Regla 8 PASÓ: IDs de eliminación inválidos/inexistentes y persistencia en disco');

  assert.equal('falla-controlada-s12', 'ok', 'Demostracion controlada S12: bloqueo de gate en PR');
  console.log('--- Todas las pruebas de reglas PASARON satisfactoriamente ---');
} finally {
  db.close();
}
