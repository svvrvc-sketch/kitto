export const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
export const TELEGRAM_BOT_USERNAME = 'kittouzbot';
const userChatsStore = new Map<string, number | string>();

export function normalizePhone(phone: string): string {
  return phone.replace(/[\s\-\(\)]/g, '').trim();
}

export function normalizeUsername(username?: string): string {
  if (!username) return '';
  return username.replace(/^@/, '').trim().toLowerCase();
}

export function registerUserChatId(identifier: string, chatId: number | string) {
  userChatsStore.set(identifier.toLowerCase(), chatId);
}

export function getUserChatId(identifier: string): number | string | undefined {
  return userChatsStore.get(identifier.toLowerCase());
}
