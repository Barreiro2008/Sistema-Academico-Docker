/**
 * Capa de comunicación con la API REST (json-server).
 * Centraliza las peticiones GET, POST, PUT/PATCH y DELETE.
 */
const api = {
  /**
   * Ejecuta una petición fetch y devuelve el JSON parseado.
   * Lanza un error legible si la respuesta HTTP falla.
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

    if (!respuesta.ok) {
      throw new Error(`Error HTTP ${respuesta.status} al consultar ${endpoint}.`);
    }

    // Algunos DELETE devuelven cuerpo vacío
    const texto = await respuesta.text();
    return texto ? JSON.parse(texto) : null;
  },

  /** Obtiene todos los registros de un recurso */
  obtenerTodos(recurso) {
    return this.request(recurso);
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
