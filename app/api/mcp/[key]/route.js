import { handleMcp } from '@/lib/mcp/http';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

// For claude.ai custom connectors, which can't send headers: https://<domain>/api/mcp/<token>
async function handle(req, { params }) {
  const { key } = await params;
  return handleMcp(req, decodeURIComponent(key || ''));
}

export const POST = handle;
export const GET = handle;
export const DELETE = handle;
