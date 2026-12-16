import { userFromRequest } from '@/lib/gpt/oauth';
import { listCollections, describeCollection, findDocs, countDocs, groupBy } from '@/lib/mcp/queries';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const OPS = {
  'list-collections': () => listCollections(),
  describe: describeCollection,
  find: findDocs,
  count: countDocs,
  'group-by': groupBy,
};

const reply = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
});

async function handle(req, { params }) {
  const { op } = await params;
  const user = await userFromRequest(req);
  if (!user) {
    return new Response(JSON.stringify({ error: 'Not signed in' }), {
      status: 401, headers: { 'Content-Type': 'application/json', 'WWW-Authenticate': 'Bearer' },
    });
  }
  const fn = OPS[op];
  if (!fn) return reply({ error: `Unknown operation "${op}"` }, 404);
  try {
    const args = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    console.log(`[gpt] ${op} user=${user.email}`);
    return reply({ result: await fn(args) });
  } catch (e) {
    return reply({ error: e.message }, 400);
  }
}

export const GET = handle;
export const POST = handle;
