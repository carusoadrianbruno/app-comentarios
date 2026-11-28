import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { initDb } from './db/db.js';
import { ComentariosService } from './services/comentarios.service.js';
import { DomainError } from './models/comentario.model.js';
import { handleApiRoute } from './api/comentarios.routes.js';
import { sendJson } from './api/comentarios.controller.js';

const MAX_BODY_BYTES = 10 * 1024;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml'
};

function readJsonBody(req, maxBytes = MAX_BODY_BYTES) {
  return new Promise((resolvePromise, rejectPromise) => {
    const contentLength = req.headers['content-length'];
    if (contentLength !== undefined) {
      const declared = Number(contentLength);
      if (Number.isFinite(declared) && declared > maxBytes) {
        req.resume();
        rejectPromise(
          new DomainError('PAYLOAD_TOO_LARGE', 'El cuerpo de la petición supera el límite de 10 KB.', 413)
        );
        return;
      }
    }

    const chunks = [];
    let totalBytes = 0;
    let settled = false;

    req.on('data', (chunk) => {
      if (settled) {
        return;
      }
      totalBytes += chunk.length;
      if (totalBytes > maxBytes) {
        settled = true;
        chunks.length = 0;
        req.resume();
        rejectPromise(
          new DomainError('PAYLOAD_TOO_LARGE', 'El cuerpo de la petición supera el límite de 10 KB.', 413)
        );
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (settled) {
        return;
      }
      settled = true;
      const raw = Buffer.concat(chunks).toString('utf8');
      if (raw.trim() === '') {
        rejectPromise(new DomainError('BAD_JSON', 'El cuerpo JSON no puede estar vacío.', 400));
        return;
      }
      try {
        resolvePromise(JSON.parse(raw));
      } catch {
        rejectPromise(new DomainError('BAD_JSON', 'JSON inválido en el cuerpo de la petición.', 400));
      }
    });

    req.on('error', (err) => {
      if (settled) {
        return;
      }
      settled = true;
      rejectPromise(err);
    });
  });
}

function hasUnsafePathChars(rawPath, decodedPath) {
  return (
    rawPath.includes('..') ||
    decodedPath.includes('..') ||
    decodedPath.includes('\0') ||
    decodedPath.includes('\\')
  );
}

async function serveStaticFile(req, res, rawPath, decodedPath, resolvedPublicDir) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  if (hasUnsafePathChars(rawPath, decodedPath)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  const relativePath = decodedPath === '/' ? 'index.html' : decodedPath.replace(/^\/+/, '');
  const targetPath = resolve(resolvedPublicDir, relativePath);
  const publicPrefix = resolvedPublicDir.endsWith(sep)
    ? resolvedPublicDir
    : resolvedPublicDir + sep;

  if (targetPath !== resolvedPublicDir && !targetPath.startsWith(publicPrefix)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  try {
    const fileStat = await stat(targetPath);
    if (!fileStat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = extname(targetPath).toLowerCase();
    const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';

    if (req.method === 'HEAD') {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end();
      return;
    }

    const content = await readFile(targetPath);
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  }
}

export function createApp({ dbPath = 'data/comentarios.db', publicDir } = {}) {
  const db = initDb(dbPath);
  const service = new ComentariosService(db);
  const resolvedPublicDir = resolve(
    publicDir ?? fileURLToPath(new URL('../public', import.meta.url))
  );

  const server = createServer(async (req, res) => {
    try {
      res.setHeader('Content-Security-Policy', "default-src 'self'");
      res.setHeader('X-Content-Type-Options', 'nosniff');

      const rawUrl = req.url || '/';
      const queryIdx = rawUrl.indexOf('?');
      const rawPath = queryIdx === -1 ? rawUrl : rawUrl.slice(0, queryIdx);

      let decodedPath;
      try {
        decodedPath = decodeURIComponent(rawPath);
      } catch {
        res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Bad Request');
        return;
      }

      if (decodedPath === '/api' || decodedPath.startsWith('/api/')) {
        res.setHeader('Cache-Control', 'no-store');
        if (hasUnsafePathChars(rawPath, decodedPath)) {
          sendJson(res, 404, {
            success: false,
            error: { code: 'NOT_FOUND', message: 'Ruta no encontrada.' }
          });
          return;
        }

        try {
          await handleApiRoute(req, res, {
            pathname: decodedPath,
            service,
            readJsonBody
          });
        } catch (err) {
          if (err instanceof DomainError) {
            sendJson(res, err.status, {
              success: false,
              error: { code: err.code, message: err.detail }
            });
            return;
          }
          sendJson(res, 500, {
            success: false,
            error: { code: 'INTERNAL_ERROR', message: 'Error interno del servidor.' }
          });
        }
        return;
      }

      await serveStaticFile(req, res, rawPath, decodedPath, resolvedPublicDir);
    } catch {
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      }
      if (!res.writableEnded) {
        res.end('Internal Server Error');
      }
    }
  });

  return { server, db, service };
}

const currentFile = fileURLToPath(import.meta.url);
const isMain =
  Boolean(process.argv[1]) &&
  (process.platform === 'win32'
    ? resolve(process.argv[1]).toLowerCase() === currentFile.toLowerCase()
    : resolve(process.argv[1]) === currentFile);

if (isMain) {
  const port = Number(process.env.PORT) || 3000;
  const { server } = createApp();
  server.listen(port, () => {
    console.log(`Servidor escuchando en http://localhost:${port}`);
  });
}
