const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const CONTROL_CHAR_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype', 'id']);

const SCHEMAS = {
  programas: {
    required: ['nombre', 'codigo', 'nivel', 'duracion'],
    fields: {
      nombre: { type: 'string', maxLength: 150 },
      codigo: { type: 'string', maxLength: 50 },
      nivel: { type: 'string', maxLength: 80 },
      duracion: { type: 'number', integer: true, min: 1, max: 120 },
      estado: { type: 'booleanOrStatus' },
    },
  },
  aprendices: {
    required: ['documento', 'nombres', 'apellidos', 'correo'],
    fields: {
      documento: { type: 'string', maxLength: 40 },
      nombres: { type: 'string', maxLength: 100 },
      apellidos: { type: 'string', maxLength: 100 },
      correo: { type: 'email', maxLength: 150 },
      telefono: { type: 'string', maxLength: 30, optional: true },
      fechaNacimiento: { type: 'date', optional: true },
      ciudad: { type: 'string', maxLength: 80, optional: true },
      estado: { type: 'booleanOrStatus' },
    },
  },
  instructores: {
    required: ['documento', 'nombres', 'apellidos', 'correo', 'especialidad'],
    fields: {
      documento: { type: 'string', maxLength: 40 },
      nombres: { type: 'string', maxLength: 100 },
      apellidos: { type: 'string', maxLength: 100 },
      correo: { type: 'email', maxLength: 150 },
      especialidad: { type: 'string', maxLength: 150 },
      estado: { type: 'booleanOrStatus' },
    },
  },
  cursos: {
    required: ['nombre', 'descripcion', 'horas', 'instructorId'],
    fields: {
      nombre: { type: 'string', maxLength: 150 },
      descripcion: { type: 'string', maxLength: 500 },
      horas: { type: 'number', integer: true, min: 1, max: 2000 },
      instructorId: { type: 'idRef' },
      estado: { type: 'booleanOrStatus' },
    },
  },
  matriculas: {
    required: ['aprendizId', 'cursoId', 'fechaMatricula'],
    fields: {
      aprendizId: { type: 'idRef' },
      cursoId: { type: 'idRef' },
      fechaMatricula: { type: 'date' },
      estado: { type: 'booleanOrStatus' },
    },
  },
  calificaciones: {
    required: ['matriculaId', 'nota', 'fecha'],
    fields: {
      matriculaId: { type: 'idRef' },
      nota: { type: 'number', min: 0, max: 5 },
      observacion: { type: 'string', maxLength: 500, optional: true },
      fecha: { type: 'date' },
    },
  },
};

function hasControlChars(str) {
  return CONTROL_CHAR_REGEX.test(str);
}

function isValidIsoDate(str) {
  if (!DATE_REGEX.test(str)) return false;
  const parsed = new Date(`${str}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(str);
}

function validateFieldValue(name, value, rule) {
  if (value === undefined || value === null || value === '') {
    if (rule.optional) return { ok: true, value: '' };
    return { ok: false, error: `El campo '${name}' no puede estar vacío.` };
  }

  if (typeof value === 'string' && hasControlChars(value)) {
    return { ok: false, error: `El campo '${name}' contiene caracteres de control no permitidos.` };
  }

  switch (rule.type) {
    case 'string': {
      const str = String(value).trim();
      if (!rule.optional && str.length === 0) {
        return { ok: false, error: `El campo '${name}' no puede estar vacío.` };
      }
      if (str.length > rule.maxLength) {
        return { ok: false, error: `El campo '${name}' excede ${rule.maxLength} caracteres.` };
      }
      return { ok: true, value: str };
    }
    case 'date': {
      const str = String(value).trim();
      if (!isValidIsoDate(str)) {
        return { ok: false, error: `El campo '${name}' debe tener formato de fecha válido (AAAA-MM-DD).` };
      }
      return { ok: true, value: str };
    }
    case 'email': {
      const str = String(value).trim();
      if (str.length > rule.maxLength || !EMAIL_REGEX.test(str)) {
        return { ok: false, error: `El campo '${name}' debe ser un correo válido.` };
      }
      return { ok: true, value: str };
    }
    case 'number': {
      const num = Number(value);
      if (Number.isNaN(num) || !Number.isFinite(num)) {
        return { ok: false, error: `El campo '${name}' debe ser un número válido.` };
      }
      if (rule.integer && !Number.isInteger(num)) {
        return { ok: false, error: `El campo '${name}' debe ser un número entero.` };
      }
      if (rule.min !== undefined && num < rule.min) {
        return { ok: false, error: `El campo '${name}' debe ser mayor o igual a ${rule.min}.` };
      }
      if (rule.max !== undefined && num > rule.max) {
        return { ok: false, error: `El campo '${name}' debe ser menor o igual a ${rule.max}.` };
      }
      return { ok: true, value: num };
    }
    case 'idRef': {
      const str = String(value).trim();
      if (!str || str.length > 64) {
        return { ok: false, error: `El campo '${name}' tiene un identificador inválido.` };
      }
      return { ok: true, value: value };
    }
    case 'booleanOrStatus': {
      if (typeof value === 'boolean') return { ok: true, value };
      const str = String(value).trim();
      if (str === 'true') return { ok: true, value: true };
      if (str === 'false') return { ok: true, value: false };
      if (str.length > 40) {
        return { ok: false, error: `El campo '${name}' excede la longitud permitida.` };
      }
      return { ok: true, value: str };
    }
    default:
      return { ok: false, error: `Tipo no soportado para '${name}'.` };
  }
}

function sanitizeAndValidate(recurso, body, { partial = false } = {}) {
  const schema = SCHEMAS[recurso];
  if (!schema) {
    return { ok: false, error: 'Recurso no soportado.' };
  }

  const sanitized = {};
  const keys = Object.keys(body);

  for (const key of keys) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    const rule = schema.fields[key];
    if (!rule) continue; // Ignora campos no permitidos (previene mass assignment)

    const result = validateFieldValue(key, body[key], rule);
    if (!result.ok) {
      return result;
    }
    sanitized[key] = result.value;
  }

  if (!partial) {
    for (const reqField of schema.required) {
      if (sanitized[reqField] === undefined) {
        return { ok: false, error: `El campo obligatorio '${reqField}' es requerido.` };
      }
    }
  }

  if (partial && Object.keys(sanitized).length === 0) {
    return { ok: false, error: 'No se enviaron campos válidos para actualizar.' };
  }

  return { ok: true, data: sanitized };
}

function getAllowedQueryFilters(recurso, query) {
  const schema = SCHEMAS[recurso];
  if (!schema) return [];
  return Object.entries(query).filter(
    ([key]) => !FORBIDDEN_KEYS.has(key) && Object.prototype.hasOwnProperty.call(schema.fields, key)
  );
}

module.exports = {
  sanitizeAndValidate,
  getAllowedQueryFilters,
};
