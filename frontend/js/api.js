/**
 * Capa de comunicación con la API REST.
 * Centraliza las peticiones GET, POST, PATCH, DELETE y expone el código HTTP devuelto.
 */
const api = {
  ultimoEstado: { status: null, statusText: '' },

  /**
   * Ejecuta una petición fetch y devuelve el JSON parseado.
   * Registra el código HTTP y lanza un error legible si la respuesta falla.
   */
  async request(endpoint, options = {}) {
    const url = `${API_BASE}/${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    };

    const respuesta = await fetch(url, config);
    const statusText =
      respuesta.statusText ||
      (respuesta.status === 200
        ? 'OK'
        : respuesta.status === 201
          ? 'Created'
          : respuesta.status === 404
            ? 'Not Found'
            : '');

    this.ultimoEstado = { status: respuesta.status, statusText };

    const texto = await respuesta.text();
    let cuerpo = null;
    try {
      cuerpo = texto ? JSON.parse(texto) : null;
    } catch (_err) {
      cuerpo = null;
    }

    if (!respuesta.ok) {
      const detalle = cuerpo && cuerpo.error ? ` ${cuerpo.error}` : '';
      const error = new Error(
        `HTTP ${respuesta.status} ${statusText} al consultar ${endpoint}.${detalle}`.trim()
      );
      error.status = respuesta.status;
      error.statusText = statusText;
      throw error;
    }

    return cuerpo;
  },

  /** Obtiene todos los registros de un recurso */
  obtenerTodos(recurso) {
    return this.request(recurso);
  },

  /** Obtiene un registro específico por su id */
  obtenerPorId(recurso, id) {
    return this.request(`${recurso}/${encodeURIComponent(String(id))}`);
  },

  /** Crea un nuevo registro (sin enviar el campo id) */
  crear(recurso, datos) {
    return this.request(recurso, {
      method: 'POST',
      body: JSON.stringify(datos),
    });
  },

  /** Actualiza un registro existente por su id */
  actualizar(recurso, id, datos) {
    return this.request(`${recurso}/${encodeURIComponent(String(id))}`, {
      method: 'PATCH',
      body: JSON.stringify(datos),
    });
  },

  /** Elimina un registro por su id */
  eliminar(recurso, id) {
    return this.request(`${recurso}/${encodeURIComponent(String(id))}`, {
      method: 'DELETE',
    });
  },
};
