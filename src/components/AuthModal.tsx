import React, { useEffect, useState } from 'react';
import { Download, KeyRound, LogOut, Save, ShieldCheck, X } from 'lucide-react';
import { formatRupiah } from '../game/format';
import { useGameStore } from '../game/store';
import { AuthUser } from '../game/types';
import {
  apiLogin,
  apiLogout,
  apiRegister,
  apiResetPassword,
  apiSetRecoveryCode,
} from '../services/api';
import { getPwaState, PwaState, subscribePwa, triggerPwaInstall } from '../services/pwa';

interface AuthModalProps {
  user: AuthUser | null;
  serverOnline: boolean;
  isGuest?: boolean;
  welcomeGate?: boolean;
  saving?: boolean;
  lastSavedAt?: number | null;
  onAuthSuccess: (user: AuthUser, hasSavedFarm: boolean, isNewRegister?: boolean) => void;
  onContinueAsGuest?: () => void;
  onLogoutSuccess: () => void;
  onManualSave: () => void;
  onOpenSuperadmin?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  user,
  serverOnline,
  isGuest = false,
  welcomeGate = false,
  saving = false,
  lastSavedAt = null,
  onAuthSuccess,
  onContinueAsGuest,
  onLogoutSuccess,
  onManualSave,
  onOpenSuperadmin,
}) => {
  const activePanel = useGameStore((s) => s.activePanel);
  const setActivePanel = useGameStore((s) => s.setActivePanel);
  const loadSnapshot = useGameStore((s) => s.loadSnapshot);
  const resetFarm = useGameStore((s) => s.resetFarm);
  const setFarmName = useGameStore((s) => s.setFarmName);
  const stats = useGameStore((s) => s.stats);
  const pushToast = useGameStore((s) => s.pushToast);

  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [newRecovery, setNewRecovery] = useState('');
  const [farmNameInput, setFarmNameInput] = useState('Kebun Nusantara');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [pwa, setPwa] = useState<PwaState>(() => getPwaState());

  useEffect(() => {
    return subscribePwa(setPwa);
  }, []);

  const isWelcomeGate = Boolean(welcomeGate && !user);
  if (!isWelcomeGate && activePanel !== 'account') return null;

  const formattedSavedTime = lastSavedAt
    ? new Date(lastSavedAt).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      if (mode === 'reset') {
        const res = await apiResetPassword(
          username.trim(),
          recoveryCode.trim(),
          password
        );
        if (!res.ok) {
          setError(res.error ?? 'Gagal mereset password.');
          return;
        }
        setInfoMsg('Password berhasil diperbarui! Silakan masuk dengan password baru.');
        setMode('login');
        setPassword('');
        setRecoveryCode('');
        return;
      }

      const res =
        mode === 'login'
          ? await apiLogin(username.trim(), password)
          : await apiRegister(
              username.trim(),
              password,
              farmNameInput.trim(),
              recoveryCode.trim()
            );

      if (!res.ok || !res.user) {
        setError(res.error ?? 'Gagal memproses akun.');
        return;
      }

      const isNewReg = mode === 'register';
      if (res.save) {
        loadSnapshot(res.save, true);
      } else if (isGuest && isNewReg) {
        // Keep existing Guest farm progress and bind it to the newly registered account!
        if (res.user.farmName) setFarmName(res.user.farmName);
      } else {
        resetFarm(res.user.farmName);
      }
      onAuthSuccess(res.user, Boolean(res.save), isNewReg);
      const mentorName = res.autoFriended ?? 'sobirin';
      pushToast(
        mode === 'login'
          ? `Selamat datang kembali, ${res.user.username}! Auto-save aktif.`
          : res.user.username.toLowerCase() !== 'sobirin'
            ? `🎉 Akun ${res.user.username} dibuat! Auto-save aktif & otomatis berteman dengan @${mentorName}!`
            : `Akun ${res.user.username} berhasil dibuat! Auto-save aktif.`,
        'success'
      );
      setActivePanel(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      const res = await apiSetRecoveryCode(newRecovery.trim());
      if (!res.ok) {
        setError(res.error ?? 'Gagal menyimpan kode pemulihan.');
      } else {
        setNewRecovery('');
        setInfoMsg('Kode pemulihan password berhasil diperbarui.');
        pushToast('🔐 Kode pemulihan akun tersimpan!', 'success');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await apiLogout();
    onLogoutSuccess();
    pushToast('Berhasil keluar dari akun.', 'info');
  };

  return (
    <div
      className={`fixed inset-0 z-[70] flex items-center justify-center p-2.5 sm:p-4 ${
        isWelcomeGate
          ? 'bg-stone-950/75 backdrop-blur-md'
          : 'bg-black/60 backdrop-blur-sm'
      }`}
    >
      <div className="w-full max-w-md max-h-[92dvh] flex flex-col bg-stone-950/95 border border-white/15 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 sm:px-5 sm:py-3.5 border-b border-white/10 shrink-0">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-stone-100">
              {user
                ? `Profil Petani: ${user.username}`
                : isWelcomeGate
                  ? '🌴 Selamat Datang di Ngebon'
                  : isGuest
                    ? '👤 Mode Tamu (Guest) — Daftar / Masuk'
                    : 'Akun & Simpan Progres'}
            </h2>
            {isWelcomeGate && (
              <p className="text-[11px] text-amber-300 font-semibold mt-0.5">
                Masuk / daftar untuk Auto-Save & Teman, atau coba dulu sebagai Tamu!
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              if (isWelcomeGate && onContinueAsGuest) {
                onContinueAsGuest();
              } else {
                setActivePanel(null);
              }
            }}
            title={isWelcomeGate ? 'Main sebagai Tamu' : 'Tutup'}
            className="p-1.5 rounded-xl hover:bg-white/10 text-stone-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto flex-1">
          {!serverOnline && (
            <div className="px-3 py-2 rounded-xl text-xs bg-rose-950/70 border border-rose-500/40 text-rose-200">
              Server akun sedang tidak terjangkau — pastikan koneksi internet & konfigurasi database aktif untuk login.
            </div>
          )}

          {user ? (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-1.5 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-stone-400">Username</span>
                  <span className="font-bold text-stone-100 flex items-center gap-1.5">
                    {user.username}
                    {user.isSuperadmin && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[9px] font-extrabold text-emerald-300">
                        SUPERADMIN
                      </span>
                    )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-400">Total Pendapatan</span>
                  <span className="font-bold text-amber-300">
                    {formatRupiah(stats.totalEarned)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-400">Total Panen Kebun</span>
                  <span className="font-bold text-stone-100">{stats.cropsHarvested}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-400">Hasil Ternak & Empang</span>
                  <span className="font-bold text-stone-100">
                    {stats.productsCollected + stats.fishHarvested}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-400">Produk Diolah</span>
                  <span className="font-bold text-stone-100">{stats.itemsProcessed}</span>
                </div>
                <div className="flex justify-between items-center pt-1.5 mt-1 border-t border-white/10">
                  <span className="text-stone-400">Simpan Otomatis</span>
                  <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        saving ? 'bg-amber-400 animate-ping' : 'bg-emerald-400'
                      }`}
                    />
                    {saving
                      ? 'Menyimpan...'
                      : formattedSavedTime
                        ? `Aktif • ${formattedSavedTime}`
                        : 'Auto-Save Aktif'}
                  </span>
                </div>
              </div>

              {user.isSuperadmin && onOpenSuperadmin && (
                <button
                  type="button"
                  onClick={() => {
                    setActivePanel(null);
                    onOpenSuperadmin();
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/45 text-emerald-200 font-extrabold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Buka Dashboard Superadmin Monitoring
                </button>
              )}

              {/* Update Recovery PIN/Word */}
              <form
                onSubmit={handleSaveRecovery}
                className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-2"
              >
                <div className="text-[11px] font-bold text-stone-200 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-amber-300" />
                  Atur / Ubah Kode Pemulihan (Reset Password)
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    minLength={4}
                    value={newRecovery}
                    onChange={(e) => setNewRecovery(e.target.value)}
                    placeholder="Kata rahasia / PIN min. 4 karakter"
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-stone-900 border border-white/15 text-xs text-stone-100 focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-[11px]"
                  >
                    Simpan
                  </button>
                </div>
              </form>

              {error && (
                <div className="px-3 py-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs">
                  {error}
                </div>
              )}
              {infoMsg && (
                <div className="px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 text-xs">
                  {infoMsg}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onManualSave}
                  className="py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-extrabold text-xs flex items-center justify-center gap-1.5"
                >
                  <Save className="w-4 h-4" /> Simpan Progres
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-500/30 text-rose-200 font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  <LogOut className="w-4 h-4" /> Keluar
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-white/5 border border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                    setInfoMsg(null);
                  }}
                  className={`py-1.5 rounded-lg text-xs font-bold transition ${
                    mode === 'login' ? 'bg-amber-400 text-stone-950' : 'text-stone-300'
                  }`}
                >
                  Masuk
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                    setInfoMsg(null);
                  }}
                  className={`py-1.5 rounded-lg text-xs font-bold transition ${
                    mode === 'register' ? 'bg-amber-400 text-stone-950' : 'text-stone-300'
                  }`}
                >
                  Daftar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('reset');
                    setError(null);
                    setInfoMsg(null);
                  }}
                  className={`py-1.5 rounded-lg text-xs font-bold transition ${
                    mode === 'reset' ? 'bg-amber-400 text-stone-950' : 'text-stone-300'
                  }`}
                >
                  Lupa Sandi
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-300 mb-1">
                  Username
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="contoh: juragan_kebun"
                  className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-white/15 text-xs text-stone-100 focus:outline-none focus:border-amber-400"
                />
              </div>

              {mode === 'reset' && (
                <div>
                  <label className="block text-[11px] font-semibold text-stone-300 mb-1">
                    Kode Pemulihan (PIN / Kata Rahasia)
                  </label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    value={recoveryCode}
                    onChange={(e) => setRecoveryCode(e.target.value)}
                    placeholder="Kode pemulihan saat mendaftar"
                    className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-white/15 text-xs text-stone-100 focus:outline-none focus:border-amber-400"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold text-stone-300 mb-1">
                  {mode === 'reset' ? 'Password Baru' : 'Password'}
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="minimal 4 karakter"
                  className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-white/15 text-xs text-stone-100 focus:outline-none focus:border-amber-400"
                />
              </div>

              {mode === 'register' && (
                <>
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-300 mb-1">
                      Nama Kebun
                    </label>
                    <input
                      type="text"
                      required
                      value={farmNameInput}
                      onChange={(e) => setFarmNameInput(e.target.value)}
                      placeholder="Kebun Nusantara"
                      className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-white/15 text-xs text-stone-100 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-300 mb-1">
                      Kode Pemulihan (untuk Reset Password jika lupa)
                    </label>
                    <input
                      type="text"
                      required
                      minLength={4}
                      value={recoveryCode}
                      onChange={(e) => setRecoveryCode(e.target.value)}
                      placeholder="contoh: desa2026 atau 123456"
                      className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-white/15 text-xs text-stone-100 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </>
              )}

              {error && (
                <div className="px-3 py-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs">
                  {error}
                </div>
              )}
              {infoMsg && (
                <div className="px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 text-xs">
                  {infoMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !serverOnline}
                className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs disabled:opacity-40"
              >
                {loading
                  ? 'Memproses...'
                  : mode === 'login'
                    ? 'Masuk & Lanjutkan Kebun'
                    : mode === 'register'
                      ? 'Daftar & Mulai Ngebon'
                      : 'Reset Password Sekarang'}
              </button>

              {isWelcomeGate && onContinueAsGuest && (
                <button
                  type="button"
                  onClick={onContinueAsGuest}
                  className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-stone-100 font-extrabold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  🌱 Main sebagai Tamu (Guest)
                </button>
              )}

              {isGuest && !isWelcomeGate && (
                <div className="px-3 py-2 rounded-xl bg-sky-500/10 border border-sky-400/30 text-[11px] text-sky-200 leading-snug">
                  💡 Kamu sedang bermain sebagai <span className="font-bold">Tamu</span> (progres tersimpan sementara di perangkat ini). Daftar akun sekarang agar progres kebunmu langsung tersimpan otomatis & aman!
                </div>
              )}

              {!pwa.isInstalled && (
                <button
                  type="button"
                  onClick={async () => {
                    const res = await triggerPwaInstall();
                    if (res === 'ios_guide') {
                      setInfoMsg(
                        'Di Safari iPhone: tap ikon Bagikan (↑) di bawah → pilih "Tambah ke Layar Utama".'
                      );
                    } else if (res === 'manual_guide') {
                      setInfoMsg(
                        'Di browser HP: tap menu (⋮) pojok kanan atas → pilih "Tambahkan ke layar utama" / "Install App".'
                      );
                    }
                  }}
                  className="w-full py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 font-bold text-[11px] flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  {pwa.canPromptInstall
                    ? 'Pasang Aplikasi Ngebon di Layar HP (PWA)'
                    : 'Buat Shortcut Aplikasi di Layar HP'}
                </button>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
