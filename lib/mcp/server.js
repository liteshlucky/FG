import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  ALLOWED_COLLECTIONS, MAX_LIMIT, listCollections, describeCollection, findDocs, countDocs, groupBy,
} from '@/lib/mcp/queries';

export { ALLOWED_COLLECTIONS };

const json = (data) => ({ content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] });
const fail = (e) => ({ isError: true, content: [{ type: 'text', text: `Error: ${e.message}` }] });
const wrap = (fn) => async (args) => { try { return json(await fn(args)); } catch (e) { return fail(e); } };

const collectionEnum = z.enum(ALLOWED_COLLECTIONS);
const filterSchema = z.record(z.string(), z.any()).default({}).describe('MongoDB filter. Use {"$oid":"..."} for ObjectIds and {"$date":"2026-01-01"} for dates.');

export function createMcpServer() {
  const server = new McpServer({ name: 'fit-app-db', version: '1.0.0' });

  server.registerTool('list_collections', {
    description: 'List queryable collections with document counts. Phone numbers, bank details, medical data and credentials are never returned.',
    inputSchema: {},
  }, wrap(() => listCollections()));

  server.registerTool('describe_collection', {
    description: 'Show field names and sample values from a few recent documents in a collection.',
    inputSchema: { collection: collectionEnum },
  }, wrap(describeCollection));

  server.registerTool('find', {
    description: `Query documents (read-only). Max ${MAX_LIMIT} per call; use skip to page.`,
    inputSchema: {
      collection: collectionEnum,
      filter: filterSchema,
      fields: z.array(z.string()).optional().describe('Fields to include'),
      sort: z.record(z.string(), z.union([z.literal(1), z.literal(-1)])).optional(),
      limit: z.number().int().min(1).max(MAX_LIMIT).default(25),
      skip: z.number().int().min(0).default(0),
    },
  }, wrap(findDocs));

  server.registerTool('count', {
    description: 'Count documents matching a filter.',
    inputSchema: { collection: collectionEnum, filter: filterSchema },
  }, wrap(countDocs));

  server.registerTool('group_by', {
    description: 'Aggregate: group documents by a field (or null for a grand total) and compute count plus optional sum/avg of a numeric field. Handy for revenue, attendance and membership stats.',
    inputSchema: {
      collection: collectionEnum,
      filter: filterSchema,
      groupBy: z.string().nullable().default(null).describe('Field path to group by, e.g. "status"; null = one total row'),
      sumField: z.string().optional().describe('Numeric field to sum/avg, e.g. "amount"'),
      limit: z.number().int().min(1).max(MAX_LIMIT).default(50),
    },
  }, wrap(groupBy));

  return server;
}
