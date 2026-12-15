import React, { useEffect, useState } from 'react';
import { Download, Maximize, RotateCw, Smartphone } from 'lucide-react';
import { getPwaState, PwaState, subscribePwa, triggerPwaInstall } from '../services/pwa';

function isMobilePortrait(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const isPortrait = h > w;
  const isCoarsePointer =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  // Trigger on any touch device held in portrait, OR any phone-width portrait viewport (< 820px wide)
  return isPortrait && (isCoarsePointer || w < 820);
}

export const LandscapeGuard: React.FC = () => {
  const [blocked, setBlocked] = useState<boolean>(() => isMobilePortrait());
  const [lockFeedback, setLockFeedback] = useState<string | null>(null);
  const [pwa, setPwa] = useState<PwaState>(() => getPwaState());

  useEffect(() => {
    return subscribePwa(setPwa);
  }, []);

  useEffect(() => {
    const check = () => {
      const portrait = isMobilePortrait();
      setBlocked(portrait);
      if (!portrait) setLockFeedback(null);
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    const mq = window.matchMedia?.('(orientation: portrait)');
    mq?.addEventListener?.('change', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
      mq?.removeEventListener?.('change', check);
    };
  }, []);

  const handleRequestLandscapeFullscreen = async () => {
    setLockFeedback(null);
    try {
      const rootEl = document.documentElement;
      if (rootEl.requestFullscreen && !document.fullscreenElement) {
        await rootEl.requestFullscreen();
      }
      const orient = screen.orientation as ScreenOrientation & {
        lock?: (orientation: string) => Promise<void>;
      };
      if (orient && typeof orient.lock === 'function') {
        await orient.lock('landscape');
        return;
      }
      setLockFeedback('Silakan miringkan HP secara fisik & pastikan kunci rotasi layar tidak aktif.');
    } catch {
      setLockFeedback('Silakan miringkan HP ke posisi horizontal (landscape) & buka kunci rotasi layar.');
    }
  };

  if (!blocked) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-[#132016] via-[#18261a] to-[#0e1710] text-stone-100 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Putar HP ke Mode Landscape"
    >
      <div className="max-w-xs w-full space-y-5 flex flex-col items-center">
        {/* Animated Rotating Smartphone Visual */}
        <div className="relative w-28 h-28 rounded-3xl bg-emerald-500/10 border border-emerald-400/30 flex items-center justify-center shadow-2xl">
          <div className="phone-rotate-anim text-emerald-300">
            <Smartphone className="w-14 h-14 stroke-[1.75]" />
          </div>
          <div className="absolute -bottom-2 -right-2 w-9 h-9 rounded-full bg-amber-400 text-stone-950 flex items-center justify-center shadow-lg">
            <RotateCw className="w-5 h-5 stroke-[2.5]" />
          </div>
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-300 text-[11px] font-extrabold uppercase tracking-wider">
            🌴 Ngebon • Mode HP Landscape
          </div>
          <h1 className="text-xl font-extrabold text-white leading-tight">
            Putar HP ke Mode Landscape (Miring)
          </h1>
          <p className="text-xs text-stone-300 leading-relaxed">
            Game ini dirancang khusus untuk dimainkan secara <strong className="text-emerald-300">horizontal (landscape)</strong> agar lahan perkebunan 3D, jalan desa, dan tombol kontrol tampil lega & nyaman.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleRequestLandscapeFullscreen()}
          className="w-full py-3 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-stone-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-xl shadow-emerald-600/25 transition"
        >
          <Maximize className="w-4 h-4" />
          Layar Penuh & Kunci Landscape
        </button>

        {!pwa.isInstalled && (
          <button
            type="button"
            onClick={async () => {
              const res = await triggerPwaInstall();
              if (res === 'ios_guide') {
                setLockFeedback(
                  'Di Safari iPhone: tap ikon Bagikan (↑) di bawah layar → pilih "Tambah ke Layar Utama" (Add to Home Screen).'
                );
              } else if (res === 'manual_guide') {
                setLockFeedback(
                  'Tap menu titik tiga (⋮) di pojok browser → pilih "Tambahkan ke layar utama" / "Install App".'
                );
              }
            }}
            className="w-full py-2.5 px-4 rounded-2xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/45 text-amber-200 font-extrabold text-xs flex items-center justify-center gap-2 transition"
          >
            <Download className="w-4 h-4" />
            {pwa.canPromptInstall
              ? 'Pasang Aplikasi Ngebon di HP'
              : 'Buat Shortcut di Layar Utama HP'}
          </button>
        )}

        {lockFeedback && (
          <p className="text-[11px] text-amber-200 bg-amber-950/60 border border-amber-400/30 rounded-xl px-3 py-2 leading-relaxed">
            💡 {lockFeedback}
          </p>
        )}

        <div className="text-[11px] text-stone-400 space-y-1 pt-1">
          <div>👆 1 Jari: Geser Kamera / Klik Objek</div>
          <div>🤏 2 Jari: Cubit Zoom & Putar Kamera 3D</div>
        </div>
      </div>
    </div>
  );
};
