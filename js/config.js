/**
 * Configuración general de la aplicación y definición de los 6 recursos.
 * Detecta automáticamente si se accede mediante proxy/túnel (/api) o directo a localhost:3000.
 */
const API_BASE =
  window.location.port === '3000'
    ? ''
    : window.location.protocol === 'file:' ||
        (window.location.port && window.location.port !== '8080')
      ? 'http://localhost:3000'
      : '/api';

// Definición de los 6 recursos, sus columnas en tabla y campos del formulario modal
const RECURSOS = {
  programas: {
    titulo: 'Programas',
    singular: 'Programa',
    descripcion: 'Administra los programas de formación disponibles.',
    columnas: [
      { clave: 'nombre', etiqueta: 'Nombre' },
      { clave: 'codigo', etiqueta: 'Código' },
      { clave: 'nivel', etiqueta: 'Nivel' },
      { clave: 'duracion', etiqueta: 'Duración (meses)' },
      { clave: 'estado', etiqueta: 'Estado', tipo: 'estado' },
    ],
    campos: [
      { nombre: 'nombre', etiqueta: 'Nombre del programa', tipo: 'text', placeholder: 'Ej. Desarrollo de Software', fullWidth: true },
      { nombre: 'codigo', etiqueta: 'Código', tipo: 'text', placeholder: 'Ej. ADSO' },
      { nombre: 'nivel', etiqueta: 'Nivel', tipo: 'text', placeholder: 'Ej. Tecnólogo', list: 'niveles-sugeridos' },
      { nombre: 'duracion', etiqueta: 'Duración (meses)', tipo: 'number', placeholder: '24', min: 1 },
      { nombre: 'estado', etiqueta: 'Estado', tipo: 'estado' },
    ],
  },

  aprendices: {
    titulo: 'Aprendices',
    singular: 'Aprendiz',
    descripcion: 'Gestiona la información personal y de contacto de los aprendices.',
    columnas: [
      { clave: 'documento', etiqueta: 'Documento' },
      { clave: 'nombres', etiqueta: 'Nombres' },
      { clave: 'apellidos', etiqueta: 'Apellidos' },
      { clave: 'correo', etiqueta: 'Correo' },
      { clave: 'telefono', etiqueta: 'Teléfono' },
      { clave: 'fechaNacimiento', etiqueta: 'Nacimiento' },
      { clave: 'ciudad', etiqueta: 'Ciudad' },
      { clave: 'estado', etiqueta: 'Estado', tipo: 'estado' },
    ],
    campos: [
      { nombre: 'documento', etiqueta: 'Documento', tipo: 'text', placeholder: 'Ej. 1020304050' },
      { nombre: 'nombres', etiqueta: 'Nombres', tipo: 'text', placeholder: 'Ej. Laura Sofía' },
      { nombre: 'apellidos', etiqueta: 'Apellidos', tipo: 'text', placeholder: 'Ej. Gómez Pérez' },
      { nombre: 'correo', etiqueta: 'Correo electrónico', tipo: 'email', placeholder: 'laura@correo.com' },
      { nombre: 'telefono', etiqueta: 'Teléfono', tipo: 'tel', placeholder: 'Ej. 3001234567' },
      { nombre: 'fechaNacimiento', etiqueta: 'Fecha de nacimiento', tipo: 'date' },
      { nombre: 'ciudad', etiqueta: 'Ciudad', tipo: 'text', placeholder: 'Ej. Bogotá' },
      { nombre: 'estado', etiqueta: 'Estado', tipo: 'estado' },
    ],
  },

  instructores: {
    titulo: 'Instructores',
    singular: 'Instructor',
    descripcion: 'Administra los instructores y su especialidad académica.',
    columnas: [
      { clave: 'documento', etiqueta: 'Documento' },
      { clave: 'nombres', etiqueta: 'Nombres' },
      { clave: 'apellidos', etiqueta: 'Apellidos' },
      { clave: 'correo', etiqueta: 'Correo' },
      { clave: 'especialidad', etiqueta: 'Especialidad' },
      { clave: 'estado', etiqueta: 'Estado', tipo: 'estado' },
    ],
    campos: [
      { nombre: 'documento', etiqueta: 'Documento', tipo: 'text', placeholder: 'Ej. 79123456' },
      { nombre: 'nombres', etiqueta: 'Nombres', tipo: 'text', placeholder: 'Ej. Carlos Andrés' },
      { nombre: 'apellidos', etiqueta: 'Apellidos', tipo: 'text', placeholder: 'Ej. Ramírez' },
      { nombre: 'correo', etiqueta: 'Correo electrónico', tipo: 'email', placeholder: 'carlos@correo.com' },
      { nombre: 'especialidad', etiqueta: 'Especialidad', tipo: 'text', placeholder: 'Ej. Bases de Datos', fullWidth: true },
      { nombre: 'estado', etiqueta: 'Estado', tipo: 'estado' },
    ],
  },

  cursos: {
    titulo: 'Cursos',
    singular: 'Curso',
    descripcion: 'Gestiona los cursos y el instructor asignado a cada uno.',
    columnas: [
      { clave: 'nombre', etiqueta: 'Nombre' },
      { clave: 'descripcion', etiqueta: 'Descripción' },
      { clave: 'horas', etiqueta: 'Horas' },
      { clave: 'instructorId', etiqueta: 'Instructor', relacion: 'instructores' },
      { clave: 'estado', etiqueta: 'Estado', tipo: 'estado' },
    ],
    campos: [
      { nombre: 'nombre', etiqueta: 'Nombre del curso', tipo: 'text', placeholder: 'Ej. JavaScript Moderno', fullWidth: true },
      { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'textarea', placeholder: 'Describe el contenido del curso...', fullWidth: true },
      { nombre: 'horas', etiqueta: 'Horas', tipo: 'number', placeholder: '60', min: 1 },
      { nombre: 'instructorId', etiqueta: 'Instructor', tipo: 'select', relacion: 'instructores' },
      { nombre: 'estado', etiqueta: 'Estado', tipo: 'estado', fullWidth: true },
    ],
  },

  matriculas: {
    titulo: 'Matrículas',
    singular: 'Matrícula',
    descripcion: 'Registra la inscripción de aprendices en los cursos.',
    columnas: [
      { clave: 'aprendizId', etiqueta: 'Aprendiz', relacion: 'aprendices' },
      { clave: 'cursoId', etiqueta: 'Curso', relacion: 'cursos' },
      { clave: 'fechaMatricula', etiqueta: 'Fecha de matrícula' },
      { clave: 'estado', etiqueta: 'Estado', tipo: 'estado' },
    ],
    campos: [
      { nombre: 'aprendizId', etiqueta: 'Aprendiz', tipo: 'select', relacion: 'aprendices', fullWidth: true },
      { nombre: 'cursoId', etiqueta: 'Curso', tipo: 'select', relacion: 'cursos', fullWidth: true },
      { nombre: 'fechaMatricula', etiqueta: 'Fecha de matrícula', tipo: 'date' },
      { nombre: 'estado', etiqueta: 'Estado', tipo: 'estado' },
    ],
  },

  calificaciones: {
    titulo: 'Calificaciones',
    singular: 'Calificación',
    descripcion: 'Registra y consulta las notas asociadas a cada matrícula.',
    columnas: [
      { clave: 'matriculaId', etiqueta: 'Matrícula (Aprendiz — Curso)', relacion: 'matriculas' },
      { clave: 'nota', etiqueta: 'Nota' },
      { clave: 'observacion', etiqueta: 'Observación' },
      { clave: 'fecha', etiqueta: 'Fecha' },
    ],
    campos: [
      { nombre: 'matriculaId', etiqueta: 'Matrícula', tipo: 'select', relacion: 'matriculas', fullWidth: true },
      { nombre: 'nota', etiqueta: 'Nota (0 a 5)', tipo: 'number', placeholder: '4.5', min: 0, max: 5, step: '0.1' },
      { nombre: 'fecha', etiqueta: 'Fecha', tipo: 'date' },
      { nombre: 'observacion', etiqueta: 'Observación', tipo: 'textarea', placeholder: 'Comentarios sobre el desempeño...', fullWidth: true },
    ],
  },
};
