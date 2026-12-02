const express = require('express');
const { isValidResource, readDb, mutateDb, generateId } = require('./db');
const { sanitizeAndValidate, getAllowedQueryFilters } = require('./validators');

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

    // Filtrado opcional solo sobre campos permitidos del esquema
    const queryEntries = getAllowedQueryFilters(req.params.recurso, req.query);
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

    const validation = sanitizeAndValidate(req.params.recurso, req.body, { partial: false });
    if (!validation.ok) {
      return res.status(400).json({ error: validation.error });
    }

    const outcome = await mutateDb((db) => {
      if (req.params.recurso === 'aprendices') {
        const duplicado = db.aprendices.some(
          (entry) => String(entry.documento).trim() === String(validation.data.documento).trim()
        );
        if (duplicado) {
          return {
            commit: false,
            status: 409,
            body: {
              error: `Ya existe un aprendiz registrado con el documento ${validation.data.documento}.`,
            },
          };
        }
      }

      const newItem = {
        id: generateId(),
        ...validation.data,
      };
      db[req.params.recurso].push(newItem);
      return { commit: true, status: 201, body: newItem };
    });

    return res.status(outcome.status).json(outcome.body);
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

    const validation = sanitizeAndValidate(req.params.recurso, req.body, { partial: true });
    if (!validation.ok) {
      return res.status(400).json({ error: validation.error });
    }

    const outcome = await mutateDb((db) => {
      const list = db[req.params.recurso];
      const index = list.findIndex((entry) => String(entry.id) === String(req.params.id));

      if (index === -1) {
        return { commit: false, status: 404, body: { error: 'Registro no encontrado.' } };
      }

      if (req.params.recurso === 'aprendices' && validation.data.documento !== undefined) {
        const duplicado = list.some(
          (entry) =>
            String(entry.documento).trim() === String(validation.data.documento).trim() &&
            String(entry.id) !== String(req.params.id)
        );
        if (duplicado) {
          return {
            commit: false,
            status: 409,
            body: {
              error: `Ya existe un aprendiz registrado con el documento ${validation.data.documento}.`,
            },
          };
        }
      }

      const updated = {
        ...list[index],
        ...validation.data,
        id: list[index].id,
      };
      list[index] = updated;
      return { commit: true, status: 200, body: updated };
    });

    return res.status(outcome.status).json(outcome.body);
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

    const validation = sanitizeAndValidate(req.params.recurso, req.body, { partial: false });
    if (!validation.ok) {
      return res.status(400).json({ error: validation.error });
    }

    const outcome = await mutateDb((db) => {
      const list = db[req.params.recurso];
      const index = list.findIndex((entry) => String(entry.id) === String(req.params.id));

      if (index === -1) {
        return { commit: false, status: 404, body: { error: 'Registro no encontrado.' } };
      }

      if (req.params.recurso === 'aprendices') {
        const duplicado = list.some(
          (entry) =>
            String(entry.documento).trim() === String(validation.data.documento).trim() &&
            String(entry.id) !== String(req.params.id)
        );
        if (duplicado) {
          return {
            commit: false,
            status: 409,
            body: {
              error: `Ya existe un aprendiz registrado con el documento ${validation.data.documento}.`,
            },
          };
        }
      }

      const replaced = {
        id: list[index].id,
        ...validation.data,
      };
      list[index] = replaced;
      return { commit: true, status: 200, body: replaced };
    });

    return res.status(outcome.status).json(outcome.body);
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/:recurso/:id - Eliminar un registro
router.delete('/:recurso/:id', async (req, res, next) => {
  try {
    const outcome = await mutateDb((db) => {
      const list = db[req.params.recurso];
      const index = list.findIndex((entry) => String(entry.id) === String(req.params.id));

      if (index === -1) {
        return { commit: false, status: 404, body: { error: 'Registro no encontrado.' } };
      }

      const [deleted] = list.splice(index, 1);
      return { commit: true, status: 200, body: deleted };
    });

    return res.status(outcome.status).json(outcome.body);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
