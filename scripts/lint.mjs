import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const ROOT = process.cwd();
const TARGET_DIRS = ['src', 'public/js', 'tests', '.githooks', 'scripts'];
const JS_EXTS = new Set(['.js', '.mjs']);

function walk(dir) {
  const absDir = join(ROOT, dir);
  if (!existsSync(absDir)) {
    return [];
  }
  const entries = readdirSync(absDir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const rel = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(rel));
    } else if (JS_EXTS.has(extname(entry.name))) {
      files.push(rel.replace(/\\/g, '/'));
    }
  }
  return files;
}

/**
 * Elimina comentarios JS conservando literales de cadena y regex para evitar falsos positivos.
 */
function stripCommentsPreserveLiterals(source) {
  let out = '';
  let i = 0;
  const n = source.length;
  let prevSignificant = '';

  const isRegexStart = (prev, idx) => {
    if (!prev || '(=,[{:;!&|?~+-*%^<>\n'.includes(prev)) {
      return true;
    }
    const prefix = source.slice(Math.max(0, idx - 12), idx);
    return /\b(?:return|throw|case|await|typeof|void|delete|in|of|yield)\s*$/.test(prefix);
  };

  while (i < n) {
    const ch = source[i];
    const next = source[i + 1];

    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch;
      out += ch;
      i += 1;
      while (i < n) {
        const c = source[i];
        out += c;
        if (c === '\\' && i + 1 < n) {
          out += source[i + 1];
          i += 2;
          continue;
        }
        i += 1;
        if (c === quote) {
          break;
        }
      }
      prevSignificant = quote;
      continue;
    }

    if (ch === '/' && next === '/') {
      while (i < n && source[i] !== '\n') {
        i += 1;
      }
      continue;
    }

    if (ch === '/' && next === '*') {
      i += 2;
      while (i < n && !(source[i] === '*' && source[i + 1] === '/')) {
        if (source[i] === '\n') {
          out += '\n';
        }
        i += 1;
      }
      i += 2;
      continue;
    }

    if (ch === '/' && isRegexStart(prevSignificant, i)) {
      out += ch;
      i += 1;
      let inClass = false;
      while (i < n) {
        const c = source[i];
        out += c;
        if (c === '\\' && i + 1 < n) {
          out += source[i + 1];
          i += 2;
          continue;
        }
        if (c === '[') inClass = true;
        else if (c === ']') inClass = false;
        else if (c === '/' && !inClass) {
          i += 1;
          break;
        } else if (c === '\n') {
          i += 1;
          break;
        }
        i += 1;
      }
      prevSignificant = '/';
      continue;
    }

    out += ch;
    if (!/\s/.test(ch)) {
      prevSignificant = ch;
    }
    i += 1;
  }

  return out;
}

const files = TARGET_DIRS.flatMap((dir) => walk(dir)).sort();
const errors = [];

const INNER_HTML_RE =
  /\.\s*(?:innerHTML|outerHTML|srcdoc)\b|\[\s*['"](?:innerHTML|outerHTML|srcdoc)['"]\s*\]|insertAdjacentHTML\s*\(|document\.writeln?\s*\(|setHTMLUnsafe\s*\(|\beval\s*\(|new\s+Function\s*\(/;
const RAW_LOG_RE =
  /\b(?:console\.(?:log|info|warn|error|debug|trace)|process\.(?:stdout|stderr)\.write)\s*\([\s\S]{0,240}?\b(?:contenido|autor|req\.body|body\.)/;
const SQL_INTERP_RE = /\.(?:prepare|exec|query)\s*\(\s*`[^`]*\$\{/;

for (const rel of files) {
  const fullPath = join(ROOT, rel);
  try {
    execFileSync(process.execPath, ['--check', fullPath], { stdio: 'pipe' });
  } catch (err) {
    const stderr = err.stderr ? err.stderr.toString('utf8').trim() : err.message;
    errors.push(`[SYNTAX] ${rel}: ${stderr}`);
    continue;
  }

  const rawContent = readFileSync(fullPath, 'utf8');
  const code = stripCommentsPreserveLiterals(rawContent);

  if (rel.startsWith('public/js/') && INNER_HTML_RE.test(code)) {
    errors.push(`[XSS/CWE-79] ${rel}: uso prohibido de HTML dinámico/eval en cliente.`);
  }
  if (rel.startsWith('src/') && RAW_LOG_RE.test(code)) {
    errors.push(`[LOG/CWE-117] ${rel}: posible registro de texto o campos crudos de usuario.`);
  }
  if (rel.startsWith('src/') && SQL_INTERP_RE.test(code)) {
    errors.push(`[SQLI/CWE-89] ${rel}: interpolación dinámica prohibida en consulta SQL.`);
  }
}

for (const jsonRel of ['package.json', 'package-lock.json', 'opencode.json']) {
  const fullPath = join(ROOT, jsonRel);
  if (!existsSync(fullPath)) {
    errors.push(`[CONFIG] Falta archivo requerido: ${jsonRel}`);
    continue;
  }
  try {
    const parsed = JSON.parse(readFileSync(fullPath, 'utf8'));
    if (jsonRel === 'opencode.json') {
      if (typeof parsed.$schema !== 'string') {
        errors.push('[CONFIG] opencode.json debe declarar "$schema".');
      }
      if ('permissions' in parsed) {
        errors.push('[CONFIG] opencode.json contiene clave V2 "permissions" incompatible con OpenCode V1; usar "permission".');
      }
      if (!parsed.permission || typeof parsed.permission !== 'object') {
        errors.push('[CONFIG] opencode.json debe declarar objeto "permission".');
      }
    }
  } catch (err) {
    errors.push(`[JSON] ${jsonRel}: ${err.message}`);
  }
}

const hookShPath = join(ROOT, '.githooks/pre-commit');
if (!existsSync(hookShPath)) {
  errors.push('[HOOK] Falta .githooks/pre-commit.');
} else if (readFileSync(hookShPath, 'utf8').includes('\r')) {
  errors.push('[EOL] .githooks/pre-commit debe usar finales de línea LF (sin CR/CRLF).');
}

const htmlPath = join(ROOT, 'public/index.html');
if (existsSync(htmlPath)) {
  const html = readFileSync(htmlPath, 'utf8');
  if (/<script\b(?![^>]*\bsrc=)[^>]*>/i.test(html) || /\son[a-z]+\s*=/i.test(html)) {
    errors.push('[XSS/CWE-79] public/index.html no debe contener scripts ni manejadores inline.');
  }
}

const serverPath = join(ROOT, 'src/server.js');
if (existsSync(serverPath)) {
  const srv = readFileSync(serverPath, 'utf8');
  if (!srv.includes('Content-Security-Policy') || !srv.includes("default-src 'self'")) {
    errors.push('[SEC] src/server.js debe emitir cabecera Content-Security-Policy restrictiva.');
  }
  if (/unsafe-inline|unsafe-eval/i.test(srv)) {
    errors.push('[SEC] src/server.js no debe habilitar unsafe-inline ni unsafe-eval en CSP.');
  }
}

if (errors.length > 0) {
  console.error('Fallas detectadas en lint:');
  for (const e of errors) {
    console.error(`  - ${e}`);
  }
  process.exit(1);
}

console.log(`✔ lint OK: ${files.length} archivos JS/MJS + configuraciones e integridad verificados (${relative(ROOT, ROOT) || '.'})`);
