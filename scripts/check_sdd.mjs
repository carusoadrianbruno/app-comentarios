import { readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const ROOT = process.cwd();
const SPEC_PATH = join(ROOT, 'specs/001-publicar-comentarios/requirements.md');
const TESTS_DIR = join(ROOT, 'tests');
const REQ_RE = /\b(?:RN-\d+|F-(?:COM|RES|MOD)-\d+)\b/g;

const specText = readFileSync(SPEC_PATH, 'utf8');
const ids = Array.from(new Set(specText.match(REQ_RE) ?? [])).sort();

if (ids.length === 0) {
  console.error('No se encontraron identificadores RN-/F- en requirements.md.');
  process.exit(1);
}

const testFiles = readdirSync(TESTS_DIR, { withFileTypes: true })
  .filter((e) => e.isFile() && ['.js', '.mjs'].includes(extname(e.name)))
  .map((e) => ({
    name: `tests/${e.name}`,
    content: readFileSync(join(TESTS_DIR, e.name), 'utf8')
  }));

let missing = 0;
console.log('--- Verificación de cobertura SDD (requirements.md -> tests/) ---');
for (const id of ids) {
  const matches = testFiles.filter((tf) => tf.content.includes(id)).map((tf) => tf.name);
  if (matches.length === 0) {
    console.error(`✖ ${id}: SIN cita en tests/`);
    missing++;
  } else {
    console.log(`✔ ${id} -> ${matches.join(', ')}`);
  }
}

if (missing > 0) {
  console.error(`Faltan ${missing} requisitos por cubrir o citar en tests/.`);
  process.exit(1);
}

console.log(`✔ Cobertura SDD completa: ${ids.length}/${ids.length} requisitos citados en tests/.`);
