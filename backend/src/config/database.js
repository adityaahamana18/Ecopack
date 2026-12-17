import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

let database;
let activePath = '';

const SCHEMA = `
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL CHECK (role IN ('customer', 'admin')),
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL,
    document TEXT NOT NULL CHECK (json_valid(document))
  );
  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL,
    isActive INTEGER NOT NULL CHECK (isActive IN (0, 1)),
    price REAL NOT NULL CHECK (price >= 0),
    minimumOrderQuantity INTEGER NOT NULL CHECK (
      minimumOrderQuantity >= 1
      AND minimumOrderQuantity = CAST(minimumOrderQuantity AS INTEGER)
    ),
    availableStock INTEGER NOT NULL CHECK (
      availableStock >= 0
      AND availableStock = CAST(availableStock AS INTEGER)
    ),
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL,
    document TEXT NOT NULL CHECK (json_valid(document))
  );
  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    orderNumber TEXT NOT NULL UNIQUE,
    userId TEXT NOT NULL REFERENCES users(id),
    status TEXT NOT NULL CHECK (status IN ('Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled')),
    total REAL NOT NULL CHECK (total >= 0),
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL,
    document TEXT NOT NULL CHECK (
      json_valid(document)
      AND json_type(document, '$.items') = 'array'
      AND json_array_length(document, '$.items') > 0
    )
  );
  CREATE TABLE IF NOT EXISTS quotations (
    id TEXT PRIMARY KEY,
    quotationNumber TEXT NOT NULL UNIQUE,
    userId TEXT NOT NULL REFERENCES users(id),
    status TEXT NOT NULL CHECK (status IN ('Pending', 'Reviewed', 'Declined', 'Cancelled')),
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL,
    document TEXT NOT NULL CHECK (
      json_valid(document)
      AND json_type(document, '$.products') = 'array'
      AND json_array_length(document, '$.products') > 0
    )
  );
  CREATE TABLE IF NOT EXISTS revoked_tokens (
    tokenHash TEXT PRIMARY KEY,
    expiresAt TEXT NOT NULL,
    createdAt TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS products_active_category_price
    ON products (isActive, category, price);
  CREATE INDEX IF NOT EXISTS orders_user_created
    ON orders (userId, createdAt DESC);
  CREATE INDEX IF NOT EXISTS orders_status_created
    ON orders (status, createdAt DESC);
  CREATE INDEX IF NOT EXISTS quotations_user_created
    ON quotations (userId, createdAt DESC);
  CREATE INDEX IF NOT EXISTS quotations_status_created
    ON quotations (status, createdAt DESC);
`;

const INDEX_FIELDS = {
  users: ['email', 'role'],
  products: ['slug', 'category', 'isActive', 'price', 'minimumOrderQuantity', 'availableStock'],
  orders: ['orderNumber', 'userId', 'status', 'total'],
  quotations: ['quotationNumber', 'userId', 'status'],
};

function requireDatabase() {
  if (!database) throw new Error('Local database is not connected.');
  return database;
}

export async function connectDatabase(databasePath = './data/ecopack.sqlite') {
  if (typeof databasePath !== 'string' || !databasePath.trim()) {
    throw new Error('DATABASE_PATH must be a non-empty local file path.');
  }
  if (/^[a-z][a-z\d+.-]*:\/\//i.test(databasePath)) {
    throw new Error('DATABASE_PATH must be local; remote database URLs are not supported.');
  }

  const resolvedPath = databasePath === ':memory:'
    ? databasePath
    : path.resolve(process.cwd(), databasePath);
  if (database && activePath === resolvedPath) return;
  if (database) await disconnectDatabase();
  if (resolvedPath !== ':memory:') mkdirSync(path.dirname(resolvedPath), { recursive: true });

  database = new DatabaseSync(resolvedPath);
  database.exec(SCHEMA);
  if (resolvedPath !== ':memory:') database.exec('PRAGMA journal_mode = WAL;');
  activePath = resolvedPath;
  console.info(`Local SQLite database connected (${resolvedPath}).`);
}

export async function disconnectDatabase() {
  if (!database) return;
  database.close();
  database = undefined;
  activePath = '';
}

export function getDatabase() {
  return requireDatabase();
}

export function getDatabaseStatus() {
  return database ? 'connected' : 'disconnected';
}

export function insertDocument(table, document) {
  const db = requireDatabase();
  const indexes = INDEX_FIELDS[table] || [];
  const columns = ['id', ...indexes, 'createdAt', 'updatedAt', 'document'];
  const values = [
    document._id,
    ...indexes.map((field) => (
      typeof document[field] === 'boolean' ? Number(document[field]) : document[field] ?? null
    )),
    document.createdAt,
    document.updatedAt,
    JSON.stringify(document),
  ];
  const placeholders = columns.map(() => '?').join(', ');
  db.prepare(`INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})`).run(...values);
  return document;
}

export function updateDocument(table, document) {
  const db = requireDatabase();
  const indexes = INDEX_FIELDS[table] || [];
  const columns = [
    ...indexes.map((field) => `${field} = ?`),
    'createdAt = ?',
    'updatedAt = ?',
    'document = ?',
  ];
  const values = [
    ...indexes.map((field) => (
      typeof document[field] === 'boolean' ? Number(document[field]) : document[field] ?? null
    )),
    document.createdAt,
    document.updatedAt,
    JSON.stringify(document),
    document._id,
  ];
  const result = db.prepare(`UPDATE ${table} SET ${columns.join(', ')} WHERE id = ?`).run(...values);
  return result.changes > 0;
}

export function readDocuments(table) {
  return requireDatabase()
    .prepare(`SELECT document FROM ${table}`)
    .all()
    .map((row) => JSON.parse(row.document));
}

export function readDocumentById(table, id) {
  const row = requireDatabase()
    .prepare(`SELECT document FROM ${table} WHERE id = ?`)
    .get(String(id));
  return row ? JSON.parse(row.document) : null;
}

export function getIndexedFields(table) {
  return INDEX_FIELDS[table] || [];
}
