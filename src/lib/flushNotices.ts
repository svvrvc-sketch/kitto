import { supabase } from './supabase';
export async function flushNotices() {
  try {
    const { data } = await supabase.auth.getSession();
    if (!data.session) return;
    const res = await fetch('/api/telegram-chat-notify', {
      method: 'POST',
      keepalive: true,
      headers: { authorization: 'Bearer ' + data.session.access_token },
    });
    if (!res.ok) console.warn('Kitto: Telegram delivery pending');
  } catch {
    console.warn('Kitto: Telegram delivery pending');
  }
}
