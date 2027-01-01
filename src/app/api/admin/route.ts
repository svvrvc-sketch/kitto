import { adminId } from '@/lib/telegram-admin';
import { getServiceSupabase, supabaseServiceRoleKey } from '@/lib/supabase';

export const dynamic = 'force-dynamic';
const reply = (status: number, data: unknown = null) =>
  Response.json(data, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });

async function handle(req: Request) {
  const token = req.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1];
  if (!token) return reply(401);
  try {
    const db = getServiceSupabase();
    if (!db || !supabaseServiceRoleKey) return reply(503);
    const {
      data: { user },
      error,
    } = await db.auth.getUser(token);
    if (error || !user) return reply(401);
    if (user.app_metadata.kitto_telegram !== adminId) {
      const role = await db
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle();
      if (role.error || role.data?.role !== 'admin') return reply(403);
    }
    if (req.method === 'HEAD')
      return new Response(null, {
        status: 204,
        headers: { 'Cache-Control': 'no-store' },
      });
    if (req.method === 'POST') {
      const body = await req.json().catch(() => null);
      if (
        typeof body?.id !== 'string' ||
        !['active', 'swapped'].includes(body.status) ||
        !['close', 'restore', 'delete'].includes(body.action)
      )
        return reply(400);
      const result = await db.rpc('kitto_admin_moderate', {
        actor_id: user.id,
        listing: body.id,
        expected: body.status,
        operation: body.action,
      });
      if (result.error || !result.data) return reply(409);
      return reply(200, true);
    }
    const result = await db.rpc('kitto_admin_snapshot');
    return result.error ? reply(503) : reply(200, result.data);
  } catch {
    return reply(503);
  }
}
export { handle as GET, handle as HEAD, handle as POST };
