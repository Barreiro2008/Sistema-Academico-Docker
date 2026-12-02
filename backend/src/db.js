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

// Cola única (mutex) para serializar lecturas y ciclos lectura-modificación-escritura
let dbQueue = Promise.resolve();

function createEmptyDb() {
  return VALID_RESOURCES.reduce((acc, key) => {
    acc[key] = [];
    return acc;
  }, {});
}

async function readDbRaw() {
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
      await writeDbRaw(initial);
      return initial;
    }
    throw err;
  }
}

async function writeDbRaw(data) {
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2) + '\n', 'utf-8');
}

function readDb() {
  const op = dbQueue.then(() => readDbRaw());
  dbQueue = op.catch(() => {});
  return op;
}

function mutateDb(mutator) {
  const op = dbQueue.then(async () => {
    const db = await readDbRaw();
    const result = await mutator(db);
    if (result && result.commit) {
      await writeDbRaw(db);
    }
    return result;
  });
  dbQueue = op.catch(() => {});
  return op;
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
  mutateDb,
  generateId,
};
