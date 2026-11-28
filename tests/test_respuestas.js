import assert from 'node:assert/strict';
import { initDb } from '../src/db/db.js';
import { ComentariosService } from '../src/services/comentarios.service.js';

console.log('--- Iniciando suite de pruebas F-RES-001 (App de Comentarios) ---');

const db = initDb(':memory:');
const service = new ComentariosService(db);

// Prueba 1: Crear comentario principal
const c1 = service.crearComentario({
  autor: 'Adrian',
  contenido: 'Primer comentario principal de prueba para el hilo.'
});
assert.equal(c1.id, 1, 'El comentario debe tener ID 1');
assert.equal(c1.parent_id, null, 'El comentario principal debe tener parent_id nulo');
console.log('✔ Prueba 1 PASÓ: Creación de comentario principal base');

// Prueba 2: Crear respuesta válida (F-RES-001 / CA-1)
const r1 = service.crearRespuesta({
  parent_id: c1.id,
  autor: 'Caru',
  contenido: 'Esta es una respuesta directa al comentario principal.'
});
assert.equal(r1.parent_id, c1.id, 'La respuesta debe estar vinculada al parent_id correcto');
console.log('✔ Prueba 2 PASÓ: Creación de respuesta asociada al comentario padre');

// Prueba 3: Listar con anidamiento jerárquico (D-01)
const lista = service.listar();
assert.equal(lista.length, 1, 'Debe haber un comentario principal');
assert.equal(lista[0].respuestas.length, 1, 'El comentario debe contener su respuesta anidada');
assert.equal(lista[0].respuestas[0].autor, 'Caru', 'El autor de la respuesta debe coincidir');
console.log('✔ Prueba 3 PASÓ: Listado jerárquico con anidamiento visual');

// Prueba 4: Rechazar anidamiento profundo / responder a una respuesta (RN-003 / CA-2)
assert.throws(
  () => {
    service.crearRespuesta({
      parent_id: r1.id, // Intentar responder a la respuesta
      autor: 'Tercero',
      contenido: 'Intento inválido de segundo nivel de anidamiento.'
    });
  },
  /RN-003/,
  'Debe lanzar error RN-003 al intentar responder a una respuesta'
);
console.log('✔ Prueba 4 PASÓ: Rechazo de segundo nivel de anidamiento (RN-003 / CA-2)');

// Prueba 5: Rechazar respuesta a padre inexistente
assert.throws(
  () => {
    service.crearRespuesta({
      parent_id: 9999,
      autor: 'Fantasma',
      contenido: 'Respuesta a un comentario que no existe.'
    });
  },
  /F-RES-001/,
  'Debe rechazar respuesta si el padre no existe'
);
console.log('✔ Prueba 5 PASÓ: Rechazo de respuesta con parent_id inexistente');

// Prueba 6: Validaciones de longitud y vacío (RN-001 / RN-002)
assert.throws(
  () => {
    service.crearRespuesta({
      parent_id: c1.id,
      autor: 'Adrian',
      contenido: '   '
    });
  },
  /RN-002/,
  'Debe rechazar contenido vacío o de solo espacios'
);

assert.throws(
  () => {
    service.crearRespuesta({
      parent_id: c1.id,
      autor: 'Adrian',
      contenido: 'a'.repeat(501)
    });
  },
  /RN-001/,
  'Debe rechazar contenido superior a 500 caracteres'
);
console.log('✔ Prueba 6 PASÓ: Validaciones RN-001 (máx 500) y RN-002 (no vacío)');

console.log('--- Todas las pruebas (6/6) PASARON satisfactoriamente (EXIT 0) ---');
