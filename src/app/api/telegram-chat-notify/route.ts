import { loginDB } from '@/lib/telegram-login';
import { deliver } from '@/lib/notices';
export const dynamic = 'force-dynamic';
export async function POST(request: Request) {
  const auth = request.headers.get('authorization');
  if (!auth?.startsWith('Bearer ')) return new Response(null, { status: 401 });
  try {
    const { data, error } = await loginDB().auth.getUser(auth.slice(7));
    if (error || !data.user) return new Response(null, { status: 401 });
    const result = await deliver(data.user.id);
    return new Response(null, { status: result.failed ? 503 : 204 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
export async function GET(request: Request) {
  if (
    !process.env.CRON_SECRET ||
    request.headers.get('authorization') !== 'Bearer ' + process.env.CRON_SECRET
  )
    return new Response(null, { status: 401 });
  try {
    const { error } = await loginDB().rpc('kitto_due');
    if (error) throw Error();
    const result = await deliver(null);
    return Response.json(result, { status: result.failed ? 503 : 200 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
