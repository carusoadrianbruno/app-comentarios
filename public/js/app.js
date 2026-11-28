'use strict';

const LIMITE_CARACTERES = 500;

const contar = (s) => Array.from(s.trim()).length;

const formPrincipal = document.getElementById('form-comentario');
const autorPrincipal = document.getElementById('autor');
const contenidoPrincipal = document.getElementById('contenido');
const contadorPrincipal = document.getElementById('contador');
const btnPublicar = document.getElementById('btn-publicar');
const alertaPrincipal = document.getElementById('alerta-principal');
const modoModerador = document.getElementById('modo-moderador');
const listaEl = document.getElementById('lista');

function mostrarAlerta(el, mensaje) {
  if (!el) return;
  el.textContent = mensaje;
  el.hidden = false;
}

function ocultarAlerta(el) {
  if (!el) return;
  el.textContent = '';
  el.hidden = true;
}

async function leerJsonSeguro(res) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

function formatearError(payload, status) {
  const err = payload?.error;
  if (err && typeof err === 'object') {
    const code = err.code ?? `HTTP_${status}`;
    const message = err.message ?? 'Error al procesar la solicitud.';
    return `${code} — ${message}`;
  }
  if (typeof err === 'string' && err.trim() !== '') {
    return `HTTP_${status} — ${err}`;
  }
  const code = payload?.code ?? `HTTP_${status}`;
  const message = payload?.message ?? 'Error al procesar la solicitud.';
  return `${code} — ${message}`;
}

function formatearFecha(fechaIso) {
  if (!fechaIso) return '';
  const fecha = new Date(fechaIso);
  if (Number.isNaN(fecha.getTime())) {
    return '';
  }
  return fecha.toLocaleString('es-AR');
}

function actualizarEstadoFormulario({ autorInput, contenidoInput, contadorEl, submitBtn }) {
  const longitud = contar(contenidoInput.value);
  contadorEl.textContent = `${longitud}/${LIMITE_CARACTERES}`;
  const excedido = longitud > LIMITE_CARACTERES;
  contadorEl.classList.toggle('contador--excedido', excedido);

  const autorValido = autorInput.value.trim() !== '';
  const contenidoValido = longitud > 0 && !excedido;
  submitBtn.disabled = !(autorValido && contenidoValido);
}

async function enviarComentario({
  form,
  autorInput,
  contenidoInput,
  contadorEl,
  submitBtn,
  alertaEl,
  parentId
}) {
  ocultarAlerta(alertaEl);

  const autor = autorInput.value.trim();
  const contenido = contenidoInput.value.trim();
  const longitud = contar(contenido);

  if (autor === '' || longitud === 0 || longitud > LIMITE_CARACTERES) {
    actualizarEstadoFormulario({ autorInput, contenidoInput, contadorEl, submitBtn });
    mostrarAlerta(
      alertaEl,
      `VALIDACION — El autor es obligatorio y el mensaje debe tener entre 1 y ${LIMITE_CARACTERES} caracteres.`
    );
    return;
  }

  submitBtn.disabled = true;

  try {
    const res = await fetch('/api/comentarios', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        autor,
        contenido,
        parent_id: parentId
      })
    });

    const payload = await leerJsonSeguro(res);

    if (res.status === 201 || (res.ok && payload?.success !== false)) {
      form.reset();
      actualizarEstadoFormulario({ autorInput, contenidoInput, contadorEl, submitBtn });
      await cargar();
      return;
    }

    mostrarAlerta(alertaEl, formatearError(payload, res.status));
  } catch {
    mostrarAlerta(alertaEl, 'NETWORK_ERROR — No se pudo conectar con el servidor.');
  } finally {
    if (submitBtn.isConnected) {
      actualizarEstadoFormulario({ autorInput, contenidoInput, contadorEl, submitBtn });
    }
  }
}

async function eliminarComentario(comentarioId, btnEliminar, alertaEl) {
  ocultarAlerta(alertaEl);

  const confirmado = window.confirm('¿Eliminar este comentario y todas sus respuestas?');
  if (!confirmado) {
    return;
  }

  btnEliminar.disabled = true;

  try {
    const res = await fetch(`/api/comentarios/${encodeURIComponent(comentarioId)}`, {
      method: 'DELETE',
      headers: { 'X-Role': 'Moderador' }
    });

    const payload = await leerJsonSeguro(res);

    if (res.status === 200 || (res.ok && payload?.success !== false)) {
      await cargar();
      return;
    }

    mostrarAlerta(alertaEl, formatearError(payload, res.status));
  } catch {
    mostrarAlerta(alertaEl, 'NETWORK_ERROR — No se pudo conectar con el servidor.');
  } finally {
    if (btnEliminar.isConnected) {
      btnEliminar.disabled = false;
    }
  }
}

function crearCuerpoMensaje(item, className) {
  const article = document.createElement('article');
  article.className = className;

  const header = document.createElement('header');
  header.className = 'mensaje__cabecera';

  const autorEl = document.createElement('strong');
  autorEl.className = 'mensaje__autor';
  autorEl.textContent = item.autor ?? '';

  const fechaEl = document.createElement('time');
  fechaEl.className = 'mensaje__fecha';
  if (item.fecha) {
    fechaEl.dateTime = String(item.fecha);
  }
  fechaEl.textContent = formatearFecha(item.fecha);

  header.append(autorEl, fechaEl);

  const contenidoEl = document.createElement('p');
  contenidoEl.className = 'mensaje__contenido';
  contenidoEl.textContent = item.contenido ?? '';

  article.append(header, contenidoEl);
  return article;
}

function crearFormularioRespuesta(parentId) {
  const form = document.createElement('form');
  form.className = 'form-respuesta formulario';
  form.noValidate = true;
  form.hidden = true;

  const autorId = `resp-autor-${parentId}`;
  const contenidoId = `resp-contenido-${parentId}`;

  const campoAutor = document.createElement('div');
  campoAutor.className = 'campo';

  const labelAutor = document.createElement('label');
  labelAutor.htmlFor = autorId;
  labelAutor.textContent = 'Autor';

  const autorInput = document.createElement('input');
  autorInput.id = autorId;
  autorInput.name = 'autor';
  autorInput.type = 'text';
  autorInput.maxLength = 80;
  autorInput.required = true;

  campoAutor.append(labelAutor, autorInput);

  const campoContenido = document.createElement('div');
  campoContenido.className = 'campo';

  const labelContenido = document.createElement('label');
  labelContenido.htmlFor = contenidoId;
  labelContenido.textContent = 'Respuesta';

  const contenidoInput = document.createElement('textarea');
  contenidoInput.id = contenidoId;
  contenidoInput.name = 'contenido';
  contenidoInput.rows = 2;
  contenidoInput.required = true;

  const pie = document.createElement('div');
  pie.className = 'campo__pie';

  const contadorEl = document.createElement('span');
  contadorEl.className = 'contador';
  contadorEl.setAttribute('aria-live', 'polite');
  contadorEl.textContent = `0/${LIMITE_CARACTERES}`;

  pie.appendChild(contadorEl);
  campoContenido.append(labelContenido, contenidoInput, pie);

  const alertaEl = document.createElement('div');
  alertaEl.className = 'alerta';
  alertaEl.setAttribute('role', 'alert');
  alertaEl.hidden = true;

  const acciones = document.createElement('div');
  acciones.className = 'formulario__acciones';

  const submitBtn = document.createElement('button');
  submitBtn.type = 'submit';
  submitBtn.className = 'btn-primario';
  submitBtn.disabled = true;
  submitBtn.textContent = 'Enviar';

  acciones.appendChild(submitBtn);
  form.append(campoAutor, campoContenido, alertaEl, acciones);

  const validar = () =>
    actualizarEstadoFormulario({ autorInput, contenidoInput, contadorEl, submitBtn });

  autorInput.addEventListener('input', validar);
  contenidoInput.addEventListener('input', validar);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    enviarComentario({
      form,
      autorInput,
      contenidoInput,
      contadorEl,
      submitBtn,
      alertaEl,
      parentId
    });
  });

  return form;
}

function crearBotonEliminar(comentarioId, alertaEl) {
  const btnEliminar = document.createElement('button');
  btnEliminar.type = 'button';
  btnEliminar.className = 'btn-peligro btn-eliminar';
  btnEliminar.textContent = 'Eliminar';
  btnEliminar.addEventListener('click', () =>
    eliminarComentario(comentarioId, btnEliminar, alertaEl)
  );
  return btnEliminar;
}

function crearComentarioElemento(comentario) {
  const article = crearCuerpoMensaje(comentario, 'comentario');
  article.dataset.id = String(comentario.id);

  const alertaComentario = document.createElement('div');
  alertaComentario.className = 'alerta alerta--comentario';
  alertaComentario.setAttribute('role', 'alert');
  alertaComentario.hidden = true;

  const formRespuesta = crearFormularioRespuesta(comentario.id);

  const acciones = document.createElement('div');
  acciones.className = 'comentario__acciones';

  const btnResponder = document.createElement('button');
  btnResponder.type = 'button';
  btnResponder.className = 'btn-secundario btn-responder';
  btnResponder.textContent = 'Responder';
  btnResponder.setAttribute('aria-expanded', 'false');
  btnResponder.addEventListener('click', () => {
    const abrir = formRespuesta.hidden;
    formRespuesta.hidden = !abrir;
    btnResponder.setAttribute('aria-expanded', String(abrir));
    if (abrir) {
      formRespuesta.querySelector('input')?.focus();
    }
  });

  acciones.appendChild(btnResponder);

  if (modoModerador.checked) {
    acciones.appendChild(crearBotonEliminar(comentario.id, alertaComentario));
  }

  article.append(acciones, alertaComentario, formRespuesta);

  if (Array.isArray(comentario.respuestas) && comentario.respuestas.length > 0) {
    const contenedorRespuestas = document.createElement('div');
    contenedorRespuestas.className = 'respuestas';

    for (const respuesta of comentario.respuestas) {
      contenedorRespuestas.appendChild(crearCuerpoMensaje(respuesta, 'respuesta'));
    }

    article.appendChild(contenedorRespuestas);
  }

  return article;
}

function sincronizarModoModerador() {
  const activo = modoModerador.checked;
  document.body.classList.toggle('modo-moderador-activo', activo);

  const articulos = listaEl.querySelectorAll('.comentario');
  for (const article of articulos) {
    const acciones = article.querySelector('.comentario__acciones');
    const alerta = article.querySelector('.alerta--comentario');
    const existente = acciones?.querySelector('.btn-eliminar');

    if (activo && acciones && !existente) {
      acciones.appendChild(crearBotonEliminar(article.dataset.id, alerta));
    } else if (!activo && existente) {
      existente.remove();
    }
  }
}

async function cargar() {
  ocultarAlerta(alertaPrincipal);

  try {
    const res = await fetch('/api/comentarios');
    const payload = await leerJsonSeguro(res);

    if (!res.ok || !payload?.success || !Array.isArray(payload.data)) {
      mostrarAlerta(alertaPrincipal, formatearError(payload, res.status));
      return;
    }

    if (payload.data.length === 0) {
      const vacio = document.createElement('p');
      vacio.className = 'estado-vacio';
      vacio.textContent = 'Sé el primero en comentar';
      listaEl.replaceChildren(vacio);
      return;
    }

    const nodos = payload.data.map((comentario) => crearComentarioElemento(comentario));
    listaEl.replaceChildren(...nodos);
  } catch {
    mostrarAlerta(alertaPrincipal, 'NETWORK_ERROR — No se pudieron cargar los comentarios.');
  }
}

function iniciar() {
  const validarPrincipal = () =>
    actualizarEstadoFormulario({
      autorInput: autorPrincipal,
      contenidoInput: contenidoPrincipal,
      contadorEl: contadorPrincipal,
      submitBtn: btnPublicar
    });

  autorPrincipal.addEventListener('input', validarPrincipal);
  contenidoPrincipal.addEventListener('input', validarPrincipal);

  formPrincipal.addEventListener('submit', (event) => {
    event.preventDefault();
    enviarComentario({
      form: formPrincipal,
      autorInput: autorPrincipal,
      contenidoInput: contenidoPrincipal,
      contadorEl: contadorPrincipal,
      submitBtn: btnPublicar,
      alertaEl: alertaPrincipal,
      parentId: null
    });
  });

  modoModerador.addEventListener('change', sincronizarModoModerador);

  validarPrincipal();
  sincronizarModoModerador();
  cargar();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', iniciar);
} else {
  iniciar();
}
