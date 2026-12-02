const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

const VALID_RESOURCES = [
  'programas',
  'aprendices',
  'instructores',
  'cursos',
  'matriculas',
  'calificaciones',
];

const DB_PATH = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.resolve(__dirname, '../../database/message.json');

// Cola de escritura para evitar condiciones de carrera al modificar message.json
let writeQueue = Promise.resolve();

function createEmptyDb() {
  return VALID_RESOURCES.reduce((acc, key) => {
    acc[key] = [];
    return acc;
  }, {});
}

async function readDb() {
  try {
    const raw = await fs.readFile(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    const db = createEmptyDb();
    for (const resource of VALID_RESOURCES) {
      if (Array.isArray(parsed[resource])) {
        db[resource] = parsed[resource];
      }
    }
    return db;
  } catch (err) {
    if (err.code === 'ENOENT') {
      const initial = createEmptyDb();
      await writeDb(initial);
      return initial;
    }
    throw err;
  }
}

function writeDb(data) {
  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
    await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2) + '\n', 'utf-8');
  });
  return writeQueue;
}

function generateId() {
  return crypto.randomBytes(6).toString('base64url');
}

function isValidResource(recurso) {
  return VALID_RESOURCES.includes(recurso);
}

module.exports = {
  DB_PATH,
  VALID_RESOURCES,
  isValidResource,
  readDb,
  writeDb,
  generateId,
};
