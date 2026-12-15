import React, { useEffect, useState } from 'react';
import {
  Box,
  Coins,
  Download,
  Eye,
  EyeOff,
  FastForward,
  Grid2x2,
  Maximize,
  Minimize,
  Music,
  Pause,
  Play,
  Save,
  Settings,
  ShieldCheck,
  Sparkles,
  Tag,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AudioSettings, soundEngine } from '../game/audio';
import { getPwaState, PwaState, subscribePwa, triggerPwaInstall } from '../services/pwa';
import {
  CLIMATE_ANOMALIES,
  getIndonesianCalendar,
  getLevelRank,
  IRRIGATION_PUMP_COST,
  MARKET_EVENTS,
  WEATHERS,
  xpForLevel,
} from '../game/catalog';
import { formatRupiah } from '../game/format';
import { computeWorkerHappiness } from '../game/npcDialogue';
import { useGameStore } from '../game/store';
import { AuthUser, ClimateAnomaly, SimSpeed, WeatherType } from '../game/types';

interface TopHudProps {
  user: AuthUser | null;
  isGuest?: boolean;
  serverOnline: boolean;
  saving: boolean;
  lastSavedAt?: number | null;
  onManualSave: () => void;
  onOpenSuperadmin?: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  user,
  isGuest = false,
  serverOnline,
  saving,
  lastSavedAt = null,
  onManualSave,
  onOpenSuperadmin,
}) => {
  const farmName = useGameStore((s) => s.farmName);
  const coins = useGameStore((s) => s.coins);
  const level = useGameStore((s) => s.level);
  const xp = useGameStore((s) => s.xp);
  const day = useGameStore((s) => s.day);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const weather = useGameStore((s) => s.weather);
  const labelMode = useGameStore((s) => s.labelMode);
  const cycleLabelMode = useGameStore((s) => s.cycleLabelMode);
  const climateAnomaly = useGameStore((s) => s.climateAnomaly);
  const marketEvent = useGameStore((s) => s.marketEvent);
  const hasIrrigationPump = useGameStore((s) => s.hasIrrigationPump);
  const biogasBoostSeconds = useGameStore((s) => s.biogasBoostSeconds);
  const setWeather = useGameStore((s) => s.setWeather);
  const setClimateAnomaly = useGameStore((s) => s.setClimateAnomaly);
  const buyIrrigationPump = useGameStore((s) => s.buyIrrigationPump);
  const speed = useGameStore((s) => s.speed);
  const viewMode = useGameStore((s) => s.viewMode);
  const plots = useGameStore((s) => s.plots);
  const animals = useGameStore((s) => s.animals);
  const ponds = useGameStore((s) => s.ponds);
  const outerParcels = useGameStore((s) => s.outerParcels);
  const processingJobs = useGameStore((s) => s.processingJobs);
  const palmEstate = useGameStore((s) => s.palmEstate);
  const setSpeed = useGameStore((s) => s.setSpeed);
  const setViewMode = useGameStore((s) => s.setViewMode);
  const setActivePanel = useGameStore((s) => s.setActivePanel);
  const harvestAllReady = useGameStore((s) => s.harvestAllReady);
  const layoutEditMode = useGameStore((s) => s.layoutEditMode);
  const unrest = useGameStore((s) => s.unrest);
  const calmCitizens = useGameStore((s) => s.calmCitizens);
  const setHiddenPromptOpen = useGameStore((s) => s.setHiddenPromptOpen);
  const visiting = useGameStore((s) => s.visiting);
  const staff = useGameStore((s) => s.staff);
  const placedBuildings = useGameStore((s) => s.placedBuildings);
  const farmhouse = useGameStore((s) => s.farmhouse);
  const iotUnlocked = useGameStore((s) => s.iotUnlocked);

  const [weatherOpen, setWeatherOpen] = useState(false);
  const [unrestOpen, setUnrestOpen] = useState(false);
  const [secretTapCount, setSecretTapCount] = useState(0);
  const [lastTapAt, setLastTapAt] = useState(0);
  const [audioMenuOpen, setAudioMenuOpen] = useState(false);
  const [audioCfg, setAudioCfg] = useState<AudioSettings>(() => soundEngine.getSettings());
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pwa, setPwa] = useState<PwaState>(() => getPwaState());
  const [pwaGuide, setPwaGuide] = useState<string | null>(null);

  useEffect(() => {
    const unsubPwa = subscribePwa(setPwa);
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      unsubPwa();
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
        const orient = screen.orientation as ScreenOrientation & {
          lock?: (orientation: string) => Promise<void>;
        };
        await orient?.lock?.('landscape').catch(() => {});
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // Ignore on browsers without Fullscreen API (e.g., iOS Safari)
    }
  };

  useEffect(() => {
    return soundEngine.subscribe(setAudioCfg);
  }, []);

  const weatherDef = WEATHERS[weather];
  const cal = getIndonesianCalendar(day);
  const anomalyDef = CLIMATE_ANOMALIES[climateAnomaly];
  const marketDef = MARKET_EVENTS[marketEvent];

  const readyCount =
    plots.filter((p) => p.unlocked && p.cropId && p.progress >= 100).length +
    animals.filter((a) => a.produceProgress >= 100).length +
    ponds.filter((p) => p.unlocked && p.fishSpecies && p.progress >= 100).length +
    ponds.filter((p) => p.unlocked && p.hasLongyam && (p.longyamChickenProgress ?? 0) >= 100).length +
    processingJobs.filter((j) => j.progress >= 100).length +
    (palmEstate.unlocked && palmEstate.harvestProgress >= 100 ? 1 : 0) +
    Object.values(outerParcels).filter(
      (op) => op.unlocked && op.usage !== 'empty' && op.progress >= 100
    ).length;

  const hh = Math.floor(timeOfDay).toString().padStart(2, '0');
  const mm = Math.floor((timeOfDay % 1) * 60)
    .toString()
    .padStart(2, '0');
  const xpNeed = xpForLevel(level);
  const xpPct = Math.min(100, (xp / xpNeed) * 100);
  const rank = getLevelRank(level);

  const speeds: { val: SimSpeed; label: string; icon?: React.ReactNode }[] = [
    { val: 0, label: 'Pause', icon: <Pause className="w-3.5 h-3.5" /> },
    { val: 1, label: '1x', icon: <Play className="w-3.5 h-3.5" /> },
    { val: 2, label: '2x' },
    { val: 3, label: '3x', icon: <FastForward className="w-3.5 h-3.5" /> },
  ];

  const unrestLevel = Math.round(unrest?.level ?? 0);
  const unrestPhase = unrest?.phase ?? 'calm';
  const calmCost = Math.max(25000, Math.round(coins * 0.08));
  const workerHappiness = computeWorkerHappiness({
    staff,
    placedBuildings,
    farmhouse,
    iotUnlocked,
    unrest,
  });

  const handleSecretUnrestTap = () => {
    const now = Date.now();
    if (now - lastTapAt < 900) {
      const next = secretTapCount + 1;
      if (next >= 5) {
        setSecretTapCount(0);
        setUnrestOpen(false);
        setHiddenPromptOpen(true);
        return;
      }
      setSecretTapCount(next);
    } else {
      setSecretTapCount(1);
    }
    setLastTapAt(now);
  };

  return (
    <header
      className={`pointer-events-none fixed top-0 inset-x-0 z-30 p-2.5 sm:p-3 [@media(max-height:520px)]:p-1.5 flex flex-wrap [@media(max-height:520px)]:flex-nowrap items-center justify-between gap-2 [@media(max-height:520px)]:gap-1 ${
        layoutEditMode ? '[@media(max-height:520px)]:hidden' : ''
      }`}
    >
      {/* Left: Farm Identity + Coins + Quick Harvest */}
      <div className="pointer-events-auto flex items-center gap-2 [@media(max-height:520px)]:gap-1 flex-wrap [@media(max-height:520px)]:flex-nowrap shrink-0">
        <div className="flex items-center gap-2.5 [@media(max-height:520px)]:gap-1.5 bg-stone-950/85 backdrop-blur-md border border-white/10 rounded-xl px-3 py-1.5 [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-1 shadow-xl">
          <div className="w-8 h-8 [@media(max-height:520px)]:w-6 [@media(max-height:520px)]:h-6 rounded-lg bg-gradient-to-br from-emerald-500 to-lime-600 flex items-center justify-center text-base [@media(max-height:520px)]:text-xs font-extrabold text-stone-950 shadow-inner">
            {rank.badge}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs sm:text-sm [@media(max-height:520px)]:text-[11px] font-extrabold text-stone-100 leading-none [@media(max-height:520px)]:hidden lg:inline">
                {farmName}
              </span>
              <span
                className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                title={`Gelar: ${rank.title}`}
              >
                Lv.{level}
                <span className="[@media(max-height:520px)]:hidden"> • {rank.title}</span>
              </span>
            </div>
            <div className="mt-1 [@media(max-height:520px)]:mt-0.5 flex items-center gap-1.5">
              <div className="w-20 [@media(max-height:520px)]:w-12 h-1.5 rounded-full bg-stone-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-400 to-lime-400 transition-all"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
              <span className="text-[9px] text-stone-400 [@media(max-height:520px)]:hidden">
                {xp}/{xpNeed} XP
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-stone-950/85 backdrop-blur-md border border-amber-400/25 rounded-xl px-3 py-2 [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-1.5 shadow-xl">
          <Coins className="w-4 h-4 [@media(max-height:520px)]:w-3.5 [@media(max-height:520px)]:h-3.5 text-amber-400" />
          <span className="text-xs sm:text-sm [@media(max-height:520px)]:text-[11px] font-extrabold text-amber-300 tabular-nums">
            {formatRupiah(coins)}
          </span>
        </div>

        {biogasBoostSeconds > 0 && (
          <div
            className="flex items-center gap-1 bg-cyan-950/90 border border-cyan-400/40 text-cyan-200 rounded-xl px-2.5 py-1.5 [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-1 text-[11px] [@media(max-height:520px)]:text-[10px] font-bold shadow-lg"
            title="Energi Bio-Gas Aktif: Olahan 2x & Kebal Mafia Pupuk!"
          >
            ⛽ {Math.ceil(biogasBoostSeconds)}d
          </div>
        )}

        {/* Meteran Keresahan Warga (Organik + Hidden 5x Tap Trigger) */}
        {!visiting && (
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setUnrestOpen((v) => !v);
                setWeatherOpen(false);
              }}
              title="Meteran Keresahan Warga — jika mencapai 100%, kerusuhan & penjarahan pecah otomatis!"
              className={`flex items-center gap-1.5 backdrop-blur-md border rounded-xl px-2.5 py-2 [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-1.5 text-xs [@media(max-height:520px)]:text-[10px] font-extrabold shadow-xl transition-all ${
                unrestPhase !== 'calm' || unrestLevel >= 75
                  ? 'bg-rose-950/90 border-rose-400/70 text-rose-200 animate-pulse'
                  : unrestLevel >= 45
                    ? 'bg-amber-950/90 border-amber-400/50 text-amber-200'
                    : 'bg-stone-950/85 border-white/15 text-stone-200 hover:bg-stone-900'
              }`}
            >
              <span>
                {unrestPhase !== 'calm' || unrestLevel >= 75
                  ? '🔥'
                  : unrestLevel >= 45
                    ? '😠'
                    : '😌'}
              </span>
              <span className="tabular-nums">{unrestLevel}%</span>
            </button>

            {unrestOpen && (
              <div className="absolute left-0 mt-2 w-72 rounded-2xl bg-stone-950/95 border border-white/15 p-3 shadow-2xl space-y-2.5 z-50">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={handleSecretUnrestTap}
                    className="text-xs font-extrabold text-stone-100 flex items-center gap-1.5 select-none"
                    title="Status Keresahan Warga"
                  >
                    <span>{unrestLevel >= 75 ? '🔥' : unrestLevel >= 45 ? '😠' : '😌'}</span>
                    <span>Keresahan Warga</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setUnrestOpen(false)}
                    className="text-[10px] text-stone-400 hover:text-stone-200 font-bold"
                  >
                    Tutup
                  </button>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold">
                    <span className="text-stone-400">
                      {unrestPhase === 'riot'
                        ? '🔥 Kerusuhan & Penjarahan!'
                        : unrestPhase === 'protest'
                          ? '🚨 Demo Warga Berlangsung!'
                          : unrestLevel >= 75
                            ? '⚠️ Kritis — Hampir Meledak!'
                            : unrestLevel >= 45
                              ? '😠 Warga Mulai Gelisah'
                              : '✅ Desa Kondusif'}
                    </span>
                    <span className="text-stone-100 tabular-nums">{unrestLevel}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-stone-800 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        unrestLevel >= 75
                          ? 'bg-gradient-to-r from-orange-500 to-rose-500'
                          : unrestLevel >= 45
                            ? 'bg-gradient-to-r from-amber-400 to-orange-500'
                            : 'bg-gradient-to-r from-emerald-400 to-lime-400'
                      }`}
                      style={{ width: `${unrestLevel}%` }}
                    />
                  </div>
                </div>

                <p className="text-[10.5px] text-stone-400 leading-relaxed">
                  Keresahan naik otomatis saat krisis <strong>Mafia Pupuk</strong>, <strong>El Niño</strong>, kas menipis, atau kurang fasilitas sosial (Mushola, Gazebo, Dapur MBG, Kopdes). Jika mencapai <strong>100%</strong>, kerusuhan &amp; penjarahan pecah otomatis!
                </p>

                {unrestPhase === 'calm' || (unrestPhase === 'protest' && unrest?.canCalmDuringProtest !== false) ? (
                  <button
                    type="button"
                    onClick={() => {
                      calmCitizens();
                      setUnrestOpen(false);
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-stone-950 font-extrabold text-[11px] transition shadow"
                  >
                    🕊️ Bagi Sembako &amp; Tenangkan (-35%) • {formatRupiah(calmCost)}
                  </button>
                ) : (
                  <div className="text-[11px] font-bold text-rose-300 bg-rose-950/60 border border-rose-500/40 rounded-xl px-2.5 py-2 text-center">
                    🔥 Massa tidak bisa diredam lagi!
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Indeks Kebahagiaan Pekerja (klik untuk buka Panel Pegawai & Syukuran) */}
        {!visiting && (
          <button
            type="button"
            onClick={() => {
              setUnrestOpen(false);
              setWeatherOpen(false);
              setActivePanel('staff');
            }}
            title={`Indeks Kebahagiaan Pekerja: ${workerHappiness.score}% (${workerHappiness.label}) — Klik untuk detail & Syukuran Tim`}
            className={`flex items-center gap-1 backdrop-blur-md border rounded-xl px-2.5 py-2 [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-1.5 text-xs [@media(max-height:520px)]:text-[10px] font-extrabold shadow-xl transition-all ${
              workerHappiness.tone === 'great'
                ? 'bg-emerald-950/85 border-emerald-400/45 text-emerald-200 hover:bg-emerald-900/85'
                : workerHappiness.tone === 'good'
                  ? 'bg-stone-950/85 border-sky-400/35 text-sky-200 hover:bg-stone-900'
                  : workerHappiness.tone === 'warn'
                    ? 'bg-amber-950/85 border-amber-400/50 text-amber-200 hover:bg-amber-900/85'
                    : 'bg-rose-950/90 border-rose-400/60 text-rose-200 animate-pulse'
            }`}
          >
            <span>{workerHappiness.emoji}</span>
            <span className="tabular-nums">{workerHappiness.score}%</span>
          </button>
        )}

        {readyCount > 0 && (
          <button
            type="button"
            onClick={harvestAllReady}
            className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-stone-950 font-extrabold text-xs [@media(max-height:520px)]:text-[10px] px-3 py-2 [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-1.5 rounded-xl shadow-lg shadow-emerald-600/30 transition-all animate-pulse whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Panen ({readyCount})</span>
          </button>
        )}
      </div>

      {/* Center: Indonesian 6-Month Climate Calendar + Weather + Cities Skylines Speed */}
      <div className="pointer-events-auto relative flex items-center gap-2 [@media(max-height:520px)]:gap-1 bg-stone-950/85 backdrop-blur-md border border-white/10 rounded-xl px-2.5 py-1.5 [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-1 shadow-xl shrink-0">
        <button
          type="button"
          onClick={() => setWeatherOpen((v) => !v)}
          className="flex items-center gap-1.5 pr-2 [@media(max-height:520px)]:pr-1.5 border-r border-white/10 hover:brightness-125 text-left"
          title={`${cal.monthName} (${cal.seasonLabel}) • ${weatherDef.name}`}
        >
          <span className="text-base [@media(max-height:520px)]:text-sm leading-none">{weatherDef.emoji}</span>
          <div className="leading-tight">
            <div className="text-[11px] [@media(max-height:520px)]:text-[10px] font-bold text-stone-100 flex items-center gap-1">
              <span>{cal.formattedDate}</span>
              <span
                className={`text-[9px] px-1 py-0.2 rounded font-extrabold [@media(max-height:520px)]:hidden ${
                  cal.season === 'kemarau'
                    ? 'bg-orange-500/25 text-orange-300'
                    : 'bg-sky-500/25 text-sky-300'
                }`}
              >
                {cal.season === 'kemarau' ? 'Kemarau' : 'Hujan'}
              </span>
              {climateAnomaly !== 'normal' && (
                <span
                  className={`text-[9px] px-1 py-0.2 rounded font-extrabold ${
                    climateAnomaly === 'el_nino'
                      ? 'bg-rose-500/30 text-rose-200'
                      : 'bg-cyan-500/30 text-cyan-200'
                  }`}
                >
                  {climateAnomaly === 'el_nino' ? '🔥' : '🌊'}
                  <span className="[@media(max-height:520px)]:hidden">
                    {climateAnomaly === 'el_nino' ? ' El Niño' : ' La Niña'}
                  </span>
                </span>
              )}
            </div>
            <div className="text-[10px] text-stone-400 tabular-nums [@media(max-height:520px)]:hidden">
              {hh}:{mm} • {cal.daysToNextSeason}h ke {cal.nextSeasonLabel}
            </div>
          </div>
        </button>

        {weatherOpen && (
          <div className="absolute left-0 top-full mt-2 w-72 sm:w-80 max-h-[75dvh] overflow-y-auto p-3.5 rounded-2xl bg-stone-950/95 border border-white/15 shadow-2xl backdrop-blur-xl z-50 space-y-3">
            <div>
              <div className="text-xs font-extrabold text-stone-100">
                📅 {cal.formattedDate} ({hh}:{mm}) • {cal.seasonLabel}
              </div>
              <p className="text-[11px] text-amber-200 font-semibold mt-0.5">
                Persiapan: {cal.daysToNextSeason} hari lagi menuju {cal.nextSeasonLabel}
              </p>
              <div
                className={`mt-1.5 p-2 rounded-lg text-[10px] border ${
                  climateAnomaly === 'el_nino'
                    ? 'bg-rose-950/60 border-rose-500/40 text-rose-200'
                    : climateAnomaly === 'la_nina'
                      ? 'bg-cyan-950/60 border-cyan-500/40 text-cyan-200'
                      : cal.season === 'kemarau'
                        ? 'bg-orange-950/50 border-orange-500/30 text-orange-200'
                        : 'bg-sky-950/50 border-sky-500/30 text-sky-200'
                }`}
              >
                <div className="font-bold">
                  BMKG: {anomalyDef.emoji} {anomalyDef.name}
                </div>
                <div className="mt-0.5">{anomalyDef.desc}</div>
              </div>
              {!hasIrrigationPump && (
                <button
                  type="button"
                  onClick={() => buyIrrigationPump()}
                  className="mt-2 w-full py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-stone-950 font-extrabold text-[11px]"
                >
                  💧 Beli Pompa Irigasi & Embung ({formatRupiah(IRRIGATION_PUMP_COST)})
                </button>
              )}
            </div>

            <div className="pt-2 border-t border-white/10">
              <div className="text-[10px] font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                Fenomena Iklim (El Niño / La Niña)
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(['normal', 'el_nino', 'la_nina'] as ClimateAnomaly[]).map((an) => (
                  <button
                    key={an}
                    type="button"
                    onClick={() => setClimateAnomaly(an)}
                    className={`px-1.5 py-1.5 rounded-lg text-[10px] font-bold transition ${
                      climateAnomaly === an
                        ? 'bg-amber-400 text-stone-950'
                        : 'bg-white/5 hover:bg-white/15 text-stone-200'
                    }`}
                  >
                    {CLIMATE_ANOMALIES[an].emoji}{' '}
                    {an === 'normal' ? 'Normal' : an === 'el_nino' ? 'El Niño' : 'La Niña'}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-white/10">
              <div className="text-[10px] font-bold uppercase tracking-wider text-stone-400 mb-1">
                Berita Pasar Hari Ini
              </div>
              <button
                type="button"
                onClick={() => {
                  setWeatherOpen(false);
                  setActivePanel('market');
                }}
                className="w-full text-left p-2 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-amber-200 font-semibold"
              >
                {marketDef.emoji} {marketDef.title} →
              </button>
            </div>

            <div className="pt-2 border-t border-white/10">
              <div className="text-[10px] font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                Simulasi Cuaca
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(['sunny', 'cloudy', 'rainy', 'stormy'] as WeatherType[]).map(
                  (wt) => {
                    const wd = WEATHERS[wt];
                    const isCur = weather === wt;
                    return (
                      <button
                        key={wt}
                        type="button"
                        onClick={() => {
                          setWeather(wt);
                          setWeatherOpen(false);
                        }}
                        className={`px-2 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition ${
                          isCur
                            ? 'bg-amber-400 text-stone-950'
                            : 'bg-white/5 hover:bg-white/15 text-stone-200'
                        }`}
                      >
                        <span>{wd.emoji}</span>
                        <span className="truncate">{wd.name}</span>
                      </button>
                    );
                  }
                )}
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center gap-1">
          {speeds.map((sp) => {
            const active = speed === sp.val;
            return (
              <button
                key={sp.val}
                type="button"
                title={sp.val === 0 ? 'Jeda Simulasi' : `Kecepatan ${sp.label}`}
                onClick={() => setSpeed(sp.val)}
                className={`flex items-center gap-0.5 px-2 py-1 rounded-lg text-[11px] font-bold transition-all ${
                  active
                    ? sp.val === 0
                      ? 'bg-rose-500 text-white shadow'
                      : 'bg-amber-400 text-stone-950 shadow'
                    : 'text-stone-300 hover:bg-white/10'
                }`}
              >
                {sp.icon}
                {sp.val !== 0 && <span>{sp.label}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Slim 3-Button Cluster (2D/3D + Unified Settings Popover + Account) */}
      <div className="pointer-events-auto flex items-center gap-1.5 [@media(max-height:520px)]:gap-1 shrink-0">
        <button
          type="button"
          onClick={() => setViewMode(viewMode === '3d' ? '2d' : '3d')}
          title={viewMode === '3d' ? 'Ganti ke Peta 2D' : 'Kembali ke 3D'}
          className="flex items-center gap-1.5 bg-stone-950/85 hover:bg-stone-900 backdrop-blur-md border border-white/15 rounded-xl px-2.5 py-2 [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-1.5 text-xs [@media(max-height:520px)]:text-[10px] font-bold text-stone-100 shadow-xl transition-all"
        >
          {viewMode === '3d' ? (
            <>
              <Grid2x2 className="w-4 h-4 [@media(max-height:520px)]:w-3.5 [@media(max-height:520px)]:h-3.5 text-sky-400" />
              <span>2D</span>
            </>
          ) : (
            <>
              <Box className="w-4 h-4 [@media(max-height:520px)]:w-3.5 [@media(max-height:520px)]:h-3.5 text-emerald-400" />
              <span>3D</span>
            </>
          )}
        </button>

        {/* Unified Compact Options Popover (Label 3D + Audio BGM/SFX + Fullscreen + Simpan) */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              setAudioMenuOpen((v) => !v);
            }}
            title="Opsi: Label 3D, Suara (BGM/SFX), Layar Penuh & Simpan"
            className={`flex items-center gap-1 backdrop-blur-md border rounded-xl p-2 [@media(max-height:520px)]:p-1.5 text-xs font-bold shadow-xl transition-all ${
              audioMenuOpen
                ? 'bg-amber-400 border-amber-300 text-stone-950'
                : 'bg-stone-950/85 border-white/15 text-stone-100 hover:bg-stone-900'
            }`}
          >
            <Settings className="w-4 h-4 [@media(max-height:520px)]:w-3.5 [@media(max-height:520px)]:h-3.5" />
          </button>

          {audioMenuOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-stone-950/95 border border-white/15 p-3 shadow-2xl space-y-2.5 z-50 max-h-[78dvh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                  <Settings className="w-3.5 h-3.5" /> Pengaturan Cepat
                </span>
                <button
                  type="button"
                  onClick={() => setAudioMenuOpen(false)}
                  className="text-[10px] text-stone-400 hover:text-stone-200 font-bold"
                >
                  Tutup
                </button>
              </div>

              {/* Quick Actions Row: Label 3D + Fullscreen + Save */}
              <div className="grid grid-cols-3 gap-1.5">
                {viewMode === '3d' && (
                  <button
                    type="button"
                    onClick={cycleLabelMode}
                    className={`flex flex-col items-center gap-1 py-2 px-1 rounded-xl border text-[10px] font-bold transition ${
                      labelMode === 'hidden'
                        ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                        : labelMode === 'smart'
                          ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                          : 'bg-white/5 border-white/10 text-stone-200'
                    }`}
                  >
                    {labelMode === 'hidden' ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : labelMode === 'smart' ? (
                      <Eye className="w-3.5 h-3.5" />
                    ) : (
                      <Tag className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {labelMode === 'hidden'
                        ? 'Auto-Hide'
                        : labelMode === 'smart'
                          ? 'Ringkas'
                          : 'Semua'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void toggleFullscreen()}
                  className="flex flex-col items-center gap-1 py-2 px-1 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-[10px] font-bold text-stone-200"
                >
                  {isFullscreen ? (
                    <Minimize className="w-3.5 h-3.5 text-amber-300" />
                  ) : (
                    <Maximize className="w-3.5 h-3.5 text-emerald-300" />
                  )}
                  <span>{isFullscreen ? 'Normal' : 'Full'}</span>
                </button>

                <button
                  type="button"
                  onClick={onManualSave}
                  disabled={saving}
                  className="flex flex-col items-center gap-1 py-2 px-1 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-[10px] font-bold text-emerald-200 disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? '...' : 'Simpan'}</span>
                </button>
              </div>

              {/* BGM Toggle & Volume */}
              <div className="p-2 rounded-xl bg-white/5 border border-white/10 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-stone-100 flex items-center gap-1">
                    <Music className="w-3 h-3 text-amber-300" /> Musik (BGM)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      soundEngine.updateSettings({ bgmEnabled: !audioCfg.bgmEnabled })
                    }
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold transition-colors ${
                      audioCfg.bgmEnabled
                        ? 'bg-emerald-400 text-stone-950'
                        : 'bg-stone-700 text-stone-300'
                    }`}
                  >
                    {audioCfg.bgmEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(audioCfg.bgmVolume * 100)}
                  onChange={(e) =>
                    soundEngine.updateSettings({ bgmVolume: Number(e.target.value) / 100 })
                  }
                  disabled={!audioCfg.bgmEnabled}
                  className="w-full accent-amber-400 h-1.5 cursor-pointer disabled:opacity-40"
                />
              </div>

              {/* SFX Toggle & Volume */}
              <div className="p-2 rounded-xl bg-white/5 border border-white/10 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-stone-100 flex items-center gap-1">
                    {audioCfg.sfxEnabled ? (
                      <Volume2 className="w-3 h-3 text-amber-300" />
                    ) : (
                      <VolumeX className="w-3 h-3 text-rose-400" />
                    )}
                    Efek (SFX)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      soundEngine.updateSettings({ sfxEnabled: !audioCfg.sfxEnabled })
                    }
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold transition-colors ${
                      audioCfg.sfxEnabled
                        ? 'bg-emerald-400 text-stone-950'
                        : 'bg-stone-700 text-stone-300'
                    }`}
                  >
                    {audioCfg.sfxEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(audioCfg.sfxVolume * 100)}
                  onChange={(e) =>
                    soundEngine.updateSettings({ sfxVolume: Number(e.target.value) / 100 })
                  }
                  disabled={!audioCfg.sfxEnabled}
                  className="w-full accent-amber-400 h-1.5 cursor-pointer disabled:opacity-40"
                />
              </div>

              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => soundEngine.playSfx('harvest')}
                  className="flex-1 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-bold text-stone-200"
                >
                  🔔 Tes SFX
                </button>
                <button
                  type="button"
                  onClick={() =>
                    soundEngine.updateSettings({
                      bgmEnabled: !(audioCfg.bgmEnabled || audioCfg.sfxEnabled),
                      sfxEnabled: !(audioCfg.bgmEnabled || audioCfg.sfxEnabled),
                    })
                  }
                  className="flex-1 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/30 text-[10px] font-bold text-rose-200"
                >
                  {audioCfg.bgmEnabled || audioCfg.sfxEnabled ? '🔇 Mute' : '🔊 Unmute'}
                </button>
              </div>

              {!pwa.isInstalled && (
                <div className="pt-1 border-t border-white/10 space-y-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await triggerPwaInstall();
                      if (res === 'ios_guide') {
                        setPwaGuide(
                          'Safari iPhone: tap Bagikan (↑) → "Tambah ke Layar Utama".'
                        );
                      } else if (res === 'manual_guide') {
                        setPwaGuide(
                          'Tap menu (⋮) browser → "Tambahkan ke layar utama" / "Install App".'
                        );
                      } else {
                        setPwaGuide(null);
                      }
                    }}
                    className="w-full py-2 px-2.5 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/40 text-amber-200 font-extrabold text-[11px] flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {pwa.canPromptInstall ? 'Pasang Aplikasi (PWA)' : 'Buat Shortcut HP'}
                  </button>
                  {pwaGuide && (
                    <p className="text-[10px] text-amber-200/90 leading-snug bg-amber-950/50 rounded-lg px-2 py-1.5 border border-amber-400/25">
                      💡 {pwaGuide}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {user?.isSuperadmin && onOpenSuperadmin && (
          <button
            type="button"
            onClick={onOpenSuperadmin}
            title="Buka Halaman Superadmin Monitoring"
            className="flex items-center gap-1.5 bg-emerald-950/90 hover:bg-emerald-900 backdrop-blur-md border border-emerald-400/40 rounded-xl px-2.5 py-2 [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-1.5 text-xs [@media(max-height:520px)]:text-[10px] font-extrabold text-emerald-200 shadow-xl transition-all"
          >
            <ShieldCheck className="w-4 h-4 [@media(max-height:520px)]:w-3.5 [@media(max-height:520px)]:h-3.5 text-emerald-400" />
            <span className="hidden sm:inline [@media(max-height:520px)]:hidden">Monitor</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setActivePanel('account')}
          title={
            user
              ? saving
                ? `Akun: ${user.username} • Menyimpan otomatis...`
                : lastSavedAt
                  ? `Akun: ${user.username} • Auto-save terakhir ${new Date(lastSavedAt).toLocaleTimeString('id-ID')}`
                  : `Akun: ${user.username} • Auto-save aktif`
              : isGuest
                ? 'Mode Tamu (Guest) — Klik untuk Masuk / Daftar agar progres tersimpan otomatis'
                : 'Login / Daftar'
          }
          className="flex items-center gap-1.5 bg-stone-950/85 hover:bg-stone-900 backdrop-blur-md border border-white/15 rounded-xl px-2.5 py-2 [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-1.5 text-xs [@media(max-height:520px)]:text-[10px] font-bold text-stone-100 shadow-xl transition-all"
        >
          <User className="w-4 h-4 [@media(max-height:520px)]:w-3.5 [@media(max-height:520px)]:h-3.5 text-amber-300" />
          <span className="max-w-[68px] sm:max-w-[88px] truncate [@media(max-height:520px)]:hidden">
            {user ? user.username : isGuest ? 'Tamu' : 'Login'}
          </span>
          <span
            className={`w-2 h-2 rounded-full ${
              user && serverOnline
                ? saving
                  ? 'bg-amber-300 animate-pulse'
                  : 'bg-emerald-400'
                : isGuest
                  ? 'bg-sky-400'
                  : serverOnline
                    ? 'bg-amber-400'
                    : 'bg-stone-500'
            }`}
          />
        </button>
      </div>
    </header>
  );
};
