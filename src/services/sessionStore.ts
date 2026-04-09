// セッションキーをメモリ上で管理（ページリロードで自動リセット）
let sessionKey: string | null = null;

export function setSessionKey(key: string) {
  sessionKey = key;
}

export function getSessionKey(): string | null {
  return sessionKey;
}

export function clearSessionKey() {
  sessionKey = null;
}
