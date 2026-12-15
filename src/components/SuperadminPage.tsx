import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Calendar,
  Clock,
  Coins,
  Crown,
  Database,
  Gamepad2,
  LogOut,
  Monitor,
  Radio,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sprout,
  Tablet,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { formatHectares, formatRupiah } from '../game/format';
import { AuthUser } from '../game/types';
import {
  AdminGuestRow,
  AdminOverviewResponse,
  AdminPlayerRow,
  apiAdminOverview,
} from '../services/adminApi';
import { apiLogin, apiLogout } from '../services/api';

interface SuperadminPageProps {
  user: AuthUser | null;
  authChecked: boolean;
  onAuthChange: (user: AuthUser | null) => void;
  onBackToGame: () => void;
}

type StatusFilter = 'all' | 'online' | 'today' | 'no_save' | 'guests';
type SortKey = 'last_seen' | 'level' | 'coins' | 'newest';

function formatRelativeTime(tsSec: number, serverNowSec: number): string {
  if (!tsSec) return 'Belum tercatat';
  const diff = Math.max(0, serverNowSec - tsSec);
  if (diff < 25) return 'Baru saja';
  if (diff < 60) return `${diff} dtk lalu`;
  const mins = Math.floor(diff / 60);
  if (mins < 60) return `${mins} mnt lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} hari lalu`;
  return new Date(tsSec * 1000).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatActionBadge(action: string): string {
  if (!action) return '-';
  const map: Record<string, string> = {
    'coop:poll': 'Bermain (Live)',
    save: 'Menyimpan Kebun',
    'auth:login': 'Login',
    'auth:register': 'Baru Daftar',
    'auth:me': 'Buka Game',
    'friends:list': 'Cek Teman',
    'friends:visit': 'Kunjungi Kebun',
    'admin:overview': 'Superadmin Panel',
    register: 'Baru Daftar',
  };
  return map[action] ?? action;
}

export const SuperadminPage: React.FC<SuperadminPageProps> = ({
  user,
  authChecked,
  onAuthChange,
  onBackToGame,
}) => {
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastFetchedAt, setLastFetchedAt] = useState<Date | null>(null);

  // Filter & sort state
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortKey>('last_seen');
  const [search, setSearch] = useState('');

  // Standalone Superadmin login form state (when visiting ?superadmin before login)
  const [loginUser, setLoginUser] = useState('sobirin');
  const [loginPass, setLoginPass] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginErr, setLoginErr] = useState<string | null>(null);

  const fetchOverview = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    const res = await apiAdminOverview();
    setData(res);
    if (res.ok) {
      setLastFetchedAt(new Date());
    }
    if (!silent) setLoading(false);
  }, []);

  useEffect(() => {
    if (!authChecked || !user || !user.isSuperadmin) return;
    void fetchOverview(false);
  }, [authChecked, user, fetchOverview]);

  useEffect(() => {
    if (!autoRefresh || !user?.isSuperadmin) return;
    const timer = window.setInterval(() => {
      void fetchOverview(true);
    }, 10000);
    return () => window.clearInterval(timer);
  }, [autoRefresh, user?.isSuperadmin, fetchOverview]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginErr(null);
    setLoginBusy(true);
    const res = await apiLogin(loginUser.trim(), loginPass);
    setLoginBusy(false);
    if (!res.ok || !res.user) {
      setLoginErr(res.error ?? 'Gagal login.');
      return;
    }
    onAuthChange(res.user);
    if (!res.user.isSuperadmin) {
      setLoginErr('Akun ini bukan Superadmin.');
    }
  };

  const handleLogout = async () => {
    await apiLogout();
    setData(null);
    onAuthChange(null);
  };

  const filteredPlayers = useMemo<AdminPlayerRow[]>(() => {
    const list = data?.players ?? [];
    const q = search.trim().toLowerCase();
    const out = list.filter((p) => {
      if (filter === 'online' && p.status !== 'online') return false;
      if (filter === 'today' && p.status === 'offline') return false;
      if (filter === 'no_save' && p.hasSave) return false;
      if (q) {
        const hit =
          p.username.toLowerCase().includes(q) ||
          p.farmName.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    const sorted = [...out];
    sorted.sort((a, b) => {
      if (sortBy === 'level') {
        if (b.level !== a.level) return b.level - a.level;
        return b.coins - a.coins;
      }
      if (sortBy === 'coins') {
        return b.coins - a.coins;
      }
      if (sortBy === 'newest') {
        return b.createdAtTs - a.createdAtTs;
      }
      // default: online first then latest activity
      const rank = { online: 0, idle: 1, today: 2, offline: 3 };
      if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
      return b.lastSeenAt - a.lastSeenAt;
    });
    return sorted;
  }, [data?.players, filter, sortBy, search]);

  const filteredGuests = useMemo<AdminGuestRow[]>(() => {
    const list = data?.guests ?? [];
    const q = search.trim().toLowerCase();
    const out = list.filter((g) => {
      if (!q) return true;
      return (
        g.shortCode.toLowerCase().includes(q) ||
        g.guestId.toLowerCase().includes(q) ||
        g.farmName.toLowerCase().includes(q)
      );
    });
    const sorted = [...out];
    sorted.sort((a, b) => {
      if (sortBy === 'level') {
        if (b.level !== a.level) return b.level - a.level;
        return b.coins - a.coins;
      }
      if (sortBy === 'coins') return b.coins - a.coins;
      if (sortBy === 'newest') return b.firstSeenAt - a.firstSeenAt;
      const rank = { online: 0, idle: 1, today: 2, offline: 3 };
      if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
      return b.lastSeenAt - a.lastSeenAt;
    });
    return sorted;
  }, [data?.guests, sortBy, search]);

  // 1) Loading auth check
  if (!authChecked) {
    return (
      <div className="min-h-dvh w-full bg-[#0b120e] text-stone-100 flex flex-col items-center justify-center p-6 select-text">
        <ShieldCheck className="w-10 h-10 text-emerald-400 animate-pulse mb-3" />
        <p className="text-sm font-bold text-stone-300">Memeriksa sesi Superadmin...</p>
      </div>
    );
  }

  // 2) Not logged in -> Superadmin Login Card
  if (!user) {
    return (
      <div className="h-dvh w-full overflow-y-auto bg-[#0b120e] text-stone-100 flex items-center justify-center p-4 select-text">
        <div className="w-full max-w-md bg-stone-950/90 border border-emerald-500/30 rounded-3xl p-6 shadow-2xl">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-white leading-tight">
                Superadmin Monitoring
              </h1>
              <p className="text-xs text-stone-400">
                Ngebon Live Player Telemetry • Khusus Superadmin
              </p>
            </div>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-stone-300 mb-1">
                Username Superadmin
              </label>
              <input
                type="text"
                value={loginUser}
                onChange={(e) => setLoginUser(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-stone-900 border border-white/10 text-sm text-white focus:outline-none focus:border-emerald-400"
                placeholder="sobirin"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-300 mb-1">
                Password
              </label>
              <input
                type="password"
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-stone-900 border border-white/10 text-sm text-white focus:outline-none focus:border-emerald-400"
                placeholder="Masukkan password akun"
              />
            </div>

            {loginErr && (
              <div className="text-xs font-semibold text-rose-300 bg-rose-950/50 border border-rose-500/30 rounded-xl px-3 py-2">
                {loginErr}
              </div>
            )}

            <button
              type="submit"
              disabled={loginBusy}
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-stone-950 font-extrabold text-sm transition-colors"
            >
              {loginBusy ? 'Memverifikasi...' : 'Masuk Dashboard Monitoring'}
            </button>
          </form>

          <button
            type="button"
            onClick={onBackToGame}
            className="mt-4 w-full py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-stone-300 flex items-center justify-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Kembali ke Game Ngebon
          </button>
        </div>
      </div>
    );
  }

  // 3) Logged in, but NOT superadmin -> 403 Denied
  if (!user.isSuperadmin || data?.statusCode === 403) {
    return (
      <div className="h-dvh w-full overflow-y-auto bg-[#0b120e] text-stone-100 flex items-center justify-center p-4 select-text">
        <div className="w-full max-w-md bg-stone-950/90 border border-rose-500/35 rounded-3xl p-6 text-center shadow-2xl">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-400/30 flex items-center justify-center mx-auto mb-3">
            <ShieldAlert className="w-6 h-6 text-rose-400" />
          </div>
          <h1 className="text-lg font-extrabold text-white">Akses Ditolak (403)</h1>
          <p className="text-xs text-stone-400 mt-1.5 leading-relaxed">
            Akun <span className="text-amber-300 font-bold">@{user.username}</span> tidak
            memiliki izin Superadmin untuk membuka halaman monitoring ini.
          </p>
          <div className="mt-5 flex gap-2">
            <button
              type="button"
              onClick={onBackToGame}
              className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-extrabold text-xs flex items-center justify-center gap-1.5"
            >
              <Gamepad2 className="w-4 h-4" />
              Kembali ke Game
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-stone-200 font-bold text-xs"
            >
              Ganti Akun
            </button>
          </div>
        </div>
      </div>
    );
  }

  const summary = data?.summary;
  const regs = data?.registrationsByDay ?? [];
  const levels = data?.levelDistribution ?? [];
  const serverNow = data?.serverTime ?? Math.floor(Date.now() / 1000);
  const maxRegCount = Math.max(1, ...regs.map((r) => r.count));
  const maxLevelCount = Math.max(1, ...levels.map((l) => l.count));
  const activeTodayPct =
    summary && summary.totalUsers > 0
      ? Math.round((summary.activeToday / summary.totalUsers) * 100)
      : 0;

  return (
    <div className="h-dvh w-full overflow-y-auto bg-[#0b120e] text-stone-100 select-text">
      {/* Top Sticky Bar */}
      <header className="sticky top-0 z-20 bg-[#0b120e]/90 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
                  Ngebon Superadmin Monitor
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[10px] font-extrabold text-emerald-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  LIVE
                </span>
              </div>
              <p className="text-[11px] text-stone-400 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                <span>
                  Superadmin: <strong className="text-amber-300">@{user.username}</strong>
                </span>
                {data?.dbDriver && (
                  <span className="inline-flex items-center gap-1">
                    <Database className="w-3 h-3 text-stone-500" />
                    DB: {data.dbDriver.toUpperCase()}
                  </span>
                )}
                {lastFetchedAt && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-stone-500" />
                    Update:{' '}
                    {lastFetchedAt.toLocaleTimeString('id-ID', {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                autoRefresh
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                  : 'bg-stone-900 border-white/10 text-stone-400'
              }`}
              title="Auto refresh setiap 10 detik"
            >
              <Radio className={`w-3.5 h-3.5 ${autoRefresh ? 'animate-pulse' : ''}`} />
              Auto 10d {autoRefresh ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              onClick={() => void fetchOverview(false)}
              disabled={loading}
              className="px-3 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 border border-white/10 text-xs font-bold text-stone-200 flex items-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>

            <button
              type="button"
              onClick={onBackToGame}
              className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-extrabold flex items-center gap-1.5"
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              Ke Game
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="Logout"
              className="p-2 rounded-xl bg-stone-900 hover:bg-rose-950/60 border border-white/10 hover:border-rose-500/40 text-stone-300 hover:text-rose-300 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-5 pb-12">
        {data && !data.ok && (
          <div className="rounded-2xl bg-rose-950/50 border border-rose-500/35 px-4 py-3 text-xs font-semibold text-rose-200">
            Gagal memuat data monitoring: {data.error ?? 'Error tidak diketahui.'}
          </div>
        )}

        {/* Hero KPI Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
          {/* Card 1: Total Sedang Online Sekarang (Akun + Guest) */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-950/80 via-stone-950 to-stone-950 border border-emerald-400/35 p-4 shadow-lg">
            <div className="flex items-center justify-between text-emerald-300 text-xs font-bold">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Online Sekarang
              </span>
              <Activity className="w-4 h-4 opacity-80" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-white tabular-nums">
                {summary ? (summary.totalOnlineAll ?? summary.onlineNow) : '—'}
              </span>
              <span className="text-xs font-semibold text-emerald-300/90">pemain</span>
            </div>
            <p className="mt-2 text-[11px] text-stone-400">
              <strong className="text-emerald-300">{summary?.onlineNow ?? 0}</strong> akun •{' '}
              <strong className="text-cyan-300">{summary?.guestsOnlineNow ?? 0}</strong> tamu
            </p>
          </div>

          {/* Card 2: Tamu (Guest) Live */}
          <div className="rounded-2xl bg-gradient-to-br from-cyan-950/50 via-stone-950 to-stone-950 border border-cyan-400/30 p-4 shadow-lg">
            <div className="flex items-center justify-between text-cyan-300 text-xs font-bold">
              <span>Tamu (Guest) Live</span>
              <UserCheck className="w-4 h-4 opacity-80" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-white tabular-nums">
                {summary ? (summary.guestsOnlineNow ?? 0) : '—'}
              </span>
              <span className="text-xs font-semibold text-cyan-300/90">online</span>
            </div>
            <p className="mt-2 text-[11px] text-stone-400">
              24 jam: <strong className="text-stone-200">{summary?.guestsActiveToday ?? 0}</strong>{' '}
              • Total: <strong className="text-stone-200">{summary?.guestsTotal ?? 0}</strong>
            </p>
          </div>

          {/* Card 3: Aktif 24 Jam (DAU) */}
          <div className="rounded-2xl bg-stone-950/90 border border-white/10 p-4 shadow-lg">
            <div className="flex items-center justify-between text-sky-300 text-xs font-bold">
              <span>Aktif 24 Jam (DAU)</span>
              <TrendingUp className="w-4 h-4 opacity-80" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-white tabular-nums">
                {summary ? summary.activeToday : '—'}
              </span>
              <span className="text-xs font-bold text-sky-300/90">{activeTodayPct}%</span>
            </div>
            <p className="mt-2 text-[11px] text-stone-400">
              15 mnt: <strong className="text-stone-200">{summary?.active15m ?? 0}</strong> • 7 hari:{' '}
              <strong className="text-stone-200">{summary?.active7d ?? 0}</strong>
            </p>
          </div>

          {/* Card 3: Total User Terdaftar */}
          <div className="rounded-2xl bg-stone-950/90 border border-white/10 p-4 shadow-lg">
            <div className="flex items-center justify-between text-amber-300 text-xs font-bold">
              <span>Total User Terdaftar</span>
              <Users className="w-4 h-4 opacity-80" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-white tabular-nums">
                {summary ? summary.totalUsers : '—'}
              </span>
              <span className="text-xs font-semibold text-stone-400">akun</span>
            </div>
            <p className="mt-2 text-[11px] text-stone-400">
              Punya save:{' '}
              <strong className="text-stone-200">{summary?.playersWithSave ?? 0}</strong> • Sesi
              aktif: <strong className="text-stone-200">{summary?.activeSessionUsers ?? 0}</strong>
            </p>
          </div>

          {/* Card 4: User Baru */}
          <div className="rounded-2xl bg-stone-950/90 border border-white/10 p-4 shadow-lg">
            <div className="flex items-center justify-between text-violet-300 text-xs font-bold">
              <span>Pendaftar Baru (24j)</span>
              <UserPlus className="w-4 h-4 opacity-80" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-white tabular-nums">
                +{summary ? summary.newUsersToday : '—'}
              </span>
              <span className="text-xs font-semibold text-violet-300/90">hari ini</span>
            </div>
            <p className="mt-2 text-[11px] text-stone-400">
              7 hari terakhir:{' '}
              <strong className="text-stone-200">+{summary?.newUsers7d ?? 0}</strong> akun
            </p>
          </div>

          {/* Card 5: Co-op & Ekonomi */}
          <div className="rounded-2xl bg-stone-950/90 border border-white/10 p-4 shadow-lg">
            <div className="flex items-center justify-between text-lime-300 text-xs font-bold">
              <span>Ekonomi & Co-op</span>
              <Sprout className="w-4 h-4 opacity-80" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-white tabular-nums truncate">
                Lv.{summary?.avgLevel ?? 0}
              </span>
              <span className="text-[11px] font-semibold text-stone-400">
                rata-rata (max {summary?.maxLevel ?? 1})
              </span>
            </div>
            <p className="mt-2 text-[11px] text-stone-400 truncate">
              Room Co-op: <strong className="text-stone-200">{summary?.activeCoopRooms ?? 0}</strong>{' '}
              • Sawit:{' '}
              <strong className="text-lime-300">
                {formatHectares(summary?.totalPalmHectares ?? 0)}
              </strong>
            </p>
          </div>
        </section>

        {/* Charts Row */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* 7-day registration bar chart */}
          <div className="rounded-2xl bg-stone-950/90 border border-white/10 p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-emerald-400" />
                  Tren Pendaftaran 7 Hari Terakhir
                </h2>
                <p className="text-[11px] text-stone-400">
                  Jumlah akun baru yang mendaftar per hari
                </p>
              </div>
              <span className="text-xs font-extrabold text-emerald-300 bg-emerald-500/10 border border-emerald-400/25 px-2.5 py-1 rounded-lg">
                Total +{summary?.newUsers7d ?? 0}
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2 items-end h-36 pt-4">
              {regs.map((day) => {
                const pct = Math.max(8, Math.round((day.count / maxRegCount) * 100));
                return (
                  <div key={day.date} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[11px] font-extrabold text-stone-200 tabular-nums">
                      {day.count}
                    </span>
                    <div className="w-full max-w-[36px] flex-1 flex items-end">
                      <div
                        style={{ height: `${day.count === 0 ? 6 : pct}%` }}
                        className={`w-full rounded-t-lg transition-all duration-300 ${
                          day.count > 0
                            ? 'bg-gradient-to-t from-emerald-600 to-emerald-400'
                            : 'bg-stone-800/80'
                        }`}
                        title={`${day.label}: ${day.count} pendaftar`}
                      />
                    </div>
                    <span className="text-[10px] font-semibold text-stone-400 text-center leading-tight">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Level distribution */}
          <div className="rounded-2xl bg-stone-950/90 border border-white/10 p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-amber-400" />
                  Distribusi Level Pemain
                </h2>
                <p className="text-[11px] text-stone-400">
                  Persebaran progres level akun dari Lv.1 hingga Lv.10
                </p>
              </div>
              <span className="text-xs font-bold text-amber-300 bg-amber-500/10 border border-amber-400/25 px-2.5 py-1 rounded-lg flex items-center gap-1">
                <Coins className="w-3.5 h-3.5" />
                {formatRupiah(summary?.totalCoinsEconomy ?? 0)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-2 mt-2">
              {levels.map((b) => {
                const pct = b.count === 0 ? 0 : Math.max(6, Math.round((b.count / maxLevelCount) * 100));
                return (
                  <div key={b.level} className="flex items-center gap-2 text-xs">
                    <span className="w-10 font-extrabold text-stone-300 tabular-nums shrink-0">
                      Lv.{b.level}
                    </span>
                    <div className="flex-1 h-2.5 rounded-full bg-stone-800/90 overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className={`h-full rounded-full transition-all duration-300 ${
                          b.level >= 8
                            ? 'bg-gradient-to-r from-amber-500 to-yellow-300'
                            : b.level >= 5
                              ? 'bg-gradient-to-r from-emerald-500 to-lime-400'
                              : 'bg-sky-500/80'
                        }`}
                      />
                    </div>
                    <span className="w-7 text-right font-bold text-stone-300 tabular-nums shrink-0">
                      {b.count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Player Activity Table */}
        <section className="rounded-2xl bg-stone-950/90 border border-white/10 overflow-hidden shadow-xl">
          <div className="p-4 sm:p-5 border-b border-white/10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-400" />
                {filter === 'guests'
                  ? 'Daftar Tamu (Guest) Real-time'
                  : 'Daftar Pemain & Aktivitas Real-time'}
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white/10 text-stone-300">
                  {filter === 'guests'
                    ? `${filteredGuests.length} / ${summary?.guestsTotal ?? 0}`
                    : `${filteredPlayers.length} / ${summary?.totalUsers ?? 0}`}
                </span>
              </h2>
              <p className="text-[11px] text-stone-400 mt-0.5">
                Status <span className="text-emerald-300 font-semibold">Online</span> = aktif dalam 2
                menit terakhir • <span className="text-amber-300 font-semibold">Baru Aktif</span> =
                ≤ 15 menit lalu
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Filter Pills */}
              <div className="inline-flex flex-wrap rounded-xl bg-stone-900 p-1 border border-white/10 text-[11px] font-bold">
                {(
                  [
                    { id: 'all', label: 'Semua Akun' },
                    { id: 'online', label: `Online (${summary?.onlineNow ?? 0})` },
                    { id: 'today', label: `24 Jam (${summary?.activeToday ?? 0})` },
                    { id: 'no_save', label: 'Belum Save' },
                    { id: 'guests', label: `Tamu / Guest (${summary?.guestsTotal ?? 0})` },
                  ] as { id: StatusFilter; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-lg transition-colors ${
                      filter === tab.id
                        ? tab.id === 'guests'
                          ? 'bg-cyan-400 text-stone-950 font-extrabold'
                          : 'bg-emerald-500 text-stone-950 font-extrabold'
                        : 'text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Search */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari username / kebun..."
                  className="pl-8 pr-3 py-1.5 rounded-xl bg-stone-900 border border-white/10 text-xs text-white placeholder:text-stone-500 focus:outline-none focus:border-emerald-400 w-44 sm:w-52"
                />
              </div>

              {/* Sort */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className="px-2.5 py-1.5 rounded-xl bg-stone-900 border border-white/10 text-xs font-bold text-stone-200 focus:outline-none focus:border-emerald-400"
              >
                <option value="last_seen">Urut: Terakhir Aktif</option>
                <option value="level">Urut: Level Tertinggi</option>
                <option value="coins">Urut: Saldo Terbanyak</option>
                <option value="newest">Urut: Terbaru Daftar</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="bg-stone-900/70 text-[11px] font-extrabold uppercase tracking-wider text-stone-400 border-b border-white/10">
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-3">Pemain & Kebun</th>
                  <th className="py-3 px-3">Level / Hari</th>
                  <th className="py-3 px-3">Saldo</th>
                  <th className="py-3 px-3">Progres Kebun</th>
                  <th className="py-3 px-3">Perangkat & Aktivitas</th>
                  <th className="py-3 px-4 text-right">Terakhir Aktif</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs">
                {filter === 'guests' ? (
                  filteredGuests.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-stone-500 font-semibold">
                        {loading
                          ? 'Memuat data tamu...'
                          : 'Belum ada pemain Tamu (Guest) yang tercatat.'}
                      </td>
                    </tr>
                  ) : (
                    filteredGuests.map((g) => (
                      <tr
                        key={g.guestId}
                        className="hover:bg-white/[0.03] transition-colors"
                      >
                        {/* Status */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          {g.status === 'online' ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[11px] font-extrabold text-emerald-300">
                              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                              Online
                            </span>
                          ) : g.status === 'idle' ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-[11px] font-bold text-amber-300">
                              <span className="w-2 h-2 rounded-full bg-amber-400" />
                              Baru Aktif
                            </span>
                          ) : g.status === 'today' ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-500/10 border border-sky-400/25 text-[11px] font-bold text-sky-300">
                              <span className="w-2 h-2 rounded-full bg-sky-400" />
                              Hari Ini
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-stone-800 border border-white/10 text-[11px] font-semibold text-stone-400">
                              <span className="w-2 h-2 rounded-full bg-stone-500" />
                              Offline
                            </span>
                          )}
                        </td>

                        {/* Guest ID & Farm */}
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1.5 font-extrabold text-white">
                            <span>Tamu #{g.shortCode}</span>
                            <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 text-[9px] font-extrabold text-cyan-300">
                              GUEST
                            </span>
                          </div>
                          <div className="text-[11px] text-stone-400 truncate max-w-[200px]">
                            {g.farmName}
                          </div>
                        </td>

                        {/* Level / Day */}
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="font-extrabold text-amber-300">Lv.{g.level}</div>
                          <div className="text-[11px] text-stone-400">Hari ke-{g.day}</div>
                        </td>

                        {/* Coins */}
                        <td className="py-3 px-3 whitespace-nowrap font-bold text-stone-100 tabular-nums">
                          {formatRupiah(g.coins)}
                        </td>

                        {/* Progress summary */}
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="flex flex-wrap gap-1 text-[10px] font-bold">
                            <span className="px-1.5 py-0.5 rounded bg-stone-800 text-stone-200">
                              🌱 {g.unlockedPlots}/12
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-stone-800 text-stone-200">
                              🐄 {g.animalCount}
                            </span>
                          </div>
                        </td>

                        {/* Device & Mode */}
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5 text-stone-200 font-semibold">
                            {g.device === 'Mobile' ? (
                              <Smartphone className="w-3.5 h-3.5 text-sky-400" />
                            ) : g.device === 'Tablet' ? (
                              <Tablet className="w-3.5 h-3.5 text-violet-400" />
                            ) : g.device === 'Desktop' ? (
                              <Monitor className="w-3.5 h-3.5 text-emerald-400" />
                            ) : null}
                            <span>{g.device}</span>
                          </div>
                          <div className="text-[10px] text-cyan-300/80">Mode Tamu (Lokal)</div>
                        </td>

                        {/* Last Seen & First Seen */}
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="font-bold text-stone-100">
                            {formatRelativeTime(g.lastSeenAt, serverNow)}
                          </div>
                          <div className="text-[10px] text-stone-500">
                            Masuk:{' '}
                            {g.firstSeenAt
                              ? new Date(g.firstSeenAt * 1000).toLocaleDateString('id-ID', {
                                  day: '2-digit',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : '-'}
                          </div>
                        </td>
                      </tr>
                    ))
                  )
                ) : filteredPlayers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-stone-500 font-semibold">
                      {loading
                        ? 'Memuat data pemain...'
                        : 'Tidak ada pemain yang cocok dengan filter ini.'}
                    </td>
                  </tr>
                ) : (
                  filteredPlayers.map((p) => (
                    <tr
                      key={p.id}
                      className="hover:bg-white/[0.03] transition-colors"
                    >
                      {/* Status */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {p.status === 'online' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[11px] font-extrabold text-emerald-300">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                            Online
                          </span>
                        ) : p.status === 'idle' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-[11px] font-bold text-amber-300">
                            <span className="w-2 h-2 rounded-full bg-amber-400" />
                            Baru Aktif
                          </span>
                        ) : p.status === 'today' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-500/10 border border-sky-400/25 text-[11px] font-bold text-sky-300">
                            <span className="w-2 h-2 rounded-full bg-sky-400" />
                            Hari Ini
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-stone-800 border border-white/10 text-[11px] font-semibold text-stone-400">
                            <span className="w-2 h-2 rounded-full bg-stone-500" />
                            Offline
                          </span>
                        )}
                      </td>

                      {/* Player */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5 font-extrabold text-white">
                          <span>@{p.username}</span>
                          {p.isSuperadmin && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-400/40 text-[9px] font-extrabold text-amber-300">
                              ADMIN
                            </span>
                          )}
                          {p.coopCode && (
                            <span className="px-1.5 py-0.5 rounded bg-violet-500/20 border border-violet-400/30 text-[9px] font-bold text-violet-200">
                              Co-op {p.coopCode}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-stone-400 truncate max-w-[200px]">
                          {p.farmName}
                        </div>
                      </td>

                      {/* Level / Day */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-extrabold text-amber-300">Lv.{p.level}</div>
                        <div className="text-[11px] text-stone-400">Hari ke-{p.day}</div>
                      </td>

                      {/* Coins */}
                      <td className="py-3 px-3 whitespace-nowrap font-bold text-stone-100 tabular-nums">
                        {formatRupiah(p.coins)}
                      </td>

                      {/* Progress summary */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        {p.hasSave ? (
                          <div className="flex flex-wrap gap-1 text-[10px] font-bold">
                            <span className="px-1.5 py-0.5 rounded bg-stone-800 text-stone-200">
                              🌱 {p.unlockedPlots}/12
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-stone-800 text-stone-200">
                              🐄 {p.animalCount}
                            </span>
                            {p.palmHectares > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-lime-950/70 border border-lime-500/30 text-lime-300">
                                🌴 {formatHectares(p.palmHectares)}
                              </span>
                            )}
                            {p.iotCount > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-cyan-950/70 border border-cyan-500/30 text-cyan-300">
                                <Sparkles className="w-2.5 h-2.5 inline mr-0.5" />
                                IoT {p.iotCount}/5
                              </span>
                            )}
                            <span className="px-1.5 py-0.5 rounded bg-stone-800 text-stone-300">
                              📜 {p.questsClaimed}/10
                            </span>
                          </div>
                        ) : (
                          <span className="text-[11px] italic text-stone-500">Belum ada save</span>
                        )}
                      </td>

                      {/* Device & Last Action */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-stone-200 font-semibold">
                          {p.device === 'Mobile' ? (
                            <Smartphone className="w-3.5 h-3.5 text-sky-400" />
                          ) : p.device === 'Tablet' ? (
                            <Tablet className="w-3.5 h-3.5 text-violet-400" />
                          ) : p.device === 'Desktop' ? (
                            <Monitor className="w-3.5 h-3.5 text-emerald-400" />
                          ) : null}
                          <span>{p.device}</span>
                        </div>
                        <div className="text-[10px] text-stone-400">
                          {formatActionBadge(p.lastAction)}
                        </div>
                      </td>

                      {/* Last Seen & Joined */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="font-bold text-stone-100">
                          {formatRelativeTime(p.lastSeenAt, serverNow)}
                        </div>
                        <div className="text-[10px] text-stone-500">
                          Daftar:{' '}
                          {p.createdAtTs
                            ? new Date(p.createdAtTs * 1000).toLocaleDateString('id-ID', {
                                day: '2-digit',
                                month: 'short',
                                year: '2-digit',
                              })
                            : '-'}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
};
