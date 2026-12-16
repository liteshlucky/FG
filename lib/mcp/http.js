import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { timingSafeEqual } from 'crypto';
import { createMcpServer } from '@/lib/mcp/server';

// MCP_API_KEYS = comma separated "label:token" entries (or bare tokens), one per person/client.
function authenticate(presented) {
  if (!presented) return null;
  const entries = (process.env.MCP_API_KEYS || '').split(',').map((s) => s.trim()).filter(Boolean);
  for (const entry of entries) {
    const i = entry.indexOf(':');
    const label = i > 0 ? entry.slice(0, i) : 'client';
    const token = i > 0 ? entry.slice(i + 1) : entry;
    const a = Buffer.from(token);
    const b = Buffer.from(presented);
    if (a.length === b.length && timingSafeEqual(a, b)) return label;
  }
  return null;
}

export async function handleMcp(req, presented) {
  const who = authenticate(presented);
  if (!who) {
    return new Response(JSON.stringify({ jsonrpc: '2.0', error: { code: -32001, message: 'Unauthorized' }, id: null }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  // Stateless: fresh server + transport per request (works on serverless).
  const server = createMcpServer();
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  console.log(`[mcp] ${req.method} client=${who}`);
  return transport.handleRequest(req);
}
