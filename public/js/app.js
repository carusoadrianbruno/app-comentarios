'use strict';

export const LIMITE_CARACTERES = 500;
export const LIMITE_AUTOR = 80;

export const contar = (s) => Array.from(String(s ?? '').trim()).length;

function obtenerDom() {
  return {
    formPrincipal: document.getElementById('form-comentario'),
    autorPrincipal: document.getElementById('autor'),
    contenidoPrincipal: document.getElementById('contenido'),
    contadorPrincipal: document.getElementById('contador'),
    btnPublicar: document.getElementById('btn-publicar'),
    alertaPrincipal: document.getElementById('alerta-principal'),
    modoModerador: document.getElementById('modo-moderador'),
    listaEl: document.getElementById('lista')
  };
}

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

export function formatearError(payload, status) {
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

export function formatearFecha(fechaIso) {
  if (!fechaIso) return '';
  const fecha = new Date(fechaIso);
  if (Number.isNaN(fecha.getTime())) {
    return '';
  }
  return fecha.toLocaleString('es-AR');
}

function actualizarEstadoFormulario({ autorInput, contenidoInput, contadorEl }) {
  const longitudAutor = contar(autorInput.value);
  autorInput.setAttribute('aria-invalid', String(longitudAutor > LIMITE_AUTOR));

  const longitud = contar(contenidoInput.value);
  contadorEl.textContent = `${longitud}/${LIMITE_CARACTERES}`;
  const excedido = longitud > LIMITE_CARACTERES;
  contadorEl.classList.toggle('contador--excedido', excedido);
  contenidoInput.setAttribute('aria-invalid', String(excedido));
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

export function iniciarApp() {
  const {
    formPrincipal,
    autorPrincipal,
    contenidoPrincipal,
    contadorPrincipal,
    btnPublicar,
    alertaPrincipal,
    modoModerador,
    listaEl
  } = obtenerDom();

  if (!formPrincipal || !autorPrincipal || !contenidoPrincipal || !contadorPrincipal || !btnPublicar || !listaEl || !modoModerador) {
    return null;
  }

  async function cargar() {
    ocultarAlerta(alertaPrincipal);
    listaEl.setAttribute('aria-busy', 'true');
    const cargando = document.createElement('p');
    cargando.className = 'estado-cargando';
    cargando.textContent = 'Cargando comentarios...';
    listaEl.replaceChildren(cargando);

    try {
      const res = await fetch('/api/comentarios');
      const payload = await leerJsonSeguro(res);

      if (!res.ok || !payload?.success || !Array.isArray(payload.data)) {
        listaEl.replaceChildren();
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
      listaEl.replaceChildren();
      mostrarAlerta(alertaPrincipal, 'NETWORK_ERROR — No se pudieron cargar los comentarios.');
    } finally {
      listaEl.setAttribute('aria-busy', 'false');
    }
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
    const longitudAutor = contar(autor);
    const contenido = contenidoInput.value.trim();
    const longitud = contar(contenido);

    if (autor === '') {
      autorInput.setAttribute('aria-invalid', 'true');
      mostrarAlerta(alertaEl, 'RN-004 — El autor es obligatorio.');
      autorInput.focus();
      return;
    }

    if (longitudAutor > LIMITE_AUTOR) {
      autorInput.setAttribute('aria-invalid', 'true');
      mostrarAlerta(alertaEl, `RN-004 — El autor no puede superar los ${LIMITE_AUTOR} caracteres.`);
      autorInput.focus();
      return;
    }

    if (longitud === 0) {
      contenidoInput.setAttribute('aria-invalid', 'true');
      mostrarAlerta(alertaEl, 'RN-002 — El contenido no puede estar vacío. Ingresá un texto para publicar.');
      contenidoInput.focus();
      return;
    }

    if (longitud > LIMITE_CARACTERES) {
      contenidoInput.setAttribute('aria-invalid', 'true');
      mostrarAlerta(
        alertaEl,
        `RN-001 — Se superó el límite permitido de ${LIMITE_CARACTERES} caracteres.`
      );
      contenidoInput.focus();
      return;
    }

    const textoOriginal = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Enviando...';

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
        actualizarEstadoFormulario({ autorInput, contenidoInput, contadorEl });
        await cargar();
        return;
      }

      mostrarAlerta(alertaEl, formatearError(payload, res.status));
    } catch {
      mostrarAlerta(alertaEl, 'NETWORK_ERROR — No se pudo conectar con el servidor.');
    } finally {
      if (submitBtn.isConnected) {
        submitBtn.disabled = false;
        submitBtn.textContent = textoOriginal;
      }
      actualizarEstadoFormulario({ autorInput, contenidoInput, contadorEl });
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

  function crearFormularioRespuesta(parentId, onCerrar) {
    const form = document.createElement('form');
    form.id = `form-respuesta-${parentId}`;
    form.className = 'form-respuesta formulario';
    form.noValidate = true;
    form.hidden = true;

    const autorId = `resp-autor-${parentId}`;
    const contenidoId = `resp-contenido-${parentId}`;
    const contadorId = `resp-contador-${parentId}`;

    const campoAutor = document.createElement('div');
    campoAutor.className = 'campo';

    const labelAutor = document.createElement('label');
    labelAutor.htmlFor = autorId;
    labelAutor.textContent = 'Autor';

    const autorInput = document.createElement('input');
    autorInput.id = autorId;
    autorInput.name = 'autor';
    autorInput.type = 'text';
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
    contenidoInput.setAttribute('aria-describedby', contadorId);
    contenidoInput.required = true;

    const pie = document.createElement('div');
    pie.className = 'campo__pie';

    const contadorEl = document.createElement('span');
    contadorEl.id = contadorId;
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

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'btn-secundario';
    cancelBtn.textContent = 'Cancelar';
    cancelBtn.addEventListener('click', onCerrar);

    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.className = 'btn-primario';
    submitBtn.textContent = 'Enviar';

    acciones.append(cancelBtn, submitBtn);
    form.append(campoAutor, campoContenido, alertaEl, acciones);

    const validar = () =>
      actualizarEstadoFormulario({ autorInput, contenidoInput, contadorEl });

    autorInput.addEventListener('input', validar);
    contenidoInput.addEventListener('input', validar);
    form.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        onCerrar();
      }
    });
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      return enviarComentario({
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

  function crearBotonEliminar(comentarioId, autorNombre, alertaEl) {
    const btnEliminar = document.createElement('button');
    btnEliminar.type = 'button';
    btnEliminar.className = 'btn-peligro btn-eliminar';
    btnEliminar.textContent = 'Eliminar';
    btnEliminar.setAttribute(
      'aria-label',
      `Eliminar comentario de ${autorNombre || `ID ${comentarioId}`}`
    );
    btnEliminar.addEventListener('click', () =>
      eliminarComentario(comentarioId, btnEliminar, alertaEl)
    );
    return btnEliminar;
  }

  function crearComentarioElemento(comentario) {
    const article = crearCuerpoMensaje(comentario, 'comentario');
    article.dataset.id = String(comentario.id);
    article.dataset.autor = comentario.autor ?? '';

    const alertaComentario = document.createElement('div');
    alertaComentario.className = 'alerta alerta--comentario';
    alertaComentario.setAttribute('role', 'alert');
    alertaComentario.hidden = true;

    const btnResponder = document.createElement('button');
    btnResponder.type = 'button';
    btnResponder.className = 'btn-secundario btn-responder';
    btnResponder.textContent = 'Responder';
    btnResponder.setAttribute('aria-expanded', 'false');
    btnResponder.setAttribute(
      'aria-label',
      `Responder al comentario de ${comentario.autor ?? `ID ${comentario.id}`}`
    );

    const cerrarFormulario = () => {
      formRespuesta.hidden = true;
      btnResponder.setAttribute('aria-expanded', 'false');
      btnResponder.focus();
    };

    const formRespuesta = crearFormularioRespuesta(comentario.id, cerrarFormulario);
    btnResponder.setAttribute('aria-controls', formRespuesta.id);
    btnResponder.addEventListener('click', () => {
      const abrir = formRespuesta.hidden;
      formRespuesta.hidden = !abrir;
      btnResponder.setAttribute('aria-expanded', String(abrir));
      if (abrir) {
        formRespuesta.querySelector('input')?.focus();
      }
    });

    const acciones = document.createElement('div');
    acciones.className = 'comentario__acciones';
    acciones.appendChild(btnResponder);

    if (modoModerador.checked) {
      acciones.appendChild(crearBotonEliminar(comentario.id, comentario.autor, alertaComentario));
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
        acciones.appendChild(
          crearBotonEliminar(article.dataset.id, article.dataset.autor, alerta)
        );
      } else if (!activo && existente) {
        existente.remove();
      }
    }
  }

  const validarPrincipal = () =>
    actualizarEstadoFormulario({
      autorInput: autorPrincipal,
      contenidoInput: contenidoPrincipal,
      contadorEl: contadorPrincipal
    });

  autorPrincipal.addEventListener('input', validarPrincipal);
  contenidoPrincipal.addEventListener('input', validarPrincipal);

  formPrincipal.addEventListener('submit', (event) => {
    event.preventDefault();
    return enviarComentario({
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
  const cargaInicial = cargar();

  return { cargar, cargaInicial };
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciarApp);
  } else {
    iniciarApp();
  }
}
