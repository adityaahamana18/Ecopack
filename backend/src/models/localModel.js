import { randomBytes } from 'node:crypto';
import {
  getDatabase,
  insertDocument,
  readDocumentById,
  readDocuments,
  updateDocument,
} from '../config/database.js';

function normalizeId(value) {
  return value && typeof value === 'object' && typeof value.toString === 'function'
    ? value.toString()
    : String(value);
}

function getPath(value, path) {
  return path.split('.').reduce((current, part) => current?.[part], value);
}

function setPath(value, path, nextValue) {
  const parts = path.split('.');
  let current = value;
  for (const part of parts.slice(0, -1)) {
    if (!current[part] || typeof current[part] !== 'object') current[part] = {};
    current = current[part];
  }
  current[parts[parts.length - 1]] = nextValue;
}

function deletePath(value, path) {
  const parts = path.split('.');
  const parent = getPath(value, parts.slice(0, -1).join('.'));
  if (parent && typeof parent === 'object') delete parent[parts[parts.length - 1]];
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function compareValues(left, right) {
  if (left instanceof Date) left = left.getTime();
  else if (typeof left === 'string' && !Number.isNaN(Date.parse(left))) left = Date.parse(left);
  if (right instanceof Date) right = right.getTime();
  else if (typeof right === 'string' && !Number.isNaN(Date.parse(right))) right = Date.parse(right);
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

function matchesValue(actual, expected) {
  if (expected instanceof RegExp) {
    const values = Array.isArray(actual) ? actual : [actual];
    return values.some((value) => {
      expected.lastIndex = 0;
      return expected.test(String(value ?? ''));
    });
  }

  if (expected && typeof expected === 'object' && !Array.isArray(expected) && !(expected instanceof Date)) {
    if ('$in' in expected) {
      const values = Array.isArray(actual) ? actual : [actual];
      return values.some((value) => expected.$in.some((candidate) => normalizeId(value) === normalizeId(candidate)));
    }
    if ('$gte' in expected && compareValues(actual, expected.$gte) < 0) return false;
    if ('$lte' in expected && compareValues(actual, expected.$lte) > 0) return false;
    if ('$ne' in expected && normalizeId(actual) === normalizeId(expected.$ne)) return false;
    return true;
  }

  if (Array.isArray(actual)) {
    return actual.some((value) => normalizeId(value) === normalizeId(expected));
  }
  return normalizeId(actual) === normalizeId(expected);
}

function matchesFilter(document, filter = {}) {
  return Object.entries(filter).every(([field, expected]) => {
    if (field === '$or') return expected.some((branch) => matchesFilter(document, branch));
    if (field === '$and') return expected.every((branch) => matchesFilter(document, branch));
    return matchesValue(field === '_id' ? document._id : getPath(document, field), expected);
  });
}

function projectDocument(document, projection, hiddenFields = []) {
  const result = clone(document);
  const tokens = typeof projection === 'string' ? projection.trim().split(/\s+/).filter(Boolean) : [];
  const include = tokens.filter((token) => !token.startsWith('-') && !token.startsWith('+'));
  const excluded = new Set([
    ...hiddenFields,
    ...tokens.filter((token) => token.startsWith('-')).map((token) => token.slice(1)),
  ]);
  const included = tokens.filter((token) => token.startsWith('+')).map((token) => token.slice(1));

  if (include.length > 0) {
    const projected = {};
    for (const field of include) {
      const value = getPath(result, field);
      if (value !== undefined) setPath(projected, field, value);
    }
    if (result._id !== undefined && !include.includes('_id')) projected._id = result._id;
    for (const field of included) {
      const value = getPath(result, field);
      if (value !== undefined) setPath(projected, field, value);
    }
    return projected;
  }

  for (const field of excluded) deletePath(result, field);
  for (const field of included) {
    const value = getPath(document, field);
    if (value !== undefined) setPath(result, field, value);
  }
  return result;
}

class LocalQuery {
  constructor(Model, filter, single = false) {
    this.Model = Model;
    this.filter = filter;
    this.single = single;
    this.sortOrder = null;
    this.offset = 0;
    this.maximum = Infinity;
    this.projection = '';
    this.population = [];
  }

  sort(order) {
    this.sortOrder = order;
    return this;
  }

  skip(offset) {
    this.offset = offset;
    return this;
  }

  limit(maximum) {
    this.maximum = maximum;
    return this;
  }

  select(projection) {
    this.projection = projection;
    return this;
  }

  populate(path, fields) {
    this.population.push({ path, fields });
    return this;
  }

  async execute() {
    let documents = readDocuments(this.Model.table)
      .filter((document) => matchesFilter(document, this.filter));

    if (this.sortOrder) {
      const entries = Object.entries(this.sortOrder);
      documents.sort((left, right) => {
        for (const [field, direction] of entries) {
          const leftValue = field === '_id' ? left._id : getPath(left, field);
          const rightValue = field === '_id' ? right._id : getPath(right, field);
          const result = compareValues(leftValue, rightValue);
          if (result !== 0) return result * direction;
        }
        return 0;
      });
    }

    if (this.single) documents = documents.slice(0, 1);
    else documents = documents.slice(this.offset, this.offset + this.maximum);

    return documents.map((document) => {
      let result = projectDocument(document, this.projection, this.Model.hiddenFields);
      for (const { path, fields } of this.population) {
        if (path === 'userId' && result.userId) {
          const user = readDocumentById('users', result.userId);
          result.userId = user
            ? projectDocument(user, fields, ['passwordHash'])
            : null;
        }
      }
      return result;
    }).map((document) => document);
  }

  async exec() {
    const documents = await this.execute();
    return this.single ? documents[0] || null : documents;
  }

  lean() {
    return this.exec();
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }
}

export default class LocalModel {
  static table = '';

  static hiddenFields = [];

  static find(filter = {}) {
    return new LocalQuery(this, filter);
  }

  static findOne(filter = {}) {
    return new LocalQuery(this, filter, true);
  }

  static findById(id) {
    return this.findOne({ _id: normalizeId(id) });
  }

  static async exists(filter = {}) {
    const document = await this.findOne(filter).lean();
    return document ? { _id: document._id } : null;
  }

  static async countDocuments(filter = {}) {
    return readDocuments(this.table).filter((document) => matchesFilter(document, filter)).length;
  }

  static async create(fields) {
    const now = new Date().toISOString();
    const document = {
      _id: fields._id || randomBytes(12).toString('hex'),
      createdAt: fields.createdAt || now,
      updatedAt: fields.updatedAt || now,
      ...fields,
    };
    if (this.applyDefaults) this.applyDefaults(document);
    return insertDocument(this.table, document);
  }

  static async findOneAndUpdate(filter, update) {
    const current = await this.findOne(filter).lean();
    if (!current) return null;
    const document = { ...current, ...(update.$set || {}), updatedAt: new Date().toISOString() };
    return updateDocument(this.table, document) ? document : null;
  }

  static findByIdAndUpdate(id, update) {
    return this.findOneAndUpdate({ _id: normalizeId(id) }, update);
  }

  static async updateOne(filter, update, options = {}) {
    const current = await this.findOne(filter).lean();
    if (current) {
      await this.findOneAndUpdate(filter, update);
      return { acknowledged: true, matchedCount: 1, upsertedCount: 0 };
    }
    if (options.upsert) {
      const fields = update.$setOnInsert || update.$set || {};
      await this.create({ ...filter, ...fields });
      return { acknowledged: true, matchedCount: 0, upsertedCount: 1 };
    }
    return { acknowledged: true, matchedCount: 0, upsertedCount: 0 };
  }

  static async distinct(field, filter = {}) {
    const values = readDocuments(this.table)
      .filter((document) => matchesFilter(document, filter))
      .map((document) => getPath(document, field));
    return [...new Set(values.flatMap((value) => Array.isArray(value) ? value : [value]))];
  }

  static async bulkWrite(operations) {
    let upsertedCount = 0;
    for (const operation of operations) {
      const { filter, update, upsert } = operation.updateOne;
      const current = await this.findOne(filter).lean();
      if (current) continue;
      if (upsert) {
        await this.create({ ...filter, ...(update.$setOnInsert || {}) });
        upsertedCount += 1;
      }
    }
    return { upsertedCount };
  }

  static async aggregate(pipeline) {
    if (this.table !== 'orders') throw new Error('Aggregation is not supported for this local model.');
    const match = pipeline.find((stage) => stage.$match)?.$match || {};
    const threshold = match.createdAt?.$gte;
    const byMonth = new Map();
    for (const order of readDocuments(this.table)) {
      if (threshold && compareValues(order.createdAt, threshold) < 0) continue;
      const parts = new Intl.DateTimeFormat('en', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
      }).formatToParts(new Date(order.createdAt));
      const year = parts.find((part) => part.type === 'year')?.value;
      const month = parts.find((part) => part.type === 'month')?.value;
      const key = `${year}-${month}`;
      const row = byMonth.get(key) || { _id: key, orderRequests: 0, estimatedRequestedValue: 0 };
      row.orderRequests += 1;
      row.estimatedRequestedValue += order.total;
      byMonth.set(key, row);
    }
    return [...byMonth.values()].sort((left, right) => left._id.localeCompare(right._id));
  }
}
