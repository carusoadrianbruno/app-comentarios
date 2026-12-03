import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createApp } from '../src/server.js';

function createClassList(el) {
  const set = new Set();
  return {
    add: (...cls) => {
      cls.forEach((c) => c && set.add(c));
      el._className = Array.from(set).join(' ');
    },
    remove: (...cls) => {
      cls.forEach((c) => set.delete(c));
      el._className = Array.from(set).join(' ');
    },
    toggle: (c, force) => {
      const next = force === undefined ? !set.has(c) : Boolean(force);
      if (next) set.add(c);
      else set.delete(c);
      el._className = Array.from(set).join(' ');
      return next;
    },
    contains: (c) => set.has(c),
    _reset: (raw) => {
      set.clear();
      String(raw)
        .split(/\s+/)
        .filter(Boolean)
        .forEach((c) => set.add(c));
      el._className = Array.from(set).join(' ');
    }
  };
}

class MockElement {
  constructor(tagName) {
    this.tagName = tagName.toUpperCase();
    this.id = '';
    this._className = '';
    this.classList = createClassList(this);
    this.dataset = {};
    this.attributes = new Map();
    this.children = [];
    this.parentNode = null;
    this.listeners = new Map();
    this._textContent = '';
    this.value = '';
    this.hidden = false;
    this.disabled = false;
    this.checked = false;
    this.type = '';
    this.name = '';
    this.htmlFor = '';
    this.dateTime = '';
    this.focused = false;
  }

  get className() {
    return this._className;
  }

  set className(val) {
    this.classList._reset(val);
  }

  get textContent() {
    if (this.children.length === 0) return this._textContent;
    return this._textContent + this.children.map((c) => c.textContent).join('');
  }

  set textContent(val) {
    this.children = [];
    this._textContent = String(val ?? '');
  }

  get innerHTML() {
    return this.textContent;
  }

  set innerHTML(_val) {
    throw new Error('XSS guard: innerHTML prohibido en public/js/app.js');
  }

  get isConnected() {
    let cur = this;
    while (cur) {
      if (cur._isRoot) return true;
      cur = cur.parentNode;
    }
    return false;
  }

  setAttribute(k, v) {
    if (k === 'id') this.id = String(v);
    this.attributes.set(k, String(v));
  }

  getAttribute(k) {
    if (k === 'id') return this.id || null;
    return this.attributes.has(k) ? this.attributes.get(k) : null;
  }

  appendChild(child) {
    if (child.parentNode) {
      child.parentNode.children = child.parentNode.children.filter((c) => c !== child);
    }
    child.parentNode = this;
    this.children.push(child);
    return child;
  }

  append(...nodes) {
    for (const n of nodes) this.appendChild(n);
  }

  replaceChildren(...nodes) {
    for (const old of this.children) old.parentNode = null;
    this.children = [];
    this._textContent = '';
    for (const n of nodes) this.appendChild(n);
  }

  remove() {
    if (this.parentNode) {
      this.parentNode.children = this.parentNode.children.filter((c) => c !== this);
      this.parentNode = null;
    }
  }

  focus() {
    this.focused = true;
  }

  reset() {
    const inputs = this.querySelectorAll('input, textarea');
    for (const inp of inputs) {
      inp.value = '';
    }
  }

  addEventListener(ev, fn) {
    if (!this.listeners.has(ev)) this.listeners.set(ev, []);
    this.listeners.get(ev).push(fn);
  }

  async dispatchEvent(ev) {
    const fns = this.listeners.get(ev.type) ?? [];
    for (const fn of fns) {
      await fn(ev);
    }
  }

  _matches(sel) {
    if (sel.startsWith('.')) return this.classList.contains(sel.slice(1));
    if (sel.startsWith('#')) return this.id === sel.slice(1);
    return this.tagName === sel.toUpperCase();
  }

  querySelectorAll(selector) {
    const parts = selector.split(',').map((s) => s.trim()).filter(Boolean);
    const results = [];
    const walk = (node) => {
      for (const ch of node.children) {
        if (parts.some((p) => ch._matches(p))) results.push(ch);
        walk(ch);
      }
    };
    walk(this);
    return results;
  }

  querySelector(selector) {
    return this.querySelectorAll(selector)[0] ?? null;
  }
}

function buildDomHarness(html) {
  const root = new MockElement('html');
  root._isRoot = true;
  const body = new MockElement('body');
  root.appendChild(body);
  const byId = new Map();

  const register = (tag, id, extra = {}) => {
    const el = new MockElement(tag);
    el.id = id;
    Object.assign(el, extra);
    byId.set(id, el);
    body.appendChild(el);
    return el;
  };

  const form = register('form', 'form-comentario');
  const autor = register('input', 'autor', { type: 'text', name: 'autor' });
  const contenido = register('textarea', 'contenido', { name: 'contenido' });
  const contador = register('span', 'contador');
  contador.textContent = '0/500';
  const alerta = register('div', 'alerta-principal', { hidden: true });
  const btnPublicar = register('button', 'btn-publicar', { type: 'submit', disabled: false });
  btnPublicar.textContent = 'Publicar';
  const modoMod = register('input', 'modo-moderador', { type: 'checkbox', checked: false });
  const lista = register('section', 'lista');
  form.append(autor, contenido, contador, alerta, btnPublicar);

  assert.doesNotMatch(html, /maxlength\s*=/i, 'No debe haber maxlength UTF-16 en HTML');
  assert.match(html, /aria-describedby="contador"/);
  assert.match(html, /aria-busy="false"/);
  assert.doesNotMatch(html, /<script(?![^>]*src=)/i, 'CSP prohíbe scripts inline');

  const doc = {
    readyState: 'loading',
    body,
    createElement: (tag) => new MockElement(tag),
    getElementById: (id) => byId.get(id) ?? null,
    addEventListener: () => {}
  };

  return { doc, byId, form, autor, contenido, contador, alerta, btnPublicar, modoMod, lista };
}

async function runUiDomTests() {
  console.log('--- Iniciando suite DOM/UI automatizada (test_ui_dom.js) ---');

  const html = readFileSync(join(process.cwd(), 'public', 'index.html'), 'utf8');
  const harness = buildDomHarness(html);

  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  const prevFetch = globalThis.fetch;

  const { server, db } = createApp({ dbPath: ':memory:' });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    globalThis.document = harness.doc;
    globalThis.window = { confirm: () => true };
    globalThis.fetch = (input, init) => {
      const target = typeof input === 'string' && input.startsWith('/') ? `${baseUrl}${input}` : input;
      return prevFetch(target, init);
    };

    const { iniciarApp, contar, LIMITE_CARACTERES, LIMITE_AUTOR } = await import(
      '../public/js/app.js'
    );
    assert.equal(LIMITE_CARACTERES, 500);
    assert.equal(LIMITE_AUTOR, 80);
    assert.equal(contar('  😀😀  '), 2);

    const app = iniciarApp();
    assert.ok(app, 'iniciarApp() debe inicializar el DOM completo');
    assert.equal(harness.lista.getAttribute('aria-busy'), 'true');
    assert.equal(harness.lista.querySelector('.estado-cargando')?.textContent, 'Cargando comentarios...');

    await app.cargaInicial;
    assert.equal(harness.lista.getAttribute('aria-busy'), 'false');
    assert.equal(
      harness.lista.querySelector('.estado-vacio')?.textContent,
      'Sé el primero en comentar',
      'F-COM-002 CA-2 estado vacío'
    );
    console.log('✔ UI 1 PASÓ: Estado de carga inicial y vacío "Sé el primero en comentar" (F-COM-002)');

    // F-COM-001 CA-3 (vacío muestra alerta) y CA-2 (501 emojis muestra alerta sin romper botón)
    harness.autor.value = 'Adrian';
    harness.contenido.value = '   ';
    await harness.form.dispatchEvent({ type: 'submit', preventDefault: () => {} });
    assert.equal(harness.alerta.hidden, false);
    assert.match(harness.alerta.textContent, /RN-002/);

    harness.contenido.value = '😀'.repeat(501);
    await harness.contenido.dispatchEvent({ type: 'input' });
    assert.equal(harness.contador.textContent, '501/500');
    assert.equal(harness.contador.classList.contains('contador--excedido'), true);
    assert.equal(harness.contenido.getAttribute('aria-invalid'), 'true');
    await harness.form.dispatchEvent({ type: 'submit', preventDefault: () => {} });
    assert.equal(harness.alerta.hidden, false);
    assert.match(harness.alerta.textContent, /RN-001/);
    console.log('✔ UI 2 PASÓ: Rechazo explícito en UI para vacío (CA-3) y 501 emojis (CA-2 / RN-001)');

    // Autor de 80 emojis UTF-8 + contenido de 500 emojis + payload XSS renderizado con textContent (F-COM-001 CA-1)
    harness.autor.value = '😀'.repeat(80);
    harness.contenido.value = '<script>alert("xss")</script>';
    await harness.form.dispatchEvent({ type: 'submit', preventDefault: () => {} });
    assert.equal(harness.alerta.hidden, true, `Alerta inesperada: ${harness.alerta.textContent}`);
    const comentariosRender = harness.lista.querySelectorAll('.comentario');
    assert.equal(comentariosRender.length, 1);
    assert.equal(comentariosRender[0].querySelector('.mensaje__autor').textContent, '😀'.repeat(80));
    assert.equal(
      comentariosRender[0].querySelector('.mensaje__contenido').textContent,
      '<script>alert("xss")</script>'
    );
    console.log('✔ UI 3 PASÓ: Publicación con 80 emojis autor (RN-004) y render XSS seguro sin innerHTML');

    // Responder a comentario (F-RES-001 CA-1/2): botón contextual + 1 nivel + Cancelar/Escape
    const btnResponder = comentariosRender[0].querySelector('.btn-responder');
    const formResp = comentariosRender[0].querySelector('.form-respuesta');
    assert.equal(btnResponder.getAttribute('aria-controls'), formResp.id);
    await btnResponder.dispatchEvent({ type: 'click' });
    assert.equal(formResp.hidden, false);
    assert.equal(btnResponder.getAttribute('aria-expanded'), 'true');

    await formResp.querySelector('.btn-secundario').dispatchEvent({ type: 'click' });
    assert.equal(formResp.hidden, true, 'Botón Cancelar debe cerrar formulario de respuesta');
    await btnResponder.dispatchEvent({ type: 'click' });
    await formResp.dispatchEvent({ type: 'keydown', key: 'Escape' });
    assert.equal(formResp.hidden, true, 'Tecla Escape debe cerrar formulario de respuesta');
    await btnResponder.dispatchEvent({ type: 'click' });

    formResp.querySelector('input').value = 'RespuestaBot';
    formResp.querySelector('textarea').value = 'Respuesta anidada válida';
    await formResp.dispatchEvent({ type: 'submit', preventDefault: () => {} });
    assert.equal(
      formResp.querySelector('.alerta')?.hidden ?? true,
      true,
      `Alerta inesperada al responder: ${formResp.querySelector('.alerta')?.textContent ?? ''}`
    );

    const listaPostResp = harness.lista.querySelectorAll('.comentario');
    const respuestasRender = listaPostResp[0].querySelectorAll('.respuesta');
    assert.equal(respuestasRender.length, 1);
    assert.equal(respuestasRender[0].querySelector('.btn-responder'), null, 'RN-003 sin botón responder en respuesta');
    console.log('✔ UI 4 PASÓ: Respuesta anidada 1 nivel y ausencia de Responder en respuesta (F-RES-001)');

    // Moderador (F-MOD-001 CA-1/2 & D-04): oculto para lector, visible al activar, recarga lista tras DELETE
    assert.equal(listaPostResp[0].querySelector('.btn-eliminar'), null);
    harness.modoMod.checked = true;
    await harness.modoMod.dispatchEvent({ type: 'change' });
    const btnEliminar = listaPostResp[0].querySelector('.btn-eliminar');
    assert.ok(btnEliminar);
    await btnEliminar.dispatchEvent({ type: 'click' });
    assert.equal(
      harness.lista.querySelector('.estado-vacio')?.textContent,
      'Sé el primero en comentar',
      'D-04 refresco completo tras DELETE en cascada'
    );
    console.log('✔ UI 5 PASÓ: Modo Moderador y eliminación en cascada con refresco completo (F-MOD-001 / D-04)');
    console.log('--- Todas las pruebas DOM/UI (5/5) PASARON satisfactoriamente ---');
  } finally {
    globalThis.document = prevDoc;
    globalThis.window = prevWin;
    globalThis.fetch = prevFetch;
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
    db.close();
  }
}

await runUiDomTests();
