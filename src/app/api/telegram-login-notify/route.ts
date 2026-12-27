import { authenticWebhook } from '@/lib/telegram-login';
import { notifyAdminNewUser } from '@/lib/telegram-admin';

// Server-only. Never trust a client-provided identity or relay arbitrary text.
export async function POST(req: Request) {
  if (!authenticWebhook(req.headers.get('x-telegram-bot-api-secret-token')))
    return new Response(null, { status: 403 });
  try {
    await notifyAdminNewUser();
    return Response.json({ success: true });
  } catch {
    return Response.json({ success: false }, { status: 503 });
  }
}
