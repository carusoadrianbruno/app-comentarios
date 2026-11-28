import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/server.js';

const ISO_UTC_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

async function runApiTests() {
  console.log('--- Iniciando suite de integración HTTP (test_api.js) ---');

  const tmpDir = mkdtempSync(join(tmpdir(), 'app-comentarios-api-'));
  writeFileSync(join(tmpDir, 'index.html'), '<!doctype html><html><body>OK</body></html>', 'utf8');

  const { server, db } = createApp({ dbPath: ':memory:', publicDir: tmpDir });

  try {
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    // 1. GET /api/comentarios vacío -> 200 y headers de seguridad
    {
      const res = await fetch(`${baseUrl}/api/comentarios`);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get('content-security-policy'), "default-src 'self'");
      assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(res.headers.get('cache-control'), 'no-store');
      const body = await res.json();
      assert.deepEqual(body, { success: true, data: [] });
      console.log('✔ API 1 PASÓ: GET /api/comentarios vacío -> 200 y headers');
    }

    // 2. POST /api/comentarios válido -> 201 con sobre exacto e ISO UTC
    let comentarioPrincipal;
    {
      const res = await fetch(`${baseUrl}/api/comentarios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ autor: 'Adrian', contenido: 'Comentario HTTP válido' })
      });
      assert.equal(res.status, 201);
      const body = await res.json();
      assert.equal(body.success, true);
      assert.equal(typeof body.data.id, 'number');
      assert.equal(body.data.autor, 'Adrian');
      assert.equal(body.data.contenido, 'Comentario HTTP válido');
      assert.equal(body.data.parent_id, null);
      assert.match(body.data.fecha, ISO_UTC_RE);
      comentarioPrincipal = body.data;
      console.log('✔ API 2 PASÓ: POST /api/comentarios -> 201 con sobre e ISO UTC');
    }

    // 3. POST /api/comentarios > 500 caracteres -> 400 RN-001
    {
      const res = await fetch(`${baseUrl}/api/comentarios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ autor: 'Adrian', contenido: 'a'.repeat(501) })
      });
      assert.equal(res.status, 400);
      const body = await res.json();
      assert.equal(body.success, false);
      assert.equal(body.error.code, 'RN-001');
      console.log('✔ API 3 PASÓ: POST 501 chars -> 400 RN-001');
    }

    // 4. POST /api/comentarios solo espacios -> 400 RN-002
    {
      const res = await fetch(`${baseUrl}/api/comentarios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ autor: 'Adrian', contenido: '    ' })
      });
      assert.equal(res.status, 400);
      const body = await res.json();
      assert.equal(body.success, false);
      assert.equal(body.error.code, 'RN-002');
      console.log('✔ API 4 PASÓ: POST solo espacios -> 400 RN-002');
    }

    // 5. POST /api/comentarios respuesta válida -> 201
    let respuesta;
    {
      const res = await fetch(`${baseUrl}/api/comentarios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          parent_id: comentarioPrincipal.id,
          autor: 'Caru',
          contenido: 'Respuesta directa válida'
        })
      });
      assert.equal(res.status, 201);
      const body = await res.json();
      assert.equal(body.success, true);
      assert.equal(body.data.parent_id, comentarioPrincipal.id);
      respuesta = body.data;
      console.log('✔ API 5 PASÓ: POST respuesta válida -> 201');
    }

    // 6. POST /api/comentarios respuesta a respuesta -> 400 RN-003
    {
      const res = await fetch(`${baseUrl}/api/comentarios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          parent_id: respuesta.id,
          autor: 'Tercero',
          contenido: 'Segundo nivel prohibido'
        })
      });
      assert.equal(res.status, 400);
      const body = await res.json();
      assert.equal(body.success, false);
      assert.equal(body.error.code, 'RN-003');
      console.log('✔ API 6 PASÓ: POST respuesta a respuesta -> 400 RN-003');
    }

    // 7. POST /api/comentarios padre 9999 -> 404 exacto
    {
      const res = await fetch(`${baseUrl}/api/comentarios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          parent_id: 9999,
          autor: 'Fantasma',
          contenido: 'Padre inexistente'
        })
      });
      assert.equal(res.status, 404);
      const body = await res.json();
      assert.deepEqual(body, {
        success: false,
        error: {
          code: 'F-RES-001',
          message: 'El comentario padre no existe.'
        }
      });
      console.log('✔ API 7 PASÓ: POST padre 9999 -> 404 F-RES-001');
    }

    // 8. DELETE sin header X-Role -> 403 RN-005
    {
      const res = await fetch(`${baseUrl}/api/comentarios/${comentarioPrincipal.id}`, {
        method: 'DELETE'
      });
      assert.equal(res.status, 403);
      const body = await res.json();
      assert.equal(body.success, false);
      assert.equal(body.error.code, 'RN-005');
      console.log('✔ API 8 PASÓ: DELETE sin X-Role -> 403 RN-005');
    }

    // 9. DELETE con X-Role: Moderador -> 200 y GET posterior vacío
    {
      const res = await fetch(`${baseUrl}/api/comentarios/${comentarioPrincipal.id}`, {
        method: 'DELETE',
        headers: { 'X-Role': 'Moderador' }
      });
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.deepEqual(body, {
        success: true,
        data: { id: comentarioPrincipal.id, respuestasEliminadas: 1 }
      });

      const resList = await fetch(`${baseUrl}/api/comentarios`);
      assert.equal(resList.status, 200);
      const listBody = await resList.json();
      assert.deepEqual(listBody, { success: true, data: [] });
      console.log('✔ API 9 PASÓ: DELETE con Moderador -> 200 y cascada verificada');
    }

    // 10. JSON inválido/vacío/array -> 400 BAD_JSON, parent_id inválido -> 400 F-RES-001, payload > 10KB -> 413, ruta inexistente -> 404
    {
      const resBad = await fetch(`${baseUrl}/api/comentarios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{json roto'
      });
      assert.equal(resBad.status, 400);
      const badBody = await resBad.json();
      assert.equal(badBody.success, false);
      assert.equal(badBody.error.code, 'BAD_JSON');

      const resEmpty = await fetch(`${baseUrl}/api/comentarios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '   '
      });
      assert.equal(resEmpty.status, 400);
      assert.equal((await resEmpty.json()).error.code, 'BAD_JSON');

      const resArray = await fetch(`${baseUrl}/api/comentarios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '[]'
      });
      assert.equal(resArray.status, 400);
      assert.equal((await resArray.json()).error.code, 'BAD_JSON');

      const resBadParent = await fetch(`${baseUrl}/api/comentarios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ parent_id: -5, autor: 'Ana', contenido: 'Hola' })
      });
      assert.equal(resBadParent.status, 400);
      assert.equal((await resBadParent.json()).error.code, 'F-RES-001');

      const resLarge = await fetch(`${baseUrl}/api/comentarios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ autor: 'Test', contenido: 'z'.repeat(11 * 1024) })
      });
      assert.equal(resLarge.status, 413);
      const largeBody = await resLarge.json();
      assert.equal(largeBody.success, false);
      assert.equal(largeBody.error.code, 'PAYLOAD_TOO_LARGE');

      const res404 = await fetch(`${baseUrl}/api/desconocida`);
      assert.equal(res404.status, 404);
      const notFoundBody = await res404.json();
      assert.equal(notFoundBody.error.code, 'NOT_FOUND');

      console.log('✔ API 10 PASÓ: BAD_JSON (400), F-RES-001 (400), PAYLOAD_TOO_LARGE (413) y NOT_FOUND (404)');
    }

    // 11. GET / -> 200 text/html
    {
      const res = await fetch(`${baseUrl}/`);
      assert.equal(res.status, 200);
      assert.match(res.headers.get('content-type') ?? '', /^text\/html/);
      assert.equal(res.headers.get('content-security-policy'), "default-src 'self'");
      assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
      const html = await res.text();
      assert.match(html, /OK/);
      console.log('✔ API 11 PASÓ: GET / -> 200 text/html');
    }

    // 12. GET /../package.json -> != 200 (vía fetch y sockets raw con /../ y /%2e%2e/)
    {
      const resFetch = await fetch(`${baseUrl}/../package.json`);
      assert.notEqual(resFetch.status, 200);

      for (const rawPath of ['/../package.json', '/%2e%2e/package.json']) {
        const rawStatus = await new Promise((resolve, reject) => {
          const req = http.request(
            { host: '127.0.0.1', port, path: rawPath, method: 'GET' },
            (res) => {
              res.resume();
              resolve(res.statusCode);
            }
          );
          req.on('error', reject);
          req.end();
        });
        assert.equal(rawStatus, 403);
      }
      console.log('✔ API 12 PASÓ: Path traversal /../package.json bloqueado (!= 200 / 403)');
    }

    console.log('--- Todas las pruebas de API PASARON satisfactoriamente ---');
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
    db.close();
    rmSync(tmpDir, { recursive: true, force: true });
  }
}

await runApiTests();
