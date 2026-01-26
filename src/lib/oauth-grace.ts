const KEY = "realtora:oauth_in_progress_until";
const DEFAULT_TTL_MS = 5 * 60 * 1000;

function safeGetItem(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // ignore
  }
}

function safeRemoveItem(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export function setOAuthInProgress(ttlMs: number = DEFAULT_TTL_MS) {
  const until = Date.now() + ttlMs;
  safeSetItem(KEY, String(until));
}

export function clearOAuthInProgress() {
  safeRemoveItem(KEY);
}

export function getOAuthInProgressUntil(): number | null {
  const raw = safeGetItem(KEY);
  if (!raw) return null;

  const until = Number(raw);
  if (!Number.isFinite(until)) {
    safeRemoveItem(KEY);
    return null;
  }

  if (until <= Date.now()) {
    safeRemoveItem(KEY);
    return null;
  }

  return until;
}

export function isOAuthInProgress(): boolean {
  return getOAuthInProgressUntil() !== null;
}
