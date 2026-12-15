import { getStoredToken } from './api';

const API_BASE = './api';

export type PlayerActivityStatus = 'online' | 'idle' | 'today' | 'offline';

export interface AdminSummary {
  onlineNow: number;
  active15m: number;
  activeToday: number;
  active7d: number;
  totalUsers: number;
  playersWithSave: number;
  newUsersToday: number;
  newUsers7d: number;
  activeSessions: number;
  activeSessionUsers: number;
  activeCoopRooms: number;
  onlineCoopMembers: number;
  totalCoinsEconomy: number;
  totalPalmHectares: number;
  avgLevel: number;
  maxLevel: number;
  guestsOnlineNow?: number;
  guestsActive15m?: number;
  guestsActiveToday?: number;
  guestsTotal?: number;
  totalOnlineAll?: number;
}

export interface AdminGuestRow {
  guestId: string;
  shortCode: string;
  farmName: string;
  level: number;
  coins: number;
  day: number;
  unlockedPlots: number;
  animalCount: number;
  status: PlayerActivityStatus;
  firstSeenAt: number;
  lastSeenAt: number;
  device: string;
}

export interface AdminRegistrationDay {
  date: string;
  label: string;
  count: number;
}

export interface AdminLevelBucket {
  level: number;
  count: number;
}

export interface AdminPlayerRow {
  id: number;
  username: string;
  isSuperadmin: boolean;
  farmName: string;
  level: number;
  coins: number;
  day: number;
  hasSave: boolean;
  status: PlayerActivityStatus;
  lastSeenAt: number;
  lastAction: string;
  device: string;
  createdAt: string;
  createdAtTs: number;
  activeSessions: number;
  coopCode: string | null;
  palmHectares: number;
  houseTier: number;
  storageLevel: number;
  unlockedPlots: number;
  animalCount: number;
  staffCount: number;
  iotCount: number;
  questsClaimed: number;
}

export interface AdminOverviewResponse {
  ok: boolean;
  statusCode?: number;
  error?: string;
  serverTime?: number;
  serverDate?: string;
  dbDriver?: string;
  viewer?: {
    id: number;
    username: string;
  };
  summary?: AdminSummary;
  registrationsByDay?: AdminRegistrationDay[];
  levelDistribution?: AdminLevelBucket[];
  players?: AdminPlayerRow[];
  guests?: AdminGuestRow[];
}

export async function apiAdminOverview(): Promise<AdminOverviewResponse> {
  const token = getStoredToken();
  if (!token) {
    return { ok: false, statusCode: 401, error: 'Silakan login sebagai Superadmin.' };
  }
  try {
    const res = await fetch(`${API_BASE}/admin.php?action=overview`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
    const text = await res.text();
    let data: AdminOverviewResponse;
    try {
      data = JSON.parse(text) as AdminOverviewResponse;
    } catch {
      return {
        ok: false,
        statusCode: res.status,
        error: `Respon server tidak valid (${res.status}).`,
      };
    }
    return { ...data, statusCode: res.status };
  } catch (err) {
    return {
      ok: false,
      statusCode: 0,
      error: err instanceof Error ? err.message : 'Gagal terhubung ke server.',
    };
  }
}
