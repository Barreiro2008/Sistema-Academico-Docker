const API_URL =
  window.location.port === '3000'
    ? '/programas'
    : window.location.protocol === 'file:' ||
        (window.location.port && window.location.port !== '8080')
      ? 'http://localhost:8080/api/programas'
      : '/api/programas';

// Estado en memoria
let programas = [];

// Referencias al DOM
const form = document.getElementById('programa-form');
const tituloFormulario = document.getElementById('titulo-formulario');
const inputId = document.getElementById('programa-id');
const inputNombre = document.getElementById('nombre');
const inputCodigo = document.getElementById('codigo');
const selectNivel = document.getElementById('nivel');
const inputDuracion = document.getElementById('duracion');
const checkEstado = document.getElementById('estado');
const btnGuardar = document.getElementById('btn-guardar');
const btnCancelar = document.getElementById('btn-cancelar');

const filtroBusqueda = document.getElementById('filtro-busqueda');
const filtroNivel = document.getElementById('filtro-nivel');
const filtroEstado = document.getElementById('filtro-estado');
const btnLimpiarFiltros = document.getElementById('btn-limpiar-filtros');

const contadorResultados = document.getElementById('contador-resultados');
const listaProgramas = document.getElementById('lista-programas');
const alerta = document.getElementById('alerta');

// Normaliza texto (sin tildes y en minúsculas) para filtrar con precisión
function normalizar(texto = '') {
  return String(texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

// Evita inyección de HTML al renderizar datos
function escaparHTML(texto = '') {
  const div = document.createElement('div');
  div.textContent = texto;
  return div.innerHTML;
}

// Muestra alertas temporales de éxito o error
let alertaTimer;
function mostrarAlerta(mensaje, tipo = 'success') {
  clearTimeout(alertaTimer);
  alerta.textContent = mensaje;
  alerta.className = `alert ${tipo}`;
  alerta.hidden = false;

  alertaTimer = setTimeout(() => {
    alerta.hidden = true;
  }, 3500);
}

// 1. Cargar programas desde la API (GET) a través del proxy
async function cargarProgramas() {
  try {
    contadorResultados.textContent = 'Cargando programas...';
    const response = await fetch(API_URL);
    if (!response.ok) {
      throw new Error('No se pudieron cargar los programas.');
    }

    programas = await response.json();
    aplicarFiltros();
  } catch (error) {
    contadorResultados.textContent = 'Error de conexión con la API';
    listaProgramas.innerHTML = `
      <div class="empty-state">
        No se pudo conectar con <strong>${escaparHTML(API_URL)}</strong>. Verifica que <code>npm start</code> (en <strong>servidor</strong>) y <code>node proxy.js</code> (en <strong>public</strong>) estén ejecutándose.
      </div>
    `;
    mostrarAlerta(error.message, 'error');
  }
}

// 2. Filtrar y renderizar en pantalla
function aplicarFiltros() {
  const texto = normalizar(filtroBusqueda.value);
  const nivel = normalizar(filtroNivel.value);
  const estado = filtroEstado.value;

  const filtrados = programas.filter((programa) => {
    const coincideTexto =
      !texto ||
      normalizar(programa.nombre).includes(texto) ||
      normalizar(programa.codigo).includes(texto);

    const coincideNivel = !nivel || normalizar(programa.nivel) === nivel;

    const coincideEstado =
      estado === '' || String(programa.estado) === estado;

    return coincideTexto && coincideNivel && coincideEstado;
  });

  renderizarProgramas(filtrados);
}

function renderizarProgramas(lista) {
  contadorResultados.textContent = `Mostrando ${lista.length} de ${programas.length} programas`;

  if (lista.length === 0) {
    listaProgramas.innerHTML = `
      <div class="empty-state">
        No se encontraron programas con los filtros actuales.
      </div>
    `;
    return;
  }

  listaProgramas.innerHTML = lista
    .map(
      (p) => `
      <article class="program-card">
        <div class="program-header">
          <h3 class="program-title">${escaparHTML(p.nombre)}</h3>
          <span class="badge ${p.estado ? 'badge-active' : 'badge-inactive'}">
            ${p.estado ? 'Activo' : 'Inactivo'}
          </span>
        </div>

        <div class="program-meta">
          <span><strong>Código:</strong> ${escaparHTML(p.codigo)}</span>
          <span><strong>Nivel:</strong> ${escaparHTML(p.nivel)}</span>
          <span><strong>Duración:</strong> ${Number(p.duracion)} meses</span>
        </div>

        <div class="program-actions">
          <button type="button" class="btn btn-secondary btn-sm" data-accion="editar" data-id="${escaparHTML(p.id)}">
            Editar
          </button>
          <button type="button" class="btn btn-secondary btn-sm" data-accion="estado" data-id="${escaparHTML(p.id)}">
            ${p.estado ? 'Desactivar' : 'Activar'}
          </button>
          <button type="button" class="btn btn-danger btn-sm" data-accion="eliminar" data-id="${escaparHTML(p.id)}">
            Eliminar
          </button>
        </div>
      </article>
    `
    )
    .join('');
}

// 3. Crear (POST) o Actualizar (PATCH) desde el formulario
form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const id = inputId.value;
  const payload = {
    nombre: inputNombre.value.trim(),
    codigo: inputCodigo.value.trim(),
    nivel: selectNivel.value,
    duracion: Number(inputDuracion.value),
    estado: checkEstado.checked,
  };

  if (
    !payload.nombre ||
    !payload.codigo ||
    !payload.nivel ||
    Number.isNaN(payload.duracion) ||
    payload.duracion <= 0
  ) {
    mostrarAlerta('Completa todos los campos obligatorios correctamente.', 'error');
    return;
  }

  btnGuardar.disabled = true;

  try {
    const url = id ? `${API_URL}/${encodeURIComponent(id)}` : API_URL;
    const method = id ? 'PATCH' : 'POST';

    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error('Error al guardar el programa.');
    }

    resetearFormulario();
    await cargarProgramas();
    mostrarAlerta(
      id ? 'Programa actualizado correctamente.' : 'Programa creado correctamente.'
    );
  } catch (error) {
    mostrarAlerta(error.message, 'error');
  } finally {
    btnGuardar.disabled = false;
  }
});

// 4. Acciones en las tarjetas (delegación de eventos)
listaProgramas.addEventListener('click', async (e) => {
  const boton = e.target.closest('button[data-accion]');
  if (!boton) return;

  const { accion, id } = boton.dataset;
  const programa = programas.find((p) => String(p.id) === String(id));
  if (!programa) return;

  if (accion === 'editar') {
    cargarEnFormulario(programa);
    return;
  }

  if (accion === 'estado') {
    await cambiarEstado(programa);
    return;
  }

  if (accion === 'eliminar') {
    await eliminarPrograma(programa);
  }
});

function cargarEnFormulario(programa) {
  inputId.value = programa.id;
  inputNombre.value = programa.nombre;
  inputCodigo.value = programa.codigo;

  // Coincidir nivel aunque tenga variación de tildes
  const opcion = Array.from(selectNivel.options).find(
    (opt) => normalizar(opt.value) === normalizar(programa.nivel)
  );
  selectNivel.value = opcion ? opcion.value : '';

  inputDuracion.value = programa.duracion;
  checkEstado.checked = Boolean(programa.estado);

  tituloFormulario.textContent = 'Editar programa';
  btnGuardar.textContent = 'Actualizar programa';
  btnCancelar.hidden = false;
  inputNombre.focus();
}

function resetearFormulario() {
  form.reset();
  inputId.value = '';
  checkEstado.checked = true;
  tituloFormulario.textContent = 'Nuevo programa';
  btnGuardar.textContent = 'Guardar programa';
  btnCancelar.hidden = true;
}

async function cambiarEstado(programa) {
  try {
    const response = await fetch(`${API_URL}/${encodeURIComponent(programa.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado: !programa.estado }),
    });

    if (!response.ok) {
      throw new Error('No se pudo actualizar el estado.');
    }

    await cargarProgramas();
    mostrarAlerta('Estado actualizado.');
  } catch (error) {
    mostrarAlerta(error.message, 'error');
  }
}

async function eliminarPrograma(programa) {
  const confirmado = confirm(`¿Seguro que deseas eliminar "${programa.nombre}"?`);
  if (!confirmado) return;

  try {
    const response = await fetch(`${API_URL}/${encodeURIComponent(programa.id)}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      throw new Error('No se pudo eliminar el programa.');
    }

    if (inputId.value === String(programa.id)) {
      resetearFormulario();
    }

    await cargarProgramas();
    mostrarAlerta('Programa eliminado.');
  } catch (error) {
    mostrarAlerta(error.message, 'error');
  }
}

// Eventos de filtros y cancelar edición
filtroBusqueda.addEventListener('input', aplicarFiltros);
filtroNivel.addEventListener('change', aplicarFiltros);
filtroEstado.addEventListener('change', aplicarFiltros);

btnLimpiarFiltros.addEventListener('click', () => {
  filtroBusqueda.value = '';
  filtroNivel.value = '';
  filtroEstado.value = '';
  aplicarFiltros();
});

btnCancelar.addEventListener('click', resetearFormulario);

// Inicializar
cargarProgramas();