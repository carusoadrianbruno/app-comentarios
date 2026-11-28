export class DomainError extends Error {
  constructor(code, detail, status = 400) {
    super(`${code}: ${detail}`);
    this.name = 'DomainError';
    this.code = code;
    this.detail = detail;
    this.status = status;
  }
}

export function validarMensaje({ autor, contenido } = {}) {
  if (!autor || typeof autor !== 'string' || autor.trim() === '') {
    throw new DomainError('RN-004', 'El autor es obligatorio.', 400);
  }
  const autorLimpio = autor.trim();
  if (Array.from(autorLimpio).length > 80) {
    throw new DomainError('RN-004', 'El autor no puede superar los 80 caracteres.', 400);
  }

  if (!contenido || typeof contenido !== 'string' || contenido.trim() === '') {
    throw new DomainError('RN-002', 'El contenido no puede estar vacío.', 400);
  }
  const contenidoLimpio = contenido.trim();
  if (Array.from(contenidoLimpio).length > 500) {
    throw new DomainError('RN-001', 'El mensaje no puede superar los 500 caracteres.', 400);
  }

  return {
    autor: autorLimpio,
    contenido: contenidoLimpio
  };
}

export function parsePositiveId(value) {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) && value > 0 ? value : null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!/^\d+$/.test(trimmed)) {
      return null;
    }
    const num = Number(trimmed);
    return Number.isSafeInteger(num) && num > 0 ? num : null;
  }
  return null;
}
