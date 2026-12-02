# Sistema Académico — Gestión CRUD con Docker

Aplicación web para la gestión académica de **Programas**, **Aprendices**, **Instructores**, **Cursos**, **Matrículas** y **Calificaciones**, estructurada con separación de capas (Frontend, Backend REST API y persistencia JSON en `database/message.json`) y orquestada con Docker Compose.

## Estructura del proyecto

```text
.
├── frontend/
│   ├── css/styles.css
│   ├── js/
│   │   ├── config.js
│   │   ├── api.js
│   │   └── main.js
│   ├── index.html
│   ├── nginx.conf
│   └── Dockerfile
├── backend/
│   ├── src/
│   │   ├── db.js
│   │   ├── validators.js
│   │   ├── routes.js
│   │   └── server.js
│   ├── package.json
│   └── Dockerfile
├── database/
│   └── message.json
├── docs/screenshots/
└── docker-compose.yml
```

## Ejecución con Docker

```bash
docker compose up --build -d
docker compose logs -f backend
docker compose down
```

- **Frontend**: http://localhost:8080
- **Backend API**: http://localhost:3000/api
- **Healthcheck**: http://localhost:3000/health

## Endpoints disponibles

- `GET /api/:recurso` (`200 OK`)
- `GET /api/:recurso/:id` (`200 OK` / `404 Not Found`)
- `POST /api/:recurso` (`201 Created`)
- `PATCH /api/:recurso/:id` (`200 OK`)
- `PUT /api/:recurso/:id` (`200 OK`)
- `DELETE /api/:recurso/:id` (`200 OK`)

Recursos válidos en `database/message.json`: `programas`, `aprendices`, `instructores`, `cursos`, `matriculas`, `calificaciones`.

## Evidencia de funcionamiento

### 1. Gestión de Aprendices
![Gestión de Aprendices](./docs/screenshots/01-aprendices.png)

### 2. Historial de Calificaciones (notas inferiores a 3.0)
![Historial de Calificaciones](./docs/screenshots/02-calificaciones.png)

### 3. Prueba controlada 404 Not Found
![Prueba controlada 404 Not Found](./docs/screenshots/03-prueba-404.png)

### 4. Diseño Responsive (vista móvil)
![Vista móvil responsive](./docs/screenshots/04-movil-responsive.png)

### 5. Logs del servidor (`backend`)
```text
[2026-12-02T20:22:47.835Z] GET /api/aprendices -> 200 (12ms)
[2026-12-02T20:22:47.934Z] GET /api/calificaciones -> 304 (7ms)
[2026-12-02T20:22:48.155Z] GET /api/aprendices/id-inexistente-404 -> 404 (4ms)
```
