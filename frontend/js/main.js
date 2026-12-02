/**
 * Lógica principal de la interfaz CRUD:
 * - Menú de navegación entre los 6 recursos
 * - Carga de datos y resolución de relaciones por ID (comparación como texto)
 * - Tabla dinámica con búsqueda, modal compartido (crear/editar) y eliminación con confirmación
 * - Validaciones de campos vacíos, correo electrónico y nota entre 0 y 5
 */

// Estado global de la aplicación
let recursoActivo = 'programas';
let registroEditandoId = null;

// Almacén en memoria de todos los recursos para resolver relaciones rápidamente
const cacheRecursos = {
  programas: [],
  aprendices: [],
  instructores: [],
  cursos: [],
  matriculas: [],
  calificaciones: [],
};

// Referencias a elementos del DOM
const menuRecursos = document.getElementById('menu-recursos');
const apiEstadoTexto = document.getElementById('api-estado-texto');
const recursoEtiqueta = document.getElementById('recurso-etiqueta');
const recursoTitulo = document.getElementById('recurso-titulo');
const recursoDescripcion = document.getElementById('recurso-descripcion');
const btnNuevo = document.getElementById('btn-nuevo');
const btnRecargar = document.getElementById('btn-recargar');
const busquedaTabla = document.getElementById('busqueda-tabla');
const contadorRegistros = document.getElementById('contador-registros');
const mensajeAlerta = document.getElementById('mensaje-alerta');
const tablaCabecera = document.getElementById('tabla-cabecera');
const tablaCuerpo = document.getElementById('tabla-cuerpo');

// Referencias al modal y formulario
const modalOverlay = document.getElementById('modal-overlay');
const modalSubtitulo = document.getElementById('modal-subtitulo');
const modalTitulo = document.getElementById('modal-titulo');
const modalError = document.getElementById('modal-error');
const formularioRecurso = document.getElementById('formulario-recurso');
const camposFormulario = document.getElementById('campos-formulario');
const btnCerrarModal = document.getElementById('btn-cerrar-modal');
const btnCancelarModal = document.getElementById('btn-cancelar-modal');
const btnGuardarModal = document.getElementById('btn-guardar-modal');

// Escapa caracteres especiales (incluidas comillas para atributos HTML) para evitar XSS
function escaparHTML(valor = '') {
  return String(valor)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Normaliza texto para búsquedas sin tildes ni distinción de mayúsculas
function normalizarTexto(texto = '') {
  return String(texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

// Interpreta el campo estado aunque venga como booleano o texto
function esEstadoActivo(valor) {
  if (typeof valor === 'boolean') return valor;
  const texto = String(valor).trim().toLowerCase();
  return texto === 'true' || texto === 'activo' || texto === 'activa' || texto === '1';
}

// Muestra mensajes temporales de éxito o error en la pantalla principal
let timerAlerta = null;
function mostrarMensaje(texto, tipo = 'success') {
  clearTimeout(timerAlerta);
  mensajeAlerta.textContent = texto;
  mensajeAlerta.className = `alert ${tipo}`;
  mensajeAlerta.hidden = false;

  timerAlerta = setTimeout(() => {
    mensajeAlerta.hidden = true;
  }, 4000);
}

// Muestra u oculta errores de validación dentro del modal
function mostrarErrorModal(texto = '') {
  if (!texto) {
    modalError.hidden = true;
    modalError.textContent = '';
    return;
  }
  modalError.textContent = texto;
  modalError.hidden = false;
}

// Busca un registro por ID comparando ambos valores como texto
function buscarPorId(nombreRecurso, idBuscado) {
  const lista = cacheRecursos[nombreRecurso] || [];
  return lista.find((item) => String(item.id) === String(idBuscado)) || null;
}

// Obtiene el nombre legible de una relación a partir de su ID
function obtenerNombreRelacion(nombreRecurso, idValor) {
  if (idValor === undefined || idValor === null || idValor === '') {
    return 'Sin asignar';
  }

  const registro = buscarPorId(nombreRecurso, idValor);
  if (!registro) {
    return `No encontrado (#${idValor})`;
  }

  if (nombreRecurso === 'instructores' || nombreRecurso === 'aprendices') {
    return `${registro.nombres} ${registro.apellidos}`.trim();
  }

  if (nombreRecurso === 'cursos') {
    return registro.nombre;
  }

  if (nombreRecurso === 'matriculas') {
    const aprendiz = obtenerNombreRelacion('aprendices', registro.aprendizId);
    const curso = obtenerNombreRelacion('cursos', registro.cursoId);
    return `${aprendiz} — ${curso}`;
  }

  return String(registro.id);
}

// Iconos SVG uniformes por recurso
const ICONOS_RECURSOS = {
  programas:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>',
  aprendices:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  instructores:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
  cursos:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="14" x="3" y="4" rx="2"/><line x1="8" y1="20" x2="16" y2="20"/><line x1="12" y1="18" x2="12" y2="20"/></svg>',
  matriculas:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
  calificaciones:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V10"/><path d="M18 20V4"/><path d="M6 20v-4"/></svg>',
};

// Construye los botones del menú lateral con los 6 recursos
function renderizarMenu() {
  menuRecursos.innerHTML = Object.entries(RECURSOS)
    .map(([clave, config]) => {
      const activo = clave === recursoActivo ? 'active' : '';
      const icono = ICONOS_RECURSOS[clave] || '';
      const total = (cacheRecursos[clave] || []).length;
      return `
        <button type="button" class="nav-btn ${activo}" data-recurso="${clave}">
          <span class="nav-btn-label">
            ${icono}
            <span>${escaparHTML(config.titulo)}</span>
          </span>
          <span class="nav-count">${total}</span>
        </button>
      `;
    })
    .join('');
}

// Carga los 6 recursos desde la API para mantener actualizadas tablas y listas desplegables
async function cargarTodosLosRecursos() {
  const nombres = Object.keys(RECURSOS);
  const resultados = await Promise.allSettled(
    nombres.map((nombre) => api.obtenerTodos(nombre))
  );

  const errores = [];

  resultados.forEach((resultado, indice) => {
    const nombre = nombres[indice];
    if (resultado.status === 'fulfilled' && Array.isArray(resultado.value)) {
      cacheRecursos[nombre] = resultado.value;
    } else {
      errores.push(nombre);
    }
  });

  if (errores.length === nombres.length) {
    apiEstadoTexto.textContent = 'Sin conexión con la API';
    mostrarMensaje(
      'No se pudo conectar con la API. Verifica que el backend esté ejecutándose en el puerto 3000.',
      'error'
    );
  } else if (errores.length > 0) {
    apiEstadoTexto.textContent = 'Conexión parcial';
    mostrarMensaje(`No se pudieron cargar: ${errores.join(', ')}.`, 'error');
  } else {
    apiEstadoTexto.textContent = 'API conectada (200 OK)';
  }

  renderizarMenu();
}

// Renderiza la cabecera y las filas de la tabla del recurso activo
function renderizarTabla() {
  const config = RECURSOS[recursoActivo];
  const registros = cacheRecursos[recursoActivo] || [];
  const filtro = normalizarTexto(busquedaTabla.value);

  // Actualizar textos del encabezado
  recursoEtiqueta.textContent = config.titulo;
  recursoTitulo.textContent = config.titulo;
  recursoDescripcion.textContent = config.descripcion;
  btnNuevo.textContent = `+ Nuevo ${config.singular.toLowerCase()}`;

  // Cabecera de tabla
  tablaCabecera.innerHTML = `
    <tr>
      ${config.columnas.map((col) => `<th>${escaparHTML(col.etiqueta)}</th>`).join('')}
      <th>Acciones</th>
    </tr>
  `;

  // Filtrar registros según búsqueda usando el texto visible (incluye relaciones resueltas)
  const filtrados = registros.filter((fila) => {
    if (!filtro) return true;

    const textoFila = config.columnas
      .map((col) => {
        if (col.relacion) {
          return obtenerNombreRelacion(col.relacion, fila[col.clave]);
        }
        if (col.tipo === 'estado') {
          return esEstadoActivo(fila[col.clave]) ? 'activo' : 'inactivo';
        }
        return fila[col.clave] ?? '';
      })
      .join(' ');

    return normalizarTexto(textoFila).includes(filtro);
  });

  contadorRegistros.textContent = `${filtrados.length} de ${registros.length} registros`;

  if (filtrados.length === 0) {
    tablaCuerpo.innerHTML = `
      <tr>
        <td colspan="${config.columnas.length + 1}" class="empty-cell">
          No hay registros para mostrar en ${escaparHTML(config.titulo.toLowerCase())}.
        </td>
      </tr>
    `;
    return;
  }

  tablaCuerpo.innerHTML = filtrados
    .map((fila) => {
      const esNotaBaja =
        recursoActivo === 'calificaciones' && Number(fila.nota) < 3.0;

      const celdas = config.columnas
        .map((col) => {
          const valor = fila[col.clave];

          if (col.tipo === 'estado') {
            const activo = esEstadoActivo(valor);
            return `
              <td>
                <span class="badge ${activo ? 'badge-active' : 'badge-inactive'}">
                  ${activo ? 'Activo' : 'Inactivo'}
                </span>
              </td>
            `;
          }

          if (recursoActivo === 'calificaciones' && col.clave === 'nota') {
            const notaNum = Number(valor);
            const claseNota = notaNum < 3.0 ? 'low' : 'ok';
            const etiquetaNota = notaNum < 3.0 ? `${escaparHTML(valor)} (Bajo)` : escaparHTML(valor);
            return `<td><span class="grade-pill ${claseNota}">${etiquetaNota}</span></td>`;
          }

          if (col.relacion) {
            const nombreLegible = obtenerNombreRelacion(col.relacion, valor);
            return `<td>${escaparHTML(nombreLegible)}</td>`;
          }

          return `<td>${escaparHTML(valor ?? '')}</td>`;
        })
        .join('');

      const botonAlternarEstado =
        recursoActivo === 'aprendices'
          ? `
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                data-accion="alternar-estado"
                data-id="${escaparHTML(fila.id)}"
              >
                ${esEstadoActivo(fila.estado) ? 'Inactivar' : 'Activar'}
              </button>
            `
          : '';

      return `
        <tr class="${esNotaBaja ? 'row-low-grade' : ''}">
          ${celdas}
          <td>
            <div class="table-actions">
              ${botonAlternarEstado}
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                data-accion="editar"
                data-id="${escaparHTML(fila.id)}"
              >
                Editar
              </button>
              <button
                type="button"
                class="btn btn-danger btn-sm"
                data-accion="eliminar"
                data-id="${escaparHTML(fila.id)}"
              >
                Eliminar
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

// Genera las opciones de una lista desplegable según la relación
function generarOpcionesRelacion(nombreRecurso, valorActual = '') {
  const lista = cacheRecursos[nombreRecurso] || [];
  const opciones = lista
    .map((item) => {
      let etiqueta = '';

      if (nombreRecurso === 'instructores' || nombreRecurso === 'aprendices') {
        etiqueta = `${item.nombres} ${item.apellidos} (${item.documento})`;
      } else if (nombreRecurso === 'cursos') {
        etiqueta = item.nombre;
      } else if (nombreRecurso === 'matriculas') {
        const aprendiz = obtenerNombreRelacion('aprendices', item.aprendizId);
        const curso = obtenerNombreRelacion('cursos', item.cursoId);
        etiqueta = `#${item.id} · ${aprendiz} — ${curso}`;
      }

      // Comparación de IDs convertidos a texto
      const seleccionado = String(item.id) === String(valorActual) ? 'selected' : '';
      return `<option value="${escaparHTML(item.id)}" ${seleccionado}>${escaparHTML(etiqueta)}</option>`;
    })
    .join('');

  return `<option value="">Selecciona una opción...</option>${opciones}`;
}

// Construye los campos del formulario dentro del modal según el recurso activo
function construirCamposModal(registro = null) {
  const config = RECURSOS[recursoActivo];

  camposFormulario.innerHTML = config.campos
    .map((campo) => {
      const claseAncho = campo.fullWidth ? 'field full-width' : 'field';
      const idInput = `campo-${campo.nombre}`;
      const valorActual = registro ? registro[campo.nombre] : '';

      if (campo.tipo === 'estado') {
        const activo = registro ? esEstadoActivo(valorActual) : true;
        return `
          <div class="${claseAncho}">
            <label for="${idInput}">${escaparHTML(campo.etiqueta)} *</label>
            <select id="${idInput}" name="${campo.nombre}" required>
              <option value="true" ${activo ? 'selected' : ''}>Activo</option>
              <option value="false" ${!activo ? 'selected' : ''}>Inactivo</option>
            </select>
          </div>
        `;
      }

      if (campo.tipo === 'select') {
        return `
          <div class="${claseAncho}">
            <label for="${idInput}">${escaparHTML(campo.etiqueta)} *</label>
            <select id="${idInput}" name="${campo.nombre}" required>
              ${generarOpcionesRelacion(campo.relacion, valorActual)}
            </select>
          </div>
        `;
      }

      if (campo.tipo === 'textarea') {
        return `
          <div class="${claseAncho}">
            <label for="${idInput}">${escaparHTML(campo.etiqueta)} *</label>
            <textarea
              id="${idInput}"
              name="${campo.nombre}"
              placeholder="${escaparHTML(campo.placeholder || '')}"
              required
            >${escaparHTML(valorActual ?? '')}</textarea>
          </div>
        `;
      }

      const attrs = [
        `type="${campo.tipo}"`,
        `id="${idInput}"`,
        `name="${campo.nombre}"`,
        `value="${escaparHTML(valorActual ?? '')}"`,
        campo.placeholder ? `placeholder="${escaparHTML(campo.placeholder)}"` : '',
        campo.list ? `list="${campo.list}"` : '',
        campo.min !== undefined ? `min="${campo.min}"` : '',
        campo.max !== undefined ? `max="${campo.max}"` : '',
        campo.step !== undefined ? `step="${campo.step}"` : '',
        'required',
      ]
        .filter(Boolean)
        .join(' ');

      return `
        <div class="${claseAncho}">
          <label for="${idInput}">${escaparHTML(campo.etiqueta)} *</label>
          <input ${attrs} />
        </div>
      `;
    })
    .join('');
}

// Abre el modal para crear (registro = null) o editar (registro = objeto)
async function abrirModal(registro = null) {
  // Asegurar que las relaciones estén actualizadas antes de llenar los selects
  await cargarTodosLosRecursos();

  const config = RECURSOS[recursoActivo];
  registroEditandoId = registro ? registro.id : null;

  modalSubtitulo.textContent = config.singular;
  modalTitulo.textContent = registro
    ? `Editar ${config.singular.toLowerCase()}`
    : `Nuevo ${config.singular.toLowerCase()}`;
  btnGuardarModal.textContent = registro ? 'Actualizar' : 'Guardar';

  mostrarErrorModal('');
  construirCamposModal(registro);
  modalOverlay.hidden = false;

  // Enfocar el primer campo del formulario
  const primerCampo = camposFormulario.querySelector('input, select, textarea');
  if (primerCampo) primerCampo.focus();
}

// Cierra la ventana modal y limpia su estado
function cerrarModal() {
  modalOverlay.hidden = true;
  registroEditandoId = null;
  mostrarErrorModal('');
  formularioRecurso.reset();
}

// Valida y construye el objeto a enviar a la API (sin incluir id al crear)
function validarYConstruirPayload() {
  const config = RECURSOS[recursoActivo];
  const payload = {};
  const regexCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  for (const campo of config.campos) {
    const elemento = document.getElementById(`campo-${campo.nombre}`);
    const valorCrudo = elemento ? elemento.value.trim() : '';

    // Validar que no esté vacío
    if (!valorCrudo) {
      return { error: `El campo "${campo.etiqueta}" es obligatorio.` };
    }

    // Validar formato de correo electrónico
    if (campo.tipo === 'email' && !regexCorreo.test(valorCrudo)) {
      return { error: `Ingresa un correo electrónico válido en "${campo.etiqueta}".` };
    }

    // Convertir y validar campos numéricos
    if (campo.tipo === 'number') {
      const numero = Number(valorCrudo);
      if (Number.isNaN(numero)) {
        return { error: `El campo "${campo.etiqueta}" debe ser un número válido.` };
      }

      if (campo.nombre === 'nota' && (numero < 0 || numero > 5)) {
        return { error: 'La nota debe estar entre 0 y 5.' };
      }

      if ((campo.nombre === 'duracion' || campo.nombre === 'horas') && (numero <= 0 || !Number.isInteger(numero))) {
        return { error: `El campo "${campo.etiqueta}" debe ser un número entero mayor a 0.` };
      }

      payload[campo.nombre] = numero;
      continue;
    }

    // Convertir estado a booleano
    if (campo.tipo === 'estado') {
      payload[campo.nombre] = valorCrudo === 'true';
      continue;
    }

    payload[campo.nombre] = valorCrudo;
  }

  // Validar documento único en aprendices antes de enviar POST/PATCH
  if (recursoActivo === 'aprendices' && payload.documento) {
    const docNormalizado = String(payload.documento).trim();
    const duplicado = (cacheRecursos.aprendices || []).some(
      (item) =>
        String(item.documento).trim() === docNormalizado &&
        String(item.id) !== String(registroEditandoId ?? '')
    );
    if (duplicado) {
      return {
        error: `Ya existe un aprendiz registrado con el documento ${docNormalizado}.`,
      };
    }
  }

  return { payload };
}

// Maneja el envío del formulario modal (Crear o Editar)
formularioRecurso.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  mostrarErrorModal('');

  const { payload, error } = validarYConstruirPayload();
  if (error) {
    mostrarErrorModal(error);
    return;
  }

  btnGuardarModal.disabled = true;

  try {
    if (registroEditandoId !== null) {
      await api.actualizar(recursoActivo, registroEditandoId, payload);
      const { status, statusText } = api.ultimoEstado;
      mostrarMensaje(
        `${RECURSOS[recursoActivo].singular} actualizado correctamente (${status} ${statusText}).`
      );
    } else {
      // Al crear, nunca se envía el campo id (lo genera el backend)
      await api.crear(recursoActivo, payload);
      const { status, statusText } = api.ultimoEstado;
      mostrarMensaje(
        `${RECURSOS[recursoActivo].singular} creado correctamente (${status} ${statusText}).`
      );
    }

    cerrarModal();
    await cargarTodosLosRecursos();
    renderizarTabla();
  } catch (err) {
    mostrarErrorModal(err.message || 'Ocurrió un error al guardar el registro.');
  } finally {
    btnGuardarModal.disabled = false;
  }
});

// Control del menú lateral en dispositivos móviles
const sidebar = document.getElementById('sidebar');
const sidebarBackdrop = document.getElementById('sidebar-backdrop');
const btnAbrirMenu = document.getElementById('btn-abrir-menu');
const btnCerrarMenu = document.getElementById('btn-cerrar-menu');

function alternarMenuMovil(abrir) {
  if (!sidebar || !sidebarBackdrop) return;
  sidebar.classList.toggle('open', abrir);
  sidebarBackdrop.hidden = !abrir;
  if (btnAbrirMenu) {
    btnAbrirMenu.setAttribute('aria-expanded', String(abrir));
  }
}

if (btnAbrirMenu) {
  btnAbrirMenu.addEventListener('click', () => alternarMenuMovil(true));
}
if (btnCerrarMenu) {
  btnCerrarMenu.addEventListener('click', () => alternarMenuMovil(false));
}
if (sidebarBackdrop) {
  sidebarBackdrop.addEventListener('click', () => alternarMenuMovil(false));
}

// Cambia de recurso al hacer clic en el menú
menuRecursos.addEventListener('click', async (evento) => {
  const boton = evento.target.closest('button[data-recurso]');
  if (!boton) return;

  alternarMenuMovil(false);

  const nuevoRecurso = boton.dataset.recurso;
  if (nuevoRecurso === recursoActivo) return;

  recursoActivo = nuevoRecurso;
  busquedaTabla.value = '';
  renderizarMenu();
  await cargarTodosLosRecursos();
  renderizarTabla();
});

// Acciones de Editar y Eliminar en la tabla
tablaCuerpo.addEventListener('click', async (evento) => {
  const boton = evento.target.closest('button[data-accion]');
  if (!boton) return;

  const { accion, id } = boton.dataset;
  const registro = buscarPorId(recursoActivo, id);
  if (!registro) return;

  if (accion === 'alternar-estado') {
    const nuevoEstado = esEstadoActivo(registro.estado) ? 'Inactivo' : 'Activo';
    try {
      await api.actualizar(recursoActivo, registro.id, { estado: nuevoEstado });
      const { status, statusText } = api.ultimoEstado;
      await cargarTodosLosRecursos();
      renderizarTabla();
      mostrarMensaje(
        `Estado de ${registro.nombres} actualizado a ${nuevoEstado} (${status} ${statusText}).`
      );
    } catch (err) {
      mostrarMensaje(err.message || 'No se pudo actualizar el estado.', 'error');
    }
    return;
  }

  if (accion === 'editar') {
    await abrirModal(registro);
    return;
  }

  if (accion === 'eliminar') {
    const confirmado = confirm(
      `¿Seguro que deseas eliminar este registro de ${RECURSOS[recursoActivo].titulo.toLowerCase()}?`
    );
    if (!confirmado) return;

    try {
      await api.eliminar(recursoActivo, registro.id);
      const { status, statusText } = api.ultimoEstado;
      mostrarMensaje(
        `${RECURSOS[recursoActivo].singular} eliminado correctamente (${status} ${statusText}).`
      );
      await cargarTodosLosRecursos();
      renderizarTabla();
    } catch (err) {
      mostrarMensaje(err.message || 'No se pudo eliminar el registro.', 'error');
    }
  }
});

// Eventos generales de UI
btnNuevo.addEventListener('click', () => abrirModal(null));
btnCerrarModal.addEventListener('click', cerrarModal);
btnCancelarModal.addEventListener('click', cerrarModal);
busquedaTabla.addEventListener('input', renderizarTabla);

const btnTest404 = document.getElementById('btn-test-404');
if (btnTest404) {
  btnTest404.addEventListener('click', async () => {
    try {
      await api.obtenerPorId('aprendices', 'id-inexistente-404');
    } catch (err) {
      if (err.status === 404) {
        mostrarMensaje(
          'Prueba controlada 404 Not Found: el recurso solicitado no existe en el servidor. La aplicación continúa funcionando sin bloqueos.',
          'error'
        );
      } else {
        mostrarMensaje(err.message || 'Error al probar recurso inexistente.', 'error');
      }
    }
  });
}

btnRecargar.addEventListener('click', async () => {
  await cargarTodosLosRecursos();
  renderizarTabla();
  mostrarMensaje('Datos actualizados (200 OK).');
});

// Cerrar modal al hacer clic fuera del cuadro o presionar Escape
modalOverlay.addEventListener('click', (evento) => {
  if (evento.target === modalOverlay) {
    cerrarModal();
  }
});

document.addEventListener('keydown', (evento) => {
  if (evento.key === 'Escape') {
    if (!modalOverlay.hidden) cerrarModal();
    alternarMenuMovil(false);
  }
});

// Inicialización de la aplicación
async function iniciarAplicacion() {
  renderizarMenu();
  await cargarTodosLosRecursos();
  renderizarTabla();
}

iniciarAplicacion();
