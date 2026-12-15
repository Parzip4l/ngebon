import { AuthUser, GameSnapshot } from '../game/types';

const API_BASE = './api';
const LOCAL_SAVE_KEY = 'ngebon_local_save_v1';
const TOKEN_KEY = 'ngebon_auth_token_v1';
const GUEST_ID_KEY = 'ngebon_guest_id_v1';

export interface AuthResponse {
  ok: boolean;
  token?: string;
  user?: AuthUser;
  save?: GameSnapshot | null;
  autoFriended?: string | null;
  error?: string;
}

export interface SaveResponse {
  ok: boolean;
  savedAt?: number;
  error?: string;
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export function saveLocalBackup(snapshot: GameSnapshot): void {
  try {
    localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore
  }
}

export function loadLocalBackup(): GameSnapshot | null {
  try {
    const raw = localStorage.getItem(LOCAL_SAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as GameSnapshot;
  } catch {
    return null;
  }
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE}/${path}`, {
    ...options,
    headers,
  });
  const text = await res.text();
  let data: T;
  try {
    data = JSON.parse(text) as T;
  } catch {
    throw new Error(
      res.ok ? 'Respon server tidak valid.' : `Server error (${res.status})`
    );
  }
  return data;
}

export async function apiHealthCheck(): Promise<boolean> {
  try {
    const data = await requestJson<{ ok: boolean }>('health.php');
    return Boolean(data.ok);
  } catch {
    return false;
  }
}

export async function apiRegister(
  username: string,
  password: string,
  farmName: string,
  recoveryCode: string
): Promise<AuthResponse> {
  try {
    const data = await requestJson<AuthResponse>('auth.php?action=register', {
      method: 'POST',
      body: JSON.stringify({ username, password, farmName, recoveryCode }),
    });
    if (data.ok && data.token) setStoredToken(data.token);
    return data;
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal terhubung ke server.',
    };
  }
}

export async function apiResetPassword(
  username: string,
  recoveryCode: string,
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    return await requestJson<{ ok: boolean; error?: string }>(
      'auth.php?action=reset_password',
      {
        method: 'POST',
        body: JSON.stringify({ username, recoveryCode, newPassword }),
      }
    );
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal mereset password.',
    };
  }
}

export async function apiSetRecoveryCode(
  recoveryCode: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    return await requestJson<{ ok: boolean; error?: string }>(
      'auth.php?action=set_recovery',
      {
        method: 'POST',
        body: JSON.stringify({ recoveryCode }),
      }
    );
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal menyimpan kode pemulihan.',
    };
  }
}

export async function apiLogin(
  username: string,
  password: string
): Promise<AuthResponse> {
  try {
    const data = await requestJson<AuthResponse>('auth.php?action=login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    if (data.ok && data.token) setStoredToken(data.token);
    return data;
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal terhubung ke server.',
    };
  }
}

export async function apiMe(): Promise<AuthResponse> {
  const token = getStoredToken();
  if (!token) return { ok: false };
  try {
    const data = await requestJson<AuthResponse>('auth.php?action=me', {
      method: 'GET',
    });
    if (!data.ok) setStoredToken(null);
    return data;
  } catch {
    return { ok: false };
  }
}

export async function apiLogout(): Promise<void> {
  try {
    await requestJson('auth.php?action=logout', { method: 'POST' });
  } catch {
    // ignore network error
  }
  setStoredToken(null);
}

export async function apiSaveGame(
  snapshot: GameSnapshot,
  opts?: { keepalive?: boolean }
): Promise<SaveResponse> {
  saveLocalBackup(snapshot);
  const token = getStoredToken();
  if (!token) {
    return { ok: true, savedAt: Date.now() };
  }
  try {
    const body = JSON.stringify({ snapshot });
    // keepalive guarantees completion when closing tab / switching PWA apps (browsers cap keepalive payload at ~64KB)
    const useKeepalive = Boolean(opts?.keepalive && body.length < 60000);
    return await requestJson<SaveResponse>('save.php', {
      method: 'POST',
      body,
      ...(useKeepalive ? { keepalive: true } : {}),
    });
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal menyimpan progres.',
    };
  }
}

export function getOrCreateGuestId(): string {
  try {
    const existing = localStorage.getItem(GUEST_ID_KEY);
    if (existing && /^[A-Za-z0-9_-]{8,48}$/.test(existing)) {
      return existing;
    }
    const rand =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    const id = `gst_${rand}`;
    localStorage.setItem(GUEST_ID_KEY, id);
    return id;
  } catch {
    return `gst_${Date.now().toString(36)}`;
  }
}

export async function apiGuestPing(payload: {
  farmName: string;
  level: number;
  coins: number;
  day: number;
  unlockedPlots: number;
  animalCount: number;
}): Promise<void> {
  try {
    const guestId = getOrCreateGuestId();
    await fetch(`${API_BASE}/guest_ping.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ guestId, action: 'ping', ...payload }),
    });
  } catch {
    // Silent telemetry: never interrupt Guest gameplay
  }
}

export async function apiGuestMarkConverted(): Promise<void> {
  try {
    const existing = localStorage.getItem(GUEST_ID_KEY);
    if (!existing) return;
    localStorage.removeItem(GUEST_ID_KEY);
    await fetch(`${API_BASE}/guest_ping.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ guestId: existing, action: 'converted' }),
      keepalive: true,
    });
  } catch {
    // ignore
  }
}
