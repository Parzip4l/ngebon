import React, { useCallback, useEffect, useState } from 'react';
import {
  Copy,
  Eye,
  LogOut,
  Send,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { getLevelRank, HOUSE_TIERS } from '../game/catalog';
import { formatHectares, formatRupiah } from '../game/format';
import { createInitialSnapshot } from '../game/initialState';
import { useGameStore } from '../game/store';
import { AuthUser, FriendSummary } from '../game/types';
import {
  apiCoopCreate,
  apiCoopHelp,
  apiCoopJoin,
  apiCoopLeave,
} from '../services/coopApi';
import {
  apiAddFriend,
  apiListFriends,
  apiRemoveFriend,
  apiVisitFriendFarm,
} from '../services/friendsApi';

interface CoopModalProps {
  user: AuthUser | null;
  serverOnline: boolean;
}

export const CoopModal: React.FC<CoopModalProps> = ({ user, serverOnline }) => {
  const activePanel = useGameStore((s) => s.activePanel);
  const setActivePanel = useGameStore((s) => s.setActivePanel);
  const coopRoom = useGameStore((s) => s.coopRoom);
  const setCoopRoom = useGameStore((s) => s.setCoopRoom);
  const farmName = useGameStore((s) => s.farmName);
  const shirtColor = useGameStore((s) => s.farmhouse.shirtColor);
  const applyCoopHelpAction = useGameStore((s) => s.applyCoopHelpAction);
  const startVisitingFriend = useGameStore((s) => s.startVisitingFriend);
  const pushToast = useGameStore((s) => s.pushToast);

  const [tab, setTab] = useState<'friends' | 'coop'>('friends');
  const [friends, setFriends] = useState<FriendSummary[]>([]);
  const [discover, setDiscover] = useState<FriendSummary[]>([]);
  const [addUsername, setAddUsername] = useState('');
  const [inviteInput, setInviteInput] = useState('');
  const [chatText, setChatText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadFriends = useCallback(async () => {
    if (!user || !serverOnline) return;
    const res = await apiListFriends();
    if (res.ok) {
      setFriends(res.friends ?? []);
      setDiscover(res.discover ?? []);
    }
  }, [serverOnline, user]);

  useEffect(() => {
    if (activePanel === 'coop' && user && serverOnline) {
      void loadFriends();
    }
  }, [activePanel, loadFriends, serverOnline, user]);

  if (activePanel !== 'coop') return null;

  const handleAddFriend = async (usernameToAdd: string) => {
    if (!usernameToAdd.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await apiAddFriend(usernameToAdd.trim());
      if (!res.ok) {
        setError(res.error ?? 'Gagal menambahkan teman.');
      } else {
        setAddUsername('');
        pushToast(`🤝 ${res.addedUsername} kini menjadi teman kebunmu!`, 'success');
        await loadFriends();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveFriend = async (fid: number) => {
    setBusy(true);
    try {
      await apiRemoveFriend(fid);
      await loadFriends();
    } finally {
      setBusy(false);
    }
  };

  const handleVisit = async (f: FriendSummary) => {
    setBusy(true);
    setError(null);
    try {
      const res = await apiVisitFriendFarm(f.userId);
      if (!res.ok || !res.friend) {
        setError(res.error ?? 'Gagal mengunjungi kebun teman.');
        return;
      }
      const targetSnap = res.snapshot ?? createInitialSnapshot(res.friend.farmName);
      startVisitingFriend(
        res.friend.userId,
        res.friend.username,
        res.friend.farmName,
        res.friend.level,
        targetSnap
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await apiCoopCreate(farmName, shirtColor);
      if (!res.ok || !res.room) {
        setError(res.error ?? 'Gagal membuat ruang Gotong Royong.');
      } else {
        setCoopRoom(res.room);
        pushToast(`🤝 Ruang Gotong Royong dibuat! Kode: ${res.room.inviteCode}`, 'success');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteInput.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await apiCoopJoin(inviteInput.trim().toUpperCase(), shirtColor);
      if (!res.ok || !res.room) {
        setError(res.error ?? 'Kode undangan tidak valid.');
      } else {
        setCoopRoom(res.room);
        setInviteInput('');
        pushToast(`🤝 Bergabung ke kebun ${res.room.hostUsername}!`, 'success');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleHelp = async (
    actionType: 'water_all' | 'feed_all' | 'harvest_boost' | 'chat',
    msg?: string
  ) => {
    setBusy(true);
    try {
      const res = await apiCoopHelp(actionType, msg);
      if (res.ok && res.room) {
        setCoopRoom(res.room);
        if (actionType !== 'chat' && user) {
          applyCoopHelpAction(actionType, user.username);
        }
        if (actionType === 'chat') setChatText('');
      } else {
        setError(res.error ?? 'Gagal mengirim aksi.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleLeave = async () => {
    setBusy(true);
    try {
      await apiCoopLeave();
      setCoopRoom(null);
      pushToast('Keluar dari ruang Gotong Royong.', 'info');
    } finally {
      setBusy(false);
    }
  };

  const copyCode = () => {
    if (!coopRoom) return;
    navigator.clipboard?.writeText(coopRoom.inviteCode).catch(() => {});
    pushToast(`Kode ${coopRoom.inviteCode} disalin! Kirim ke temanmu.`, 'info');
  };

  const sobirinEntry =
    friends.find((f) => f.username.toLowerCase() === 'sobirin') ??
    discover.find((f) => f.username.toLowerCase() === 'sobirin') ??
    null;

  const renderFriendCard = (f: FriendSummary) => {
    const rank = getLevelRank(f.level);
    const isSobirin = f.username.toLowerCase() === 'sobirin';
    return (
      <div
        key={f.userId}
        className={`p-3 rounded-xl space-y-2 border ${
          isSobirin
            ? 'bg-amber-500/10 border-amber-400/45 shadow-md'
            : 'bg-white/5 border-white/10'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-stone-100 flex items-center gap-1.5 flex-wrap">
              <span>{rank.badge} {f.username}</span>
              {isSobirin && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-400/25 border border-amber-300/40 text-amber-200 font-extrabold">
                  👑 Pembuat • Inspirasi
                </span>
              )}
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                Lv.{f.level} • {rank.title}
              </span>
            </div>
            <div className="text-[11px] text-stone-400">
              {f.farmName} • {HOUSE_TIERS[f.houseTier]?.name ?? 'Saung'}
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-xs font-extrabold text-amber-300">
              {formatRupiah(f.coins)}
            </div>
            {f.palmHectares > 0 && (
              <div className="text-[10px] text-orange-300 font-bold">
                🌴 {formatHectares(f.palmHectares)}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-white/10">
          <div className="text-[10px] text-stone-300">
            🌱 {f.unlockedPlots}/12 Petak • 🐄 {f.animalCount} Ternak • Hari {f.day}
          </div>
          <div className="flex items-center gap-1.5">
            {!f.isFriend && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleAddFriend(f.username)}
                className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-extrabold text-[11px] flex items-center gap-1"
              >
                <UserPlus className="w-3 h-3" /> Tambah
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleVisit(f)}
              className="px-2.5 py-1 rounded-lg bg-sky-400 hover:bg-sky-300 text-stone-950 font-extrabold text-[11px] flex items-center gap-1"
            >
              <Eye className="w-3 h-3" /> Berkunjung
            </button>
            {f.isFriend && (
              <button
                type="button"
                disabled={busy}
                title="Hapus Teman"
                onClick={() => void handleRemoveFriend(f.userId)}
                className="p-1 rounded-lg bg-white/5 hover:bg-rose-500/25 text-stone-400 hover:text-rose-200"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-2 sm:p-3">
      <div className="w-full max-w-xl max-h-[94dvh] flex flex-col bg-stone-950/95 border border-white/15 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2.5 sm:px-5 sm:py-3.5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Users className="w-4 h-4 sm:w-5 sm:h-5 text-sky-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-stone-100 truncate">
                Teman, Kunjungan Kebun & Gotong Royong
              </h2>
              <p className="text-[10px] sm:text-[11px] text-stone-400 truncate">
                Tambah teman, pantau progress mereka, berkunjung ke kebun 3D teman & bantu merawat!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActivePanel(null)}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-stone-200 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 sm:p-5 overflow-y-auto space-y-3 sm:space-y-4 flex-1 min-h-0">
          {!serverOnline || !user ? (
            <div className="text-center py-6 space-y-3">
              <div className="text-4xl">🤝🌐</div>
              <div className="text-sm font-bold text-stone-100">
                Masuk Akun untuk Berteman & Berkunjung
              </div>
              <p className="text-xs text-stone-400">
                Masuk atau daftar akun agar kamu bisa menambah teman, melihat progress kebun mereka, dan berkunjung langsung untuk membantu.
              </p>
              <button
                type="button"
                onClick={() => setActivePanel('account')}
                className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs"
              >
                Buka Masuk / Daftar
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/5 border border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setTab('friends');
                    setError(null);
                  }}
                  className={`py-1.5 rounded-lg text-xs font-bold transition ${
                    tab === 'friends' ? 'bg-amber-400 text-stone-950' : 'text-stone-300'
                  }`}
                >
                  👥 Daftar Teman ({friends.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('coop');
                    setError(null);
                  }}
                  className={`py-1.5 rounded-lg text-xs font-bold transition ${
                    tab === 'coop' ? 'bg-amber-400 text-stone-950' : 'text-stone-300'
                  }`}
                >
                  🤝 Ruang Gotong Royong
                </button>
              </div>

              {error && (
                <div className="px-3 py-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs">
                  {error}
                </div>
              )}

              {/* TAB 1: FRIENDS LIST + PROGRESS + VISIT FARM */}
              {tab === 'friends' && (
                <div className="space-y-4">
                  {user.username.toLowerCase() !== 'sobirin' && (
                    <div className="p-3 rounded-xl bg-gradient-to-r from-amber-500/15 to-emerald-500/10 border border-amber-400/40 flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-extrabold text-amber-300">
                          👑 Hint: Lihat Kebun @sobirin!
                        </div>
                        <p className="text-[11px] text-stone-200 leading-snug mt-0.5">
                          Akun baru otomatis berteman dengan <span className="font-bold text-amber-200">sobirin</span>. Kamu bisa berkunjung untuk intip tata letak lahan, pabrik & progres kebunnya!
                        </p>
                      </div>
                      {sobirinEntry ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleVisit(sobirinEntry)}
                          className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-[11px] flex items-center gap-1 shrink-0 shadow"
                        >
                          <Eye className="w-3.5 h-3.5" /> Lihat Kebun sobirin
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleAddFriend('sobirin')}
                          className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-[11px] flex items-center gap-1 shrink-0 shadow"
                        >
                          <UserPlus className="w-3.5 h-3.5" /> Tambah sobirin
                        </button>
                      )}
                    </div>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleAddFriend(addUsername);
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      value={addUsername}
                      onChange={(e) => setAddUsername(e.target.value)}
                      placeholder="Masukkan username teman untuk ditambahkan..."
                      className="flex-1 px-3 py-2 rounded-xl bg-stone-900 border border-white/15 text-xs text-stone-100 focus:outline-none focus:border-amber-400"
                    />
                    <button
                      type="submit"
                      disabled={busy || !addUsername.trim()}
                      className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-extrabold text-xs flex items-center gap-1 disabled:opacity-40"
                    >
                      <UserPlus className="w-3.5 h-3.5" /> Tambah
                    </button>
                  </form>

                  <div className="space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                      Daftar Temanmu ({friends.length})
                    </div>
                    {friends.length === 0 ? (
                      <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center text-xs text-stone-400">
                        Belum ada teman. Tambahkan teman dengan username atau pilih petani di bawah!
                      </div>
                    ) : (
                      friends.map(renderFriendCard)
                    )}
                  </div>

                  {discover.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-white/10">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                        Petani Nusantara Lainnya
                      </div>
                      {discover.map(renderFriendCard)}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: CO-OP ROOM */}
              {tab === 'coop' &&
                (!coopRoom ? (
                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 space-y-2.5">
                      <div className="text-xs font-extrabold text-emerald-300">
                        1. Undang Teman ke Kebun Saya ({farmName})
                      </div>
                      <p className="text-[11px] text-stone-300">
                        Buat kode undangan 7 huruf lalu kirim ke temanmu. Avatar petani teman akan muncul di kebun 3D & bisa ikut membantu!
                      </p>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleCreate}
                        className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-extrabold text-xs disabled:opacity-50"
                      >
                        Buat Kode Undangan Co-op
                      </button>
                    </div>

                    <form
                      onSubmit={handleJoin}
                      className="p-4 rounded-2xl bg-sky-950/40 border border-sky-500/30 space-y-2.5"
                    >
                      <div className="text-xs font-extrabold text-sky-300">
                        2. Gabung ke Kebun Teman via Kode
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={inviteInput}
                          onChange={(e) => setInviteInput(e.target.value.toUpperCase())}
                          placeholder="Masukkan kode (cth: KBN7X2A)"
                          className="flex-1 px-3 py-2 rounded-xl bg-stone-900 border border-white/15 text-xs font-bold tracking-wider uppercase text-stone-100 focus:outline-none focus:border-sky-400"
                        />
                        <button
                          type="submit"
                          disabled={busy || !inviteInput.trim()}
                          className="px-4 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 text-stone-950 font-extrabold text-xs disabled:opacity-40"
                        >
                          Gabung
                        </button>
                      </div>
                    </form>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="p-3.5 rounded-2xl bg-sky-950/50 border border-sky-400/35 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-[10px] uppercase tracking-wider font-bold text-sky-300">
                          Ruang Gotong Royong • {coopRoom.farmName}
                        </div>
                        <div className="text-lg font-extrabold tracking-widest text-amber-300 mt-0.5">
                          {coopRoom.inviteCode}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={copyCode}
                          className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-1"
                        >
                          <Copy className="w-3.5 h-3.5" /> Salin
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={handleLeave}
                          className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-500/30 text-rose-200 text-xs font-bold flex items-center gap-1"
                        >
                          <LogOut className="w-3.5 h-3.5" /> Keluar
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {coopRoom.members.map((m) => (
                        <span
                          key={m.userId}
                          className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-bold text-stone-100 flex items-center gap-1.5"
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: m.shirtColor }}
                          />
                          {m.username}{' '}
                          <span className="text-[10px] text-amber-300">
                            ({m.role === 'host' ? 'Host' : 'Rekan'})
                          </span>
                        </span>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleHelp('water_all')}
                        className="py-2 px-2.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-sky-200 text-[11px] font-extrabold"
                      >
                        💧 Bantu Siram Semua
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleHelp('feed_all')}
                        className="py-2 px-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/40 text-amber-200 text-[11px] font-extrabold"
                      >
                        🥣 Bantu Pakan Ternak
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleHelp('harvest_boost')}
                        className="py-2 px-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-emerald-200 text-[11px] font-extrabold"
                      >
                        🌾 Gotong Royong +35%
                      </button>
                    </div>

                    <div className="space-y-2">
                      <div className="h-28 overflow-y-auto p-2.5 rounded-xl bg-black/40 border border-white/10 space-y-1.5 text-xs">
                        {coopRoom.recentActions.length === 0 ? (
                          <div className="text-stone-500 text-center py-6">
                            Belum ada aktivitas. Bagikan kode {coopRoom.inviteCode} ke temanmu!
                          </div>
                        ) : (
                          coopRoom.recentActions.map((act) => (
                            <div key={act.id} className="text-[11px] leading-snug">
                              <span className="font-bold text-amber-300">{act.actorName}</span>{' '}
                              <span className="text-stone-200">{act.message}</span>
                            </div>
                          ))
                        )}
                      </div>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!chatText.trim()) return;
                          void handleHelp('chat', chatText.trim());
                        }}
                        className="flex gap-2"
                      >
                        <input
                          type="text"
                          value={chatText}
                          onChange={(e) => setChatText(e.target.value)}
                          placeholder="Kirim pesan ke rekan kebun..."
                          className="flex-1 px-3 py-2 rounded-xl bg-stone-900 border border-white/15 text-xs text-stone-100 focus:outline-none focus:border-amber-400"
                        />
                        <button
                          type="submit"
                          disabled={busy || !chatText.trim()}
                          className="px-3 py-2 rounded-xl bg-amber-400 text-stone-950 font-extrabold text-xs disabled:opacity-40"
                        >
                          <Send className="w-4 h-4" />
                        </button>
                      </form>
                    </div>
                  </div>
                ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
