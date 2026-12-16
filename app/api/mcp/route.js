import { handleMcp } from '@/lib/mcp/http';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

// For clients that can send headers (Claude Code, Claude Desktop config): Authorization: Bearer <token>
async function handle(req) {
  const header = req.headers.get('authorization') || '';
  return handleMcp(req, header.startsWith('Bearer ') ? header.slice(7).trim() : '');
}

export const POST = handle;
export const GET = handle;
export const DELETE = handle;
