import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Eraser,
  Grid2x2,
  Hammer,
  Move,
  Paintbrush,
  RotateCcw,
  RotateCw,
  Trash2,
} from 'lucide-react';
import {
  buildGridLayoutFromLegacy,
  createDefaultRoadTiles,
  CUSTOM_BUILDING_ORDER,
  CUSTOM_BUILDINGS,
  DEFAULT_GRID_LAYOUT,
  getCustomBuildingFootprint,
  getEffectiveFootprint,
  getGridBounds,
  GRID_BUILDING_ORDER,
  GRID_BUILDINGS,
  ROAD_STYLES,
} from '../game/catalog';
import { formatRupiah } from '../game/format';
import { useGameStore } from '../game/store';
import { RoadStyle } from '../game/types';

export const LayoutToolbar: React.FC = () => {
  const layoutEditMode = useGameStore((s) => s.layoutEditMode);
  const layoutTool = useGameStore((s) => s.layoutTool);
  const viewMode = useGameStore((s) => s.viewMode);
  const level = useGameStore((s) => s.level);
  const coins = useGameStore((s) => s.coins);
  const selectedId = useGameStore((s) => s.selectedLayoutBuilding);
  const selectedCustomUid = useGameStore((s) => s.selectedCustomUid);
  const buildPaletteKind = useGameStore((s) => s.buildPaletteKind);
  const buildPaletteRot = useGameStore((s) => s.buildPaletteRot);
  const gridLayout = useGameStore((s) => s.gridLayout);
  const placedBuildings = useGameStore((s) => s.placedBuildings ?? []);
  const outerParcels = useGameStore((s) => s.outerParcels);
  const roadTiles = useGameStore((s) => s.roadTiles);
  const roadStyle = useGameStore((s) => s.roadStyle ?? 'stone');
  const zoneLayout = useGameStore((s) => s.zoneLayout);
  const houseSlot = useGameStore((s) => s.houseSlot);

  const setLayoutEditMode = useGameStore((s) => s.setLayoutEditMode);
  const setLayoutTool = useGameStore((s) => s.setLayoutTool);
  const setSelectedLayoutBuilding = useGameStore((s) => s.setSelectedLayoutBuilding);
  const setSelectedCustomUid = useGameStore((s) => s.setSelectedCustomUid);
  const setBuildPaletteKind = useGameStore((s) => s.setBuildPaletteKind);
  const rotateBuildPalette = useGameStore((s) => s.rotateBuildPalette);
  const moveGridBuilding = useGameStore((s) => s.moveGridBuilding);
  const rotateGridBuilding = useGameStore((s) => s.rotateGridBuilding);
  const movePlacedBuilding = useGameStore((s) => s.movePlacedBuilding);
  const rotatePlacedBuilding = useGameStore((s) => s.rotatePlacedBuilding);
  const demolishPlacedBuilding = useGameStore((s) => s.demolishPlacedBuilding);
  const setRoadStyle = useGameStore((s) => s.setRoadStyle);
  const clearAllRoads = useGameStore((s) => s.clearAllRoads);
  const resetRoadsToDefault = useGameStore((s) => s.resetRoadsToDefault);
  const resetZoneLayout = useGameStore((s) => s.resetZoneLayout);
  const setActivePanel = useGameStore((s) => s.setActivePanel);

  // Collapsible sub-tray so on mobile landscape players get ~88% open 3D canvas while painting roads or placing buildings!
  const [trayOpen, setTrayOpen] = useState(
    () => typeof window === 'undefined' || window.innerHeight >= 520
  );

  useEffect(() => {
    if (!layoutEditMode) return;
    if (typeof window !== 'undefined' && window.innerHeight < 520) {
      // Open building catalog when switching to 'build', stay ultra-slim for move/road tools!
      setTrayOpen(layoutTool === 'build');
    } else {
      setTrayOpen(true);
    }
  }, [layoutEditMode, layoutTool]);

  if (!layoutEditMode || viewMode !== '3d') return null;

  const curGrid = gridLayout ?? buildGridLayoutFromLegacy(zoneLayout, houseSlot);
  const curRoads = roadTiles ?? createDefaultRoadTiles(curGrid);
  const bounds = getGridBounds(outerParcels);

  const selCoreDef = selectedId ? GRID_BUILDINGS[selectedId] : null;
  const selCorePos = selectedId ? curGrid[selectedId] ?? DEFAULT_GRID_LAYOUT[selectedId] : null;
  const selCustom = selectedCustomUid
    ? placedBuildings.find((b) => b.uid === selectedCustomUid) ?? null
    : null;
  const selCustomDef = selCustom ? CUSTOM_BUILDINGS[selCustom.kind] : null;

  const activeBuildDef = CUSTOM_BUILDINGS[buildPaletteKind];
  const activeBuildFp = getCustomBuildingFootprint(buildPaletteKind, buildPaletteRot);

  const nudge = (dx: number, dz: number) => {
    if (selCustom) {
      movePlacedBuilding(selCustom.uid, selCustom.gx + dx, selCustom.gz + dz, selCustom.rot);
    } else if (selectedId && selCorePos) {
      moveGridBuilding(selectedId, selCorePos.gx + dx, selCorePos.gz + dz, selCorePos.rot);
    }
  };

  return (
    <div className="fixed top-[114px] xl:top-[72px] [@media(max-height:520px)]:top-1.5 left-1/2 -translate-x-1/2 z-40 w-[97vw] max-w-4xl">
      <div className="p-2 sm:p-3 [@media(max-height:520px)]:p-1.5 rounded-2xl bg-stone-950/92 border border-cyan-400/50 shadow-2xl backdrop-blur-xl space-y-2 [@media(max-height:520px)]:space-y-1.5">
        {/* Top Row: Ultra-Compact Single-Line Tool Modes + Actions */}
        <div className="flex items-center justify-between gap-1.5 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1 bg-white/5 border border-white/15 rounded-xl p-0.5 sm:p-1 shrink-0">
            <button
              type="button"
              onClick={() => setLayoutTool('move')}
              className={`px-2 sm:px-2.5 py-1.5 [@media(max-height:520px)]:py-1 rounded-lg text-[10px] sm:text-[11px] font-extrabold flex items-center gap-1 transition whitespace-nowrap ${
                layoutTool === 'move'
                  ? 'bg-cyan-400 text-stone-950 shadow'
                  : 'text-stone-200 hover:bg-white/10'
              }`}
            >
              <Move className="w-3.5 h-3.5" /> Geser
            </button>
            <button
              type="button"
              onClick={() => {
                if (layoutTool === 'build') setTrayOpen((v) => !v);
                else {
                  setLayoutTool('build');
                  setTrayOpen(true);
                }
              }}
              className={`px-2 sm:px-2.5 py-1.5 [@media(max-height:520px)]:py-1 rounded-lg text-[10px] sm:text-[11px] font-extrabold flex items-center gap-1 transition whitespace-nowrap ${
                layoutTool === 'build'
                  ? 'bg-amber-400 text-stone-950 shadow'
                  : 'text-amber-200 hover:bg-white/10'
              }`}
            >
              <Hammer className="w-3.5 h-3.5" /> Bangun
            </button>
            <button
              type="button"
              onClick={() => setLayoutTool('road_paint')}
              className={`px-2 sm:px-2.5 py-1.5 [@media(max-height:520px)]:py-1 rounded-lg text-[10px] sm:text-[11px] font-extrabold flex items-center gap-1 transition whitespace-nowrap ${
                layoutTool === 'road_paint'
                  ? 'bg-emerald-400 text-stone-950 shadow'
                  : 'text-stone-200 hover:bg-white/10'
              }`}
            >
              <Paintbrush className="w-3.5 h-3.5" /> Jalan
            </button>
            <button
              type="button"
              onClick={() => setLayoutTool('road_erase')}
              className={`px-2 sm:px-2.5 py-1.5 [@media(max-height:520px)]:py-1 rounded-lg text-[10px] sm:text-[11px] font-extrabold flex items-center gap-1 transition whitespace-nowrap ${
                layoutTool === 'road_erase'
                  ? 'bg-orange-400 text-stone-950 shadow'
                  : 'text-stone-200 hover:bg-white/10'
              }`}
            >
              <Eraser className="w-3.5 h-3.5" /> Hapus
            </button>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <span className="hidden [@media(max-height:520px)]:inline-flex items-center px-2 py-1 rounded-lg bg-amber-400/15 border border-amber-400/30 text-[10px] font-extrabold text-amber-300 tabular-nums whitespace-nowrap">
              💰 {formatRupiah(coins)}
            </span>

            {layoutTool === 'move' && (selCorePos || selCustom) && (
              <>
                <div className="flex items-center gap-0.5 bg-white/5 border border-white/15 rounded-lg p-0.5">
                  <button
                    type="button"
                    title="Geser Kiri 1 Kotak"
                    onClick={() => nudge(-1, 0)}
                    className="p-1 rounded hover:bg-white/15 text-stone-200"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Geser Atas 1 Kotak"
                    onClick={() => nudge(0, -1)}
                    className="p-1 rounded hover:bg-white/15 text-stone-200"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Geser Bawah 1 Kotak"
                    onClick={() => nudge(0, 1)}
                    className="p-1 rounded hover:bg-white/15 text-stone-200"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Geser Kanan 1 Kotak"
                    onClick={() => nudge(1, 0)}
                    className="p-1 rounded hover:bg-white/15 text-stone-200"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!selCustom && !selCoreDef?.canRotate}
                  onClick={() => {
                    if (selCustom) rotatePlacedBuilding(selCustom.uid);
                    else if (selectedId) rotateGridBuilding(selectedId);
                  }}
                  title="Putar 90° (Tombol R)"
                  className="px-2 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/50 text-cyan-100 text-[10px] sm:text-[11px] font-bold flex items-center gap-1 disabled:opacity-35 whitespace-nowrap"
                >
                  <RotateCw className="w-3.5 h-3.5" /> Putar
                </button>

                {selCustom && selCustomDef && (
                  <button
                    type="button"
                    onClick={() => demolishPlacedBuilding(selCustom.uid)}
                    className="px-2 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/50 text-rose-200 text-[10px] sm:text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Bongkar
                  </button>
                )}
              </>
            )}

            {layoutTool === 'build' && (
              <button
                type="button"
                onClick={rotateBuildPalette}
                className="px-2 py-1 rounded-lg bg-amber-400/20 hover:bg-amber-400/35 border border-amber-400/50 text-amber-200 text-[10px] sm:text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
              >
                <RotateCw className="w-3.5 h-3.5" /> {activeBuildDef.emoji} {activeBuildFp.w}×{activeBuildFp.h}
              </button>
            )}

            <button
              type="button"
              onClick={() => setTrayOpen((v) => !v)}
              title={trayOpen ? 'Lipat Daftar agar Layar 3D Lega' : 'Buka Daftar Pilihan'}
              className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-stone-100 text-[10px] sm:text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
            >
              {trayOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              <span>{trayOpen ? 'Lipat' : 'Daftar'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setLayoutEditMode(false);
                setActivePanel('layout');
              }}
              className="hidden sm:flex [@media(max-height:520px)]:hidden px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-stone-100 text-[11px] font-bold items-center gap-1"
            >
              <Grid2x2 className="w-3.5 h-3.5" /> Peta 2D
            </button>

            <button
              type="button"
              onClick={resetZoneLayout}
              title="Reset Layout"
              className="p-1.5 [@media(max-height:520px)]:p-1 rounded-lg bg-white/10 hover:bg-white/20 text-stone-200"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setLayoutEditMode(false)}
              className="px-2.5 sm:px-3 py-1.5 [@media(max-height:520px)]:py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-stone-950 text-[10px] sm:text-[11px] font-extrabold flex items-center gap-1 whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" /> Selesai
            </button>
          </div>
        </div>

        {/* Collapsible Second Row: Contextual Strip per Tool (folds away on HP so 88% of 3D farm stays visible!) */}
        {trayOpen && layoutTool === 'move' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {GRID_BUILDING_ORDER.map((bid) => {
              const def = GRID_BUILDINGS[bid];
              const pos = curGrid[bid] ?? DEFAULT_GRID_LAYOUT[bid];
              const fp = getEffectiveFootprint(bid, pos.rot ?? 0);
              const active = selectedId === bid;
              return (
                <button
                  key={bid}
                  type="button"
                  onClick={() => setSelectedLayoutBuilding(bid)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold whitespace-nowrap transition flex items-center gap-1.5 ${
                    active
                      ? 'bg-amber-400/20 border-amber-400 text-amber-200 shadow'
                      : 'bg-white/5 hover:bg-white/10 border-white/10 text-stone-200'
                  }`}
                >
                  <span>{def.emoji}</span>
                  <span>{def.name.split(' ')[0]}</span>
                  <span className="px-1.5 py-0.5 rounded bg-black/40 text-[10px] text-cyan-300 font-mono">
                    {fp.w}×{fp.h}
                  </span>
                </button>
              );
            })}
            {placedBuildings.map((pb) => {
              const def = CUSTOM_BUILDINGS[pb.kind];
              if (!def) return null;
              const fp = getCustomBuildingFootprint(pb.kind, pb.rot);
              const active = selectedCustomUid === pb.uid;
              return (
                <button
                  key={pb.uid}
                  type="button"
                  onClick={() => setSelectedCustomUid(pb.uid)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold whitespace-nowrap transition flex items-center gap-1.5 ${
                    active
                      ? 'bg-amber-400/25 border-amber-400 text-amber-200 shadow'
                      : 'bg-emerald-950/50 hover:bg-emerald-900/50 border-emerald-500/30 text-emerald-100'
                  }`}
                >
                  <span>{def.emoji}</span>
                  <span>{def.name.split(' ')[0]}</span>
                  <span className="px-1.5 py-0.5 rounded bg-black/40 text-[10px] text-emerald-300 font-mono">
                    {fp.w}×{fp.h}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {trayOpen && layoutTool === 'build' && (
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
              {CUSTOM_BUILDING_ORDER.map((kind) => {
                const def = CUSTOM_BUILDINGS[kind];
                const builtCount = placedBuildings.filter((b) => b.kind === kind).length;
                const locked = level < def.minLevel;
                const cantAfford = coins < def.cost;
                const active = buildPaletteKind === kind;
                return (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => {
                      setBuildPaletteKind(kind);
                      if (typeof window !== 'undefined' && window.innerHeight < 520) {
                        setTrayOpen(false);
                      }
                    }}
                    className={`px-2.5 py-1.5 rounded-xl border text-left whitespace-nowrap transition flex items-center gap-2 shrink-0 ${
                      active
                        ? 'bg-amber-400/20 border-amber-400 text-amber-100 shadow-lg'
                        : locked
                          ? 'bg-white/5 border-white/10 text-stone-400 opacity-70'
                          : 'bg-white/5 hover:bg-white/10 border-white/15 text-stone-100'
                    }`}
                  >
                    <span className="text-base leading-none">{def.emoji}</span>
                    <div className="leading-tight">
                      <div className="text-[11px] font-extrabold flex items-center gap-1">
                        <span>{def.name.split(' ').slice(0, 2).join(' ')}</span>
                        <span className="text-[9px] font-mono px-1 rounded bg-black/40 text-cyan-300">
                          {def.w}×{def.h}
                        </span>
                      </div>
                      <div className="text-[10px] flex items-center gap-1.5 mt-0.5">
                        <span className={locked ? 'text-stone-400' : cantAfford ? 'text-rose-300 font-bold' : 'text-amber-300 font-bold'}>
                          {locked ? `🔒 Lv.${def.minLevel}` : formatRupiah(def.cost)}
                        </span>
                        <span className="text-stone-400">
                          ({builtCount}/{def.maxCount})
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] px-1">
              <span className="text-amber-200 font-semibold">
                {activeBuildDef.emoji} <b>{activeBuildDef.name}</b> ({activeBuildFp.w}×{activeBuildFp.h} kotak) —{' '}
                <span className="text-emerald-300">{activeBuildDef.effectText}</span>
              </span>
              <span className="text-stone-400 text-[10px]">
                Arahkan kursor ke lahan kosong ({bounds.width}×{bounds.height} kotak) & klik untuk bangun!
              </span>
            </div>
          </div>
        )}

        {trayOpen && (layoutTool === 'road_paint' || layoutTool === 'road_erase') && (
          <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="hidden sm:inline [@media(max-height:520px)]:hidden text-[11px] text-stone-300 font-semibold">
                {layoutTool === 'road_paint'
                  ? `🖌️ Klik & seret di lahan (${bounds.width}×${bounds.height}) untuk gambar jalan (${curRoads.length} petak):`
                  : `🧹 Klik & seret di atas jalan untuk menghapus (${curRoads.length} petak):`}
              </span>
              {(['stone', 'paving', 'asphalt'] as RoadStyle[]).map((st) => {
                const info = ROAD_STYLES[st];
                const active = roadStyle === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setRoadStyle(st)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 transition ${
                      active
                        ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                        : 'bg-white/5 hover:bg-white/10 border-white/10 text-stone-200'
                    }`}
                  >
                    <span>{info.emoji}</span>
                    <span>{info.name}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={resetRoadsToDefault}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-stone-200"
              >
                ↺ Jalur Standar
              </button>
              <button
                type="button"
                onClick={clearAllRoads}
                className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 text-[11px] font-bold text-rose-200 flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" /> Hapus Semua
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
