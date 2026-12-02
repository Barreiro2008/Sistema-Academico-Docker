# Sistema Académico — Gestión CRUD con Docker

Aplicación web para la gestión académica de **Programas**, **Aprendices**, **Instructores**, **Cursos**, **Matrículas** y **Calificaciones**, reestructurada en tres capas separadas y orquestada con Docker Compose.

## Estructura del proyecto

```text
.
├── frontend/               # Interfaz web estática servida con Nginx
│   ├── css/styles.css
│   ├── js/
│   │   ├── config.js       # Definición de recursos y configuración de API_BASE
│   │   ├── api.js          # Cliente HTTP (GET, POST, PATCH, DELETE)
│   │   └── main.js         # Lógica de UI, tablas, modales y validaciones
│   ├── index.html
│   ├── nginx.conf          # Proxy inverso de /api/ hacia el backend
│   └── Dockerfile
├── backend/                # API REST con Node.js y Express
│   ├── src/
│   │   ├── db.js           # Lectura y escritura segura sobre message.json
│   │   ├── routes.js       # Rutas CRUD (/api/:recurso)
│   │   └── server.js       # Servidor Express y endpoint /health
│   ├── package.json
│   └── Dockerfile
├── database/
│   └── message.json        # Base de datos JSON persistente
└── docker-compose.yml
```

## Ejecución con Docker

```bash
docker compose up --build -d
```

- **Frontend**: http://localhost:8080
- **Backend API**: http://localhost:3000/api
- **Healthcheck**: http://localhost:3000/health

Para detener los contenedores:

```bash
docker compose down
```

## Endpoints disponibles

- `GET /api/:recurso`
- `GET /api/:recurso/:id`
- `POST /api/:recurso`
- `PATCH /api/:recurso/:id`
- `PUT /api/:recurso/:id`
- `DELETE /api/:recurso/:id`

Recursos válidos en `database/message.json`: `programas`, `aprendices`, `instructores`, `cursos`, `matriculas`, `calificaciones`.
