import { ALLOWED_COLLECTIONS, MAX_LIMIT } from '@/lib/mcp/queries';

export const dynamic = 'force-dynamic';

// Paste this URL's output into the Custom GPT's Action schema ("Import from URL").
export async function GET(req) {
  const origin = process.env.GPT_PUBLIC_URL || req.nextUrl.origin;
  const collection = { type: 'string', enum: ALLOWED_COLLECTIONS, description: 'Collection to read' };
  const filter = {
    type: 'object', additionalProperties: true,
    description: 'MongoDB filter, e.g. {"status":"active"} or {"endDate":{"$gte":{"$date":"2026-12-01"}}}. Use {"$oid":"..."} for ids.',
  };
  const op = (operationId, summary, properties, required = ['collection']) => ({
    post: {
      operationId, summary,
      requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties, required } } } },
      responses: { 200: { description: 'OK', content: { 'application/json': { schema: { type: 'object', properties: { result: {} } } } } } },
    },
  });

  const spec = {
    openapi: '3.1.0',
    info: {
      title: 'Gym data (read-only)',
      version: '1.0.0',
      description: 'Read-only access to gym members, plans, payments, transactions and attendance. Phone numbers, bank, medical and login data are never returned. Call listCollections/describeCollection first to learn field names.',
    },
    servers: [{ url: origin }],
    paths: {
      '/api/gpt/tools/list-collections': {
        get: {
          operationId: 'listCollections', summary: 'List collections with document counts',
          responses: { 200: { description: 'OK', content: { 'application/json': { schema: { type: 'object', properties: { result: {} } } } } } },
        },
      },
      '/api/gpt/tools/describe': op('describeCollection', 'Show 3 recent sample documents to learn field names', { collection }),
      '/api/gpt/tools/find': op('findDocuments', `Find documents (max ${MAX_LIMIT} per call)`, {
        collection, filter,
        fields: { type: 'array', items: { type: 'string' }, description: 'Fields to include' },
        sort: { type: 'object', additionalProperties: { type: 'integer', enum: [1, -1] }, description: 'e.g. {"createdAt":-1}' },
        limit: { type: 'integer', minimum: 1, maximum: MAX_LIMIT, default: 25 },
        skip: { type: 'integer', minimum: 0, default: 0 },
      }),
      '/api/gpt/tools/count': op('countDocuments', 'Count documents matching a filter', { collection, filter }),
      '/api/gpt/tools/group-by': op('groupBy', 'Group by a field and count, with optional sum/avg of a numeric field (revenue, attendance stats)', {
        collection, filter,
        groupBy: { type: ['string', 'null'], description: 'Field to group by, e.g. "status"; null for one total' },
        sumField: { type: 'string', description: 'Numeric field to sum/avg, e.g. "amount"' },
        limit: { type: 'integer', minimum: 1, maximum: MAX_LIMIT, default: 50 },
      }),
    },
    components: {
      schemas: {},
      securitySchemes: {
        oauth: {
          type: 'oauth2',
          flows: {
            authorizationCode: {
              authorizationUrl: `${origin}/api/gpt/oauth/authorize`,
              tokenUrl: `${origin}/api/gpt/oauth/token`,
              scopes: {},
            },
          },
        },
      },
    },
    security: [{ oauth: [] }],
  };
  return new Response(JSON.stringify(spec, null, 2), { headers: { 'Content-Type': 'application/json' } });
}
