import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const ROOT = process.cwd();
const TARGET_DIRS = ['src', 'public/js', 'tests', '.githooks', 'scripts'];
const JS_EXTS = new Set(['.js', '.mjs']);

function walk(dir) {
  const entries = readdirSync(join(ROOT, dir), { withFileTypes: true });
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

const files = TARGET_DIRS.flatMap((dir) => walk(dir)).sort();
const errors = [];

const INNER_HTML_RE =
  /\.\s*(?:innerHTML|outerHTML)\b|insertAdjacentHTML\s*\(|document\.write\s*\(|setHTMLUnsafe\s*\(|\[\s*['"]innerHTML['"]\s*\]/;
const RAW_LOG_RE =
  /\b(?:console\.(?:log|info|warn|error|debug|trace)|process\.stdout\.write)\s*\(.*\b(?:contenido|req\.body|body\.)/;

for (const rel of files) {
  const fullPath = join(ROOT, rel);
  try {
    execFileSync(process.execPath, ['--check', fullPath], { stdio: 'pipe' });
  } catch (err) {
    const stderr = err.stderr ? err.stderr.toString('utf8').trim() : err.message;
    errors.push(`[SYNTAX] ${rel}: ${stderr}`);
    continue;
  }

  const content = readFileSync(fullPath, 'utf8');
  if (rel.startsWith('public/js/') && INNER_HTML_RE.test(content)) {
    errors.push(`[XSS/CWE-79] ${rel}: uso prohibido de innerHTML en cliente.`);
  }
  if (rel.startsWith('src/') && RAW_LOG_RE.test(content)) {
    errors.push(`[LOG/CWE-117] ${rel}: posible registro de texto crudo en consola.`);
  }
}

if (errors.length > 0) {
  console.error('Fallas detectadas en lint:');
  for (const e of errors) {
    console.error(`  - ${e}`);
  }
  process.exit(1);
}

console.log(`✔ lint OK: ${files.length} archivos verificados (${relative(ROOT, ROOT) || '.'})`);
