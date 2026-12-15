import React from 'react';
import { Award, CheckCircle2, Sparkles, TrendingUp, X } from 'lucide-react';
import { ITEMS } from '../game/catalog';
import { formatHectares, formatRupiah } from '../game/format';
import { useGameStore } from '../game/store';

export const CelebrationModals: React.FC = () => {
  const pendingLevelUp = useGameStore((s) => s.pendingLevelUp);
  const dismissLevelUp = useGameStore((s) => s.dismissLevelUp);
  const pendingAnnualReport = useGameStore((s) => s.pendingAnnualReport);
  const dismissAnnualReport = useGameStore((s) => s.dismissAnnualReport);
  const setActivePanel = useGameStore((s) => s.setActivePanel);
  const setInspectedItem = useGameStore((s) => s.setInspectedItem);

  return (
    <>
      {/* 1. MODAL UCAPAN SELAMAT NAIK LEVEL & FITUR BARU TERBUKA */}
      {pendingLevelUp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-gradient-to-b from-amber-950/95 via-stone-950/98 to-stone-950 border-2 border-amber-400/60 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="relative px-5 pt-6 pb-4 text-center bg-gradient-to-b from-amber-500/25 to-transparent border-b border-amber-400/25">
              <button
                type="button"
                onClick={dismissLevelUp}
                className="absolute top-3 right-3 p-1.5 rounded-xl hover:bg-white/10 text-stone-300"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-400/20 border-2 border-amber-300 flex items-center justify-center text-4xl shadow-lg mb-2.5">
                {pendingLevelUp.rankBadge}
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-400 text-stone-950 text-[10px] font-black uppercase tracking-wider">
                <Sparkles className="w-3 h-3" /> Selamat Naik Level!
              </div>
              <h2 className="text-2xl font-black text-amber-200 mt-1.5">
                Level {pendingLevelUp.newLevel} Tercapai!
              </h2>
              <p className="text-xs font-bold text-emerald-300 mt-0.5">
                Gelar Baru: {pendingLevelUp.rankBadge} {pendingLevelUp.rankTitle}
              </p>
            </div>

            <div className="p-5 space-y-4 max-h-[55vh] overflow-y-auto">
              {/* Bonus Naik Level */}
              {(pendingLevelUp.bonusCoins > 0 || pendingLevelUp.bonusItems.length > 0) && (
                <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 space-y-1.5">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                    🎁 Hadiah Kenaikan Level
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {pendingLevelUp.bonusCoins > 0 && (
                      <span className="px-2.5 py-1 rounded-xl bg-amber-400/20 border border-amber-300/40 text-xs font-extrabold text-amber-200">
                        💰 +{formatRupiah(pendingLevelUp.bonusCoins)}
                      </span>
                    )}
                    {pendingLevelUp.bonusItems.map((bi, idx) => (
                      <button
                        type="button"
                        key={idx}
                        onClick={() => setInspectedItem(bi.itemId)}
                        className="px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-stone-100 transition-colors"
                      >
                        {ITEMS[bi.itemId]?.emoji} +{bi.qty} {ITEMS[bi.itemId]?.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Daftar Fitur & Bangunan Baru yang Terbuka */}
              <div className="space-y-2">
                <div className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  🔓 Baru Terbuka di Level {pendingLevelUp.newLevel}:
                </div>
                {pendingLevelUp.unlocks.length > 0 ? (
                  <div className="space-y-1.5">
                    {pendingLevelUp.unlocks.map((u, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-white/5 border border-white/10"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-xl shrink-0">{u.emoji}</span>
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-stone-100 truncate">
                              {u.name}
                            </div>
                            <div className="text-[10px] text-amber-300/90 font-semibold">
                              {u.category}
                            </div>
                          </div>
                        </div>
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-stone-300">
                    ✨ Kapasitas pesanan pasar, nilai kontrak MBG/Kopdes, dan reputasi kebun Nusantara terus meningkat!
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 border-t border-white/10 bg-stone-950/90">
              <button
                type="button"
                onClick={dismissLevelUp}
                className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs shadow-lg"
              >
                Mantap! Lanjut Kelola Kebun 🚀
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. MODAL LAPORAN KEUANGAN TAHUNAN (ANNUAL REPORT — MUNCUL SETIAP AKHIR TAHUN!) */}
      {pendingAnnualReport && !pendingLevelUp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-gradient-to-b from-slate-900 via-stone-950 to-stone-950 border-2 border-sky-400/55 shadow-2xl overflow-hidden">
            <div className="relative px-5 pt-5 pb-4 bg-gradient-to-r from-sky-950/80 via-indigo-950/70 to-emerald-950/70 border-b border-white/10">
              <button
                type="button"
                onClick={dismissAnnualReport}
                className="absolute top-3 right-3 p-1.5 rounded-xl hover:bg-white/10 text-stone-300"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-sky-300">
                    <TrendingUp className="w-3.5 h-3.5" /> Laporan Akhir Tahun
                  </div>
                  <h2 className="text-xl font-black text-stone-100 mt-0.5">
                    📑 Annual Report {pendingAnnualReport.year}
                  </h2>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-amber-400 text-stone-950 flex flex-col items-center justify-center shadow-lg">
                  <span className="text-[9px] font-extrabold leading-none">GRADE</span>
                  <span className="text-xl font-black leading-none mt-0.5">
                    {pendingAnnualReport.grade}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-5 space-y-3">
              <div
                className={`p-3.5 rounded-2xl border text-center ${
                  pendingAnnualReport.net >= 0
                    ? 'bg-emerald-500/15 border-emerald-400/40'
                    : 'bg-rose-500/15 border-rose-400/40'
                }`}
              >
                <div className="text-[10px] font-bold uppercase text-stone-300">
                  Laba / Rugi Bersih Tahun {pendingAnnualReport.year}
                </div>
                <div
                  className={`text-2xl font-black mt-0.5 ${
                    pendingAnnualReport.net >= 0 ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {pendingAnnualReport.net >= 0 ? '+' : '-'}
                  {formatRupiah(Math.abs(pendingAnnualReport.net))}
                </div>
                <div className="text-[11px] font-bold text-amber-300 mt-0.5">
                  Margin Keuntungan: {pendingAnnualReport.profitMargin}%
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[10px] text-stone-400">Total Pemasukan</div>
                  <div className="font-extrabold text-emerald-300 mt-0.5">
                    +{formatRupiah(pendingAnnualReport.income)}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[10px] text-stone-400">Total Pengeluaran</div>
                  <div className="font-extrabold text-rose-300 mt-0.5">
                    -{formatRupiah(pendingAnnualReport.expense)}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[10px] text-stone-400">Gaji Pegawai Setahun</div>
                  <div className="font-extrabold text-amber-300 mt-0.5">
                    {formatRupiah(pendingAnnualReport.salaryExpense)}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[10px] text-stone-400">Aset Sawit & SDM</div>
                  <div className="font-extrabold text-stone-100 mt-0.5">
                    {formatHectares(pendingAnnualReport.palmHectares)} • {pendingAnnualReport.staffCount} SDM
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-white/10 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  dismissAnnualReport();
                  setActivePanel('stats');
                }}
                className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-stone-100 font-bold text-xs"
              >
                📊 Buka Statistik Lengkap
              </button>
              <button
                type="button"
                onClick={dismissAnnualReport}
                className="flex-1 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-stone-950 font-black text-xs"
              >
                Sambut Tahun {pendingAnnualReport.year + 1}! 🎉
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
