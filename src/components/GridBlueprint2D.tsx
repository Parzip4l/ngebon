import React, { useRef, useState } from 'react';
import { Box, Eraser, Hammer, Move, Paintbrush, RotateCcw, RotateCw, Trash2 } from 'lucide-react';
import {
  buildGridLayoutFromLegacy,
  checkGridPlacement,
  checkRectPlacement,
  createDefaultRoadTiles,
  CUSTOM_BUILDING_ORDER,
  CUSTOM_BUILDINGS,
  DEFAULT_GRID_LAYOUT,
  getCustomBuildingFootprint,
  getEffectiveFootprint,
  getGridBounds,
  GRID_BUILDING_ORDER,
  GRID_BUILDINGS,
  parseRoadTileKey,
  ROAD_STYLES,
} from '../game/catalog';
import { formatRupiah } from '../game/format';
import { useGameStore } from '../game/store';
import { CustomBuildingKind, GridBuildingId, LayoutTool, RoadStyle } from '../game/types';

interface DragPreview {
  targetType: 'core' | 'custom';
  id?: GridBuildingId;
  customUid?: string;
  customKind?: CustomBuildingKind;
  gx: number;
  gz: number;
  rot: 0 | 1 | 2 | 3;
  offsetXCells: number;
  offsetZCells: number;
  valid: boolean;
  collidedWith: string | null;
}

export const GridBlueprint2D: React.FC = () => {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [drag, setDrag] = useState<DragPreview | null>(null);
  const [tool, setTool] = useState<LayoutTool>('move');
  const [paintingRoad, setPaintingRoad] = useState(false);

  const level = useGameStore((s) => s.level);
  const coins = useGameStore((s) => s.coins);
  const gridLayout = useGameStore((s) => s.gridLayout);
  const placedBuildings = useGameStore((s) => s.placedBuildings ?? []);
  const outerParcels = useGameStore((s) => s.outerParcels);
  const roadTiles = useGameStore((s) => s.roadTiles);
  const roadStyle = useGameStore((s) => s.roadStyle ?? 'stone');
  const buildPaletteKind = useGameStore((s) => s.buildPaletteKind);
  const buildPaletteRot = useGameStore((s) => s.buildPaletteRot);
  const zoneLayout = useGameStore((s) => s.zoneLayout);
  const houseSlot = useGameStore((s) => s.houseSlot);

  const moveGridBuilding = useGameStore((s) => s.moveGridBuilding);
  const rotateGridBuilding = useGameStore((s) => s.rotateGridBuilding);
  const movePlacedBuilding = useGameStore((s) => s.movePlacedBuilding);
  const rotatePlacedBuilding = useGameStore((s) => s.rotatePlacedBuilding);
  const demolishPlacedBuilding = useGameStore((s) => s.demolishPlacedBuilding);
  const buyAndPlaceBuilding = useGameStore((s) => s.buyAndPlaceBuilding);
  const setBuildPaletteKind = useGameStore((s) => s.setBuildPaletteKind);
  const rotateBuildPalette = useGameStore((s) => s.rotateBuildPalette);
  const paintRoadTile = useGameStore((s) => s.paintRoadTile);
  const eraseRoadTile = useGameStore((s) => s.eraseRoadTile);
  const setRoadStyle = useGameStore((s) => s.setRoadStyle);
  const clearAllRoads = useGameStore((s) => s.clearAllRoads);
  const resetRoadsToDefault = useGameStore((s) => s.resetRoadsToDefault);
  const resetZoneLayout = useGameStore((s) => s.resetZoneLayout);
  const setLayoutEditMode = useGameStore((s) => s.setLayoutEditMode);
  const setLayoutTool = useGameStore((s) => s.setLayoutTool);
  const setViewMode = useGameStore((s) => s.setViewMode);
  const setActivePanel = useGameStore((s) => s.setActivePanel);

  const curGrid = gridLayout ?? buildGridLayoutFromLegacy(zoneLayout, houseSlot);
  const curRoads = roadTiles ?? createDefaultRoadTiles(curGrid);
  const styleDef = ROAD_STYLES[roadStyle] ?? ROAD_STYLES.stone;
  const bounds = getGridBounds(outerParcels);

  const pointerToCell = (clientX: number, clientY: number) => {
    const board = boardRef.current;
    if (!board) return null;
    const rect = board.getBoundingClientRect();
    const cellW = rect.width / bounds.width;
    const cellH = rect.height / bounds.height;
    const gx = bounds.minX + Math.floor((clientX - rect.left) / cellW);
    const gz = bounds.minZ + Math.floor((clientY - rect.top) / cellH);
    return { gx, gz, rect, cellW, cellH };
  };

  const applyRoadAtPointer = (clientX: number, clientY: number) => {
    const p = pointerToCell(clientX, clientY);
    if (!p) return;
    if (tool === 'road_paint') {
      paintRoadTile(p.gx, p.gz);
    } else if (tool === 'road_erase') {
      eraseRoadTile(p.gx, p.gz);
    }
  };

  const handleBoardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (tool === 'build') {
      const p = pointerToCell(e.clientX, e.clientY);
      if (!p) return;
      const fp = getCustomBuildingFootprint(buildPaletteKind, buildPaletteRot);
      const gx = Math.max(bounds.minX, Math.min(bounds.maxX - fp.w, p.gx - Math.floor(fp.w / 2)));
      const gz = Math.max(bounds.minZ, Math.min(bounds.maxZ - fp.h, p.gz - Math.floor(fp.h / 2)));
      buyAndPlaceBuilding(buildPaletteKind, gx, gz, buildPaletteRot);
      return;
    }
    if (tool === 'road_paint' || tool === 'road_erase') {
      setPaintingRoad(true);
      applyRoadAtPointer(e.clientX, e.clientY);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handleCorePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    bid: GridBuildingId
  ) => {
    if (tool !== 'move' || !boardRef.current) return;
    e.stopPropagation();
    const rect = boardRef.current.getBoundingClientRect();
    const cellW = rect.width / bounds.width;
    const cellH = rect.height / bounds.height;
    const cur = curGrid[bid] ?? DEFAULT_GRID_LAYOUT[bid];
    const pointerCellX = bounds.minX + (e.clientX - rect.left) / cellW;
    const pointerCellZ = bounds.minZ + (e.clientY - rect.top) / cellH;

    setDrag({
      targetType: 'core',
      id: bid,
      gx: cur.gx,
      gz: cur.gz,
      rot: (cur.rot ?? 0) as 0 | 1 | 2 | 3,
      offsetXCells: pointerCellX - cur.gx,
      offsetZCells: pointerCellZ - cur.gz,
      valid: true,
      collidedWith: null,
    });
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleCustomPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    uid: string,
    kind: CustomBuildingKind
  ) => {
    if (tool !== 'move' || !boardRef.current) return;
    const pb = placedBuildings.find((b) => b.uid === uid);
    if (!pb) return;
    e.stopPropagation();
    const rect = boardRef.current.getBoundingClientRect();
    const cellW = rect.width / bounds.width;
    const cellH = rect.height / bounds.height;
    const pointerCellX = bounds.minX + (e.clientX - rect.left) / cellW;
    const pointerCellZ = bounds.minZ + (e.clientY - rect.top) / cellH;

    setDrag({
      targetType: 'custom',
      customUid: uid,
      customKind: kind,
      gx: pb.gx,
      gz: pb.gz,
      rot: pb.rot,
      offsetXCells: pointerCellX - pb.gx,
      offsetZCells: pointerCellZ - pb.gz,
      valid: true,
      collidedWith: null,
    });
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (paintingRoad && (tool === 'road_paint' || tool === 'road_erase')) {
      applyRoadAtPointer(e.clientX, e.clientY);
      return;
    }
    if (!drag || !boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    const cellW = rect.width / bounds.width;
    const cellH = rect.height / bounds.height;

    const fp =
      drag.targetType === 'core' && drag.id
        ? getEffectiveFootprint(drag.id, drag.rot)
        : getCustomBuildingFootprint(drag.customKind!, drag.rot);

    const rawGx = Math.round(bounds.minX + (e.clientX - rect.left) / cellW - drag.offsetXCells);
    const rawGz = Math.round(bounds.minZ + (e.clientY - rect.top) / cellH - drag.offsetZCells);
    const gx = Math.max(bounds.minX, Math.min(bounds.maxX - fp.w, rawGx));
    const gz = Math.max(bounds.minZ, Math.min(bounds.maxZ - fp.h, rawGz));

    const check =
      drag.targetType === 'core' && drag.id
        ? checkGridPlacement(curGrid, drag.id, gx, gz, drag.rot, placedBuildings, outerParcels)
        : (() => {
            const r = checkRectPlacement(
              curGrid,
              placedBuildings,
              outerParcels,
              gx,
              gz,
              fp.w,
              fp.h,
              undefined,
              drag.customUid
            );
            return { valid: r.valid, collidedWith: r.collidedLabel };
          })();

    setDrag({
      ...drag,
      gx,
      gz,
      valid: check.valid,
      collidedWith: check.collidedWith,
    });
  };

  const handlePointerUp = () => {
    if (paintingRoad) setPaintingRoad(false);
    if (!drag) return;
    const finished = drag;
    setDrag(null);
    if (finished.targetType === 'core' && finished.id) {
      const prev = curGrid[finished.id] ?? DEFAULT_GRID_LAYOUT[finished.id];
      if (finished.gx !== prev.gx || finished.gz !== prev.gz) {
        moveGridBuilding(finished.id, finished.gx, finished.gz, finished.rot);
      }
    } else if (finished.targetType === 'custom' && finished.customUid) {
      const prev = placedBuildings.find((b) => b.uid === finished.customUid);
      if (prev && (finished.gx !== prev.gx || finished.gz !== prev.gz)) {
        movePlacedBuilding(finished.customUid, finished.gx, finished.gz, finished.rot);
      }
    }
  };

  const buildDef = CUSTOM_BUILDINGS[buildPaletteKind];
  const buildFp = getCustomBuildingFootprint(buildPaletteKind, buildPaletteRot);

  return (
    <div className="space-y-3.5">
      {/* Tool Switcher + 3D Shortcut */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 bg-white/5 border border-white/15 rounded-xl p-1">
          <button
            type="button"
            onClick={() => setTool('move')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1 transition ${
              tool === 'move' ? 'bg-cyan-400 text-stone-950' : 'text-stone-200 hover:bg-white/10'
            }`}
          >
            <Move className="w-3.5 h-3.5" /> Geser
          </button>
          <button
            type="button"
            onClick={() => setTool('build')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1 transition ${
              tool === 'build' ? 'bg-amber-400 text-stone-950' : 'text-amber-200 hover:bg-white/10'
            }`}
          >
            <Hammer className="w-3.5 h-3.5" /> Bangun (+Beli)
          </button>
          <button
            type="button"
            onClick={() => setTool('road_paint')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1 transition ${
              tool === 'road_paint'
                ? 'bg-emerald-400 text-stone-950'
                : 'text-stone-200 hover:bg-white/10'
            }`}
          >
            <Paintbrush className="w-3.5 h-3.5" /> Jalan
          </button>
          <button
            type="button"
            onClick={() => setTool('road_erase')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1 transition ${
              tool === 'road_erase'
                ? 'bg-orange-400 text-stone-950'
                : 'text-stone-200 hover:bg-white/10'
            }`}
          >
            <Eraser className="w-3.5 h-3.5" /> Hapus Jalan
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setViewMode('3d');
              setActivePanel(null);
              setLayoutTool(tool);
              setLayoutEditMode(true);
            }}
            className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-stone-950 text-xs font-extrabold flex items-center gap-1.5"
          >
            <Box className="w-3.5 h-3.5" /> Edit Langsung di 3D
          </button>
          <button
            type="button"
            onClick={resetZoneLayout}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Build Palette Bar */}
      {tool === 'build' && (
        <div className="p-2.5 rounded-xl bg-amber-950/35 border border-amber-400/35 space-y-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {CUSTOM_BUILDING_ORDER.map((kind) => {
              const def = CUSTOM_BUILDINGS[kind];
              const count = placedBuildings.filter((b) => b.kind === kind).length;
              const locked = level < def.minLevel;
              const active = buildPaletteKind === kind;
              return (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setBuildPaletteKind(kind)}
                  className={`px-2.5 py-1.5 rounded-lg border text-left whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    active
                      ? 'bg-amber-400/25 border-amber-400 text-amber-100'
                      : 'bg-white/5 border-white/10 text-stone-200 hover:bg-white/10'
                  }`}
                >
                  <span>{def.emoji}</span>
                  <div className="leading-tight">
                    <div className="text-[10px] font-bold">
                      {def.name.split(' ').slice(0, 2).join(' ')} ({def.w}×{def.h})
                    </div>
                    <div className="text-[9px] text-amber-300">
                      {locked ? `🔒 Lv.${def.minLevel}` : `${formatRupiah(def.cost)} (${count}/${def.maxCount})`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="text-stone-200">
              {buildDef.emoji} <b>{buildDef.name}</b> ({buildFp.w}×{buildFp.h}) •{' '}
              <span className="text-emerald-300">{buildDef.effectText}</span>
            </span>
            <button
              type="button"
              onClick={rotateBuildPalette}
              className="px-2.5 py-1 rounded-lg bg-amber-400/20 border border-amber-400/40 text-amber-200 text-[10px] font-bold flex items-center gap-1"
            >
              <RotateCw className="w-3 h-3" /> Putar 90° ({buildFp.w}×{buildFp.h})
            </button>
          </div>
        </div>
      )}

      {/* Road style selector when painting/erasing roads */}
      {(tool === 'road_paint' || tool === 'road_erase') && (
        <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-stone-300">Gaya Jalan:</span>
            {(['stone', 'paving', 'asphalt'] as RoadStyle[]).map((st) => {
              const info = ROAD_STYLES[st];
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setRoadStyle(st)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 ${
                    roadStyle === st
                      ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                      : 'bg-white/5 border-white/10 text-stone-200 hover:bg-white/10'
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
              ↺ Jalan Standar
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

      {/* Live drag status bar */}
      <div
        className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between ${
          !drag
            ? 'bg-white/5 border-white/10 text-stone-300'
            : drag.valid
              ? 'bg-emerald-950/70 border-emerald-400/60 text-emerald-200'
              : 'bg-rose-950/70 border-rose-400/60 text-rose-200'
        }`}
      >
        {!drag ? (
          <span>
            {tool === 'move'
              ? `💡 Lahan aktif: ${bounds.width}×${bounds.height} kotak. Drag & drop bangunan mana saja!`
              : tool === 'build'
                ? `🏬 Klik area kosong pada peta grid ${bounds.width}×${bounds.height} untuk membeli & membangun ${buildDef.name} (${formatRupiah(buildDef.cost)}).`
                : tool === 'road_paint'
                  ? `🛤️ Klik & seret di kotak kosong untuk menggambar jalur jalan (${curRoads.length} petak).`
                  : `🧹 Klik & seret di atas petak jalan untuk menghapus (${curRoads.length} petak).`}
          </span>
        ) : (
          <span>
            {drag.targetType === 'core' && drag.id
              ? `${GRID_BUILDINGS[drag.id].emoji} ${GRID_BUILDINGS[drag.id].name}`
              : `${CUSTOM_BUILDINGS[drag.customKind!].emoji} ${CUSTOM_BUILDINGS[drag.customKind!].name}`}{' '}
            → Grid ({drag.gx}, {drag.gz}){' '}
            {drag.valid
              ? '✓ Valid — lepas untuk letakkan!'
              : drag.collidedWith
                ? `✗ Bertabrakan dengan ${drag.collidedWith}!`
                : '✗ Area kavling belum dibuka!'}
          </span>
        )}
      </div>

      <div className="flex flex-col lg:flex-row gap-4 items-start">
        {/* Dynamic Expandable Blueprint Board (24x24 -> up to 36x36!) */}
        <div
          ref={boardRef}
          onPointerDown={handleBoardPointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`relative w-full max-w-[460px] mx-auto rounded-xl border-2 border-cyan-400/50 bg-[#1a2b1d] overflow-hidden select-none touch-none shadow-2xl ${
            tool !== 'move' ? 'cursor-crosshair' : ''
          }`}
          style={{
            aspectRatio: `${bounds.width} / ${bounds.height}`,
            backgroundImage:
              'linear-gradient(to right, rgba(56,189,248,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.18) 1px, transparent 1px)',
            backgroundSize: `calc(100% / ${bounds.width}) calc(100% / ${bounds.height})`,
          }}
        >
          {/* Drawn Road Tiles Layer */}
          {curRoads.map((rk) => {
            const parsed = parseRoadTileKey(rk);
            if (!parsed) return null;
            const [gx, gz] = parsed;
            if (gx < bounds.minX || gx >= bounds.maxX || gz < bounds.minZ || gz >= bounds.maxZ) {
              return null;
            }
            return (
              <div
                key={`r_${rk}`}
                style={{
                  left: `${((gx - bounds.minX) / bounds.width) * 100}%`,
                  top: `${((gz - bounds.minZ) / bounds.height) * 100}%`,
                  width: `${(1 / bounds.width) * 100}%`,
                  height: `${(1 / bounds.height) * 100}%`,
                  backgroundColor: styleDef.fillHex,
                }}
                className="pointer-events-none absolute opacity-85 border border-black/15"
              />
            );
          })}

          {/* Core Building Blocks */}
          {GRID_BUILDING_ORDER.map((bid) => {
            const def = GRID_BUILDINGS[bid];
            const isDraggingThis = drag?.targetType === 'core' && drag.id === bid;
            const pos = isDraggingThis
              ? { gx: drag.gx, gz: drag.gz, rot: drag.rot }
              : curGrid[bid] ?? DEFAULT_GRID_LAYOUT[bid];
            const fp = getEffectiveFootprint(bid, pos.rot ?? 0);

            const borderColor = isDraggingThis
              ? drag.valid
                ? '#4ade80'
                : '#f87171'
              : def.color;
            const bgColor = isDraggingThis
              ? drag.valid
                ? 'rgba(34, 197, 94, 0.45)'
                : 'rgba(239, 68, 68, 0.45)'
              : `${def.color}33`;

            return (
              <div
                key={bid}
                onPointerDown={(e) => handleCorePointerDown(e, bid)}
                style={{
                  left: `${((pos.gx - bounds.minX) / bounds.width) * 100}%`,
                  top: `${((pos.gz - bounds.minZ) / bounds.height) * 100}%`,
                  width: `${(fp.w / bounds.width) * 100}%`,
                  height: `${(fp.h / bounds.height) * 100}%`,
                  borderColor,
                  backgroundColor: bgColor,
                }}
                className={`absolute border-2 rounded-md flex flex-col items-center justify-center p-0.5 text-center transition-shadow ${
                  tool === 'move'
                    ? 'cursor-grab active:cursor-grabbing hover:brightness-125'
                    : 'pointer-events-none opacity-80'
                } ${isDraggingThis ? 'z-30 shadow-2xl ring-2 ring-white/70' : 'z-10'}`}
              >
                <div className="text-xs sm:text-sm leading-none">{def.emoji}</div>
                <div className="text-[8px] sm:text-[9px] font-extrabold text-white leading-tight truncate max-w-full">
                  {def.name.split(' ')[0]}
                </div>
                <div className="text-[7px] sm:text-[8px] font-mono font-bold px-1 rounded bg-black/55 text-cyan-200">
                  {fp.w}×{fp.h}
                </div>
              </div>
            );
          })}

          {/* Custom Purchased Buildings */}
          {placedBuildings.map((pb) => {
            const def = CUSTOM_BUILDINGS[pb.kind];
            if (!def) return null;
            const isDraggingThis = drag?.targetType === 'custom' && drag.customUid === pb.uid;
            const gx = isDraggingThis ? drag.gx : pb.gx;
            const gz = isDraggingThis ? drag.gz : pb.gz;
            const rot = isDraggingThis ? drag.rot : pb.rot;
            const fp = getCustomBuildingFootprint(pb.kind, rot);

            const borderColor = isDraggingThis
              ? drag.valid
                ? '#4ade80'
                : '#f87171'
              : def.color;
            const bgColor = isDraggingThis
              ? drag.valid
                ? 'rgba(34, 197, 94, 0.5)'
                : 'rgba(239, 68, 68, 0.5)'
              : `${def.color}55`;

            return (
              <div
                key={pb.uid}
                onPointerDown={(e) => handleCustomPointerDown(e, pb.uid, pb.kind)}
                style={{
                  left: `${((gx - bounds.minX) / bounds.width) * 100}%`,
                  top: `${((gz - bounds.minZ) / bounds.height) * 100}%`,
                  width: `${(fp.w / bounds.width) * 100}%`,
                  height: `${(fp.h / bounds.height) * 100}%`,
                  borderColor,
                  backgroundColor: bgColor,
                }}
                className={`absolute border-2 rounded-md flex flex-col items-center justify-center p-0.5 text-center transition-shadow ${
                  tool === 'move'
                    ? 'cursor-grab active:cursor-grabbing hover:brightness-125'
                    : 'pointer-events-none opacity-85'
                } ${isDraggingThis ? 'z-30 shadow-2xl ring-2 ring-white/70' : 'z-20'}`}
              >
                <div className="text-xs leading-none">{def.emoji}</div>
                <div className="text-[7px] font-mono font-bold px-0.5 rounded bg-black/55 text-amber-200">
                  {fp.w}×{fp.h}
                </div>
              </div>
            );
          })}
        </div>

        {/* Side Legend */}
        <div className="flex-1 w-full space-y-2 max-h-[420px] overflow-y-auto pr-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
            Lahan {bounds.width}×{bounds.height} • {placedBuildings.length} Bangunan Tambahan • {curRoads.length} Jalan
          </div>
          <div className="text-[10px] text-amber-300">
            Saldo: <b>{formatRupiah(coins)}</b>
          </div>

          {placedBuildings.length > 0 && (
            <div className="space-y-1">
              <div className="text-[10px] uppercase font-bold text-emerald-300">
                Bangunan Tambahanmu ({placedBuildings.length})
              </div>
              {placedBuildings.map((pb) => {
                const def = CUSTOM_BUILDINGS[pb.kind];
                if (!def) return null;
                const fp = getCustomBuildingFootprint(pb.kind, pb.rot);
                return (
                  <div
                    key={pb.uid}
                    className="p-2 rounded-xl bg-emerald-950/35 border border-emerald-500/25 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-stone-100 truncate">
                        {def.emoji} {def.name} ({fp.w}×{fp.h})
                      </div>
                      <div className="text-[10px] text-emerald-300 truncate">{def.effectText}</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => rotatePlacedBuilding(pb.uid)}
                        title="Putar 90°"
                        className="p-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-200"
                      >
                        <RotateCw className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => demolishPlacedBuilding(pb.uid)}
                        title="Bongkar (+50% Koin)"
                        className="p-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-200"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="space-y-1">
            <div className="text-[10px] uppercase font-bold text-stone-400">Bangunan Inti</div>
            {GRID_BUILDING_ORDER.map((bid) => {
              const def = GRID_BUILDINGS[bid];
              const pos = curGrid[bid] ?? DEFAULT_GRID_LAYOUT[bid];
              const fp = getEffectiveFootprint(bid, pos.rot ?? 0);
              return (
                <div
                  key={bid}
                  className="p-2 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-stone-100 truncate">
                      {def.emoji} {def.name}
                    </div>
                    <div className="text-[10px] text-stone-400">
                      {fp.w}×{fp.h} kotak • Grid ({pos.gx}, {pos.gz})
                    </div>
                  </div>
                  {def.canRotate && (
                    <button
                      type="button"
                      onClick={() => rotateGridBuilding(bid)}
                      className="px-2 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-200 text-[10px] font-bold flex items-center gap-1 shrink-0"
                    >
                      <RotateCw className="w-3 h-3" /> Putar
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
