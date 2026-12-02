const express = require('express');
const cors = require('cors');
const { DB_PATH, VALID_RESOURCES, readDb } = require('./db');
const apiRoutes = require('./routes');

const PORT = Number(process.env.PORT) || 3000;
const app = express();

app.use(cors());
app.use(express.json());

app.get('/health', async (_req, res) => {
  try {
    await readDb();
    res.json({ status: 'ok', database: DB_PATH, resources: VALID_RESOURCES });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

app.use('/api', apiRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada.' });
});

app.use((err, _req, res, _next) => {
  console.error('[Backend Error]', err);
  res.status(500).json({ error: 'Error interno del servidor.' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Backend API escuchando en http://0.0.0.0:${PORT}`);
  console.log(`Base de datos JSON: ${DB_PATH}`);
});
