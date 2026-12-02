# Sistema Académico — Gestión CRUD con Docker

Aplicación web para la gestión académica de **Programas**, **Aprendices**, **Instructores**, **Cursos**, **Matrículas** y **Calificaciones**, estructurada con separación de capas (Frontend, Backend REST API y persistencia JSON en `database/message.json`) y orquestada con Docker Compose.

## Estructura del proyecto

```text
.
├── frontend/               # Interfaz web estática servida con Nginx
│   ├── css/styles.css      # Hoja de estilos minimalista y responsive
│   ├── js/
│   │   ├── config.js       # Definición de los 6 recursos y configuración de API_BASE
│   │   ├── api.js          # Cliente HTTP (GET, POST, PATCH, DELETE) y seguimiento de códigos HTTP
│   │   └── main.js         # Lógica de UI, validaciones, tablas y modales
│   ├── index.html
│   ├── nginx.conf          # Proxy inverso de /api/ hacia el backend y cabeceras de seguridad
│   └── Dockerfile
├── backend/                # API REST con Node.js y Express
│   ├── src/
│   │   ├── db.js           # Lectura y escritura serializada sobre message.json
│   │   ├── validators.js   # Validación estricta de esquemas y tipos por recurso
│   │   ├── routes.js       # Rutas CRUD (/api/:recurso)
│   │   └── server.js       # Servidor Express, logs de peticiones y /health
│   ├── package.json
│   └── Dockerfile
├── database/
│   └── message.json        # Base de datos JSON persistente
├── docs/screenshots/       # Capturas de evidencia de funcionamiento
└── docker-compose.yml
```

## Ejecución con Docker

```bash
docker compose up --build -d
```

- **Frontend**: http://localhost:8080
- **Backend API**: http://localhost:3000/api
- **Healthcheck**: http://localhost:3000/health

Para monitorear en consola cada solicitud entrante al servidor:

```bash
docker compose logs -f backend
```

Para detener los contenedores:

```bash
docker compose down
```

## Endpoints disponibles

- `GET /api/:recurso` (`200 OK`)
- `GET /api/:recurso/:id` (`200 OK` / `404 Not Found`)
- `POST /api/:recurso` (`201 Created`)
- `PATCH /api/:recurso/:id` (`200 OK`)
- `PUT /api/:recurso/:id` (`200 OK`)
- `DELETE /api/:recurso/:id` (`200 OK`)

Recursos válidos en `database/message.json`: `programas`, `aprendices`, `instructores`, `cursos`, `matriculas`, `calificaciones`.

## Evidencia de funcionamiento

### 1. Gestión de Aprendices (GET, validación de documento único, PATCH de estado y DELETE)
![Gestión de Aprendices](./docs/screenshots/01-aprendices.png)

### 2. Historial de Calificaciones (resaltado visual de notas inferiores a 3.0)
![Historial de Calificaciones](./docs/screenshots/02-calificaciones.png)

### 3. Prueba controlada de error 404 Not Found
![Prueba controlada 404 Not Found](./docs/screenshots/03-prueba-404.png)

### 4. Diseño Responsive (vista móvil)
![Vista móvil responsive](./docs/screenshots/04-movil-responsive.png)

### 5. Logs de actividad en la consola del servidor (`backend`)
```text
[2026-12-02T20:22:47.835Z] GET /api/aprendices -> 200 (12ms)
[2026-12-02T20:22:47.934Z] GET /api/calificaciones -> 304 (7ms)
[2026-12-02T20:22:48.155Z] GET /api/aprendices/id-inexistente-404 -> 404 (4ms)
```
