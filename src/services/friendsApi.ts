import { FriendSummary, GameSnapshot } from '../game/types';
import { getStoredToken } from './api';

async function friendsFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  if (!token) {
    return { ok: false, error: 'Silakan masuk akun terlebih dahulu.' } as T;
  }
  try {
    const res = await fetch(`./api/${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(options.headers as Record<string, string>),
      },
    });
    return (await res.json()) as T;
  } catch {
    return { ok: false, error: 'Gagal terhubung ke server.' } as T;
  }
}

export function apiListFriends() {
  return friendsFetch<{
    ok: boolean;
    friends?: FriendSummary[];
    discover?: FriendSummary[];
    error?: string;
  }>('friends.php?action=list', { method: 'GET' });
}

export function apiAddFriend(username: string) {
  return friendsFetch<{ ok: boolean; addedUsername?: string; error?: string }>(
    'friends.php?action=add',
    { method: 'POST', body: JSON.stringify({ username }) }
  );
}

export function apiRemoveFriend(friendUserId: number) {
  return friendsFetch<{ ok: boolean }>('friends.php?action=remove', {
    method: 'POST',
    body: JSON.stringify({ friendUserId }),
  });
}

export function apiVisitFriendFarm(userId: number) {
  return friendsFetch<{
    ok: boolean;
    friend?: { userId: number; username: string; farmName: string; level: number };
    snapshot?: GameSnapshot | null;
    error?: string;
  }>(`friends.php?action=visit&userId=${userId}`, { method: 'GET' });
}

export function apiHelpVisitedFriend(
  targetUserId: number,
  actionType: 'water_all' | 'feed_all' | 'harvest_boost'
) {
  return friendsFetch<{ ok: boolean; error?: string }>('friends.php?action=help', {
    method: 'POST',
    body: JSON.stringify({ targetUserId, actionType }),
  });
}

export function apiClaimFriendHelps() {
  return friendsFetch<{
    ok: boolean;
    helps?: { id: number; helper_name: string; action_type: 'water_all' | 'feed_all' | 'harvest_boost' }[];
  }>('friends.php?action=claim_helps', { method: 'POST' });
}
