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
