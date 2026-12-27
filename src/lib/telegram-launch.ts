// Launch data only separates client storage. Authentication requires server verification.
export function launchData() {
  if (typeof window === 'undefined') return '';
  const hash = new URLSearchParams(window.location.hash.slice(1));
  return hash.get('tgWebAppData') || window.Telegram?.WebApp?.initData || '';
}

export function matchesLaunch(metadata?: Record<string, unknown>) {
  const raw = launchData();
  if (!raw) return true;
  try {
    const id = JSON.parse(new URLSearchParams(raw).get('user') || '{}').id;
    return Number.isSafeInteger(id) && String(id) === String(metadata?.kitto_telegram);
  } catch {
    return false;
  }
}

// Keep the broadcast channel launch-specific. Only a verified launch may
// recover a previous session from the persistent account-specific store.
export function telegramStorage(launch: string, tag: string) {
  const prefix = 'kitto-tg-' + tag;
  const account = (async () => {
    try {
      const cached = sessionStorage.getItem(prefix + ':verified');
      if (sessionStorage.getItem(prefix + ':launch') === launch && cached && /^\d+$/.test(cached)) return cached;
      const response = await fetch('/api/auth/mini-app', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-kitto-login': '1' },
        body: JSON.stringify({ initData: launch, verifyOnly: true }),
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) return null;
      const { id } = await response.json();
      if (!Number.isSafeInteger(id) || id <= 0) return null;
      sessionStorage.setItem(prefix + ':verified', String(id));
      sessionStorage.setItem(prefix + ':launch', launch);
      return String(id);
    } catch {
      return null;
    }
  })();
  async function location(key: string): Promise<[Storage, string]> {
    const id = await account;
    return id ? [localStorage, key.replace(prefix, 'kitto-mini-' + id)] : [sessionStorage, key];
  }
  return {
    async getItem(key: string) {
      const [store, name] = await location(key);
      return store.getItem(name);
    },
    async setItem(key: string, value: string) {
      const [store, name] = await location(key);
      store.setItem(name, value);
    },
    async removeItem(key: string) {
      const [store, name] = await location(key);
      store.removeItem(name);
    },
  };
}
