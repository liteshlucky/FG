import mongoose from 'mongoose';
import dbConnect from '@/lib/db';

// Shared read-only query layer used by the MCP server and the ChatGPT (GPT Actions) API.

// Only these collections are reachable. Users/Settings/BackupLog etc. are never exposed.
export const ALLOWED_COLLECTIONS = [
  'members', 'plans', 'discounts', 'ptplans', 'payments', 'transactions',
  'attendances', 'trainers', 'trainerattendances', 'trainerpayments', 'notifications',
];

// Any key matching this (at any depth) is stripped from output and blocked in filters.
const SENSITIVE_KEY = /phone|mobile|whatsapp|contact|password|bank|medical|^__v$/i;

// Mongo operators that can run code or escape the read-only scope.
const FORBIDDEN_OPS = new Set(['$where', '$function', '$accumulator', '$expr', '$out', '$merge', '$lookup', '$graphLookup', '$unionWith']);

export const MAX_LIMIT = 200;

function assertSafeFilter(node) {
  if (Array.isArray(node)) return node.forEach(assertSafeFilter);
  if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if (FORBIDDEN_OPS.has(k)) throw new Error(`Operator ${k} is not allowed`);
      if (SENSITIVE_KEY.test(k)) throw new Error(`Field "${k}" is not queryable`);
      assertSafeFilter(v);
    }
  }
}

export function redact(value) {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === 'object') {
    if (value instanceof Date) return value;
    if (value._bsontype === 'ObjectId' || value._bsontype === 'ObjectID') return String(value);
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (SENSITIVE_KEY.test(k)) continue;
      out[k] = redact(v);
    }
    return out;
  }
  return value;
}

// Convert {"$oid": "..."} and {"$date": "..."} helpers in filters to real types.
function revive(node) {
  if (Array.isArray(node)) return node.map(revive);
  if (node && typeof node === 'object') {
    if (typeof node.$oid === 'string') return new mongoose.Types.ObjectId(node.$oid);
    if (typeof node.$date === 'string') return new Date(node.$date);
    return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, revive(v)]));
  }
  return node;
}

async function getCollection(name) {
  if (!ALLOWED_COLLECTIONS.includes(name)) throw new Error(`Unknown collection "${name}". Allowed: ${ALLOWED_COLLECTIONS.join(', ')}`);
  await dbConnect();
  return mongoose.connection.db.collection(name);
}

const clampLimit = (n, dflt) => Math.min(Math.max(parseInt(n ?? dflt, 10) || dflt, 1), MAX_LIMIT);
const asObject = (f) => {
  if (f == null || f === '') return {};
  if (typeof f === 'string') return JSON.parse(f);
  if (typeof f !== 'object' || Array.isArray(f)) throw new Error('filter must be an object');
  return f;
};

export async function listCollections() {
  await dbConnect();
  const out = [];
  for (const name of ALLOWED_COLLECTIONS) {
    out.push({ name, count: await mongoose.connection.db.collection(name).estimatedDocumentCount() });
  }
  return out;
}

export async function describeCollection({ collection }) {
  const col = await getCollection(collection);
  return redact(await col.find({}).sort({ _id: -1 }).limit(3).toArray());
}

export async function findDocs({ collection, filter, fields, sort, limit, skip }) {
  const f = asObject(filter);
  assertSafeFilter(f);
  const col = await getCollection(collection);
  const projection = fields?.length
    ? Object.fromEntries(fields.filter((x) => !SENSITIVE_KEY.test(x)).map((x) => [x, 1]))
    : undefined;
  let cur = col.find(revive(f), { projection }).skip(Math.max(parseInt(skip ?? 0, 10) || 0, 0)).limit(clampLimit(limit, 25));
  if (sort && Object.keys(sort).length) cur = cur.sort(sort);
  return redact(await cur.toArray());
}

export async function countDocs({ collection, filter }) {
  const f = asObject(filter);
  assertSafeFilter(f);
  const col = await getCollection(collection);
  return { count: await col.countDocuments(revive(f)) };
}

export async function groupBy({ collection, filter, groupBy: by, sumField, limit }) {
  const f = asObject(filter);
  assertSafeFilter(f);
  for (const x of [by, sumField]) if (x && SENSITIVE_KEY.test(x)) throw new Error(`Field "${x}" is not allowed`);
  const col = await getCollection(collection);
  const group = { _id: by ? `$${by}` : null, count: { $sum: 1 } };
  if (sumField) { group.sum = { $sum: `$${sumField}` }; group.avg = { $avg: `$${sumField}` }; }
  return redact(await col.aggregate([{ $match: revive(f) }, { $group: group }, { $sort: { count: -1 } }, { $limit: clampLimit(limit, 50) }]).toArray());
}
