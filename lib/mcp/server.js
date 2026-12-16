import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import mongoose from 'mongoose';
import dbConnect from '@/lib/db';

// Only these collections are reachable. Users/Settings/BackupLog etc. are never exposed.
export const ALLOWED_COLLECTIONS = [
  'members', 'plans', 'discounts', 'ptplans', 'payments', 'transactions',
  'attendances', 'trainers', 'trainerattendances', 'trainerpayments', 'notifications',
];

// Any key matching this (at any depth) is stripped from output and blocked in filters.
const SENSITIVE_KEY = /phone|mobile|whatsapp|contact|password|bank|medical|^__v$/i;

// Mongo operators that can run code or escape the read-only scope.
const FORBIDDEN_OPS = new Set(['$where', '$function', '$accumulator', '$expr', '$out', '$merge', '$lookup', '$graphLookup', '$unionWith']);

const MAX_LIMIT = 200;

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

function redact(value) {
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

const json = (data) => ({ content: [{ type: 'text', text: JSON.stringify(redact(data), null, 2) }] });
const fail = (e) => ({ isError: true, content: [{ type: 'text', text: `Error: ${e.message}` }] });

async function getCollection(name) {
  if (!ALLOWED_COLLECTIONS.includes(name)) throw new Error(`Unknown collection "${name}". Allowed: ${ALLOWED_COLLECTIONS.join(', ')}`);
  await dbConnect();
  return mongoose.connection.db.collection(name);
}

const collectionEnum = z.enum(ALLOWED_COLLECTIONS);
const filterSchema = z.record(z.any()).default({}).describe('MongoDB filter. Use {"$oid":"..."} for ObjectIds and {"$date":"2026-01-01"} for dates.');

export function createMcpServer() {
  const server = new McpServer({ name: 'fit-app-db', version: '1.0.0' });

  server.registerTool('list_collections', {
    description: 'List queryable collections with document counts. Phone numbers, bank details, medical data and credentials are never returned.',
    inputSchema: {},
  }, async () => {
    try {
      await dbConnect();
      const out = [];
      for (const name of ALLOWED_COLLECTIONS) {
        out.push({ name, count: await mongoose.connection.db.collection(name).estimatedDocumentCount() });
      }
      return json(out);
    } catch (e) { return fail(e); }
  });

  server.registerTool('describe_collection', {
    description: 'Show field names and sample values from a few recent documents in a collection.',
    inputSchema: { collection: collectionEnum },
  }, async ({ collection }) => {
    try {
      const col = await getCollection(collection);
      return json(await col.find({}).sort({ _id: -1 }).limit(3).toArray());
    } catch (e) { return fail(e); }
  });

  server.registerTool('find', {
    description: `Query documents (read-only). Max ${MAX_LIMIT} per call; use skip to page.`,
    inputSchema: {
      collection: collectionEnum,
      filter: filterSchema,
      fields: z.array(z.string()).optional().describe('Fields to include'),
      sort: z.record(z.union([z.literal(1), z.literal(-1)])).optional(),
      limit: z.number().int().min(1).max(MAX_LIMIT).default(25),
      skip: z.number().int().min(0).default(0),
    },
  }, async ({ collection, filter, fields, sort, limit, skip }) => {
    try {
      assertSafeFilter(filter);
      const col = await getCollection(collection);
      const projection = fields?.length
        ? Object.fromEntries(fields.filter((f) => !SENSITIVE_KEY.test(f)).map((f) => [f, 1]))
        : undefined;
      let cur = col.find(revive(filter), { projection }).skip(skip).limit(limit);
      if (sort) cur = cur.sort(sort);
      return json(await cur.toArray());
    } catch (e) { return fail(e); }
  });

  server.registerTool('count', {
    description: 'Count documents matching a filter.',
    inputSchema: { collection: collectionEnum, filter: filterSchema },
  }, async ({ collection, filter }) => {
    try {
      assertSafeFilter(filter);
      const col = await getCollection(collection);
      return json({ count: await col.countDocuments(revive(filter)) });
    } catch (e) { return fail(e); }
  });

  server.registerTool('group_by', {
    description: 'Aggregate: group documents by a field (or null for a grand total) and compute count plus optional sum/avg of a numeric field. Handy for revenue, attendance and membership stats.',
    inputSchema: {
      collection: collectionEnum,
      filter: filterSchema,
      groupBy: z.string().nullable().default(null).describe('Field path to group by, e.g. "status"; null = one total row'),
      sumField: z.string().optional().describe('Numeric field to sum/avg, e.g. "amount"'),
      limit: z.number().int().min(1).max(MAX_LIMIT).default(50),
    },
  }, async ({ collection, filter, groupBy, sumField, limit }) => {
    try {
      assertSafeFilter(filter);
      for (const f of [groupBy, sumField]) if (f && SENSITIVE_KEY.test(f)) throw new Error(`Field "${f}" is not allowed`);
      const col = await getCollection(collection);
      const group = { _id: groupBy ? `$${groupBy}` : null, count: { $sum: 1 } };
      if (sumField) { group.sum = { $sum: `$${sumField}` }; group.avg = { $avg: `$${sumField}` }; }
      return json(await col.aggregate([{ $match: revive(filter) }, { $group: group }, { $sort: { count: -1 } }, { $limit: limit }]).toArray());
    } catch (e) { return fail(e); }
  });

  return server;
}
