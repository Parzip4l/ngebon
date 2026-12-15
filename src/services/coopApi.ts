import { CoopRoomInfo } from '../game/types';
import { getStoredToken } from './api';

export interface CoopResponse {
  ok: boolean;
  room?: CoopRoomInfo | null;
  error?: string;
}

async function coopFetch(path: string, options: RequestInit = {}): Promise<CoopResponse> {
  const token = getStoredToken();
  if (!token) return { ok: false, error: 'Login terlebih dahulu untuk main Co-op.' };
  try {
    const res = await fetch(`./api/${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(options.headers as Record<string, string>),
      },
    });
    const data = (await res.json()) as CoopResponse;
    return data;
  } catch {
    return { ok: false, error: 'Gagal terhubung ke server Co-op.' };
  }
}

export function apiCoopCreate(farmName: string, shirtColor: string) {
  return coopFetch('coop.php?action=create', {
    method: 'POST',
    body: JSON.stringify({ farmName, shirtColor }),
  });
}

export function apiCoopJoin(inviteCode: string, shirtColor: string) {
  return coopFetch('coop.php?action=join', {
    method: 'POST',
    body: JSON.stringify({ inviteCode, shirtColor }),
  });
}

export function apiCoopPoll() {
  return coopFetch('coop.php?action=poll', { method: 'GET' });
}

export function apiCoopHelp(
  actionType: 'water_all' | 'feed_all' | 'harvest_boost' | 'chat',
  message?: string
) {
  return coopFetch('coop.php?action=help', {
    method: 'POST',
    body: JSON.stringify({ actionType, message }),
  });
}

export function apiCoopLeave() {
  return coopFetch('coop.php?action=leave', { method: 'POST' });
}
