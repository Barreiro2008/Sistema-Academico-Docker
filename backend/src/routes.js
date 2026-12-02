const express = require('express');
const { isValidResource, readDb, writeDb, generateId } = require('./db');

const router = express.Router();

// Middleware para validar que el recurso exista en message.json
router.param('recurso', (req, res, next, recurso) => {
  if (!isValidResource(recurso)) {
    return res.status(404).json({
      error: `Recurso '${recurso}' no encontrado.`,
    });
  }
  return next();
});

// GET /api/:recurso - Listar todos los registros
router.get('/:recurso', async (req, res, next) => {
  try {
    const db = await readDb();
    let items = db[req.params.recurso];

    // Filtrado opcional por query params (ej. ?estado=Activo)
    const queryEntries = Object.entries(req.query);
    if (queryEntries.length > 0) {
      items = items.filter((item) =>
        queryEntries.every(([key, value]) => String(item[key]) === String(value))
      );
    }

    res.json(items);
  } catch (err) {
    next(err);
  }
});

// GET /api/:recurso/:id - Obtener un registro por ID
router.get('/:recurso/:id', async (req, res, next) => {
  try {
    const db = await readDb();
    const item = db[req.params.recurso].find(
      (entry) => String(entry.id) === String(req.params.id)
    );
    if (!item) {
      return res.status(404).json({ error: 'Registro no encontrado.' });
    }
    return res.json(item);
  } catch (err) {
    return next(err);
  }
});

// POST /api/:recurso - Crear un nuevo registro
router.post('/:recurso', async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ error: 'El cuerpo de la petición debe ser un objeto JSON.' });
    }

    const db = await readDb();
    const { id: _ignoredId, ...payload } = req.body;
    const newItem = {
      id: generateId(),
      ...payload,
    };

    db[req.params.recurso].push(newItem);
    await writeDb(db);
    return res.status(201).json(newItem);
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/:recurso/:id - Actualización parcial
router.patch('/:recurso/:id', async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ error: 'El cuerpo de la petición debe ser un objeto JSON.' });
    }

    const db = await readDb();
    const list = db[req.params.recurso];
    const index = list.findIndex((entry) => String(entry.id) === String(req.params.id));

    if (index === -1) {
      return res.status(404).json({ error: 'Registro no encontrado.' });
    }

    const { id: _ignoredId, ...updates } = req.body;
    const updated = {
      ...list[index],
      ...updates,
      id: list[index].id,
    };

    list[index] = updated;
    await writeDb(db);
    return res.json(updated);
  } catch (err) {
    return next(err);
  }
});

// PUT /api/:recurso/:id - Reemplazo completo conservando ID
router.put('/:recurso/:id', async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ error: 'El cuerpo de la petición debe ser un objeto JSON.' });
    }

    const db = await readDb();
    const list = db[req.params.recurso];
    const index = list.findIndex((entry) => String(entry.id) === String(req.params.id));

    if (index === -1) {
      return res.status(404).json({ error: 'Registro no encontrado.' });
    }

    const { id: _ignoredId, ...payload } = req.body;
    const replaced = {
      id: list[index].id,
      ...payload,
    };

    list[index] = replaced;
    await writeDb(db);
    return res.json(replaced);
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/:recurso/:id - Eliminar un registro
router.delete('/:recurso/:id', async (req, res, next) => {
  try {
    const db = await readDb();
    const list = db[req.params.recurso];
    const index = list.findIndex((entry) => String(entry.id) === String(req.params.id));

    if (index === -1) {
      return res.status(404).json({ error: 'Registro no encontrado.' });
    }

    const [deleted] = list.splice(index, 1);
    await writeDb(db);
    return res.json(deleted);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
