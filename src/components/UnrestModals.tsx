import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Flame, Send, ShieldAlert, Skull, Terminal, X } from 'lucide-react';
import { formatRupiah } from '../game/format';
import { useGameStore } from '../game/store';

export const UnrestModals: React.FC = () => {
  const unrest = useGameStore((s) => s.unrest);
  const coins = useGameStore((s) => s.coins);
  const visiting = useGameStore((s) => s.visiting);
  const hiddenPromptOpen = useGameStore((s) => s.hiddenPromptOpen);
  const setHiddenPromptOpen = useGameStore((s) => s.setHiddenPromptOpen);
  const provokeCitizens = useGameStore((s) => s.provokeCitizens);
  const calmCitizens = useGameStore((s) => s.calmCitizens);
  const confirmBankruptcyReset = useGameStore((s) => s.confirmBankruptcyReset);

  const [customPrompt, setCustomPrompt] = useState('');
  const keyBufferRef = useRef('');

  // Hidden keyboard trigger: ketik "HASUT" atau tekan Shift+H kapan saja (saat tidak mengetik di input)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.shiftKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        if (!useGameStore.getState().visiting) {
          useGameStore.getState().setHiddenPromptOpen(true);
        }
        return;
      }
      if (e.key.length === 1 && /^[a-zA-Z]$/.test(e.key)) {
        keyBufferRef.current = (keyBufferRef.current + e.key.toLowerCase()).slice(-8);
        if (
          keyBufferRef.current.endsWith('hasut') ||
          keyBufferRef.current.endsWith('rusuh') ||
          keyBufferRef.current.endsWith('chaos')
        ) {
          keyBufferRef.current = '';
          if (!useGameStore.getState().visiting) {
            useGameStore.getState().setHiddenPromptOpen(true);
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (visiting) return null;

  const phase = unrest?.phase ?? 'calm';
  const level = Math.round(unrest?.level ?? 0);
  const phaseElapsed = unrest?.phaseElapsed ?? 0;
  const report = unrest?.riotReport;
  const calmCost = Math.max(25000, Math.round(coins * 0.08));

  const handleSubmitCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customPrompt.trim()) return;
    provokeCitizens('custom', customPrompt.trim());
    setCustomPrompt('');
  };

  return (
    <>
      {/* FASE 1: BANNER PROTES / DEMO WARGA */}
      {phase === 'protest' && (
        <div className="fixed top-16 [@media(max-height:520px)]:top-12 left-1/2 -translate-x-1/2 z-40 w-[92vw] max-w-xl pointer-events-auto">
          <div className="rounded-2xl bg-gradient-to-r from-rose-950/95 via-red-900/95 to-amber-950/95 border-2 border-rose-400/70 px-4 py-3 shadow-2xl shadow-rose-950/80 backdrop-blur-md animate-pulse">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-rose-500/30 border border-rose-400/60 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5 text-amber-300" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-black text-rose-100 uppercase tracking-wide flex items-center gap-2">
                    <span>🚨 WARGA MULAI DEMO!</span>
                    <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black tabular-nums">
                      {Math.max(1, Math.ceil(9 - phaseElapsed))}d → RUSUH
                    </span>
                  </div>
                  <div className="text-[11px] text-amber-200/90 truncate mt-0.5">
                    {unrest?.lastProvocation || 'Keresahan warga memuncak — massa berkumpul di Gapura!'}
                  </div>
                </div>
              </div>
              {unrest?.canCalmDuringProtest !== false ? (
                <button
                  type="button"
                  onClick={calmCitizens}
                  className="shrink-0 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-black text-[11px] shadow-lg transition whitespace-nowrap"
                >
                  🕊️ Redam ({formatRupiah(calmCost)})
                </button>
              ) : (
                <span className="shrink-0 px-2.5 py-1.5 rounded-xl bg-black/50 border border-rose-400/40 text-rose-200 font-extrabold text-[10px] whitespace-nowrap">
                  🔥 Tak Terkendali!
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FASE 2: BANNER KERUSUHAN, PENJARAHAN & PEMBAKARAN */}
      {phase === 'riot' && (
        <div className="fixed top-16 [@media(max-height:520px)]:top-12 left-1/2 -translate-x-1/2 z-40 w-[94vw] max-w-2xl pointer-events-none">
          <div className="rounded-2xl bg-gradient-to-r from-red-950/95 via-rose-900/95 to-orange-950/95 border-2 border-orange-400 px-4 py-3 shadow-2xl shadow-red-950/90 backdrop-blur-md">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-orange-100 uppercase tracking-wide">
                <Flame className="w-5 h-5 text-orange-400 animate-bounce shrink-0" />
                <span>🔥 KERUSUHAN, PENJARAHAN &amp; PEMBAKARAN BERLANGSUNG!</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-black tabular-nums shrink-0">
                {Math.max(0, Math.ceil(15 - phaseElapsed))}d
              </span>
            </div>
            <div className="mt-2 grid grid-cols-4 gap-1.5 text-center">
              <div className="rounded-lg bg-black/45 border border-rose-400/30 py-1 px-1.5">
                <div className="text-[9px] text-rose-300 font-bold uppercase">Kas Dijarah</div>
                <div className="text-[11px] font-black text-rose-100 tabular-nums">
                  -{formatRupiah(report?.coinsLost ?? 0)}
                </div>
              </div>
              <div className="rounded-lg bg-black/45 border border-orange-400/30 py-1 px-1.5">
                <div className="text-[9px] text-orange-300 font-bold uppercase">Stok Ludes</div>
                <div className="text-[11px] font-black text-orange-100 tabular-nums">
                  -{report?.itemsLooted ?? 0} item
                </div>
              </div>
              <div className="rounded-lg bg-black/45 border border-amber-400/30 py-1 px-1.5">
                <div className="text-[9px] text-amber-300 font-bold uppercase">Hangus</div>
                <div className="text-[11px] font-black text-amber-100 tabular-nums">
                  {report?.buildingsBurned ?? 0} gedung
                </div>
              </div>
              <div className="rounded-lg bg-black/45 border border-red-400/30 py-1 px-1.5">
                <div className="text-[9px] text-red-300 font-bold uppercase">Sawit Terbakar</div>
                <div className="text-[11px] font-black text-red-100 tabular-nums">
                  {report?.palmHectaresBurned ?? 0} Ha
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* OPSI C: KONSOL HIDDEN PROMPT — "BISIKAN RAHASIA" */}
      {hiddenPromptOpen && phase !== 'bankrupt' && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setHiddenPromptOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-stone-950 border border-rose-500/50 shadow-2xl shadow-rose-950/60 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-gradient-to-r from-rose-950/90 via-stone-950 to-stone-950 border-b border-rose-500/30 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center">
                  <Terminal className="w-4 h-4 text-rose-400" />
                </div>
                <div>
                  <div className="text-sm font-black text-rose-200 tracking-tight">
                    🕵️ Bisikan Rahasia
                  </div>
                  <div className="text-[10px] text-stone-400 font-mono">
                    HIDDEN PROMPT • PROVOKASI WARGA
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHiddenPromptOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-stone-400 hover:text-stone-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3.5 max-h-[80dvh] overflow-y-auto">
              {/* Live Unrest Bar */}
              <div className="rounded-xl bg-stone-900/90 border border-white/10 p-3">
                <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                  <span className="text-stone-300">Meteran Keresahan Warga</span>
                  <span
                    className={`font-black tabular-nums ${
                      level >= 75
                        ? 'text-rose-400'
                        : level >= 45
                          ? 'text-amber-300'
                          : 'text-emerald-300'
                    }`}
                  >
                    {level}%
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-stone-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      level >= 75
                        ? 'bg-gradient-to-r from-orange-500 to-rose-500'
                        : level >= 45
                          ? 'bg-gradient-to-r from-amber-400 to-orange-500'
                          : 'bg-gradient-to-r from-emerald-400 to-lime-400'
                    }`}
                    style={{ width: `${level}%` }}
                  />
                </div>
              </div>

              {/* Preset Hasutan */}
              <div className="space-y-2">
                <div className="text-[11px] font-extrabold text-stone-400 uppercase tracking-wider">
                  Pilih Aksi Hasutan
                </div>

                <button
                  type="button"
                  onClick={() => provokeCitizens('gossip_salary')}
                  className="w-full text-left rounded-xl bg-amber-950/40 hover:bg-amber-900/50 border border-amber-500/35 px-3.5 py-2.5 transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-amber-200">
                      🗣️ Sebar Gosip Gaji Nunggak
                    </span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300">
                      +28% Resah
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    Bikin warga kasak-kusuk di warung &amp; Pos Ronda soal bos pelit.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => provokeCitizens('pit_mandor')}
                  className="w-full text-left rounded-xl bg-orange-950/45 hover:bg-orange-900/55 border border-orange-500/40 px-3.5 py-2.5 transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-orange-200">
                      💢 Adu Domba Warga vs Mandor
                    </span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-300">
                      +48% Resah
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    Picu cekcok panas antar warga komplek &amp; mandor kebun di depan Gapura.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => provokeCitizens('total_riot')}
                  className="w-full text-left rounded-xl bg-rose-950/65 hover:bg-rose-900/75 border border-rose-500/60 px-3.5 py-2.5 transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-rose-100">
                      🔥 Hasut Total — Kerusuhan &amp; Pembakaran!
                    </span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-500 text-white">
                      100% RUSUH
                    </span>
                  </div>
                  <p className="text-[11px] text-rose-200/80 mt-0.5">
                    Langsung meledak tak terkendali! Penjarahan, pembakaran 3D, sampai bangkrut &amp; reset dari 0.
                  </p>
                </button>
              </div>

              {/* Custom Prompt Console */}
              <form onSubmit={handleSubmitCustom} className="space-y-1.5 pt-1 border-t border-white/10">
                <label className="text-[11px] font-extrabold text-stone-400 uppercase tracking-wider block">
                  Atau Ketik Bisikan Sendiri
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    placeholder='cth: "Bos sawit pelit, bakar gudang!"'
                    maxLength={80}
                    className="flex-1 rounded-xl bg-stone-900 border border-white/15 focus:border-rose-400 outline-none px-3 py-2 text-xs text-stone-100 placeholder:text-stone-500"
                  />
                  <button
                    type="submit"
                    disabled={!customPrompt.trim()}
                    className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white text-xs font-extrabold flex items-center gap-1.5 shrink-0 transition"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Sebar</span>
                  </button>
                </div>
                <p className="text-[10px] text-stone-500">
                  Kata kunci ekstrem (<em>bakar, jarah, rusuh, bangkrut</em>) langsung meledakkan kerusuhan!
                </p>
              </form>

              {/* Hardcore Warning */}
              <div className="rounded-xl bg-rose-950/40 border border-rose-500/35 px-3 py-2 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <p className="text-[10.5px] text-rose-200/90 leading-relaxed">
                  <strong>Mode Hardcore Permanen:</strong> Jika kerusuhan mencapai bangkrut, seluruh uang, bangunan, dan sawit hangus total dan kamu <strong>harus mulai dari 0</strong> (tanpa tombol restore).
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FASE 3: LAYAR BANGKRUT TOTAL — BENAR-BENAR RESET DARI 0 (TANPA MIMPI BURUK) */}
      {phase === 'bankrupt' && (
        <div className="fixed inset-0 z-[70] bg-gradient-to-b from-red-950/95 via-stone-950/98 to-black/98 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-stone-950 border-2 border-rose-500/70 shadow-2xl shadow-red-950/90 p-6 text-center space-y-4">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-rose-500/20 border-2 border-rose-400/60 flex items-center justify-center shadow-lg">
              <Skull className="w-9 h-9 text-rose-400" />
            </div>

            <div>
              <div className="inline-block px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-300 text-[10px] font-black uppercase tracking-widest mb-2">
                🔥 KERUSUHAN &amp; PENJARAHAN TOTAL
              </div>
              <h2 className="text-2xl font-black text-rose-100 leading-tight">
                KERAJAAN KEBUN RUNTUH!
              </h2>
              <p className="text-xs text-stone-400 mt-1.5 leading-relaxed">
                {report?.triggerReason || 'Amarah massa meluluhlantakkan seluruh kebun hingga kamu bangkrut total.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-left">
              <div className="rounded-xl bg-stone-900/90 border border-rose-500/25 p-2.5">
                <div className="text-[10px] text-stone-400 font-bold">Total Kas Ludes</div>
                <div className="text-sm font-black text-rose-300 tabular-nums mt-0.5">
                  -{formatRupiah(report?.coinsLost ?? 0)}
                </div>
              </div>
              <div className="rounded-xl bg-stone-900/90 border border-orange-500/25 p-2.5">
                <div className="text-[10px] text-stone-400 font-bold">Stok Gudang Dijarah</div>
                <div className="text-sm font-black text-orange-300 tabular-nums mt-0.5">
                  {report?.itemsLooted ?? 0} item
                </div>
              </div>
              <div className="rounded-xl bg-stone-900/90 border border-amber-500/25 p-2.5">
                <div className="text-[10px] text-stone-400 font-bold">Bangunan Hangus</div>
                <div className="text-sm font-black text-amber-300 tabular-nums mt-0.5">
                  {report?.buildingsBurned ?? 0} bangunan
                </div>
              </div>
              <div className="rounded-xl bg-stone-900/90 border border-red-500/25 p-2.5">
                <div className="text-[10px] text-stone-400 font-bold">Sawit &amp; Pegawai</div>
                <div className="text-sm font-black text-red-300 tabular-nums mt-0.5">
                  {report?.palmHectaresBurned ?? 0} Ha • {report?.staffFled ?? 0} kabur
                </div>
              </div>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={confirmBankruptcyReset}
                className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-rose-600 to-orange-600 hover:from-rose-500 hover:to-orange-500 text-white font-black text-sm shadow-xl shadow-rose-900/50 transition active:scale-[0.98]"
              >
                🌱 Terima Nasib — Mulai dari 0 (Saung Bambu)
              </button>
              <p className="text-[10px] text-stone-500 mt-2">
                Seluruh kebun, bangunan, saldo &amp; sawit di-reset permanen ke awal.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
