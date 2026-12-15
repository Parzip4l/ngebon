import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { soundEngine } from '../game/audio';
import {
  ANIMALS,
  buildGridLayoutFromLegacy,
  checkGridPlacement,
  checkRectPlacement,
  computeCustomBuildingBonuses,
  computeSmartRoadWaypoints,
  computeStrictRoadOnlyPath,
  computeZoneWorldCoords,
  createDefaultRoadTiles,
  CUSTOM_BUILDINGS,
  customBuildingWorldCenter,
  DEFAULT_GRID_LAYOUT,
  DEFAULT_IOT_UNLOCKED,
  FACILITIES,
  findNearestWalkablePoint,
  FISH,
  formatCountdown,
  getCustomBuildingFootprint,
  getEffectiveFootprint,
  getFarmerOutfitTier,
  getGridBounds,
  GRID_BUILDING_ORDER,
  GRID_BUILDINGS,
  GRID_MAX,
  GRID_MIN,
  GRID_ORIGIN_X,
  GRID_ORIGIN_Z,
  gridToWorldCenter,
  HOUSE_TIERS,
  isCellOccupiedByBuilding,
  isCellUnlocked,
  NPC_HOUSE_VILLAGE_SLOTS,
  OUTER_PARCEL_COORDS,
  OUTER_PARCEL_DEFS,
  OUTER_PARCEL_ORDER,
  parseRoadTileKey,
  ROAD_STYLES,
  STAFF_ROLES,
  STORAGE_LEVELS,
  worldToGridOrigin,
  worldToRectGridOrigin,
} from '../game/catalog';
import { formatHectares, formatRupiah } from '../game/format';
import { useGameStore } from '../game/store';
import {
  AnimalSpecies,
  BuildingLevel,
  CropId,
  CustomBuildingKind,
  FacilityId,
  FishSpecies,
  GridBuildingId,
  GridPlacement,
  NpcProfile,
  OuterParcelId,
  PenTier,
  SelectedEntity,
} from '../game/types';
import {
  createAnimalMesh,
  createBambooClump,
  createCloudMesh,
  createCoconutPalm,
  createConstructionOverlayMesh,
  createCropMesh,
  createCustomBuildingMesh,
  createDeliveryVehicleMesh,
  createEmpangDecor,
  createFacilityMesh,
  createFarmerMesh,
  createFarmhouseMesh,
  createFenceBox,
  createFishMesh,
  createIotAgriDroneMesh,
  createIotSensorStakeMesh,
  createIrrigationSystemMesh,
  createLongyamCoop,
  createLowPolyTree,
  createNpcHouseMesh,
  createNpcMesh,
  createOuterParcelMesh,
  createPalmEstateMesh,
  createPenShelter,
  createScarecrow,
  createStorageBuildingMesh,
  enableShadow,
  type DeliveryVehicleStyle,
  type NpcRole,
} from '../three/proceduralModels';
import {
  getSoilTexture,
  getTropicalGrassTexture,
  getVillagePathTexture,
  getWaterTexture,
} from '../three/textures';
import {
  Check,
  Compass,
  Eye,
  EyeOff,
  RotateCcw,
  RotateCw,
  Tag,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

interface FloatingLabelDef {
  key: string;
  pos: THREE.Vector3;
  text: string;
  sub?: string;
  accent?: 'ready' | 'warn' | 'locked' | 'normal';
  entity: SelectedEntity;
}

// Local offsets inside each zone group
const PLOT_LOCAL_OFFSETS: [number, number][] = Array.from({ length: 12 }, (_, idx) => {
  const col = idx % 4;
  const row = Math.floor(idx / 4);
  return [-3.3 + col * 2.2, -2.2 + row * 2.2];
});

const PEN_LOCAL_LAYOUT: Record<
  AnimalSpecies,
  { x: number; z: number; w: number; d: number }
> = {
  chicken: { x: -2.2, z: -1.9, w: 3.8, d: 3.0 },
  goat: { x: 2.2, z: -1.9, w: 3.8, d: 3.0 },
  cow: { x: 0, z: 1.8, w: 8.2, d: 3.1 },
};

const POND_LOCAL_OFFSETS: [number, number][] = [
  [-2.1, -1.7],
  [2.1, -1.7],
  [-2.1, 1.8],
  [2.1, 1.8],
];

const FACILITY_LOCAL_OFFSETS: Record<Exclude<FacilityId, 'pks'>, [number, number]> = {
  mill: [-3.0, -1.8],
  composter: [0, -1.8],
  kitchen: [3.0, -1.8],
  dairy: [-2.6, 1.7],
  smokehouse: [0.3, 1.7],
  biogas: [3.1, 1.7],
};

function tagEntity(obj: THREE.Object3D, entity: SelectedEntity, gridBuildingId?: GridBuildingId) {
  obj.traverse((child) => {
    child.userData.entity = entity;
    if (gridBuildingId) {
      child.userData.gridBuildingId = gridBuildingId;
    }
  });
}

function shortestAngleLerp(current: number, target: number, alpha: number): number {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + diff * alpha;
}

export const Scene3D: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const labelOverlayRef = useRef<HTMLDivElement | null>(null);
  const farmerPillRef = useRef<HTMLButtonElement | null>(null);
  const dragBadgeRef = useRef<HTMLDivElement | null>(null);
  const [touchBuildPreview, setTouchBuildPreview] = useState<{
    kind: CustomBuildingKind;
    gx: number;
    gz: number;
    rot: 0 | 1 | 2 | 3;
    w: number;
    h: number;
    worldX: number;
    worldZ: number;
    valid: boolean;
    reason: string;
  } | null>(null);
  const touchPreviewRef = useRef(touchBuildPreview);
  touchPreviewRef.current = touchBuildPreview;
  const cameraControlRef = useRef({
    yaw: Math.PI / 4,
    zoom: 1.0,
    targetX: 0,
    targetZ: -1.6,
  });

  const zoneLayout = useGameStore((s) => s.zoneLayout);
  const houseSlot = useGameStore((s) => s.houseSlot);
  const gridLayout = useGameStore((s) => s.gridLayout);
  const placedBuildings = useGameStore((s) => s.placedBuildings ?? []);
  const activeUpgrades = useGameStore((s) => s.activeUpgrades ?? []);
  const facilityLevels = useGameStore((s) => s.facilityLevels ?? {});
  const layoutEditMode = useGameStore((s) => s.layoutEditMode);
  const layoutTool = useGameStore((s) => s.layoutTool);
  const buildPaletteKind = useGameStore((s) => s.buildPaletteKind);
  const buildPaletteRot = useGameStore((s) => s.buildPaletteRot);
  const rotateBuildPalette = useGameStore((s) => s.rotateBuildPalette);
  const buyAndPlaceBuilding = useGameStore((s) => s.buyAndPlaceBuilding);
  const selectedLayoutBuilding = useGameStore((s) => s.selectedLayoutBuilding);
  const selectedCustomUid = useGameStore((s) => s.selectedCustomUid);
  const labelMode = useGameStore((s) => s.labelMode);
  const cycleLabelMode = useGameStore((s) => s.cycleLabelMode);
  const unrestPhase = useGameStore((s) => s.unrest?.phase ?? 'calm');
  const storageLevel = useGameStore((s) => s.storageLevel);
  const inventory = useGameStore((s) => s.inventory);
  const plots = useGameStore((s) => s.plots);
  const pens = useGameStore((s) => s.pens);
  const animals = useGameStore((s) => s.animals);
  const ponds = useGameStore((s) => s.ponds);
  const unlockedFacilities = useGameStore((s) => s.unlockedFacilities);
  const processingJobs = useGameStore((s) => s.processingJobs);
  const farmhouseTier = useGameStore((s) => s.farmhouse.tier);
  const palmEstate = useGameStore((s) => s.palmEstate);
  const outerParcels = useGameStore((s) => s.outerParcels);
  const staffList = useGameStore((s) => s.staff ?? []);
  const coopRoom = useGameStore((s) => s.coopRoom);
  const farmerStatusLabel = useGameStore((s) => s.farmer.statusLabel);
  const selected = useGameStore((s) => s.selected);
  const setSelected = useGameStore((s) => s.setSelected);
  const setActivePanel = useGameStore((s) => s.setActivePanel);

  const coords = computeZoneWorldCoords(zoneLayout, houseSlot, gridLayout);
  const activeGridLayout: Record<GridBuildingId, GridPlacement> =
    gridLayout ?? buildGridLayoutFromLegacy(zoneLayout, houseSlot);
  const storageUsed = Object.values(inventory).reduce((a, b) => a + (b ?? 0), 0);
  const bBonuses = computeCustomBuildingBonuses(placedBuildings, activeUpgrades);
  const storageCap =
    (STORAGE_LEVELS[storageLevel] ?? STORAGE_LEVELS[1]).capacity + bBonuses.storageBonus;
  const labels: FloatingLabelDef[] = [];

  if (layoutEditMode) {
    // Cities: Skylines Grid Edit Mode: show crisp W×H footprint badges on all core + custom buildings!
    GRID_BUILDING_ORDER.forEach((bid) => {
      const def = GRID_BUILDINGS[bid];
      const placement = activeGridLayout[bid] ?? DEFAULT_GRID_LAYOUT[bid];
      const fp = getEffectiveFootprint(bid, placement.rot ?? 0);
      const [wx, wz] = gridToWorldCenter(bid, placement);
      labels.push({
        key: `grid_${bid}`,
        pos: new THREE.Vector3(wx, bid === 'house' ? 3.2 : 2.35, wz),
        text: `${def.emoji} ${def.name} (${fp.w}×${fp.h})`,
        sub: `Grid (${placement.gx}, ${placement.gz}) • Drag untuk geser`,
        accent: selectedLayoutBuilding === bid ? 'ready' : 'normal',
        entity: null,
      });
    });
    placedBuildings.forEach((pb) => {
      const def = CUSTOM_BUILDINGS[pb.kind];
      if (!def) return;
      const fp = getCustomBuildingFootprint(pb.kind, pb.rot);
      const [wx, wz] = customBuildingWorldCenter(pb.kind, pb.gx, pb.gz, pb.rot);
      labels.push({
        key: `grid_custom_${pb.uid}`,
        pos: new THREE.Vector3(wx, 2.3, wz),
        text: `${def.emoji} ${def.name} (${fp.w}×${fp.h})`,
        sub: `Grid (${pb.gx}, ${pb.gz}) • Drag / Putar`,
        accent: selectedCustomUid === pb.uid ? 'ready' : 'normal',
        entity: null,
      });
    });
  } else {
  // 1. Farmer's House pill (moves with gridLayout!)
  labels.push({
    key: 'farmhouse',
    pos: new THREE.Vector3(
      coords.housePos[0],
      farmhouseTier === 1 ? 2.95 : 3.7,
      coords.housePos[1]
    ),
    text: `🏡 Rumah Lv.${farmhouseTier}`,
    sub: HOUSE_TIERS[farmhouseTier].name,
    accent: 'normal',
    entity: { kind: 'house' },
  });

  // 1b. Harvest Storage Building pill
  labels.push({
    key: 'storage_building',
    pos: new THREE.Vector3(coords.storagePos[0], 2.25, coords.storagePos[1]),
    text: `📦 Gudang Lv.${storageLevel}`,
    sub: `${storageUsed}/${storageCap} Item`,
    accent: storageUsed >= storageCap * 0.9 ? 'warn' : 'normal',
    entity: { kind: 'storage' },
  });

  // 2. Palm Oil Estate pill
  labels.push({
    key: 'palm_estate',
    pos: new THREE.Vector3(coords.palmPos[0], palmEstate.unlocked ? 2.6 : 1.45, coords.palmPos[1]),
    text: palmEstate.unlocked
      ? `🌴 Kebun Sawit (${formatHectares(palmEstate.hectares)})`
      : '🌴 Lahan Sawit (Lv.5)',
    sub: !palmEstate.unlocked
      ? 'Buka Menuju Bos Sawit'
      : palmEstate.harvestProgress >= 100
        ? 'Panen & Ekspor CPO!'
        : `PKS Lv.${palmEstate.pksLevel} • ${Math.floor(palmEstate.harvestProgress)}%`,
    accent: !palmEstate.unlocked
      ? 'locked'
      : palmEstate.harvestProgress >= 100
        ? 'ready'
        : 'normal',
    entity: { kind: 'palm' },
  });

  // 3. Farm zone pill
  const readyPlots = plots.filter((p) => p.unlocked && p.cropId && p.progress >= 100);
  if (readyPlots.length > 0) {
    const first = readyPlots[0];
    const [px, pz] = coords.plots[first.id];
    labels.push({
      key: 'zone_farm_ready',
      pos: new THREE.Vector3(px, 1.35, pz),
      text: `🌾 Panen Siap (${readyPlots.length})`,
      accent: 'ready',
      entity: { kind: 'plot', id: first.id },
    });
  } else {
    labels.push({
      key: 'zone_farm',
      pos: new THREE.Vector3(coords.farmCenter[0], 1.35, coords.farmCenter[1]),
      text: '🌱 Perkebunan',
      sub: `${plots.filter((p) => p.unlocked).length}/12 Petak`,
      accent: 'normal',
      entity: { kind: 'plot', id: 0 },
    });
  }

  // 4. Livestock pens pills
  (['chicken', 'goat', 'cow'] as AnimalSpecies[]).forEach((sp) => {
    const layout = coords.pens[sp];
    const list = animals.filter((a) => a.species === sp);
    const readyCount = list.filter((a) => a.produceProgress >= 100).length;
    const hungryCount = list.filter((a) => a.hunger < 30).length;
    const def = ANIMALS[sp];
    labels.push({
      key: `pen_${sp}`,
      pos: new THREE.Vector3(layout.x, 1.55 + (pens[sp].tier - 1) * 0.25, layout.z),
      text: `${def.emoji} ${def.name} T${pens[sp].tier} (${list.length}/${pens[sp].capacity})`,
      sub:
        readyCount > 0
          ? `Siap Ambil (${readyCount})`
          : hungryCount > 0
            ? `Lapar (${hungryCount})`
            : undefined,
      accent: readyCount > 0 ? 'ready' : hungryCount > 0 ? 'warn' : 'normal',
      entity: { kind: 'pen', species: sp },
    });
  });

  // 5. Ponds / Longyam pills
  ponds.forEach((pond) => {
    const [px, pz] = coords.ponds[pond.id];
    if (!pond.unlocked && pond.id > 1) return;
    const chickenReady = pond.hasLongyam && (pond.longyamChickenProgress ?? 0) >= 100;
    if (!pond.unlocked) {
      labels.push({
        key: `pond_${pond.id}`,
        pos: new THREE.Vector3(px, 1.0, pz),
        text: `🔒 Empang #${pond.id + 1}`,
        sub: `Rp ${pond.unlockCost}`,
        accent: 'locked',
        entity: { kind: 'pond', id: pond.id },
      });
    } else if (pond.fishSpecies) {
      const def = FISH[pond.fishSpecies];
      const fishReady = pond.progress >= 100;
      const anyReady = fishReady || chickenReady;
      const subText =
        fishReady && chickenReady
          ? '🐟🐔 Ikan & Ayam Siap!'
          : fishReady
            ? '🐟 Ikan Siap Panen!'
            : chickenReady
              ? '🐔 Ayam Longyam Siap!'
              : `${pond.hasLongyam ? `🐔${Math.floor(pond.longyamChickenProgress ?? 0)}% • ` : ''}${Math.floor(pond.progress)}%`;
      labels.push({
        key: `pond_${pond.id}`,
        pos: new THREE.Vector3(px, pond.hasLongyam ? 2.15 : 1.05, pz),
        text: `${pond.hasLongyam ? '🐔' : ''}${def.emoji} ${def.name}`,
        sub: subText,
        accent: anyReady ? 'ready' : 'normal',
        entity: { kind: 'pond', id: pond.id },
      });
    } else {
      labels.push({
        key: `pond_${pond.id}`,
        pos: new THREE.Vector3(px, pond.hasLongyam ? 2.1 : 1.0, pz),
        text: `${pond.hasLongyam ? '🐔💧 Longyam' : '💧 Empang'} #${pond.id + 1}`,
        sub: chickenReady
          ? '🐔 Ayam Siap Panen!'
          : pond.hasLongyam
            ? `Ayam ${Math.floor(pond.longyamChickenProgress ?? 0)}% • Ikan Kosong`
            : 'Kosong',
        accent: chickenReady ? 'ready' : 'normal',
        entity: { kind: 'pond', id: pond.id },
      });
    }
  });

  // 6. Processing facilities pills (excluding pks which is shown on Palm Estate)
  (Object.keys(FACILITY_LOCAL_OFFSETS) as Exclude<FacilityId, 'pks'>[]).forEach(
    (fid) => {
      const [fx, fz] = coords.facilities[fid];
      const fac = FACILITIES[fid];
      const unlocked = unlockedFacilities[fid];
      const jobs = processingJobs.filter((j) => j.facilityId === fid);
      const readyJob = jobs.find((j) => j.progress >= 100);
      labels.push({
        key: `fac_${fid}`,
        pos: new THREE.Vector3(fx, unlocked ? 2.1 : 1.05, fz),
        text: unlocked
          ? `${fac.emoji} ${fac.name} Lv.${facilityLevels[fid] ?? 1}`
          : `${fac.emoji} ${fac.name}`,
        sub: !unlocked
          ? `Lv.${fac.minLevel} • Rp ${fac.unlockCost}`
          : readyJob
            ? 'Hasil Siap!'
            : jobs.length > 0
              ? `Proses ${Math.floor(jobs[0].progress)}%`
              : undefined,
        accent: !unlocked ? 'locked' : readyJob ? 'ready' : 'normal',
        entity: { kind: 'facility', id: fid },
      });
    }
  );

  // 7. Outer Expansion Parcels pills (Ring 1 when locked; Ring 2 appears once Ring 1 side is unlocked!)
  OUTER_PARCEL_ORDER.forEach((pid) => {
    const parcel = outerParcels[pid];
    if (!parcel || parcel.unlocked) return;
    const req = OUTER_PARCEL_DEFS[pid].requires;
    if (req && !outerParcels[req]?.unlocked) return;
    const [ox, oz] = OUTER_PARCEL_COORDS[pid];
    labels.push({
      key: `outer_${pid}`,
      pos: new THREE.Vector3(ox, 1.35, oz),
      text: `🔓 ${parcel.name.split(' (')[0]}`,
      sub: `Beli ${formatRupiah(parcel.unlockCost)}`,
      accent: 'locked',
      entity: { kind: 'outer_parcel', id: pid },
    });
  });

  // 7b. Custom Purchased Buildings pills (shown in 'all' mode)
  placedBuildings.forEach((pb) => {
    const def = CUSTOM_BUILDINGS[pb.kind];
    if (!def) return;
    const [wx, wz] = customBuildingWorldCenter(pb.kind, pb.gx, pb.gz, pb.rot);
    labels.push({
      key: `custom_${pb.uid}`,
      pos: new THREE.Vector3(wx, 2.35, wz),
      text: `${def.emoji} ${def.name} Lv.${pb.level ?? 1}`,
      sub: def.effectText,
      accent: 'normal',
      entity: { kind: 'custom_building', uid: pb.uid },
    });
  });

  // 7b2. Autonomous Employee Houses (Kampung Pegawai) pills
  staffList.forEach((st) => {
    if (st.houseLevel <= 0) return;
    const [hx, hz] = NPC_HOUSE_VILLAGE_SLOTS[st.houseSlotIdx % NPC_HOUSE_VILLAGE_SLOTS.length];
    labels.push({
      key: `npc_house_${st.id}`,
      pos: new THREE.Vector3(hx, 2.35, hz),
      text: `🏡 Rumah ${st.name.split(' ').slice(0, 2).join(' ')}`,
      sub: `Lv.${st.houseLevel} • ${STAFF_ROLES[st.role].title}`,
      accent: 'normal',
      entity: { kind: 'npc_house', staffId: st.id },
    });
  });

  // 7c. Active Timed Upgrade Countdown Pills (ALWAYS visible in 'smart' & 'all' modes — click to ⚡ Boost Time!)
  activeUpgrades.forEach((task) => {
    let px = 0;
    let pz = 0;
    let entity: SelectedEntity = null;
    if (task.target.kind === 'house') {
      [px, pz] = coords.housePos;
      entity = { kind: 'house' };
    } else if (task.target.kind === 'storage') {
      [px, pz] = coords.storagePos;
      entity = { kind: 'storage' };
    } else if (task.target.kind === 'pen') {
      px = coords.pens[task.target.species].x;
      pz = coords.pens[task.target.species].z;
      entity = { kind: 'pen', species: task.target.species };
    } else if (task.target.kind === 'facility') {
      [px, pz] = coords.facilities[task.target.id];
      entity = { kind: 'facility', id: task.target.id };
    } else if (task.target.kind === 'pks') {
      [px, pz] = coords.palmPos;
      entity = { kind: 'palm' };
    } else if (task.target.kind === 'custom_building') {
      const targetUid = task.target.uid;
      const pb = placedBuildings.find((b) => b.uid === targetUid);
      if (!pb) return;
      [px, pz] = customBuildingWorldCenter(pb.kind, pb.gx, pb.gz, pb.rot);
      entity = { kind: 'custom_building', uid: pb.uid };
    }
    labels.push({
      key: `upg_${task.id}`,
      pos: new THREE.Vector3(px, 3.05, pz),
      text: `🔨 Upgrade Lv.${task.toLevel} • ${formatCountdown(task.remainingSeconds)}`,
      sub: `${task.emoji} ${task.label} • Klik untuk ⚡ Boost`,
      accent: 'warn',
      entity,
    });
  });
  } // end if (!layoutEditMode)

  // 8. Co-op Friend Helper floating pills (when online friends are in room)
  const coopFriends = (coopRoom?.members ?? []).slice(0, 3);
  const friendOverlayRef = useRef<HTMLDivElement | null>(null);

  const visibleLabels: FloatingLabelDef[] = layoutEditMode
    ? labelMode === 'hidden' || layoutTool !== 'move'
      ? []
      : labels
    : labelMode === 'hidden'
      ? []
      : labelMode === 'smart'
        ? labels.filter((l) => l.accent === 'ready' || l.accent === 'warn')
        : labels;

  const labelsRef = useRef<FloatingLabelDef[]>(visibleLabels);
  labelsRef.current = visibleLabels;

  // Keep touch build placement preview synced when switching tool, building kind, or rotating!
  useEffect(() => {
    if (!layoutEditMode || layoutTool !== 'build') {
      setTouchBuildPreview(null);
      return;
    }
    const prev = touchPreviewRef.current;
    if (!prev) return;
    const state = useGameStore.getState();
    const def = CUSTOM_BUILDINGS[buildPaletteKind];
    const fp = getCustomBuildingFootprint(buildPaletteKind, buildPaletteRot);
    const curGrid =
      state.gridLayout ?? buildGridLayoutFromLegacy(state.zoneLayout, state.houseSlot);
    const curPlaced = state.placedBuildings ?? [];
    const check = checkRectPlacement(
      curGrid,
      curPlaced,
      state.outerParcels,
      prev.gx,
      prev.gz,
      fp.w,
      fp.h
    );
    const [worldX, worldZ] = customBuildingWorldCenter(
      buildPaletteKind,
      prev.gx,
      prev.gz,
      buildPaletteRot
    );
    const sameCount = curPlaced.filter((b) => b.kind === buildPaletteKind).length;
    let valid = check.valid;
    let reason = `✓ Siap bangun • ${formatRupiah(def.cost)}`;
    if (state.level < def.minLevel) {
      valid = false;
      reason = `🔒 Terbuka mulai Lv.${def.minLevel}`;
    } else if (sameCount >= def.maxCount) {
      valid = false;
      reason = `✗ Batas maks (${def.maxCount} unit) tercapai`;
    } else if (state.coins < def.cost) {
      valid = false;
      reason = `✗ Koin kurang (${formatRupiah(def.cost)})`;
    } else if (!check.valid) {
      reason = check.outOfBounds
        ? '✗ Area belum terbuka (beli kavling!)'
        : `✗ Tabrakan dengan ${check.collidedLabel}!`;
    }
    setTouchBuildPreview({
      kind: buildPaletteKind,
      gx: prev.gx,
      gz: prev.gz,
      rot: buildPaletteRot,
      w: fp.w,
      h: fp.h,
      worldX,
      worldZ,
      valid,
      reason,
    });
  }, [layoutEditMode, layoutTool, buildPaletteKind, buildPaletteRot]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#344530');

    const aspect = container.clientWidth / Math.max(1, container.clientHeight);
    const getFrustum = (a: number) => (a < 1.15 ? 28.5 : a < 1.45 ? 24.5 : 21.5);
    let frustum = getFrustum(aspect);
    const camera = new THREE.OrthographicCamera(
      (-frustum * aspect) / 2,
      (frustum * aspect) / 2,
      frustum / 2,
      -frustum / 2,
      0.1,
      120
    );

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight('#fff8e6', '#4a6642', 0.92);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fff2d6', 1.35);
    sun.position.set(16, 26, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 65;
    const d = 19;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    // Outer lush Nusantara meadow plane
    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 110),
      new THREE.MeshStandardMaterial({
        map: getTropicalGrassTexture(22, 22),
        color: '#88aa75',
        roughness: 0.95,
      })
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.35;
    outerGround.receiveShadow = true;
    scene.add(outerGround);

    // Solid 48x48 Outer Expansion Perimeter Apron (100% NGOTAK — ZERO hollow corners or "+" cutouts!)
    const outerApronRim = new THREE.Mesh(
      new THREE.BoxGeometry(48.8, 0.24, 48.8),
      new THREE.MeshStandardMaterial({ color: '#2c3d25', roughness: 0.92 })
    );
    outerApronRim.position.set(0, -0.24, -2.0);
    outerApronRim.receiveShadow = true;
    const outerApronGrass = new THREE.Mesh(
      new THREE.BoxGeometry(48.0, 0.14, 48.0),
      new THREE.MeshStandardMaterial({ color: '#4c703a', roughness: 0.94 })
    );
    outerApronGrass.position.set(0, -0.14, -2.0);
    outerApronGrass.receiveShadow = true;
    scene.add(outerApronRim, outerApronGrass);

    // Unified Solid Rectangular Compound Slab (dynamically resizes from 24x24 -> 30x24 -> 30x30 -> 36x36 with ZERO interior divider lines!)
    const compoundRim = new THREE.Mesh(
      new THREE.BoxGeometry(1, 0.44, 1),
      new THREE.MeshStandardMaterial({ color: '#3b2c1e', roughness: 0.88 })
    );
    compoundRim.position.set(0, -0.15, -2.0);
    compoundRim.receiveShadow = true;
    scene.add(compoundRim);

    const compoundGrassMat = new THREE.MeshStandardMaterial({
      map: getTropicalGrassTexture(8, 8),
      roughness: 0.92,
    });
    const compoundGrass = new THREE.Mesh(
      new THREE.BoxGeometry(1, 0.16, 1),
      compoundGrassMat
    );
    compoundGrass.position.set(0, 0, -2.0);
    compoundGrass.receiveShadow = true;
    scene.add(compoundGrass);

    const syncUnifiedLandSlab = (outer: typeof useGameStore.getState extends () => infer S ? S extends { outerParcels: infer P } ? P : never : never) => {
      const b = getGridBounds(outer);
      const cx = GRID_ORIGIN_X + (b.minX + b.maxX) / 2;
      const cz = GRID_ORIGIN_Z + (b.minZ + b.maxZ) / 2;
      compoundGrass.scale.set(b.width, 1, b.height);
      compoundGrass.position.set(cx, 0, cz);
      compoundRim.scale.set(b.width + 0.65, 1, b.height + 0.65);
      compoundRim.position.set(cx, -0.15, cz);
      if (compoundGrassMat.map) {
        compoundGrassMat.map.repeat.set(b.width / 3, b.height / 3);
      }
      // Hide outer expansion apron completely once all 8 parcels are unlocked (full 48x48!)
      const allOpen = b.width >= 48 && b.height >= 48;
      outerApronRim.visible = !allOpen;
      outerApronGrass.visible = !allOpen;
    };
    syncUnifiedLandSlab(useGameStore.getState().outerParcels);

    // Dynamic Player-Editable Expandable Road Network (up to 36x36 = 1296 instances!)
    const maxRoadInstances = (GRID_MAX - GRID_MIN) * (GRID_MAX - GRID_MIN);
    const roadTex = getVillagePathTexture(1, 1);
    // Exact 0.998 cell width & distinct top height (0.112) prevents road-to-road seam & deck Z-fighting!
    const roadTileGeo = new THREE.BoxGeometry(0.998, 0.044, 0.998);
    const roadTileMat = new THREE.MeshStandardMaterial({
      map: roadTex,
      color: '#ffffff',
      roughness: 0.88,
    });
    const roadInstancedMesh = new THREE.InstancedMesh(
      roadTileGeo,
      roadTileMat,
      maxRoadInstances
    );
    roadInstancedMesh.receiveShadow = true;
    roadInstancedMesh.count = 0;
    scene.add(roadInstancedMesh);

    // Optional yellow center dots/dashes when Road Style = 'asphalt'
    const roadStripeMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.14, 0.015, 0.42),
      new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.6 }),
      maxRoadInstances
    );
    roadStripeMesh.count = 0;
    roadStripeMesh.visible = false;
    scene.add(roadStripeMesh);

    const roadMatrixDummy = new THREE.Object3D();
    let lastRoadSig = '';

    // Interactive 1x1 Road Brush Hover Cursor (Cities: Skylines Road Paint/Erase Tool!)
    const roadCursorGroup = new THREE.Group();
    roadCursorGroup.visible = false;
    const roadCursorFill = new THREE.Mesh(
      new THREE.PlaneGeometry(0.96, 0.96),
      new THREE.MeshBasicMaterial({
        color: '#22c55e',
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      })
    );
    roadCursorFill.rotation.x = -Math.PI / 2;
    const roadCursorOutline = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 0.1, 1)),
      new THREE.LineBasicMaterial({ color: '#86efac' })
    );
    roadCursorGroup.add(roadCursorFill, roadCursorOutline);
    roadCursorGroup.position.y = 0.205;
    scene.add(roadCursorGroup);

    // Surrounding Nusantara tropical flora (placed outside full 36x36 expanded perimeter!)
    const palmCoords: [number, number, number, number][] = [
      [-21.2, -16.5, 1.2, 0.4],
      [-7.2, -23.0, 1.25, 1.8],
      [8.2, -22.6, 1.15, -0.7],
      [21.0, -11.8, 1.2, 2.2],
      [-21.4, 9.2, 1.15, -1.2],
      [20.8, 11.6, 1.2, 0.9],
    ];
    for (const [tx, tz, sc, rot] of palmCoords) {
      const palm = createCoconutPalm(sc);
      palm.position.set(tx, -0.35, tz);
      palm.rotation.y = rot;
      scene.add(palm);
    }

    for (const [bx, bz, sc] of [
      [-15.2, -22.4, 1.1],
      [21.4, -1.2, 1.15],
      [-21.2, -2.5, 1.05],
      [3.5, 18.8, 1.1],
    ] as [number, number, number][]) {
      const b = createBambooClump(sc);
      b.position.set(bx, -0.35, bz);
      scene.add(b);
    }

    for (const [tx, tz, sc] of [
      [-20.5, 17.8, 1.25],
      [19.8, -21.0, 1.15],
      [20.8, 4.8, 1.1],
    ] as [number, number, number][]) {
      const tree = createLowPolyTree(sc);
      tree.position.set(tx, -0.35, tz);
      scene.add(tree);
    }

    const clickables: THREE.Object3D[] = [];
    const gridDraggables: THREE.Object3D[] = [];

    const initStoreState = useGameStore.getState();
    const initCoords = computeZoneWorldCoords(
      initStoreState.zoneLayout,
      initStoreState.houseSlot,
      initStoreState.gridLayout
    );

    // Movable Farmer's House (5x4 grid footprint)
    const houseHolder = new THREE.Group();
    houseHolder.position.set(initCoords.housePos[0], 0.08, initCoords.housePos[1]);
    houseHolder.rotation.y = initCoords.houseRot;
    tagEntity(houseHolder, { kind: 'house' }, 'house');
    scene.add(houseHolder);
    clickables.push(houseHolder);
    gridDraggables.push(houseHolder);
    let lastHouseSignature = '';

    // Movable Harvest Storage Warehouse (4x3 grid footprint)
    const storageHolder = new THREE.Group();
    storageHolder.position.set(initCoords.storagePos[0], 0.08, initCoords.storagePos[1]);
    storageHolder.rotation.y = initCoords.storageRot;
    tagEntity(storageHolder, { kind: 'storage' }, 'storage');
    scene.add(storageHolder);
    clickables.push(storageHolder);
    gridDraggables.push(storageHolder);
    let lastStorageLevel = -1;

    // Movable Endgame Palm Oil Estate & PKS (7x4 grid footprint)
    const palmHolder = new THREE.Group();
    palmHolder.position.set(initCoords.palmPos[0], 0.08, initCoords.palmPos[1]);
    tagEntity(palmHolder, { kind: 'palm' }, 'palm');
    scene.add(palmHolder);
    clickables.push(palmHolder);
    gridDraggables.push(palmHolder);
    let lastPalmSignature = '';

    // Outer Expansion Parcels (West, East, South, North)
    interface OuterParcelVisual {
      id: OuterParcelId;
      holder: THREE.Group;
      sig: string;
    }
    const outerParcelVisuals: OuterParcelVisual[] = [];
    OUTER_PARCEL_ORDER.forEach((pid) => {
      const [ox, oz] = OUTER_PARCEL_COORDS[pid];
      const holder = new THREE.Group();
      holder.position.set(ox, 0.0, oz);
      tagEntity(holder, { kind: 'outer_parcel', id: pid });
      scene.add(holder);
      clickables.push(holder);
      outerParcelVisuals.push({ id: pid, holder, sig: '' });
    });

    // Dynamic Container for Player-Purchased Custom Buildings!
    const customBuildingsGroup = new THREE.Group();
    scene.add(customBuildingsGroup);
    clickables.push(customBuildingsGroup);
    gridDraggables.push(customBuildingsGroup);
    const customVisualMap = new Map<
      string,
      {
        kind: CustomBuildingKind;
        level: BuildingLevel;
        holder: THREE.Group;
        padGroup: THREE.Group;
        padFill: THREE.Mesh;
        padOutline: THREE.LineSegments;
      }
    >();

    // Dynamic Container for 3D Construction Scaffolding & Hammering Builders!
    const constructionGroup = new THREE.Group();
    scene.add(constructionGroup);
    const constructionMap = new Map<string, THREE.Group>();

    // Dynamic Role-Appropriate Nusantara 3D NPCs (Clickable + Collision-Free Organic Road Patrol & Social Idle!)
    interface ActiveNpc {
      id: string;
      role: NpcRole;
      profile: NpcProfile;
      mesh: THREE.Group;
      ring: THREE.Mesh;
      waypoints: [number, number][];
      socialWaypoints: [number, number][];
      wpIndex: number;
      currentDest: [number, number];
      path: [number, number][];
      pathIdx: number;
      x: number;
      z: number;
      rot: number;
      waitTimer: number;
      baseSpeed: number;
      speed: number;
      walkPhase: number;
      idleMode: 'inspect' | 'work' | 'wave' | 'rest';
      idleBaseRot: number;
    }
    const npcGroup = new THREE.Group();
    scene.add(npcGroup);
    clickables.push(npcGroup);
    const npcMap = new Map<string, ActiveNpc>();
    let lastNpcSig = '';

    // Smooth 3D Logistics Delivery Vehicles (Strict Road-Only + Pedestrian Yielding + Mobil Distribusi MBG!)
    interface ActiveDeliveryVehicle {
      id: string;
      style: DeliveryVehicleStyle;
      mesh: THREE.Group;
      state: 'cooldown' | 'entering' | 'loading' | 'departing';
      x: number;
      z: number;
      rot: number;
      curSpeed: number;
      maxSpeed: number;
      wheelAngle: number;
      path: [number, number][];
      pathIdx: number;
      spawnPos: [number, number];
      exitPos: [number, number];
      entryGateSide: 'west' | 'east' | 'north' | 'south';
      dockCell: [number, number];
      loadElapsed: number;
      loadDuration: number;
      cooldownTimer: number;
      yieldTimer: number;
      bypassPersonTimer: number;
      fadeOutAbort: number;
      laneOffset: number;
    }
    const deliveryGroup = new THREE.Group();
    scene.add(deliveryGroup);
    clickables.push(deliveryGroup);

    const makeVehicleAgent = (
      id: string,
      style: DeliveryVehicleStyle,
      maxSpeed: number,
      initialCooldown: number
    ): ActiveDeliveryVehicle => {
      const mesh = createDeliveryVehicleMesh(style);
      const hitbox = new THREE.Mesh(
        new THREE.BoxGeometry(1.25, 1.25, 2.35),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false })
      );
      hitbox.position.y = 0.65;
      mesh.add(hitbox);
      tagEntity(mesh, { kind: 'world_info', infoId: 'delivery_truck' });
      mesh.visible = false;
      deliveryGroup.add(mesh);
      return {
        id,
        style,
        mesh,
        state: 'cooldown',
        x: -32,
        z: 0.5,
        rot: Math.PI / 2,
        curSpeed: 0,
        maxSpeed,
        wheelAngle: 0,
        path: [],
        pathIdx: 0,
        spawnPos: [-32, 0.5],
        exitPos: [32, 0.5],
        entryGateSide: 'west',
        dockCell: [11, 13],
        loadElapsed: 0,
        loadDuration: style === 'box_truck' ? 6.4 : 4.6,
        cooldownTimer: initialCooldown,
        yieldTimer: 0,
        bypassPersonTimer: 0,
        fadeOutAbort: 0,
        laneOffset: 0.24,
      };
    };

    const deliveryVehicles: ActiveDeliveryVehicle[] = [
      makeVehicleAgent('veh_cargo', 'cargo_pickup', 4.1, 0.5), // Pick-Up Ekspedisi Pasar -> Kompleks Olahan & Gudang!
      makeVehicleAgent('veh_kopdes', 'pickup', 3.85, 2.8), // Truk KOPDES Merah Putih -> KHUSUS Gedung Koperasi Desa!
      makeVehicleAgent('veh_mbg', 'box_truck', 3.75, 4.6), // Mobil Box MBG (BGN) -> KHUSUS Dapur SPPG MBG!
      makeVehicleAgent('veh_tanker', 'tanker', 3.55, 8.5), // Truk Tangki -> Pabrik Susu & Kebun Sawit CPO!
    ];
    let deliveryDispatchCounter = 0;

    // Kampung Rumah Pegawai -> Komplek Perumahan Warga Nusantara (Gapura, Pos Ronda, Taman Komplek, Lampu Jalan & Warga Hidup!)
    const villageAvenueGroup = new THREE.Group();
    const villageLawn = new THREE.Mesh(
      new THREE.BoxGeometry(39.6, 0.14, 5.8),
      new THREE.MeshStandardMaterial({ color: '#4d8c37', roughness: 0.92 })
    );
    villageLawn.position.set(0, -0.02, 25.4);
    villageLawn.receiveShadow = true;
    const villageRoad = new THREE.Mesh(
      new THREE.BoxGeometry(38.6, 0.1, 1.55),
      new THREE.MeshStandardMaterial({ map: getVillagePathTexture(18, 1), roughness: 0.9 })
    );
    villageRoad.position.set(0, 0.04, 23.05);
    villageRoad.receiveShadow = true;
    const villageConnector = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.1, 3.0),
      new THREE.MeshStandardMaterial({ map: getVillagePathTexture(1, 2), roughness: 0.9 })
    );
    villageConnector.position.set(0, 0.04, 21.6);
    villageAvenueGroup.add(villageLawn, villageRoad, villageConnector);

    // Individual house driveway aprons & ornamental hedges so the komplek feels like a real neighborhood!
    const drivewayMat = new THREE.MeshStandardMaterial({ color: '#a8a29e', roughness: 0.9 });
    const hedgeMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.9 });
    NPC_HOUSE_VILLAGE_SLOTS.forEach(([sx]) => {
      const apron = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.06, 0.95), drivewayMat);
      apron.position.set(sx, 0.045, 24.15);
      apron.receiveShadow = true;
      const bushL = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), hedgeMat);
      bushL.position.set(sx - 1.15, 0.24, 24.1);
      const bushR = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), hedgeMat);
      bushR.position.set(sx + 1.15, 0.24, 24.1);
      villageAvenueGroup.add(apron, bushL, bushR);
    });

    // Gapura Komplek Nusantara at entrance (x = 0, z = 22.15)
    const gapuraPillarMat = new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.78 });
    const gapuraGoldMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.5 });
    const gapL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.0, 0.26), gapuraPillarMat);
    gapL.position.set(-1.3, 1.05, 22.15);
    const gapR = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.0, 0.26), gapuraPillarMat);
    gapR.position.set(1.3, 1.05, 22.15);
    const gapBeam = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.3, 0.34), gapuraPillarMat);
    gapBeam.position.set(0, 2.05, 22.15);
    const gapTrim = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.1, 0.4), gapuraGoldMat);
    gapTrim.position.set(0, 2.24, 22.15);
    villageAvenueGroup.add(gapL, gapR, gapBeam, gapTrim);

    // Pos Ronda / Pos Kamling Komplek (West flank: x = -18.2, z = 25.0)
    const posRonda = new THREE.Group();
    const posFloor = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.16, 1.5),
      new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.88 })
    );
    posFloor.position.y = 0.12;
    posRonda.add(posFloor);
    const postMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.85 });
    for (const [px, pz] of [[-0.68, -0.58], [0.68, -0.58], [-0.68, 0.58], [0.68, 0.58]]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.25, 0.1), postMat);
      p.position.set(px, 0.8, pz);
      posRonda.add(p);
    }
    const posRoof = new THREE.Mesh(
      new THREE.ConeGeometry(1.45, 0.65, 4),
      new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.78 })
    );
    posRoof.rotation.y = Math.PI / 4;
    posRoof.position.y = 1.72;
    const posLantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 1.2 })
    );
    posLantern.position.set(0, 1.32, 0);
    posRonda.add(posRoof, posLantern);
    posRonda.position.set(-18.2, 0.04, 25.0);
    villageAvenueGroup.add(posRonda);

    // Taman Komplek & Bangku Taman (East flank: x = 18.2, z = 25.1)
    const parkTree = createLowPolyTree(0.95);
    parkTree.position.set(18.5, 0.05, 25.7);
    const parkBench = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.24, 0.42),
      new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.85 })
    );
    parkBench.position.set(17.9, 0.22, 24.4);
    const flowerColors = ['#f43f5e', '#facc15', '#ec4899', '#a855f7'];
    flowerColors.forEach((fc, fi) => {
      const fl = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.15, 0),
        new THREE.MeshStandardMaterial({ color: fc, roughness: 0.75 })
      );
      fl.position.set(17.5 + fi * 0.36, 0.16, 25.05 + (fi % 2) * 0.3);
      villageAvenueGroup.add(fl);
    });
    villageAvenueGroup.add(parkTree, parkBench);

    const villageLampBulbs: THREE.Mesh[] = [];
    for (const lx of [-15, -10, -5, 5, 10, 15]) {
      const lampPost = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.06, 1.5, 6),
        new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.6 })
      );
      lampPost.position.set(lx, 0.8, 22.25);
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 8, 8),
        new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 1.0 })
      );
      bulb.position.set(lx, 1.58, 22.25);
      villageLampBulbs.push(bulb);
      villageAvenueGroup.add(lampPost, bulb);
    }
    scene.add(villageAvenueGroup);
    tagEntity(villageAvenueGroup, { kind: 'world_info', infoId: 'village_avenue' });
    clickables.push(villageAvenueGroup);

    const npcHousesGroup = new THREE.Group();
    scene.add(npcHousesGroup);
    clickables.push(npcHousesGroup);
    const npcHouseMap = new Map<string, { level: number; mesh: THREE.Group }>();

    // Dynamic Living Komplek Perumahan Resident NPCs (strolling, jogging, visiting neighbor porches, hanging out at Pos Ronda & Taman!)
    interface KomplekResident {
      id: string;
      profile: NpcProfile;
      mesh: THREE.Group;
      ring: THREE.Mesh;
      x: number;
      z: number;
      rot: number;
      isJogger: boolean;
      baseSpeed: number;
      speed: number;
      walkPhase: number;
      waitTimer: number;
      idleMode: 'chat' | 'yard' | 'stroll_look' | 'wave';
      idleBaseRot: number;
      subQueue: [number, number][];
    }
    const komplekNpcGroup = new THREE.Group();
    scene.add(komplekNpcGroup);
    clickables.push(komplekNpcGroup);
    const komplekNpcMap = new Map<string, KomplekResident>();
    let lastKomplekSig = '';

    // Smart Farming 3D IoT Visuals (Quadcopter Agri-Drone + Landing Pad + Moisture/Telemetry Sensors + Smart Grid!)
    const iotGroup = new THREE.Group();
    scene.add(iotGroup);
    clickables.push(iotGroup);
    const agriDrone = createIotAgriDroneMesh();
    agriDrone.visible = false;
    tagEntity(agriDrone, { kind: 'world_info', infoId: 'agri_drone' });
    iotGroup.add(agriDrone);

    const droneDockPad = new THREE.Group();
    const padBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.74, 0.12, 16),
      new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.6 })
    );
    padBase.position.y = 0.06;
    const padRing = new THREE.Mesh(
      new THREE.RingGeometry(0.46, 0.56, 16),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', side: THREE.DoubleSide })
    );
    padRing.rotation.x = -Math.PI / 2;
    padRing.position.y = 0.13;
    droneDockPad.add(padBase, padRing);
    droneDockPad.visible = false;
    tagEntity(droneDockPad, { kind: 'world_info', infoId: 'agri_drone' });
    iotGroup.add(droneDockPad);
    let droneCurAlt = 0.28;
    const droneFlight = {
      initialized: false,
      x: 0,
      z: 0,
      rot: 0,
      pitch: 0,
      phase: 'transit' as 'transit' | 'orbit_scan',
      targetKey: '',
      targetX: 0,
      targetZ: 0,
      targetRadius: 3.4,
      targetAlt: 3.9,
      targetKind: 'farm' as 'farm' | 'palm' | 'palm_block' | 'greenhouse',
      orbitAngle: 0,
      scanLeft: 0,
      visitedKeys: new Set<string>(),
    };
    const iotIrrigationStakes: THREE.Group[] = [];
    for (let k = 0; k < 4; k++) {
      const stake = createIotSensorStakeMesh('#38bdf8');
      stake.visible = false;
      tagEntity(stake, { kind: 'world_info', infoId: 'iot_sensor' });
      iotGroup.add(stake);
      iotIrrigationStakes.push(stake);
    }
    const iotFeederStakes: THREE.Group[] = [];
    for (let k = 0; k < 2; k++) {
      const stake = createIotSensorStakeMesh('#4ade80');
      stake.visible = false;
      tagEntity(stake, { kind: 'world_info', infoId: 'iot_sensor' });
      iotGroup.add(stake);
      iotFeederStakes.push(stake);
    }
    const iotGridStake = createIotSensorStakeMesh('#facc15');
    iotGridStake.scale.setScalar(1.35);
    iotGridStake.visible = false;
    tagEntity(iotGridStake, { kind: 'world_info', infoId: 'iot_sensor' });
    iotGroup.add(iotGridStake);

    // 3D Storm Lightning Bolt Mesh + Timer
    const lightningGroup = new THREE.Group();
    const boltMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe' });
    const boltSegs: [number, number, number, number, number][] = [
      [0, 12.5, 0, 0.25, 4.2],
      [0.6, 8.8, 0.2, -0.32, 4.2],
      [-0.3, 5.2, -0.1, 0.28, 4.2],
      [0.35, 1.8, 0.1, -0.18, 3.6],
    ];
    boltSegs.forEach(([bx, by, bz, rz, len]) => {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.24, len, 0.24), boltMat);
      seg.position.set(bx, by, bz);
      seg.rotation.z = rz;
      lightningGroup.add(seg);
    });
    const boltGlow = new THREE.PointLight('#bae6fd', 0, 26);
    boltGlow.position.set(0, 6, 0);
    lightningGroup.add(boltGlow);
    lightningGroup.visible = false;
    scene.add(lightningGroup);
    let nextLightningAt = 3.5;
    let lightningActiveLeft = 0;

    const buildNpcProfile = (
      id: string,
      role: NpcRole,
      variant: number,
      workplace: string
    ): NpcProfile => {
      const wargaNames = ['Mbak Dewi', 'Mas Eko', 'Pak RT Sutrisno', 'Bu Yanti', 'Mas Dimas'];
      const wargaQuotes = [
        'Wah kebunnya makin rapi dan modern! Enak banget buat jalan sore.',
        'Hasil panen sini terkenal segar-segar, warga desa langganan terus!',
        'Jalan pavingnya mulus, ekonomi desa ikut maju gara-gara kebun ini!',
      ];
      switch (role) {
        case 'peternak':
          return {
            id,
            role,
            name: variant === 0 ? 'Kang Asep' : 'Kang Ridwan',
            title: variant === 0 ? 'Perawat Ternak & Longyam' : 'Teknisi Hidroponik',
            emoji: variant === 0 ? '🧑‍🌾' : '🌱',
            workplace,
            status: 'Memeriksa pakan & kesehatan hewan/tanaman',
            specialty:
              variant === 0
                ? 'Menjaga kandang ayam, kambing, sapi & sinergi Longyam tetap prima.'
                : 'Mengontrol nutrisi NFT & lampu LED Grow-Light di Greenhouse.',
            quote:
              variant === 0
                ? 'Tenang Bos! Ayam Longyam sama ternak sehat semua, siap panen rutin!'
                : 'Nutrisi hidroponik stabil Bos, selada sama stroberi tumbuh subur!',
            accentHex: '#16a34a',
          };
        case 'pekerja_pabrik':
          return {
            id,
            role,
            name: 'Pak Slamet',
            title: 'Kepala Pengolahan & Bio-Gas',
            emoji: '👷',
            workplace,
            status: 'Mengawasi mesin pabrik & reaktor Bio-Gas',
            specialty: 'Mengoperasikan Lumbung, Kompos, Susu, Asap Ikan, Pawon & Bio-Gas.',
            quote: 'Mesin penggilingan sama reaktor Bio-Gas lancar jaya, tekanan gas aman Bos!',
            accentHex: '#2563eb',
          };
        case 'penjaga_warung':
          return {
            id,
            role,
            name: variant % 2 === 0 ? 'Bu Sari' : 'Mbak Rini',
            title: 'Penjaga Warung & Kasir',
            emoji: '🏪',
            workplace,
            status: 'Melayani pembeli & menata stok harian',
            specialty: 'Menaikkan omzet harian & memberi bonus harga jual hasil bumi.',
            quote: 'Monggo Bos! Hari ini warung ramai terus, telur sama beras paling laris!',
            accentHex: '#ea580c',
          };
        case 'supir_truk':
          return {
            id,
            role,
            name: variant % 2 === 0 ? 'Bang Udin' : 'Mas Tono',
            title: 'Supir Truk & Kernet Logistik',
            emoji: '🚛',
            workplace,
            status: 'Mengecek armada truk & muatan ekspor',
            specialty: 'Mempercepat pengiriman CPO, panen, dan pesanan dapur MBG/Kopdes.',
            quote: 'Ban aman, solar penuh! Truk siap angkut hasil panen ke pelabuhan kapan saja!',
            accentHex: '#f97316',
          };
        case 'satpam':
          return {
            id,
            role,
            name: 'Pak Hendra',
            title: 'Komandan Satpam Kantor Pusat',
            emoji: '👮',
            workplace,
            status: 'Berjaga di Lobby & Plaza Kantor Pusat',
            specialty: 'Mengamankan aset Kantor Pusat Bos Sawit & menyambut tamu VIP 24 jam.',
            quote: 'Siap Bos! Area Kantor Pusat aman terkendali, helipad bersih siap mendarat!',
            accentHex: '#1d4ed8',
          };
        case 'eksekutif':
          return {
            id,
            role,
            name: 'Ibu Rina Kartika',
            title: 'Manajer Eksekutif Agribisnis',
            emoji: '💼',
            workplace,
            status: 'Mengatur kontrak ekspor & strategi harga pasar',
            specialty: 'Memantau fluktuasi harga pasar, mafia komoditas & laba harian korporasi.',
            quote: 'Laporan kuartal naik pesat Bos! Saatnya ekspansi hektar sawit & upgrade pabrik!',
            accentHex: '#ca8a04',
          };
        case 'petugas_kopdes':
          return {
            id,
            role,
            name: 'Pak Bambang',
            title: 'Pengurus Koperasi Desa (Kopdes)',
            emoji: '🏛️',
            workplace,
            status: 'Mengelola distribusi pangan & kemitraan warga',
            specialty: 'Menyalurkan pasokan Kopdes & Dapur MBG dengan harga stabil.',
            quote: 'Kerja sama Kopdes jalan mulus Bos, pesanan pangan bergizi terus berdatangan!',
            accentHex: '#dc2626',
          };
        case 'pemanen_sawit':
          return {
            id,
            role,
            name: variant % 2 === 0 ? 'Kang Dedi' : 'Bang Wahyu',
            title: 'Mandor Panen Kelapa Sawit',
            emoji: '🌴',
            workplace,
            status: 'Memeriksa kematangan tandan buah segar (TBS)',
            specialty: 'Menjaga rotasi panen TBS 10–15x/tahun & mengumpulkan brondolan matang.',
            quote: 'TBS mulai merah merona Bos! Brondolan banyak jatuh, siap panen raya!',
            accentHex: '#65a30d',
          };
        default:
          return {
            id,
            role,
            name: wargaNames[variant % wargaNames.length],
            title: 'Warga & Pembeli Desa',
            emoji: '🧑',
            workplace,
            status: 'Berjalan santai menyusuri desa & belanja',
            specialty: 'Meramaikan kawasan desa, Warung, Mushola, dan Gazebo.',
            quote: wargaQuotes[variant % wargaQuotes.length],
            accentHex: '#0d9488',
          };
      }
    };

    // Co-op Online Friend Avatars Container
    const coopAvatarContainer = new THREE.Group();
    scene.add(coopAvatarContainer);
    const coopAvatarMap = new Map<number, { mesh: THREE.Group; phase: number }>();

    // Smart Farmer with dynamic Outfit Evolution (Petani -> Juragan Batik -> Bos Sawit!)
    const initState = useGameStore.getState();
    const farmer = new THREE.Group();
    farmer.position.set(initState.farmer.x, 0.12, initState.farmer.z);
    scene.add(farmer);
    clickables.push(farmer);
    let lastFarmerOutfitSig = '';
    let smoothFarmerX = initState.farmer.x;
    let smoothFarmerZ = initState.farmer.z;
    let smoothFarmerRot = initState.farmer.facing;
    let walkCycle = 0;

    // 3D Weather: Clouds & Rain
    const cloudsGroup = new THREE.Group();
    const cloudList: { mesh: THREE.Group; speed: number }[] = [];
    for (let i = 0; i < 6; i++) {
      const c = createCloudMesh();
      c.position.set(-14 + i * 5.6, 8.2 + (i % 3) * 0.7, -11 + (i % 4) * 5.8);
      c.scale.setScalar(1.0 + (i % 3) * 0.25);
      cloudsGroup.add(c);
      cloudList.push({ mesh: c, speed: 0.45 + (i % 3) * 0.2 });
    }
    scene.add(cloudsGroup);

    const RAIN_COUNT = 380;
    const rainPositions = new Float32Array(RAIN_COUNT * 6);
    const rainData: { x: number; y: number; z: number; vy: number }[] = [];
    for (let i = 0; i < RAIN_COUNT; i++) {
      const rx = (Math.random() - 0.5) * 30;
      const ry = Math.random() * 14;
      const rz = (Math.random() - 0.5) * 28 - 1.5;
      rainData.push({ x: rx, y: ry, z: rz, vy: 11 + Math.random() * 5 });
      const idx = i * 6;
      rainPositions[idx] = rx;
      rainPositions[idx + 1] = ry;
      rainPositions[idx + 2] = rz;
      rainPositions[idx + 3] = rx - 0.15;
      rainPositions[idx + 4] = ry - 0.75;
      rainPositions[idx + 5] = rz + 0.1;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: '#bae6fd',
      transparent: true,
      opacity: 0.52,
    });
    const rainLines = new THREE.LineSegments(rainGeo, rainMat);
    rainLines.visible = false;
    scene.add(rainLines);

    // Selection highlight ring
    const selectRing = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.15, 24),
      new THREE.MeshBasicMaterial({
        color: '#facc15',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      })
    );
    selectRing.rotation.x = -Math.PI / 2;
    selectRing.position.y = 0.28;
    selectRing.visible = false;
    scene.add(selectRing);

    // === 3D RIOT CHAOS: FIRES, BURNING VEHICLES, 16 TORCH/PLACARD RIOTERS & FLYING EMBERS! ===
    const riotFireGroup = new THREE.Group();
    riotFireGroup.visible = false;
    const fireCoreMat = new THREE.MeshBasicMaterial({
      color: '#fde047',
      transparent: true,
      opacity: 0.94,
    });
    const fireOuterMat = new THREE.MeshBasicMaterial({
      color: '#f97316',
      transparent: true,
      opacity: 0.86,
    });
    const fireRedMat = new THREE.MeshBasicMaterial({
      color: '#dc2626',
      transparent: true,
      opacity: 0.8,
    });
    const smokeMat = new THREE.MeshLambertMaterial({
      color: '#1c1917',
      transparent: true,
      opacity: 0.72,
    });
    const fireConeGeo = new THREE.ConeGeometry(0.7, 2.4, 6);
    const fireInnerGeo = new THREE.ConeGeometry(0.42, 1.55, 5);
    const smokeGeo = new THREE.DodecahedronGeometry(0.72, 0);

    interface RiotFlameNode {
      root: THREE.Group;
      outer: THREE.Mesh;
      inner: THREE.Mesh;
      smokes: THREE.Mesh[];
      phase: number;
    }
    const makeFlameNode = (idx: number, scaleMult = 1.0): RiotFlameNode => {
      const root = new THREE.Group();
      const outer = new THREE.Mesh(fireConeGeo, idx % 2 === 0 ? fireOuterMat : fireRedMat);
      outer.position.y = 1.15 * scaleMult;
      const inner = new THREE.Mesh(fireInnerGeo, fireCoreMat);
      inner.position.y = 0.88 * scaleMult;
      root.add(outer, inner);
      const smokes: THREE.Mesh[] = [];
      for (let s = 0; s < 3; s++) {
        const sm = new THREE.Mesh(smokeGeo, smokeMat);
        sm.position.set((s - 1) * 0.28, 2.2 + s * 1.15, (s % 2 === 0 ? 1 : -1) * 0.22);
        root.add(sm);
        smokes.push(sm);
      }
      root.scale.setScalar(scaleMult);
      riotFireGroup.add(root);
      return { root, outer, inner, smokes, phase: idx * 1.37 };
    };

    const riotFlames: RiotFlameNode[] = [];
    for (let i = 0; i < 18; i++) {
      riotFlames.push(makeFlameNode(i, 1.0));
    }

    // Dedicated burning flames & thick smoke for EVERY delivery truck ambushed during the riot!
    const vehicleFires: RiotFlameNode[] = [];
    for (let vi = 0; vi < 4; vi++) {
      const vf = makeFlameNode(30 + vi, 0.82);
      vf.root.visible = false;
      vehicleFires.push(vf);
    }

    // 16 Angry 3D Rioters swarming with Flaming Torches & Protest Placard Signs!
    interface RiotMobAgent {
      mesh: THREE.Group;
      torchFlame: THREE.Mesh | null;
      x: number;
      z: number;
      rot: number;
      targetIdx: number;
      orbitAngle: number;
      orbitRadius: number;
      speed: number;
      phase: number;
      retargetTimer: number;
    }
    const riotMob: RiotMobAgent[] = [];
    const riotRoles: NpcRole[] = ['warga', 'pekerja_pabrik', 'pemanen_sawit', 'peternak'];
    const stickMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 });
    const placardMatRed = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.7 });
    const placardMatYellow = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.7 });
    for (let ri = 0; ri < 16; ri++) {
      const m = createNpcMesh(riotRoles[ri % riotRoles.length], ri + 30);
      const armR = m.getObjectByName('armR');
      let torchFlame: THREE.Mesh | null = null;
      if (armR) {
        if (ri % 2 === 0) {
          // Flaming Wooden Torch in raised hand!
          const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.75, 5), stickMat);
          stick.position.set(0, -0.35, 0.14);
          stick.rotation.x = Math.PI / 2.2;
          const tFlame = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.36, 5), fireOuterMat);
          tFlame.position.set(0, -0.42, 0.52);
          tFlame.rotation.x = Math.PI / 2;
          armR.add(stick, tFlame);
          torchFlame = tFlame;
        } else {
          // Angry Protest Placard Sign waving overhead!
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.92, 5), stickMat);
          pole.position.set(0, -0.45, 0.12);
          pole.rotation.x = Math.PI / 2.4;
          const board = new THREE.Mesh(
            new THREE.BoxGeometry(0.68, 0.38, 0.05),
            ri % 4 === 1 ? placardMatRed : placardMatYellow
          );
          board.position.set(0, -0.58, 0.58);
          board.rotation.x = Math.PI / 2.4;
          armR.add(pole, board);
        }
      }
      const startAng = (ri / 16) * Math.PI * 2;
      const sx = Math.cos(startAng) * 7.5;
      const sz = Math.sin(startAng) * 7.5;
      m.position.set(sx, 0.14, sz);
      riotFireGroup.add(m);
      riotMob.push({
        mesh: m,
        torchFlame,
        x: sx,
        z: sz,
        rot: startAng,
        targetIdx: ri,
        orbitAngle: startAng,
        orbitRadius: 2.1 + (ri % 4) * 0.65,
        speed: 3.4 + (ri % 4) * 0.55,
        phase: ri * 1.13,
        retargetTimer: 2.0 + (ri % 5) * 1.1,
      });
    }

    // 140 Swirling Glowing Fire Embers drifting upward during riot chaos!
    const EMBER_COUNT = 140;
    const emberPositions = new Float32Array(EMBER_COUNT * 3);
    const emberData: { x: number; y: number; z: number; vy: number; phase: number }[] = [];
    for (let ei = 0; ei < EMBER_COUNT; ei++) {
      const ex = (Math.random() - 0.5) * 26;
      const ey = Math.random() * 8.5;
      const ez = (Math.random() - 0.5) * 24 - 1.0;
      emberData.push({ x: ex, y: ey, z: ez, vy: 1.4 + Math.random() * 2.2, phase: ei * 0.7 });
      emberPositions[ei * 3] = ex;
      emberPositions[ei * 3 + 1] = ey;
      emberPositions[ei * 3 + 2] = ez;
    }
    const emberGeo = new THREE.BufferGeometry();
    emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPositions, 3));
    const emberMat = new THREE.PointsMaterial({
      color: '#fb923c',
      size: 0.24,
      transparent: true,
      opacity: 0.9,
    });
    const emberPoints = new THREE.Points(emberGeo, emberMat);
    riotFireGroup.add(emberPoints);

    // Pulsing fiery inferno PointLight casting chaotic orange flicker across the whole map!
    const riotGlowLight = new THREE.PointLight('#ff4500', 0, 48);
    riotGlowLight.position.set(0, 8.5, -1.5);
    riotFireGroup.add(riotGlowLight);

    scene.add(riotFireGroup);

    // === 4 MOVABLE ZONE GROUPS (Cities: Skylines 24x24 Grid Drag & Drop!) ===
    const farmZoneGroup = new THREE.Group();
    farmZoneGroup.position.set(initCoords.farmCenter[0], 0, initCoords.farmCenter[1]);
    const livestockZoneGroup = new THREE.Group();
    livestockZoneGroup.position.set(initCoords.livestockCenter[0], 0, initCoords.livestockCenter[1]);
    const fisheryZoneGroup = new THREE.Group();
    fisheryZoneGroup.position.set(initCoords.fisheryCenter[0], 0, initCoords.fisheryCenter[1]);
    const processingZoneGroup = new THREE.Group();
    processingZoneGroup.position.set(initCoords.processingCenter[0], 0, initCoords.processingCenter[1]);
    scene.add(farmZoneGroup, livestockZoneGroup, fisheryZoneGroup, processingZoneGroup);
    gridDraggables.push(farmZoneGroup, livestockZoneGroup, fisheryZoneGroup, processingZoneGroup);

    const buildingHolderMap: Record<GridBuildingId, THREE.Group> = {
      house: houseHolder,
      storage: storageHolder,
      palm: palmHolder,
      farm: farmZoneGroup,
      livestock: livestockZoneGroup,
      fishery: fisheryZoneGroup,
      processing: processingZoneGroup,
    };

    // === CITIES: SKYLINES EXPANDABLE 3D GRID OVERLAY (24x24 -> up to 36x36!) ===
    const gridOverlayGroup = new THREE.Group();
    gridOverlayGroup.visible = false;
    scene.add(gridOverlayGroup);

    let dynamicGridLines: THREE.LineSegments | null = null;
    let lastGridExpandSig = '';
    const rebuildExpandableGridLines = (outer: typeof initStoreState.outerParcels) => {
      if (dynamicGridLines) {
        gridOverlayGroup.remove(dynamicGridLines);
        dynamicGridLines.geometry.dispose();
      }
      const pts: number[] = [];
      for (let gz = GRID_MIN; gz < GRID_MAX; gz++) {
        for (let gx = GRID_MIN; gx < GRID_MAX; gx++) {
          if (!isCellUnlocked(gx, gz, outer)) continue;
          const x0 = GRID_ORIGIN_X + gx;
          const x1 = x0 + 1;
          const z0 = GRID_ORIGIN_Z + gz;
          const z1 = z0 + 1;
          pts.push(x0, 0.155, z0, x1, 0.155, z0);
          pts.push(x0, 0.155, z0, x0, 0.155, z1);
          if (!isCellUnlocked(gx + 1, gz, outer)) {
            pts.push(x1, 0.155, z0, x1, 0.155, z1);
          }
          if (!isCellUnlocked(gx, gz + 1, outer)) {
            pts.push(x0, 0.155, z1, x1, 0.155, z1);
          }
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      dynamicGridLines = new THREE.LineSegments(
        geo,
        new THREE.LineBasicMaterial({
          color: '#38bdf8',
          transparent: true,
          opacity: 0.45,
        })
      );
      gridOverlayGroup.add(dynamicGridLines);
    };
    rebuildExpandableGridLines(initStoreState.outerParcels);

    // Per-building colored footprint pads (W×H tiles)
    const footprintPads: Record<
      GridBuildingId,
      { group: THREE.Group; fill: THREE.Mesh; outline: THREE.LineSegments }
    > = {} as Record<
      GridBuildingId,
      { group: THREE.Group; fill: THREE.Mesh; outline: THREE.LineSegments }
    >;

    GRID_BUILDING_ORDER.forEach((bid) => {
      const def = GRID_BUILDINGS[bid];
      const padGroup = new THREE.Group();
      const fill = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({
          color: def.color,
          transparent: true,
          opacity: 0.24,
          depthWrite: false,
        })
      );
      fill.rotation.x = -Math.PI / 2;
      fill.userData.gridBuildingId = bid;
      const outline = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 0.05, 1)),
        new THREE.LineBasicMaterial({ color: def.color })
      );
      padGroup.add(fill, outline);
      padGroup.position.y = 0.168;
      gridOverlayGroup.add(padGroup);
      gridDraggables.push(fill);
      footprintPads[bid] = { group: padGroup, fill, outline };
    });

    // Active Drag Ghost (snapped W×H highlight: GREEN = valid, RED = collision!)
    const dragGhostGroup = new THREE.Group();
    dragGhostGroup.visible = false;
    const dragGhostFill = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        color: '#22c55e',
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      })
    );
    dragGhostFill.rotation.x = -Math.PI / 2;
    const dragGhostOutline = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 0.12, 1)),
      new THREE.LineBasicMaterial({ color: '#4ade80' })
    );
    dragGhostGroup.add(dragGhostFill, dragGhostOutline);
    dragGhostGroup.position.y = 0.195;
    scene.add(dragGhostGroup);

    // --- ZONE 1: FARM (Perkebunan — strictly inside 10x7 footprint & elevated above roads to eliminate Z-fighting!) ---
    const farmDeck = new THREE.Mesh(
      new THREE.BoxGeometry(9.82, 0.06, 6.88),
      new THREE.MeshStandardMaterial({
        color: '#7a5c3c',
        roughness: 0.94,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    farmDeck.position.set(0, 0.105, 0);
    farmDeck.receiveShadow = true;
    farmZoneGroup.add(farmDeck);

    const scarecrow = createScarecrow();
    scarecrow.position.set(-4.55, 0.135, -3.1);
    scarecrow.rotation.y = 0.5;
    tagEntity(scarecrow, { kind: 'world_info', infoId: 'scarecrow' });
    farmZoneGroup.add(scarecrow);
    clickables.push(scarecrow);

    // Visible 3D Farm Irrigation System (Pompa Sumur Bor + Blue PVC Pipes + 4 Rotating Sprinklers!)
    const irrigationSystem = createIrrigationSystemMesh();
    irrigationSystem.position.y = 0.018;
    irrigationSystem.visible = false;
    tagEntity(irrigationSystem, { kind: 'world_info', infoId: 'irrigation' });
    farmZoneGroup.add(irrigationSystem);
    clickables.push(irrigationSystem);

    interface PlotVisual {
      soil: THREE.Mesh;
      fertBadge: THREE.Mesh;
      cropHolder: THREE.Group;
      currentCrop: CropId | null;
      lockSign: THREE.Group;
    }
    const plotVisuals: PlotVisual[] = [];

    PLOT_LOCAL_OFFSETS.forEach(([px, pz], idx) => {
      const g = new THREE.Group();
      g.position.set(px, 0.138, pz);

      const border = new THREE.Mesh(
        new THREE.BoxGeometry(1.92, 0.12, 1.92),
        new THREE.MeshStandardMaterial({ color: '#6b472a', roughness: 0.9 })
      );
      border.position.y = 0.06;
      g.add(border);

      const soil = new THREE.Mesh(
        new THREE.BoxGeometry(1.72, 0.14, 1.72),
        new THREE.MeshStandardMaterial({ color: '#7c5534', roughness: 0.95 })
      );
      soil.position.y = 0.08;
      g.add(soil);

      const fertBadge = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.16, 0.28),
        new THREE.MeshStandardMaterial({
          color: '#38bdf8',
          emissive: '#0ea5e9',
          emissiveIntensity: 0.3,
        })
      );
      fertBadge.position.set(0.62, 0.18, -0.62);
      fertBadge.visible = false;
      g.add(fertBadge);

      const cropHolder = new THREE.Group();
      cropHolder.position.y = 0.14;
      g.add(cropHolder);

      const lockSign = new THREE.Group();
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.5, 0.1),
        new THREE.MeshStandardMaterial({ color: '#78716c' })
      );
      post.position.y = 0.35;
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.35, 0.08),
        new THREE.MeshStandardMaterial({ color: '#eab308' })
      );
      board.position.y = 0.56;
      lockSign.add(post, board);
      g.add(lockSign);

      enableShadow(g);
      tagEntity(g, { kind: 'plot', id: idx });
      farmZoneGroup.add(g);
      clickables.push(g);

      plotVisuals.push({
        soil,
        fertBadge,
        cropHolder,
        currentCrop: null,
        lockSign,
      });
    });

    // --- ZONE 2: LIVESTOCK (Peternakan — dynamically rebuilds visuals on Pen Tier 1/2/3!) ---
    const animalContainer = new THREE.Group();
    livestockZoneGroup.add(animalContainer);

    interface PenVisual {
      species: AnimalSpecies;
      holder: THREE.Group;
      tier: PenTier | null;
    }
    const penVisuals: PenVisual[] = [];

    (['chicken', 'goat', 'cow'] as AnimalSpecies[]).forEach((sp) => {
      const { x, z } = PEN_LOCAL_LAYOUT[sp];
      const holder = new THREE.Group();
      holder.position.set(x, 0.08, z);
      tagEntity(holder, { kind: 'pen', species: sp });
      livestockZoneGroup.add(holder);
      clickables.push(holder);
      penVisuals.push({ species: sp, holder, tier: null });
    });

    interface AnimalVisual {
      id: string;
      species: AnimalSpecies;
      mesh: THREE.Group;
      phase: number;
    }
    const animalVisuals = new Map<string, AnimalVisual>();

    // --- ZONE 3: FISHERY (Empang + Longyam Stilt Chicken Coop!) ---
    interface PondVisual {
      water: THREE.Mesh;
      dryEarth: THREE.Mesh;
      empangDecor: THREE.Group;
      longyamHolder: THREE.Group;
      hasLongyam: boolean;
      fishHolder: THREE.Group;
      fishSpecies: FishSpecies | null;
      fishMeshes: THREE.Group[];
    }
    const pondVisuals: PondVisual[] = [];

    POND_LOCAL_OFFSETS.forEach(([px, pz], idx) => {
      const g = new THREE.Group();
      g.position.set(px, 0.08, pz);

      const rim = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 0.26, 2.85),
        new THREE.MeshStandardMaterial({ color: '#6b645c', roughness: 0.92 })
      );
      rim.position.y = 0.13;
      g.add(rim);

      const water = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.18, 2.45),
        new THREE.MeshStandardMaterial({
          map: getWaterTexture(),
          roughness: 0.2,
          metalness: 0.08,
          transparent: true,
          opacity: 0.88,
        })
      );
      water.position.y = 0.19;
      g.add(water);

      const empangDecor = createEmpangDecor();
      g.add(empangDecor);

      const longyamHolder = new THREE.Group();
      g.add(longyamHolder);

      const dryEarth = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.18, 2.45),
        new THREE.MeshStandardMaterial({ color: '#8d7b68', roughness: 0.95 })
      );
      dryEarth.position.y = 0.18;
      g.add(dryEarth);

      const fishHolder = new THREE.Group();
      fishHolder.position.y = 0.24;
      g.add(fishHolder);

      enableShadow(g);
      tagEntity(g, { kind: 'pond', id: idx });
      fisheryZoneGroup.add(g);
      clickables.push(g);

      pondVisuals.push({
        water,
        dryEarth,
        empangDecor,
        longyamHolder,
        hasLongyam: false,
        fishHolder,
        fishSpecies: null,
        fishMeshes: [],
      });
    });

    // --- ZONE 4: PROCESSING (Kompleks Pengolahan — strictly inside 9x7 footprint & elevated above roads to eliminate Z-fighting!) ---
    const processDeck = new THREE.Mesh(
      new THREE.BoxGeometry(8.88, 0.06, 6.88),
      new THREE.MeshStandardMaterial({
        map: getVillagePathTexture(4, 3),
        color: '#d4c9ba',
        roughness: 0.92,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    processDeck.position.set(0, 0.105, 0);
    processDeck.receiveShadow = true;
    processingZoneGroup.add(processDeck);

    interface FacilityVisual {
      id: Exclude<FacilityId, 'pks'>;
      holder: THREE.Group;
      unlocked: boolean | null;
      level: BuildingLevel;
      spinner?: THREE.Object3D;
      smokeAnchor?: THREE.Vector3;
      smokePuffs: THREE.Mesh[];
    }
    const facilityVisuals: FacilityVisual[] = [];

    (Object.keys(FACILITY_LOCAL_OFFSETS) as Exclude<FacilityId, 'pks'>[]).forEach(
      (fid) => {
        const [fx, fz] = FACILITY_LOCAL_OFFSETS[fid];
        const holder = new THREE.Group();
        holder.position.set(fx, 0.136, fz);
        tagEntity(holder, { kind: 'facility', id: fid });
        processingZoneGroup.add(holder);
        clickables.push(holder);

        const smokePuffs: THREE.Mesh[] = [];
        for (let i = 0; i < 3; i++) {
          const puff = new THREE.Mesh(
            new THREE.SphereGeometry(0.14, 6, 6),
            new THREE.MeshStandardMaterial({
              color: '#f5f5f4',
              transparent: true,
              opacity: 0.65,
            })
          );
          puff.visible = false;
          holder.add(puff);
          smokePuffs.push(puff);
        }

        facilityVisuals.push({
          id: fid,
          holder,
          unlocked: null,
          level: 1,
          smokePuffs,
        });
      }
    );

    // Tag all 4 zone groups with gridBuildingId for direct 3D drag-and-drop
    const tagGridBuilding = (obj: THREE.Object3D, bid: GridBuildingId) => {
      obj.traverse((child) => {
        child.userData.gridBuildingId = bid;
      });
    };
    tagGridBuilding(farmZoneGroup, 'farm');
    tagGridBuilding(livestockZoneGroup, 'livestock');
    tagGridBuilding(fisheryZoneGroup, 'fishery');
    tagGridBuilding(processingZoneGroup, 'processing');

    // Helper to build crisp 1x1 cell sub-grid lines inside dragGhostGroup (e.g. 5x4 = 20 squares!)
    let ghostCellsKey = '';
    let ghostCellsMesh: THREE.LineSegments | null = null;
    const syncGhostSubGrid = (w: number, h: number, colorHex: string) => {
      const key = `${w}x${h}`;
      if (ghostCellsKey !== key) {
        if (ghostCellsMesh) {
          dragGhostGroup.remove(ghostCellsMesh);
          ghostCellsMesh.geometry.dispose();
        }
        const pts: number[] = [];
        const hw = w / 2;
        const hh = h / 2;
        for (let i = 0; i <= w; i++) {
          const x = -hw + i;
          pts.push(x, 0.02, -hh, x, 0.02, hh);
        }
        for (let j = 0; j <= h; j++) {
          const z = -hh + j;
          pts.push(-hw, 0.02, z, hw, 0.02, z);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
        ghostCellsMesh = new THREE.LineSegments(
          geo,
          new THREE.LineBasicMaterial({ color: colorHex })
        );
        dragGhostGroup.add(ghostCellsMesh);
        ghostCellsKey = key;
      } else if (ghostCellsMesh) {
        (ghostCellsMesh.material as THREE.LineBasicMaterial).color.set(colorHex);
      }
    };

    // Pointer interaction + Cities: Skylines Direct 3D Building Drag-and-Drop
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.14);
    const groundHit = new THREE.Vector3();
    let isDragging = false;
    let dragMode: 'pan' | 'rotate' | 'building' | 'road' = 'pan';
    let lastX = 0;
    let lastY = 0;
    let movedDist = 0;
    let lastRoadCellKey = '';

    interface ActiveBuildingDrag {
      targetType: 'core' | 'custom';
      id?: GridBuildingId;
      customUid?: string;
      customKind?: CustomBuildingKind;
      grabOffsetX: number;
      grabOffsetZ: number;
      gx: number;
      gz: number;
      rot: 0 | 1 | 2 | 3;
      valid: boolean;
      collidedWith: string | null;
      outOfBounds: boolean;
      worldX: number;
      worldZ: number;
    }
    let activeDrag: ActiveBuildingDrag | null = null;

    interface BuildHoverPreview {
      kind: CustomBuildingKind;
      gx: number;
      gz: number;
      rot: 0 | 1 | 2 | 3;
      w: number;
      h: number;
      worldX: number;
      worldZ: number;
      valid: boolean;
      reason: string;
    }
    let buildHover: BuildHoverPreview | null = null;

    const getPointerGroundPoint = (clientX: number, clientY: number): THREE.Vector3 | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      return raycaster.ray.intersectPlane(groundPlane, groundHit);
    };

    const findDraggableHit = (
      obj: THREE.Object3D | null
    ): { type: 'core'; id: GridBuildingId } | { type: 'custom'; uid: string } | null => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (cur.userData?.customUid) {
          return { type: 'custom', uid: cur.userData.customUid as string };
        }
        if (cur.userData?.gridBuildingId) {
          return { type: 'core', id: cur.userData.gridBuildingId as GridBuildingId };
        }
        cur = cur.parent;
      }
      return null;
    };

    const updateBuildHoverAt = (clientX: number, clientY: number) => {
      const state = useGameStore.getState();
      if (!state.layoutEditMode || state.layoutTool !== 'build') {
        buildHover = null;
        return;
      }
      const pt = getPointerGroundPoint(clientX, clientY);
      if (!pt) {
        buildHover = null;
        return;
      }
      const kind = state.buildPaletteKind;
      const rot = state.buildPaletteRot;
      const def = CUSTOM_BUILDINGS[kind];
      const fp = getCustomBuildingFootprint(kind, rot);
      const { gx, gz } = worldToRectGridOrigin(fp.w, fp.h, pt.x, pt.z, state.outerParcels);
      const curGrid =
        state.gridLayout ?? buildGridLayoutFromLegacy(state.zoneLayout, state.houseSlot);
      const curPlaced = state.placedBuildings ?? [];
      const check = checkRectPlacement(
        curGrid,
        curPlaced,
        state.outerParcels,
        gx,
        gz,
        fp.w,
        fp.h
      );
      const [worldX, worldZ] = customBuildingWorldCenter(kind, gx, gz, rot);
      const sameCount = curPlaced.filter((b) => b.kind === kind).length;
      let valid = check.valid;
      let reason = `✓ Klik untuk bangun • ${formatRupiah(def.cost)}`;
      if (state.level < def.minLevel) {
        valid = false;
        reason = `🔒 Terbuka mulai Lv.${def.minLevel}`;
      } else if (sameCount >= def.maxCount) {
        valid = false;
        reason = `✗ Batas maks (${def.maxCount} unit) tercapai`;
      } else if (state.coins < def.cost) {
        valid = false;
        reason = `✗ Koin kurang (butuh ${formatRupiah(def.cost)})`;
      } else if (!check.valid) {
        reason = check.outOfBounds
          ? '✗ Area belum terbuka (beli kavling dulu!)'
          : `✗ Tabrakan dengan ${check.collidedLabel}!`;
      }
      buildHover = {
        kind,
        gx,
        gz,
        rot,
        w: fp.w,
        h: fp.h,
        worldX,
        worldZ,
        valid,
        reason,
      };
    };

    const applyRoadBrushAt = (clientX: number, clientY: number, commit: boolean) => {
      const state = useGameStore.getState();
      if (
        !state.layoutEditMode ||
        (state.layoutTool !== 'road_paint' && state.layoutTool !== 'road_erase')
      ) {
        roadCursorGroup.visible = false;
        return;
      }
      const pt = getPointerGroundPoint(clientX, clientY);
      if (!pt) {
        roadCursorGroup.visible = false;
        return;
      }
      const gx = Math.floor(pt.x - GRID_ORIGIN_X);
      const gz = Math.floor(pt.z - GRID_ORIGIN_Z);
      if (!isCellUnlocked(gx, gz, state.outerParcels)) {
        roadCursorGroup.visible = false;
        return;
      }
      const curGrid =
        state.gridLayout ?? buildGridLayoutFromLegacy(state.zoneLayout, state.houseSlot);
      const blocked = Boolean(
        isCellOccupiedByBuilding(curGrid, gx, gz, state.placedBuildings ?? [])
      );
      const isErase = state.layoutTool === 'road_erase';

      roadCursorGroup.visible = true;
      roadCursorGroup.position.x = GRID_ORIGIN_X + gx + 0.5;
      roadCursorGroup.position.z = GRID_ORIGIN_Z + gz + 0.5;

      const fillMat = roadCursorFill.material as THREE.MeshBasicMaterial;
      const lineMat = roadCursorOutline.material as THREE.LineBasicMaterial;
      if (isErase) {
        fillMat.color.set('#f97316');
        lineMat.color.set('#fdba74');
      } else if (blocked) {
        fillMat.color.set('#ef4444');
        lineMat.color.set('#fca5a5');
      } else {
        fillMat.color.set('#22c55e');
        lineMat.color.set('#86efac');
      }

      if (commit) {
        const key = `${gx},${gz}`;
        if (key !== lastRoadCellKey) {
          lastRoadCellKey = key;
          if (isErase) {
            state.eraseRoadTile(gx, gz);
          } else if (!blocked) {
            state.paintRoadTile(gx, gz);
          }
        }
      }
    };

    // Multi-touch gesture tracking for mobile landscape (1-finger pan/tap + 2-finger pinch-zoom & twist-rotate!)
    const activePointers = new Map<number, { x: number; y: number }>();
    let pinchLastDist = 0;
    let pinchLastAngle = 0;
    let isPinching = false;

    const getPinchMetrics = () => {
      const pts = Array.from(activePointers.values());
      if (pts.length < 2) return null;
      const dx = pts[1].x - pts[0].x;
      const dy = pts[1].y - pts[0].y;
      return {
        dist: Math.hypot(dx, dy),
        angle: Math.atan2(dy, dx),
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      // Entering 2-finger multi-touch: cancel single-finger drag/tap and begin pinch-zoom + rotate!
      if (activePointers.size >= 2) {
        isPinching = true;
        isDragging = false;
        activeDrag = null;
        dragGhostGroup.visible = false;
        movedDist = 999;
        const m = getPinchMetrics();
        if (m) {
          pinchLastDist = m.dist;
          pinchLastAngle = m.angle;
        }
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        return;
      }

      isPinching = false;
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      movedDist = 0;
      lastRoadCellKey = '';

      const state = useGameStore.getState();
      if (state.layoutEditMode && e.button === 0 && !e.shiftKey) {
        if (state.layoutTool === 'build') {
          updateBuildHoverAt(e.clientX, e.clientY);
          dragMode = 'pan';
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
          return;
        }
        if (state.layoutTool === 'road_paint' || state.layoutTool === 'road_erase') {
          dragMode = 'road';
          applyRoadBrushAt(e.clientX, e.clientY, true);
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
          return;
        }
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(gridDraggables, true);
        let hitDrag: { type: 'core'; id: GridBuildingId } | { type: 'custom'; uid: string } | null =
          null;
        for (const h of hits) {
          const found = findDraggableHit(h.object);
          if (found) {
            hitDrag = found;
            break;
          }
        }
        if (hitDrag) {
          const pt = getPointerGroundPoint(e.clientX, e.clientY);
          if (hitDrag.type === 'core') {
            const curGrid =
              state.gridLayout ?? buildGridLayoutFromLegacy(state.zoneLayout, state.houseSlot);
            const placement = curGrid[hitDrag.id] ?? DEFAULT_GRID_LAYOUT[hitDrag.id];
            const [cx, cz] = gridToWorldCenter(hitDrag.id, placement);
            dragMode = 'building';
            activeDrag = {
              targetType: 'core',
              id: hitDrag.id,
              grabOffsetX: pt ? pt.x - cx : 0,
              grabOffsetZ: pt ? pt.z - cz : 0,
              gx: placement.gx,
              gz: placement.gz,
              rot: (placement.rot ?? 0) as 0 | 1 | 2 | 3,
              valid: true,
              collidedWith: null,
              outOfBounds: false,
              worldX: cx,
              worldZ: cz,
            };
            state.setSelectedLayoutBuilding(hitDrag.id);
          } else {
            const pb = (state.placedBuildings ?? []).find((b) => b.uid === hitDrag.uid);
            if (pb) {
              const [cx, cz] = customBuildingWorldCenter(pb.kind, pb.gx, pb.gz, pb.rot);
              dragMode = 'building';
              activeDrag = {
                targetType: 'custom',
                customUid: pb.uid,
                customKind: pb.kind,
                grabOffsetX: pt ? pt.x - cx : 0,
                grabOffsetZ: pt ? pt.z - cz : 0,
                gx: pb.gx,
                gz: pb.gz,
                rot: pb.rot,
                valid: true,
                collidedWith: null,
                outOfBounds: false,
                worldX: cx,
                worldZ: cz,
              };
              state.setSelectedCustomUid(pb.uid);
            }
          }
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
          return;
        }
      }

      dragMode = e.button === 2 || e.shiftKey ? 'rotate' : 'pan';
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      // Smooth 2-finger pinch-to-zoom & twist-to-rotate on mobile/tablet!
      if (activePointers.size >= 2) {
        const m = getPinchMetrics();
        if (m && pinchLastDist > 0) {
          const ctrl = cameraControlRef.current;
          const zoomRatio = m.dist / pinchLastDist;
          if (Number.isFinite(zoomRatio) && zoomRatio > 0.5 && zoomRatio < 2.0) {
            ctrl.zoom = THREE.MathUtils.clamp(ctrl.zoom * zoomRatio, 0.28, 2.4);
          }
          let dAngle = m.angle - pinchLastAngle;
          while (dAngle > Math.PI) dAngle -= Math.PI * 2;
          while (dAngle < -Math.PI) dAngle += Math.PI * 2;
          if (Math.abs(dAngle) < 0.5) {
            ctrl.yaw -= dAngle * 0.85;
          }
          pinchLastDist = m.dist;
          pinchLastAngle = m.angle;
        }
        return;
      }

      const liveState = useGameStore.getState();
      if (liveState.layoutEditMode && liveState.layoutTool === 'build') {
        roadCursorGroup.visible = false;
        if (e.pointerType !== 'touch') {
          updateBuildHoverAt(e.clientX, e.clientY);
        }
      } else if (
        liveState.layoutEditMode &&
        (liveState.layoutTool === 'road_paint' || liveState.layoutTool === 'road_erase')
      ) {
        buildHover = null;
        applyRoadBrushAt(e.clientX, e.clientY, isDragging && dragMode === 'road');
        if (isDragging && dragMode === 'road') return;
      } else {
        roadCursorGroup.visible = false;
        buildHover = null;
      }

      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      movedDist += Math.hypot(dx, dy);

      if (dragMode === 'road') {
        lastRoadCellKey = '';
        return;
      }

      if (dragMode === 'building' && activeDrag) {
        const pt = getPointerGroundPoint(e.clientX, e.clientY);
        if (!pt) return;
        const state = useGameStore.getState();
        const curGrid =
          state.gridLayout ?? buildGridLayoutFromLegacy(state.zoneLayout, state.houseSlot);
        const curPlaced = state.placedBuildings ?? [];
        const targetX = pt.x - activeDrag.grabOffsetX;
        const targetZ = pt.z - activeDrag.grabOffsetZ;

        if (activeDrag.targetType === 'core' && activeDrag.id) {
          const { gx, gz } = worldToGridOrigin(
            activeDrag.id,
            targetX,
            targetZ,
            activeDrag.rot,
            state.outerParcels
          );
          const check = checkGridPlacement(
            curGrid,
            activeDrag.id,
            gx,
            gz,
            activeDrag.rot,
            curPlaced,
            state.outerParcels
          );
          const [wx, wz] = gridToWorldCenter(activeDrag.id, { gx, gz, rot: activeDrag.rot });
          activeDrag.gx = gx;
          activeDrag.gz = gz;
          activeDrag.valid = check.valid;
          activeDrag.collidedWith = check.collidedWith;
          activeDrag.outOfBounds = check.outOfBounds;
          activeDrag.worldX = wx;
          activeDrag.worldZ = wz;
        } else if (activeDrag.targetType === 'custom' && activeDrag.customKind && activeDrag.customUid) {
          const fp = getCustomBuildingFootprint(activeDrag.customKind, activeDrag.rot);
          const { gx, gz } = worldToRectGridOrigin(
            fp.w,
            fp.h,
            targetX,
            targetZ,
            state.outerParcels
          );
          const check = checkRectPlacement(
            curGrid,
            curPlaced,
            state.outerParcels,
            gx,
            gz,
            fp.w,
            fp.h,
            undefined,
            activeDrag.customUid
          );
          const [wx, wz] = customBuildingWorldCenter(activeDrag.customKind, gx, gz, activeDrag.rot);
          activeDrag.gx = gx;
          activeDrag.gz = gz;
          activeDrag.valid = check.valid;
          activeDrag.collidedWith = check.collidedLabel;
          activeDrag.outOfBounds = check.outOfBounds;
          activeDrag.worldX = wx;
          activeDrag.worldZ = wz;
        }
        return;
      }

      const ctrl = cameraControlRef.current;
      if (dragMode === 'rotate') {
        ctrl.yaw -= dx * 0.008;
      } else {
        const panScale = 0.025 / ctrl.zoom;
        const cos = Math.cos(ctrl.yaw);
        const sin = Math.sin(ctrl.yaw);
        ctrl.targetX = THREE.MathUtils.clamp(
          ctrl.targetX - dx * panScale * cos - dy * panScale * sin,
          -28,
          28
        );
        ctrl.targetZ = THREE.MathUtils.clamp(
          ctrl.targetZ + dx * panScale * sin - dy * panScale * cos,
          -28,
          29
        );
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (isPinching) {
        if (activePointers.size === 0) {
          isPinching = false;
          pinchLastDist = 0;
        } else if (activePointers.size === 1) {
          const remaining = Array.from(activePointers.values())[0];
          lastX = remaining.x;
          lastY = remaining.y;
        }
        return;
      }
      if (!isDragging) return;
      isDragging = false;

      const state = useGameStore.getState();
      const tapTolerance = e.pointerType === 'touch' ? 12 : 7;

      if (state.layoutEditMode && state.layoutTool === 'build' && e.button === 0 && movedDist < tapTolerance) {
        updateBuildHoverAt(e.clientX, e.clientY);
        if (buildHover) {
          if (e.pointerType === 'touch') {
            const curPrev = touchPreviewRef.current;
            if (
              curPrev &&
              curPrev.kind === buildHover.kind &&
              curPrev.gx === buildHover.gx &&
              curPrev.gz === buildHover.gz &&
              curPrev.rot === buildHover.rot &&
              buildHover.valid
            ) {
              state.buyAndPlaceBuilding(buildHover.kind, buildHover.gx, buildHover.gz, buildHover.rot);
              buildHover = null;
              setTouchBuildPreview(null);
            } else {
              const pinned = { ...buildHover };
              buildHover = null;
              setTouchBuildPreview(pinned);
              soundEngine.playSfx('click');
            }
          } else {
            state.buyAndPlaceBuilding(buildHover.kind, buildHover.gx, buildHover.gz, buildHover.rot);
            updateBuildHoverAt(e.clientX, e.clientY);
          }
        }
        return;
      }

      if (dragMode === 'road') {
        lastRoadCellKey = '';
        return;
      }

      if (dragMode === 'building' && activeDrag) {
        const finished = activeDrag;
        activeDrag = null;
        dragGhostGroup.visible = false;
        if (dragBadgeRef.current) {
          dragBadgeRef.current.style.opacity = '0';
        }
        if (movedDist >= 5) {
          if (finished.targetType === 'core' && finished.id) {
            state.moveGridBuilding(finished.id, finished.gx, finished.gz, finished.rot);
          } else if (finished.targetType === 'custom' && finished.customUid) {
            state.movePlacedBuilding(finished.customUid, finished.gx, finished.gz, finished.rot);
          }
        }
        return;
      }

      if (movedDist < tapTolerance && e.button === 0 && !state.layoutEditMode) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(clickables, true);
        const npcHit = hits.find((h) => h.object.userData?.entity?.kind === 'npc');
        const houseHit = hits.find((h) => h.object.userData?.entity?.kind === 'npc_house');
        const priorityWorldHit = hits.find(
          (h) =>
            h.object.userData?.entity?.kind === 'world_info' &&
            h.object.userData?.entity?.infoId !== 'village_avenue' &&
            h.object.visible
        );
        const validHit =
          npcHit ??
          houseHit ??
          priorityWorldHit ??
          hits.find((h) => Boolean(h.object.userData?.entity) && h.object.visible);
        if (validHit) {
          const hitEntity = validHit.object.userData.entity as SelectedEntity;
          if (hitEntity) {
            soundEngine.playSfx('click');
            if (hitEntity.kind === 'storage') {
              useGameStore.getState().setActivePanel('inventory');
            } else {
              useGameStore.getState().setSelected(hitEntity);
            }
          }
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const ctrl = cameraControlRef.current;
      ctrl.zoom = THREE.MathUtils.clamp(ctrl.zoom - e.deltaY * 0.001, 0.28, 2.4);
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointercancel', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    dom.addEventListener('contextmenu', onContextMenu);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      const a = w / h;
      frustum = getFrustum(a);
      camera.left = (-frustum * a) / 2;
      camera.right = (frustum * a) / 2;
      camera.top = frustum / 2;
      camera.bottom = -frustum / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const onOrientationChange = () => {
      onResize();
      window.setTimeout(onResize, 120);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onOrientationChange);

    // 60 FPS Animation Loop
    let animId = 0;
    const clock = new THREE.Clock();
    const projVec = new THREE.Vector3();
    let elapsed = 0;
    let lastFocusSeq = 0;

    const drySoilTex = getSoilTexture(false);
    const wetSoilTex = getSoilTexture(true);

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const dtFrame = Math.min(0.05, clock.getDelta());
      elapsed += dtFrame;
      const t = elapsed;
      const state = useGameStore.getState();

      // Position all 7 grid-based buildings smoothly according to Cities: Skylines 24x24 gridLayout!
      const smoothZone = 1 - Math.exp(-10 * dtFrame);
      const curGrid =
        state.gridLayout ?? buildGridLayoutFromLegacy(state.zoneLayout, state.houseSlot);
      const curCoords = computeZoneWorldCoords(state.zoneLayout, state.houseSlot, curGrid);

      const targetMap: Record<GridBuildingId, { x: number; z: number; baseY: number; rotY?: number }> = {
        house: { x: curCoords.housePos[0], z: curCoords.housePos[1], baseY: 0.08, rotY: curCoords.houseRot },
        storage: { x: curCoords.storagePos[0], z: curCoords.storagePos[1], baseY: 0.08, rotY: curCoords.storageRot },
        palm: { x: curCoords.palmPos[0], z: curCoords.palmPos[1], baseY: 0.08 },
        farm: { x: curCoords.farmCenter[0], z: curCoords.farmCenter[1], baseY: 0 },
        livestock: { x: curCoords.livestockCenter[0], z: curCoords.livestockCenter[1], baseY: 0 },
        fishery: { x: curCoords.fisheryCenter[0], z: curCoords.fisheryCenter[1], baseY: 0 },
        processing: { x: curCoords.processingCenter[0], z: curCoords.processingCenter[1], baseY: 0 },
      };

      GRID_BUILDING_ORDER.forEach((bid) => {
        const holder = buildingHolderMap[bid];
        const tgt = targetMap[bid];
        const draggingThis = activeDrag && activeDrag.id === bid;
        const tx = draggingThis ? activeDrag!.worldX : tgt.x;
        const tz = draggingThis ? activeDrag!.worldZ : tgt.z;
        const ty = draggingThis ? tgt.baseY + 0.36 : tgt.baseY;
        const lerpA = draggingThis ? 1 - Math.exp(-20 * dtFrame) : smoothZone;
        holder.position.x = THREE.MathUtils.lerp(holder.position.x, tx, lerpA);
        holder.position.z = THREE.MathUtils.lerp(holder.position.z, tz, lerpA);
        holder.position.y = THREE.MathUtils.lerp(holder.position.y, ty, lerpA);
        if (tgt.rotY !== undefined) {
          holder.rotation.y = shortestAngleLerp(holder.rotation.y, tgt.rotY, smoothZone);
        }
      });

      // Sync Dynamic 24x24 Custom Road Network (InstancedMesh — automatically skips tiles underneath buildings to prevent Z-fighting!)
      const curRoads = state.roadTiles ?? createDefaultRoadTiles(curGrid);
      const curRoadStyle = state.roadStyle ?? 'stone';
      const curPlacedForRoads = state.placedBuildings ?? [];
      const roadLayoutSig = GRID_BUILDING_ORDER.map(
        (bid) => `${curGrid[bid]?.gx ?? 0},${curGrid[bid]?.gz ?? 0},${curGrid[bid]?.rot ?? 0}`
      ).join('|');
      const roadSig = `${curRoadStyle}_${curRoads.length}_${curRoads.join(';')}_${roadLayoutSig}_${curPlacedForRoads.length}`;
      if (roadSig !== lastRoadSig) {
        const styleDef = ROAD_STYLES[curRoadStyle] ?? ROAD_STYLES.stone;
        if (curRoadStyle === 'stone') {
          roadTileMat.map = roadTex;
          roadTileMat.color.set('#ffffff');
          roadTileMat.roughness = 0.88;
        } else if (curRoadStyle === 'paving') {
          roadTileMat.map = roadTex;
          roadTileMat.color.set('#b8c5d6');
          roadTileMat.roughness = 0.78;
        } else {
          roadTileMat.map = null;
          roadTileMat.color.set(styleDef.fillHex);
          roadTileMat.roughness = 0.92;
        }
        roadTileMat.needsUpdate = true;

        let count = 0;
        const roadSet = new Set(curRoads);
        for (let i = 0; i < curRoads.length; i++) {
          const parsed = parseRoadTileKey(curRoads[i]);
          if (!parsed) continue;
          const [gx, gz] = parsed;
          if (isCellOccupiedByBuilding(curGrid, gx, gz, curPlacedForRoads)) continue;
          const wx = GRID_ORIGIN_X + gx + 0.5;
          const wz = GRID_ORIGIN_Z + gz + 0.5;
          roadMatrixDummy.position.set(wx, 0.09, wz);
          roadMatrixDummy.rotation.set(0, 0, 0);
          roadMatrixDummy.scale.set(1, 1, 1);
          roadMatrixDummy.updateMatrix();
          roadInstancedMesh.setMatrixAt(count, roadMatrixDummy.matrix);

          // Orient asphalt yellow center dash along neighbor direction
          const hasH = roadSet.has(`${gx - 1},${gz}`) || roadSet.has(`${gx + 1},${gz}`);
          const hasV = roadSet.has(`${gx},${gz - 1}`) || roadSet.has(`${gx},${gz + 1}`);
          roadMatrixDummy.position.set(wx, 0.118, wz);
          roadMatrixDummy.rotation.set(0, hasH && !hasV ? Math.PI / 2 : 0, 0);
          roadMatrixDummy.updateMatrix();
          roadStripeMesh.setMatrixAt(count, roadMatrixDummy.matrix);
          count++;
        }
        roadInstancedMesh.count = count;
        roadInstancedMesh.instanceMatrix.needsUpdate = true;
        roadStripeMesh.count = count;
        roadStripeMesh.visible = curRoadStyle === 'asphalt' && count > 0;
        roadStripeMesh.instanceMatrix.needsUpdate = true;
        lastRoadSig = roadSig;
      }

      if (!state.layoutEditMode || state.layoutTool === 'move') {
        roadCursorGroup.visible = false;
      }

      // Sync Expandable Grid Lines & Unified Solid Rectangular Land Slab whenever outer parcels are unlocked
      const expandSig = OUTER_PARCEL_ORDER.map((pid) => (state.outerParcels[pid]?.unlocked ? '1' : '0')).join('');
      if (expandSig !== lastGridExpandSig) {
        rebuildExpandableGridLines(state.outerParcels);
        syncUnifiedLandSlab(state.outerParcels);
        lastGridExpandSig = expandSig;
      }

      // Sync Custom Purchased Buildings (3D meshes + ground pads + smooth drag!)
      const curPlacedList = state.placedBuildings ?? [];
      const activeCustomUids = new Set(curPlacedList.map((b) => b.uid));
      for (const [uid, vis] of customVisualMap.entries()) {
        if (!activeCustomUids.has(uid)) {
          customBuildingsGroup.remove(vis.holder);
          gridOverlayGroup.remove(vis.padGroup);
          const idxDrag = gridDraggables.indexOf(vis.padFill);
          if (idxDrag >= 0) gridDraggables.splice(idxDrag, 1);
          customVisualMap.delete(uid);
        }
      }
      curPlacedList.forEach((pb) => {
        const def = CUSTOM_BUILDINGS[pb.kind];
        if (!def) return;
        const pbLevel = (pb.level ?? 1) as BuildingLevel;
        let vis = customVisualMap.get(pb.uid);
        if (!vis) {
          const holder = new THREE.Group();
          const mesh = createCustomBuildingMesh(pb.kind, pbLevel);
          holder.add(mesh);
          holder.traverse((c) => {
            c.userData.entity = { kind: 'custom_building', uid: pb.uid };
            c.userData.customUid = pb.uid;
          });
          const [wx0, wz0] = customBuildingWorldCenter(pb.kind, pb.gx, pb.gz, pb.rot);
          holder.position.set(wx0, 0.08, wz0);
          holder.rotation.y = (pb.rot * Math.PI) / 2;
          customBuildingsGroup.add(holder);

          const padGroup = new THREE.Group();
          const padFill = new THREE.Mesh(
            new THREE.PlaneGeometry(1, 1),
            new THREE.MeshBasicMaterial({
              color: def.color,
              transparent: true,
              opacity: 0.24,
              depthWrite: false,
            })
          );
          padFill.rotation.x = -Math.PI / 2;
          padFill.userData.customUid = pb.uid;
          const padOutline = new THREE.LineSegments(
            new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 0.05, 1)),
            new THREE.LineBasicMaterial({ color: def.color })
          );
          padGroup.add(padFill, padOutline);
          padGroup.position.y = 0.155;
          gridOverlayGroup.add(padGroup);
          gridDraggables.push(padFill);

          vis = { kind: pb.kind, level: pbLevel, holder, padGroup, padFill, padOutline };
          customVisualMap.set(pb.uid, vis);
        } else if (vis.level !== pbLevel) {
          // Upgrade finished! Immediately rebuild into the more modern Lv.2 / Lv.3 3D design!
          vis.holder.clear();
          const rebuilt = createCustomBuildingMesh(pb.kind, pbLevel);
          vis.holder.add(rebuilt);
          vis.holder.traverse((c) => {
            c.userData.entity = { kind: 'custom_building', uid: pb.uid };
            c.userData.customUid = pb.uid;
          });
          vis.level = pbLevel;
        }

        const draggingThis = activeDrag?.targetType === 'custom' && activeDrag.customUid === pb.uid;
        const [wx, wz] = customBuildingWorldCenter(pb.kind, pb.gx, pb.gz, pb.rot);
        const tx = draggingThis ? activeDrag!.worldX : wx;
        const tz = draggingThis ? activeDrag!.worldZ : wz;
        const ty = draggingThis ? 0.44 : 0.08;
        const lerpA = draggingThis ? 1 - Math.exp(-20 * dtFrame) : smoothZone;
        vis.holder.position.x = THREE.MathUtils.lerp(vis.holder.position.x, tx, lerpA);
        vis.holder.position.z = THREE.MathUtils.lerp(vis.holder.position.z, tz, lerpA);
        vis.holder.position.y = THREE.MathUtils.lerp(vis.holder.position.y, ty, lerpA);
        vis.holder.rotation.y = shortestAngleLerp(
          vis.holder.rotation.y,
          (pb.rot * Math.PI) / 2,
          smoothZone
        );

        if (state.layoutEditMode) {
          const fp = getCustomBuildingFootprint(pb.kind, pb.rot);
          vis.padGroup.position.x = wx;
          vis.padGroup.position.z = wz;
          vis.padFill.scale.set(fp.w - 0.08, fp.h - 0.08, 1);
          vis.padOutline.scale.set(fp.w - 0.04, 1, fp.h - 0.04);
          const isSel = state.selectedCustomUid === pb.uid;
          (vis.padFill.material as THREE.MeshBasicMaterial).opacity = draggingThis
            ? 0.1
            : isSel
              ? 0.38
              : 0.22;
          (vis.padOutline.material as THREE.LineBasicMaterial).color.set(
            isSel ? '#facc15' : def.color
          );
        }
      });

      // Sync Cities: Skylines Expandable Grid Overlay & Core Footprint Pads
      gridOverlayGroup.visible = state.layoutEditMode;
      if (state.layoutEditMode) {
        GRID_BUILDING_ORDER.forEach((bid) => {
          const pad = footprintPads[bid];
          const p = curGrid[bid] ?? DEFAULT_GRID_LAYOUT[bid];
          const fp = getEffectiveFootprint(bid, p.rot ?? 0);
          const [cx, cz] = gridToWorldCenter(bid, p);
          pad.group.position.x = cx;
          pad.group.position.z = cz;
          pad.fill.scale.set(fp.w - 0.08, fp.h - 0.08, 1);
          pad.outline.scale.set(fp.w - 0.04, 1, fp.h - 0.04);
          const isSel = state.selectedLayoutBuilding === bid;
          const isDragged = activeDrag?.targetType === 'core' && activeDrag.id === bid;
          const fillMat = pad.fill.material as THREE.MeshBasicMaterial;
          const outMat = pad.outline.material as THREE.LineBasicMaterial;
          fillMat.opacity = isDragged ? 0.1 : isSel ? 0.36 : 0.2;
          outMat.color.set(isSel ? '#facc15' : GRID_BUILDINGS[bid].color);
        });
      }

      // Sync Active Drag Ghost OR Build Placement Ghost (snapped W×H squares: GREEN = valid, RED = collision)
      const effectiveBuildGhost = buildHover ?? touchPreviewRef.current;
      if (activeDrag && state.layoutEditMode) {
        const fp =
          activeDrag.targetType === 'core' && activeDrag.id
            ? getEffectiveFootprint(activeDrag.id, activeDrag.rot)
            : getCustomBuildingFootprint(activeDrag.customKind!, activeDrag.rot);
        const ghostColor = activeDrag.valid ? '#22c55e' : '#ef4444';
        const ghostLineColor = activeDrag.valid ? '#86efac' : '#fca5a5';
        dragGhostGroup.visible = true;
        dragGhostGroup.position.x = activeDrag.worldX;
        dragGhostGroup.position.z = activeDrag.worldZ;
        dragGhostFill.scale.set(fp.w - 0.06, fp.h - 0.06, 1);
        (dragGhostFill.material as THREE.MeshBasicMaterial).color.set(ghostColor);
        dragGhostOutline.scale.set(fp.w, 1, fp.h);
        (dragGhostOutline.material as THREE.LineBasicMaterial).color.set(ghostLineColor);
        syncGhostSubGrid(fp.w, fp.h, ghostLineColor);
      } else if (effectiveBuildGhost && state.layoutEditMode && state.layoutTool === 'build') {
        const ghostColor = effectiveBuildGhost.valid ? '#22c55e' : '#ef4444';
        const ghostLineColor = effectiveBuildGhost.valid ? '#86efac' : '#fca5a5';
        dragGhostGroup.visible = true;
        dragGhostGroup.position.x = effectiveBuildGhost.worldX;
        dragGhostGroup.position.z = effectiveBuildGhost.worldZ;
        dragGhostFill.scale.set(effectiveBuildGhost.w - 0.06, effectiveBuildGhost.h - 0.06, 1);
        (dragGhostFill.material as THREE.MeshBasicMaterial).color.set(ghostColor);
        dragGhostOutline.scale.set(effectiveBuildGhost.w, 1, effectiveBuildGhost.h);
        (dragGhostOutline.material as THREE.LineBasicMaterial).color.set(ghostLineColor);
        syncGhostSubGrid(effectiveBuildGhost.w, effectiveBuildGhost.h, ghostLineColor);
      } else {
        dragGhostGroup.visible = false;
      }

      // Handle smooth 1-click camera jump targets (e.g. "Lihat Kampung Pegawai" or "Lihat Irigasi")
      const ctrl = cameraControlRef.current;
      const focusTarget = state.cameraFocusTarget;
      if (focusTarget && focusTarget.seq !== lastFocusSeq) {
        lastFocusSeq = focusTarget.seq;
        ctrl.targetX = THREE.MathUtils.clamp(focusTarget.x, -28, 28);
        ctrl.targetZ = THREE.MathUtils.clamp(focusTarget.z, -28, 29);
        if (typeof focusTarget.zoom === 'number') {
          ctrl.zoom = THREE.MathUtils.clamp(focusTarget.zoom, 0.28, 2.4);
        }
      }
      const curRiotPhase = state.unrest?.phase ?? 'calm';
      const isRiotBurning = !state.visiting && (curRiotPhase === 'riot' || curRiotPhase === 'bankrupt');
      const riotShake = curRiotPhase === 'riot' && !state.visiting ? 0.085 : 0;
      const shakeX = riotShake ? Math.sin(t * 47) * riotShake : 0;
      const shakeZ = riotShake ? Math.cos(t * 53) * riotShake : 0;

      const dist = 24;
      camera.position.set(
        ctrl.targetX + Math.sin(ctrl.yaw) * dist + shakeX,
        21,
        ctrl.targetZ + Math.cos(ctrl.yaw) * dist + shakeZ
      );
      camera.lookAt(ctrl.targetX + shakeX * 0.5, 0, ctrl.targetZ + shakeZ * 0.5);
      if (Math.abs(camera.zoom - ctrl.zoom) > 0.001) {
        camera.zoom = THREE.MathUtils.lerp(camera.zoom, ctrl.zoom, 0.18);
        camera.updateProjectionMatrix();
      }

      // Dynamic sunlight & atmosphere based on timeOfDay + Weather + Riot Inferno!
      const dayPhase = Math.sin(((state.timeOfDay - 6) / 12) * Math.PI);
      const warmth = THREE.MathUtils.clamp(dayPhase, 0, 1);
      const weather = state.weather;
      const isRainy = weather === 'rainy' || weather === 'stormy';
      const warmLightsOn = warmth < 0.35 || isRainy || isRiotBurning;

      const targetBg = isRiotBurning
        ? '#2c110f'
        : weather === 'stormy'
          ? '#1e2730'
          : weather === 'rainy'
            ? '#273640'
            : weather === 'cloudy'
              ? '#36443d'
              : '#344530';
      (scene.background as THREE.Color).lerp(new THREE.Color(targetBg), isRiotBurning ? 0.08 : 0.05);

      let lightningFlash = 0;
      if (weather === 'stormy') {
        if (lightningActiveLeft > 0) {
          lightningActiveLeft -= dtFrame;
          const flicker = Math.sin(t * 75) > -0.35 ? 1 : 0.25;
          lightningFlash = 1.9 * flicker;
          lightningGroup.visible = flicker > 0.5;
          boltGlow.intensity = 6.0 * flicker;
        } else {
          lightningGroup.visible = false;
          boltGlow.intensity = 0;
          if (t >= nextLightningAt) {
            lightningActiveLeft = 0.42;
            nextLightningAt = t + 6.5 + Math.random() * 5.5;
            lightningGroup.position.set(
              (Math.random() - 0.5) * 20,
              0,
              (Math.random() - 0.5) * 18
            );
            lightningGroup.rotation.y = Math.random() * Math.PI * 2;
            soundEngine.playSfx('thunder');
          }
        }
      } else {
        lightningGroup.visible = false;
        boltGlow.intensity = 0;
        lightningActiveLeft = 0;
      }
      const weatherLightMult =
        weather === 'stormy' ? 0.55 : weather === 'rainy' ? 0.72 : weather === 'cloudy' ? 0.86 : 1.0;
      const riotFlicker = isRiotBurning ? 0.35 + Math.sin(t * 19) * 0.18 + Math.cos(t * 27) * 0.12 : 0;
      sun.intensity = isRiotBurning
        ? 0.95 + riotFlicker
        : (0.82 + warmth * 0.65) * weatherLightMult + lightningFlash;
      sun.color.setHSL(
        isRiotBurning ? 0.04 : isRainy ? 0.58 : 0.09 + warmth * 0.03,
        isRiotBurning ? 0.78 : isRainy ? 0.22 : 0.55 - warmth * 0.25,
        isRiotBurning ? 0.62 : isRainy ? 0.8 : 0.86
      );
      hemi.intensity = isRiotBurning ? 0.75 : (0.65 + warmth * 0.35) * (isRainy ? 0.8 : 1.0);
      riotGlowLight.intensity = isRiotBurning ? 4.2 + Math.sin(t * 17) * 1.4 + Math.cos(t * 29) * 0.9 : 0;

      // Update Clouds & Rain
      cloudsGroup.visible = weather !== 'sunny';
      if (cloudsGroup.visible) {
        const cloudColor =
          weather === 'stormy' ? '#475569' : weather === 'rainy' ? '#94a3b8' : '#f1f5f9';
        cloudList.forEach((c) => {
          c.mesh.position.x += c.speed * dtFrame * (weather === 'stormy' ? 2.4 : 1.1);
          if (c.mesh.position.x > 16) c.mesh.position.x = -16;
          c.mesh.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              (child.material as THREE.MeshStandardMaterial).color.set(cloudColor);
            }
          });
        });
      }

      rainLines.visible = isRainy;
      if (isRainy) {
        const posAttr = rainGeo.getAttribute('position') as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        const rainMult = weather === 'stormy' ? 1.7 : 1.0;
        const streakLen = weather === 'stormy' ? 1.05 : 0.68;
        const windX = weather === 'stormy' ? -0.35 : -0.14;
        rainMat.opacity = weather === 'stormy' ? 0.68 : 0.45;
        for (let i = 0; i < RAIN_COUNT; i++) {
          const d = rainData[i];
          d.y -= d.vy * dtFrame * rainMult;
          d.x += windX * dtFrame * 8;
          if (d.y < 0.1) {
            d.y = 12 + Math.random() * 3;
            d.x = (Math.random() - 0.5) * 30;
          }
          const idx = i * 6;
          arr[idx] = d.x;
          arr[idx + 1] = d.y;
          arr[idx + 2] = d.z;
          arr[idx + 3] = d.x + windX;
          arr[idx + 4] = d.y - streakLen;
          arr[idx + 5] = d.z + 0.08;
        }
        posAttr.needsUpdate = true;
      }

      // Sync Customizable Farmhouse
      const houseSig = JSON.stringify({
        tier: state.farmhouse.tier,
        roof: state.farmhouse.roofColor,
        wall: state.farmhouse.wallColor,
        decor: state.farmhouse.enabledDecor,
        lights: warmLightsOn,
      });
      if (houseSig !== lastHouseSignature) {
        houseHolder.clear();
        const builtHouse = createFarmhouseMesh(state.farmhouse, warmLightsOn);
        tagEntity(builtHouse, { kind: 'house' }, 'house');
        houseHolder.add(builtHouse);
        lastHouseSignature = houseSig;
      }

      // Sync Harvest Storage Warehouse 3D Visual
      if (state.storageLevel !== lastStorageLevel) {
        storageHolder.clear();
        const builtStorage = createStorageBuildingMesh(state.storageLevel);
        tagEntity(builtStorage, { kind: 'storage' }, 'storage');
        storageHolder.add(builtStorage);
        lastStorageLevel = state.storageLevel;
      }

      // Sync Endgame Palm Oil Estate & PKS
      const isPalmMature = state.palmEstate.treeAgeMonths >= 30;
      const palmSig = `${state.palmEstate.unlocked}_${
        state.palmEstate.hectares >= 100 ? 3 : state.palmEstate.hectares >= 10 ? 2 : 1
      }_${state.palmEstate.pksLevel}_${isPalmMature}`;
      if (palmSig !== lastPalmSignature) {
        palmHolder.clear();
        const builtPalm = createPalmEstateMesh(
          state.palmEstate.unlocked,
          state.palmEstate.hectares,
          state.palmEstate.pksLevel,
          isPalmMature
        );
        tagEntity(builtPalm, { kind: 'palm' }, 'palm');
        palmHolder.add(builtPalm);
        lastPalmSignature = palmSig;
      }

      // Sync Outer Expansion Parcels (Ring 1 & Ring 2 — Ring 2 signboards show only after Ring 1 side unlocked!)
      outerParcelVisuals.forEach((opv) => {
        const p = state.outerParcels[opv.id];
        if (!p) return;
        const reqId = OUTER_PARCEL_DEFS[opv.id].requires;
        const hiddenByReq = Boolean(reqId && !state.outerParcels[reqId]?.unlocked);
        const sig = `${p.unlocked}_${hiddenByReq}`;
        if (opv.sig !== sig) {
          opv.holder.clear();
          if (!p.unlocked && !hiddenByReq) {
            const built = createOuterParcelMesh(opv.id, false, p.usage);
            tagEntity(built, { kind: 'outer_parcel', id: opv.id });
            opv.holder.add(built);
          }
          opv.sig = sig;
        }
      });

      // Sync Co-op Online Friend Avatars walking gently around the central crossroads!
      const members = (state.coopRoom?.members ?? []).slice(0, 3);
      const activeMemberIds = new Set(members.map((m) => m.userId));
      for (const [uid, av] of coopAvatarMap.entries()) {
        if (!activeMemberIds.has(uid)) {
          coopAvatarContainer.remove(av.mesh);
          coopAvatarMap.delete(uid);
        }
      }
      members.forEach((m, idx) => {
        let av = coopAvatarMap.get(m.userId);
        if (!av) {
          const mesh = createFarmerMesh(m.shirtColor || '#2563eb');
          coopAvatarContainer.add(mesh);
          av = { mesh, phase: idx * 2.1 + 0.5 };
          coopAvatarMap.set(m.userId, av);
        }
        const ang = t * 0.35 + av.phase;
        const fx = 0.2 + Math.cos(ang) * 4.5;
        const fz = 0.2 + Math.sin(ang) * 4.5;
        av.mesh.position.set(fx, 0.12 + Math.abs(Math.sin(t * 6 + av.phase)) * 0.04, fz);
        av.mesh.rotation.y = Math.atan2(-Math.sin(ang), Math.cos(ang));
      });

      // Sync Farmer Outfit Tier & Shirt Color dynamically (Petani -> Juragan -> Bos Sawit!)
      const outfitInfo = getFarmerOutfitTier(
        state.level,
        state.palmEstate.hectares,
        state.coins
      );
      const farmerOutfitSig = `${outfitInfo.tier}_${state.farmhouse.shirtColor}`;
      if (farmerOutfitSig !== lastFarmerOutfitSig) {
        farmer.clear();
        const rebuilt = createFarmerMesh(state.farmhouse.shirtColor, outfitInfo.tier);
        const hitCyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.46, 0.46, 1.38, 8),
          new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false })
        );
        hitCyl.position.y = 0.68;
        rebuilt.add(hitCyl);
        tagEntity(rebuilt, { kind: 'world_info', infoId: 'farmer' });
        farmer.add(rebuilt);
        lastFarmerOutfitSig = farmerOutfitSig;
      }

      // Sync Plots
      state.plots.forEach((plot, i) => {
        const vis = plotVisuals[i];
        vis.lockSign.visible = !plot.unlocked;
        const soilMat = vis.soil.material as THREE.MeshStandardMaterial;
        if (!plot.unlocked) {
          if (soilMat.map !== null) {
            soilMat.map = null;
            soilMat.needsUpdate = true;
          }
          soilMat.color.set('#5a8044');
        } else {
          const wantTex = plot.watered ? wetSoilTex : drySoilTex;
          if (soilMat.map !== wantTex) {
            soilMat.map = wantTex;
            soilMat.color.set('#ffffff');
            soilMat.needsUpdate = true;
          }
        }

        vis.fertBadge.visible = Boolean(plot.fertilizer);
        if (plot.fertilizer) {
          const fm = vis.fertBadge.material as THREE.MeshStandardMaterial;
          fm.color.set(plot.fertilizer === 'fert_npk' ? '#38bdf8' : '#84cc16');
        }

        if (vis.currentCrop !== plot.cropId) {
          vis.cropHolder.clear();
          vis.currentCrop = plot.cropId;
          if (plot.cropId) {
            vis.cropHolder.add(createCropMesh(plot.cropId));
          }
        }
        if (plot.cropId) {
          const s = 0.22 + (plot.progress / 100) * 0.83;
          const bob = plot.progress >= 100 ? Math.sin(t * 5 + i) * 0.05 : 0;
          vis.cropHolder.scale.set(s, s + bob, s);
        }
      });

      // Sync Livestock Pen Tier Upgrades (Visually transforms on Tier 1 -> 2 -> 3!)
      penVisuals.forEach((pv) => {
        const penState = state.pens[pv.species];
        if (pv.tier !== penState.tier) {
          pv.holder.clear();
          const { w, d } = PEN_LOCAL_LAYOUT[pv.species];
          const groundColor =
            penState.tier === 3
              ? '#9c9284'
              : pv.species === 'chicken'
                ? '#b69c6d'
                : '#7ba657';
          const ground = new THREE.Mesh(
            new THREE.BoxGeometry(w - 0.15, 0.08, d - 0.15),
            new THREE.MeshStandardMaterial({ color: groundColor, roughness: 0.94 })
          );
          ground.position.y = 0.04;
          pv.holder.add(ground);
          pv.holder.add(createFenceBox(w, d, penState.tier));

          const shelter = createPenShelter(pv.species, penState.tier);
          shelter.position.set(-w / 2 + (penState.tier >= 2 ? 1.15 : 0.85), 0.05, -d / 2 + 0.72);
          pv.holder.add(shelter);

          enableShadow(pv.holder);
          tagEntity(pv.holder, { kind: 'pen', species: pv.species });
          pv.tier = penState.tier;
        }
      });

      // Sync Animals (relative to livestockZoneGroup!)
      const activeIds = new Set(state.animals.map((a) => a.id));
      for (const [id, av] of animalVisuals.entries()) {
        if (!activeIds.has(id)) {
          animalContainer.remove(av.mesh);
          animalVisuals.delete(id);
        }
      }
      state.animals.forEach((ani, idx) => {
        let av = animalVisuals.get(ani.id);
        const pen = PEN_LOCAL_LAYOUT[ani.species];
        if (!av) {
          const mesh = createAnimalMesh(ani.species);
          tagEntity(mesh, { kind: 'pen', species: ani.species });
          animalContainer.add(mesh);
          av = {
            id: ani.id,
            species: ani.species,
            mesh,
            phase: idx * 1.9 + Math.random() * 2,
          };
          animalVisuals.set(ani.id, av);
        }
        const rx = pen.w * 0.25;
        const rz = pen.d * 0.22;
        const speedFactor = state.speed === 0 ? 0 : 0.42;
        const angle = t * speedFactor + av.phase;
        const nx = pen.x + 0.35 + Math.cos(angle) * rx;
        const nz = pen.z + 0.18 + Math.sin(angle * 0.8) * rz;
        av.mesh.position.set(
          nx,
          0.14 + Math.abs(Math.sin(t * 4 + av.phase)) * (ani.produceProgress >= 100 ? 0.1 : 0.025),
          nz
        );
        av.mesh.rotation.y = Math.atan2(
          -Math.sin(angle) * rx,
          Math.cos(angle * 0.8) * rz * 0.8
        );
        const scale = 0.72 + (ani.growth / 100) * 0.35;
        av.mesh.scale.setScalar(scale);
      });

      // Sync Ponds + Longyam Coop
      state.ponds.forEach((pond, i) => {
        const vis = pondVisuals[i];
        vis.water.visible = pond.unlocked;
        vis.empangDecor.visible = pond.unlocked;
        vis.dryEarth.visible = !pond.unlocked;
        if (pond.unlocked) {
          vis.water.position.y = 0.19 + Math.sin(t * 2.2 + i) * 0.015;
        }
        if (vis.hasLongyam !== pond.hasLongyam) {
          vis.longyamHolder.clear();
          vis.hasLongyam = pond.hasLongyam;
          if (pond.hasLongyam) {
            const coop = createLongyamCoop();
            tagEntity(coop, { kind: 'pond', id: pond.id });
            vis.longyamHolder.add(coop);
          }
        }
        if (pond.hasLongyam && vis.longyamHolder.children.length > 0) {
          const coop = vis.longyamHolder.children[0];
          const readyEggs = coop.getObjectByName('longyamReadyEggs');
          if (readyEggs) {
            const isChickenReady = (pond.longyamChickenProgress ?? 0) >= 100;
            readyEggs.visible = isChickenReady;
            if (isChickenReady) {
              readyEggs.rotation.y = t * 0.9;
            }
          }
          for (let ci = 0; ci < 3; ci++) {
            const ch = coop.getObjectByName(`longyamChicken_${ci}`);
            if (ch) {
              const peck = Math.max(0, Math.sin(t * 3.8 + ci * 2.1 + i));
              ch.rotation.x = peck > 0.72 ? (peck - 0.72) * 1.1 : 0;
              ch.position.y = 0.87 + Math.abs(Math.sin(t * 2.5 + ci * 1.4)) * 0.025;
            }
          }
        }
        if (vis.fishSpecies !== pond.fishSpecies) {
          vis.fishHolder.clear();
          vis.fishMeshes = [];
          vis.fishSpecies = pond.fishSpecies;
          if (pond.fishSpecies) {
            for (let k = 0; k < 3; k++) {
              const fm = createFishMesh(pond.fishSpecies);
              vis.fishHolder.add(fm);
              vis.fishMeshes.push(fm);
            }
          }
        }
        if (pond.fishSpecies) {
          const fishScale = 0.6 + (pond.progress / 100) * 0.55;
          vis.fishMeshes.forEach((fm, k) => {
            const ang = t * (pond.fed ? 1.4 : 0.8) + k * 2.1 + i;
            fm.position.set(Math.cos(ang) * 0.95, 0, Math.sin(ang) * 0.65);
            fm.rotation.y = -ang;
            fm.scale.setScalar(fishScale);
          });
        }
      });

      // Sync Facilities (visually modernizes on Lv.1 -> Lv.2 -> Lv.3!)
      facilityVisuals.forEach((fv) => {
        const isUnlocked = state.unlockedFacilities[fv.id];
        const facLvl = (state.facilityLevels?.[fv.id] ?? 1) as BuildingLevel;
        if (fv.unlocked !== isUnlocked || fv.level !== facLvl) {
          const puffs = fv.smokePuffs;
          fv.holder.clear();
          puffs.forEach((p) => fv.holder.add(p));
          const built = createFacilityMesh(fv.id, isUnlocked, facLvl);
          tagEntity(built.group, { kind: 'facility', id: fv.id });
          fv.holder.add(built.group);
          fv.spinner = built.spinner;
          fv.smokeAnchor = built.smokeAnchor;
          fv.unlocked = isUnlocked;
          fv.level = facLvl;
        }
        const activeJob = state.processingJobs.some(
          (j) => j.facilityId === fv.id && j.progress < 100
        );
        if (fv.spinner) {
          fv.spinner.rotation.x -= activeJob ? 0.06 : 0.018;
        }
        if (fv.id === 'biogas' && isUnlocked) {
          // Animated glowing cyan bio-gas energy bubbles & rising plasma sparks above the Bio-Gas reactor!
          const bioBoosted = state.biogasBoostSeconds > 0;
          fv.smokePuffs.forEach((puff, idx) => {
            puff.visible = true;
            const speed = bioBoosted ? 1.25 : 0.65;
            const p = (t * speed + idx * 0.33) % 1;
            const px = (facLvl === 3 ? 0.84 : 0.28) + Math.sin(t * 3.5 + idx * 2.1) * 0.14;
            const pz = 0.52;
            puff.position.set(px, (facLvl === 3 ? 1.78 : 0.62) + p * 0.92, pz);
            puff.scale.setScalar((0.35 + (1 - p) * 0.38) * (bioBoosted ? 1.35 : 1.0));
            const pm = puff.material as THREE.MeshStandardMaterial;
            pm.color.set('#38bdf8');
            pm.emissive.set('#0ea5e9');
            pm.emissiveIntensity = bioBoosted ? 2.0 : 1.2;
            pm.opacity = (1 - p) * 0.85;
          });
        } else if (fv.smokeAnchor && isUnlocked) {
          // Continuous realistic smoke plumes from Saung Asap Ikan & Pawon (gentle simmer idle, thick lively smoke when processing!)
          const showSmoke = activeJob || fv.id === 'smokehouse' || fv.id === 'kitchen';
          fv.smokePuffs.forEach((puff, idx) => {
            puff.visible = showSmoke;
            if (showSmoke) {
              const p = (t * (activeJob ? 0.85 : 0.42) + idx * 0.33) % 1;
              puff.position.set(
                fv.smokeAnchor!.x + Math.sin(t * 2.2 + idx * 1.7) * 0.12 + p * 0.15,
                fv.smokeAnchor!.y + p * (activeJob ? 1.25 : 0.85),
                fv.smokeAnchor!.z + Math.cos(t * 1.8 + idx) * 0.08
              );
              puff.scale.setScalar((activeJob ? 0.72 : 0.45) + p * (activeJob ? 1.15 : 0.65));
              const pm = puff.material as THREE.MeshStandardMaterial;
              pm.color.set('#e7e5e4');
              pm.emissive.set('#000000');
              pm.emissiveIntensity = 0;
              pm.opacity = (1 - p) * (activeJob ? 0.72 : 0.42);
            }
          });
        } else {
          fv.smokePuffs.forEach((puff) => {
            puff.visible = false;
          });
        }
      });

      // === KAMPUNG RUMAH PEGAWAI (Autonomous NPC Houses) ===
      const curStaffList = state.staff ?? [];
      const activeHouseIds = new Set<string>();
      curStaffList.forEach((st) => {
        if (st.houseLevel <= 0) return;
        activeHouseIds.add(st.id);
        const existing = npcHouseMap.get(st.id);
        if (!existing || existing.level !== st.houseLevel) {
          if (existing) npcHousesGroup.remove(existing.mesh);
          const roleDef = STAFF_ROLES[st.role];
          const hMesh = createNpcHouseMesh(st.houseLevel as 1 | 2 | 3, roleDef.accentHex);
          const [hx, hz] = NPC_HOUSE_VILLAGE_SLOTS[st.houseSlotIdx % NPC_HOUSE_VILLAGE_SLOTS.length];
          hMesh.position.set(hx, 0.04, hz);
          hMesh.rotation.y = Math.PI; // Faces north toward the farm road!
          tagEntity(hMesh, { kind: 'npc_house', staffId: st.id });
          npcHousesGroup.add(hMesh);
          npcHouseMap.set(st.id, { level: st.houseLevel, mesh: hMesh });
        }
      });
      for (const [sid, entry] of npcHouseMap.entries()) {
        if (!activeHouseIds.has(sid)) {
          npcHousesGroup.remove(entry.mesh);
          npcHouseMap.delete(sid);
        }
      }

      // Dynamic Komplek Street Lamp brightness based on dusk/night/rain!
      villageLampBulbs.forEach((b) => {
        const bm = b.material as THREE.MeshStandardMaterial;
        bm.emissiveIntensity = warmLightsOn ? 1.85 : 0.45;
      });

      // === LIVING KOMPLEK PERUMAHAN WARGA NPCs (Strolling, Jogging, Porch Gardening, Pos Ronda & Neighbor Chat!) ===
      const builtHouseStaff = curStaffList.filter((st) => st.houseLevel > 0);
      const komplekSig = builtHouseStaff.map((s) => `${s.id}:${s.houseSlotIdx}:${s.houseLevel}`).join('|');
      if (komplekSig !== lastKomplekSig) {
        lastKomplekSig = komplekSig;
        const baseResidents: {
          id: string;
          role: NpcRole;
          variant: number;
          name: string;
          title: string;
          emoji: string;
          quote: string;
          accentHex: string;
          isJogger: boolean;
          homeX: number;
        }[] = [
          {
            id: 'komplek_pak_rt',
            role: 'satpam',
            variant: 10,
            name: 'Pak RT Hendra',
            title: 'Ketua RT & Ronda Komplek',
            emoji: '🏘️',
            quote: 'Komplek pegawai makin ramai dan asri Bos! Setiap malam ronda keliling aman terkendali.',
            accentHex: '#0ea5e9',
            isJogger: false,
            homeX: -16.8,
          },
          {
            id: 'komplek_bu_rina',
            role: 'penjaga_warung',
            variant: 11,
            name: 'Bu Rina',
            title: 'Warga Komplek & Ibu PKK',
            emoji: '💐',
            quote: 'Pagi-pagi enak jalan santai di boulevard komplek sambil sapa tetangga!',
            accentHex: '#ec4899',
            isJogger: false,
            homeX: 16.5,
          },
          {
            id: 'komplek_jogger',
            role: 'warga',
            variant: 12,
            name: 'Mas Bagas',
            title: 'Warga Komplek • Jogging Rutin',
            emoji: '🏃',
            quote: 'Jalan kompleknya mulus, cocok banget buat lari pagi sebelum kerja di kebun!',
            accentHex: '#22c55e',
            isJogger: true,
            homeX: 0,
          },
        ];

        // Add up to 6 dynamic resident family members / off-duty staff living in built komplek houses!
        const residentNames = ['Mbak Nisa', 'Kang Dedi', 'Bu Lilis', 'Mas Fajar', 'Mbak Wulan', 'Pak Bambang'];
        const residentQuotes = [
          'Rumah di komplek pegawai nyaman banget, dekat sama kebun & taman!',
          'Lagi nyapu teras sekalian mampir ngobrol sama tetangga sebelah.',
          'Sore-sore enaknya nongkrong santai di bangku taman komplek!',
          'Terima kasih Bos, sejak kerja di sini keluarga kami punya rumah layak di komplek!',
        ];
        builtHouseStaff.slice(0, 6).forEach((st, idx) => {
          const [hx] = NPC_HOUSE_VILLAGE_SLOTS[st.houseSlotIdx % NPC_HOUSE_VILLAGE_SLOTS.length];
          baseResidents.push({
            id: `komplek_res_${st.id}`,
            role: idx % 2 === 0 ? 'warga' : 'penjaga_warung',
            variant: 20 + idx,
            name: residentNames[idx % residentNames.length],
            title: `Keluarga ${st.name.split(' ').slice(0, 2).join(' ')} (Kavling #${st.houseSlotIdx + 1})`,
            emoji: '🏡',
            quote: residentQuotes[idx % residentQuotes.length],
            accentHex: STAFF_ROLES[st.role]?.accentHex ?? '#10b981',
            isJogger: false,
            homeX: hx,
          });
        });

        const desiredKomplekIds = new Set(baseResidents.map((r) => r.id));
        for (const [kid, kNpc] of komplekNpcMap.entries()) {
          if (!desiredKomplekIds.has(kid)) {
            komplekNpcGroup.remove(kNpc.mesh);
            komplekNpcMap.delete(kid);
          }
        }

        baseResidents.forEach((spec, idx) => {
          if (komplekNpcMap.has(spec.id)) return;
          const profile: NpcProfile = {
            id: spec.id,
            role: spec.role,
            name: spec.name,
            title: spec.title,
            emoji: spec.emoji,
            workplace: 'Komplek Perumahan Warga Nusantara',
            status: spec.isJogger ? 'Jogging sehat di boulevard komplek' : 'Bersosialisasi & merawat halaman komplek',
            specialty: 'Menghidupkan suasana komplek perumahan pegawai & warga Nusantara.',
            quote: spec.quote,
            accentHex: spec.accentHex,
          };
          const mesh = createNpcMesh(spec.role, spec.variant);
          const hitbox = new THREE.Mesh(
            new THREE.CylinderGeometry(0.46, 0.46, 1.38, 8),
            new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false })
          );
          hitbox.position.y = 0.68;
          mesh.add(hitbox);

          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.36, 0.48, 20),
            new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide })
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.y = 0.03;
          ring.visible = false;
          mesh.add(ring);

          tagEntity(mesh, { kind: 'npc', npc: profile });
          const startX = THREE.MathUtils.clamp(spec.homeX + (idx % 2 === 0 ? -0.4 : 0.4), -17.5, 17.5);
          const startZ = 23.05 + ((idx % 3) - 1) * 0.28;
          mesh.position.set(startX, 0.14, startZ);
          komplekNpcGroup.add(mesh);

          komplekNpcMap.set(spec.id, {
            id: spec.id,
            profile,
            mesh,
            ring,
            x: startX,
            z: startZ,
            rot: idx % 2 === 0 ? Math.PI / 2 : -Math.PI / 2,
            isJogger: spec.isJogger,
            baseSpeed: spec.isJogger ? 2.35 : 1.15 + (idx % 3) * 0.16,
            speed: spec.isJogger ? 2.35 : 1.2,
            walkPhase: idx * 1.9,
            waitTimer: spec.isJogger ? 0.3 : 0.5 + Math.random() * 2.0,
            idleMode: 'stroll_look',
            idleBaseRot: 0,
            subQueue: [],
          });
        });
      }

      // 60 FPS Dynamic Komplek Resident Roaming, Porch Visits, Jogging & Neighbor Chatting!
      const komplekArr = Array.from(komplekNpcMap.values());
      const komplekDt = Math.min(0.08, dtFrame) * (state.speed > 0 ? Math.min(2, state.speed) : 0.45);
      const selectedKomplekId = state.selected?.kind === 'npc' ? state.selected.npc.id : null;

      const assignNextKomplekTrip = (res: KomplekResident) => {
        const laneZ = 22.75 + Math.random() * 0.72; // Safe boulevard walking band (22.75..23.47)
        const queue: [number, number][] = [];
        // If currently on a house porch (z > 23.65), step out cleanly onto boulevard sidewalk first!
        if (res.z > 23.65) {
          queue.push([res.x, laneZ]);
        }

        if (res.isJogger) {
          // Jogger runs briskly between West Pos Ronda (-16.8) and East Taman Komplek (+16.8)!
          const targetX = res.x < 0 ? 14.5 + Math.random() * 2.5 : -14.5 - Math.random() * 2.5;
          queue.push([targetX, 22.85 + Math.random() * 0.4]);
          res.waitTimer = 0.5 + Math.random() * 1.1;
          res.idleMode = 'stroll_look';
        } else {
          const roll = Math.random();
          if (roll < 0.45 && builtHouseStaff.length > 0) {
            // Visit a built house front porch (tending yard / greeting neighbor!)
            const pick = builtHouseStaff[Math.floor(Math.random() * builtHouseStaff.length)];
            const [hx] = NPC_HOUSE_VILLAGE_SLOTS[pick.houseSlotIdx % NPC_HOUSE_VILLAGE_SLOTS.length];
            const porchX = hx + (Math.random() - 0.5) * 0.7;
            queue.push([porchX, laneZ]);
            queue.push([porchX, 23.95 + Math.random() * 0.16]);
            res.idleMode = Math.random() < 0.55 ? 'yard' : 'wave';
          } else if (roll < 0.65) {
            // Hang out at Pos Ronda Komplek (West) or Taman Komplek (East)
            const goWest = Math.random() < 0.5;
            const tx = goWest ? -17.3 + Math.random() * 1.1 : 16.6 + Math.random() * 1.1;
            queue.push([tx, laneZ]);
            queue.push([tx, 23.75]);
            res.idleMode = 'chat';
          } else if (roll < 0.78) {
            // Walk up to the Gapura Komplek entrance to greet passers-by!
            const gxE = (Math.random() - 0.5) * 1.2;
            queue.push([gxE, laneZ]);
            queue.push([gxE, 21.85]);
            res.idleMode = 'wave';
          } else {
            // Casual neighborhood stroll along the boulevard
            const tx = THREE.MathUtils.clamp(res.x + (Math.random() - 0.5) * 14, -16.5, 16.5);
            queue.push([tx, laneZ]);
            res.idleMode = 'stroll_look';
          }
          res.waitTimer = 1.4 + Math.random() * 3.2;
        }
        res.speed = res.baseSpeed * (0.88 + Math.random() * 0.24);
        res.idleBaseRot = res.rot;
        res.subQueue = queue;
      };

      for (let ki = 0; ki < komplekArr.length; ki++) {
        const res = komplekArr[ki];
        const isSel = res.id === selectedKomplekId;
        res.ring.visible = isSel;
        if (isSel) res.ring.scale.setScalar(1 + Math.sin(t * 5) * 0.08);

        const legL = res.mesh.getObjectByName('legL');
        const legR = res.mesh.getObjectByName('legR');
        const armL = res.mesh.getObjectByName('armL');
        const armR = res.mesh.getObjectByName('armR');

        if (isRiotBurning) {
          // Komplek Warga surge furiously toward the Gapura Komplek entrance protesting & jumping!
          const rallyX = Math.sin(t * 1.8 + ki * 1.7) * 2.6;
          const rallyZ = 21.8 + (ki % 3) * 0.65;
          const dxR = rallyX - res.x;
          const dzR = rallyZ - res.z;
          const distR = Math.hypot(dxR, dzR);
          if (distR > 0.45) {
            const st = Math.min(distR, 3.6 * komplekDt);
            res.x += (dxR / distR) * st;
            res.z += (dzR / distR) * st;
            res.rot = shortestAngleLerp(res.rot, Math.atan2(dxR, dzR), 1 - Math.exp(-10 * dtFrame));
          } else {
            res.rot = shortestAngleLerp(res.rot, Math.PI + Math.sin(t * 5 + ki) * 0.4, 1 - Math.exp(-8 * dtFrame));
          }
          res.walkPhase += 14 * komplekDt;
          const fury = Math.sin(res.walkPhase) * 0.8;
          if (legL) legL.rotation.x = fury;
          if (legR) legR.rotation.x = -fury;
          if (armL) armL.rotation.x = -2.45 + Math.sin(t * 14 + ki) * 0.55;
          if (armR) armR.rotation.x = -2.45 - Math.sin(t * 14 + ki) * 0.55;
          res.mesh.position.set(res.x, 0.14 + Math.abs(Math.sin(t * 13 + ki)) * 0.22, res.z);
          res.mesh.rotation.y = res.rot;
          res.mesh.rotation.x = 0.08;
        } else if (isSel) {
          const camH = Math.atan2(camera.position.x - res.x, camera.position.z - res.z);
          res.rot = shortestAngleLerp(res.rot, camH, 1 - Math.exp(-10 * dtFrame));
          if (legL) legL.rotation.x = THREE.MathUtils.lerp(legL.rotation.x, 0, 0.25);
          if (legR) legR.rotation.x = THREE.MathUtils.lerp(legR.rotation.x, 0, 0.25);
          if (armL) armL.rotation.x = THREE.MathUtils.lerp(armL.rotation.x, 0, 0.25);
          if (armR) armR.rotation.x = -0.7 + Math.sin(t * 6.5) * 0.35;
          res.mesh.position.set(res.x, 0.14, res.z);
          res.mesh.rotation.y = res.rot;
          res.mesh.rotation.x = 0;
        } else if (res.waitTimer > 0) {
          res.waitTimer -= komplekDt;
          if (legL) legL.rotation.x = THREE.MathUtils.lerp(legL.rotation.x, 0, 0.2);
          if (legR) legR.rotation.x = THREE.MathUtils.lerp(legR.rotation.x, 0, 0.2);

          // Check if another Komplek neighbor is nearby -> turn & chat!
          let neighbor: KomplekResident | null = null;
          for (let kj = 0; kj < komplekArr.length; kj++) {
            if (kj === ki) continue;
            if (Math.hypot(komplekArr[kj].x - res.x, komplekArr[kj].z - res.z) < 2.2) {
              neighbor = komplekArr[kj];
              break;
            }
          }

          if (neighbor) {
            const nh = Math.atan2(neighbor.x - res.x, neighbor.z - res.z);
            res.rot = shortestAngleLerp(res.rot, nh, 1 - Math.exp(-7 * dtFrame));
            if (armL) armL.rotation.x = THREE.MathUtils.lerp(armL.rotation.x, -0.35 + Math.sin(t * 4.5 + ki) * 0.22, 0.2);
            if (armR) armR.rotation.x = THREE.MathUtils.lerp(armR.rotation.x, -0.45 - Math.sin(t * 4.5 + ki) * 0.25, 0.2);
          } else if (res.idleMode === 'yard') {
            // Sweeping / tending house front yard!
            res.rot = shortestAngleLerp(res.rot, 0, 1 - Math.exp(-5 * dtFrame));
            const sw = Math.sin(t * 5.4 + ki) * 0.34;
            if (armL) armL.rotation.x = THREE.MathUtils.lerp(armL.rotation.x, -0.65 + sw, 0.22);
            if (armR) armR.rotation.x = THREE.MathUtils.lerp(armR.rotation.x, -0.65 - sw, 0.22);
            res.mesh.rotation.x = THREE.MathUtils.lerp(res.mesh.rotation.x, 0.1, 0.2);
          } else if (res.idleMode === 'wave') {
            if (armL) armL.rotation.x = THREE.MathUtils.lerp(armL.rotation.x, 0, 0.2);
            if (armR) armR.rotation.x = THREE.MathUtils.lerp(armR.rotation.x, -0.65 + Math.sin(t * 6 + ki) * 0.3, 0.22);
            res.mesh.rotation.x = THREE.MathUtils.lerp(res.mesh.rotation.x, 0, 0.2);
          } else {
            const look = res.idleBaseRot + Math.sin(t * 1.2 + ki) * 0.55;
            res.rot = shortestAngleLerp(res.rot, look, 1 - Math.exp(-4 * dtFrame));
            if (armL) armL.rotation.x = THREE.MathUtils.lerp(armL.rotation.x, 0, 0.2);
            if (armR) armR.rotation.x = THREE.MathUtils.lerp(armR.rotation.x, 0, 0.2);
            res.mesh.rotation.x = THREE.MathUtils.lerp(res.mesh.rotation.x, 0, 0.2);
          }
          res.mesh.position.set(res.x, 0.14 + Math.sin(t * 2.4 + ki) * 0.008, res.z);
          res.mesh.rotation.y = res.rot;
        } else {
          if (res.subQueue.length === 0) {
            assignNextKomplekTrip(res);
          }
          const tgt = res.subQueue[0];
          if (tgt) {
            const dx = tgt[0] - res.x;
            const dz = tgt[1] - res.z;
            const dist = Math.hypot(dx, dz);
            if (dist > 0.14) {
              const step = Math.min(dist, res.speed * komplekDt);
              res.x += (dx / dist) * step;
              res.z += (dz / dist) * step;
              res.rot = shortestAngleLerp(res.rot, Math.atan2(dx, dz), 1 - Math.exp(-10 * dtFrame));
              const cadence = res.isJogger ? 5.6 : 4.2;
              res.walkPhase += res.speed * cadence * komplekDt;
              const swing = Math.sin(res.walkPhase) * (res.isJogger ? 0.78 : 0.54);
              if (legL) legL.rotation.x = swing;
              if (legR) legR.rotation.x = -swing;
              if (armL) armL.rotation.x = res.isJogger ? -0.45 - swing * 0.75 : -swing * 0.65;
              if (armR) armR.rotation.x = res.isJogger ? -0.45 + swing * 0.75 : swing * 0.65;
              res.mesh.rotation.x = THREE.MathUtils.lerp(res.mesh.rotation.x, res.isJogger ? 0.1 : 0.03, 0.2);
              const bounce = Math.abs(Math.cos(res.walkPhase)) * (res.isJogger ? 0.065 : 0.032);
              res.mesh.position.set(res.x, 0.14 + bounce, res.z);
              res.mesh.rotation.y = res.rot;
            } else {
              res.subQueue.shift();
              if (res.subQueue.length === 0) {
                assignNextKomplekTrip(res);
              }
            }
          }
        }
      }

      // === VISIBLE 3D FARM IRRIGATION SYSTEM (Pompa Sumur Bor / Smart Irigasi IoT Sprinklers!) ===
      const curIot = state.iotUnlocked ?? DEFAULT_IOT_UNLOCKED;
      const showIrrigation = Boolean(state.hasIrrigationPump || curIot.smart_irrigation);
      irrigationSystem.visible = showIrrigation;
      if (showIrrigation) {
        for (let si = 0; si < 4; si++) {
          const spHead = irrigationSystem.getObjectByName(`sprinklerHead_${si}`);
          if (spHead) {
            spHead.rotation.y = t * (curIot.smart_irrigation ? 3.8 : 2.6) + si * 1.4;
          }
        }
      }

      // === LIVE 3D SMART FARMING IOT VISUALS (Autonomous Sawit-Aware Agri-Drone + Moisture Sensors!) ===
      const [fcx, fcz] = curCoords.farmCenter;
      const dockX = fcx + 4.45;
      const dockZ = fcz + 3.4;
      droneDockPad.visible = Boolean(curIot.agri_drone);
      droneDockPad.position.set(dockX, 0.1, dockZ);

      agriDrone.visible = Boolean(curIot.agri_drone);
      if (agriDrone.visible) {
        if (!droneFlight.initialized) {
          droneFlight.initialized = true;
          droneFlight.x = dockX;
          droneFlight.z = dockZ;
          agriDrone.position.set(dockX, droneCurAlt, dockZ);
        }

        const droneShouldFly = weather !== 'rainy' && weather !== 'stormy' && !isRiotBurning;
        const dDt = Math.min(0.06, dtFrame) * (state.speed > 0 ? Math.min(2.2, state.speed) : 0.45);

        if (droneShouldFly) {
          // Dynamically detect ALL live farm, PKS Sawit, player-placed Blok Sawit Mandiri & Greenhouse blocks!
          const curPlacedDrone = state.placedBuildings ?? [];
          const droneTargets: {
            key: string;
            x: number;
            z: number;
            radius: number;
            alt: number;
            kind: 'farm' | 'palm' | 'palm_block' | 'greenhouse';
          }[] = [
            { key: 'core_farm', x: fcx, z: fcz, radius: 3.6, alt: 3.9, kind: 'farm' },
          ];
          if (state.palmEstate.unlocked) {
            droneTargets.push({
              key: 'core_palm',
              x: curCoords.palmPos[0],
              z: curCoords.palmPos[1],
              radius: 3.5,
              alt: 4.65,
              kind: 'palm',
            });
          }
          for (let bi = 0; bi < curPlacedDrone.length; bi++) {
            const pb = curPlacedDrone[bi];
            if (pb.kind === 'palm_block') {
              const [px, pz] = customBuildingWorldCenter(pb.kind, pb.gx, pb.gz, pb.rot);
              droneTargets.push({
                key: `pb_${pb.uid}`,
                x: px,
                z: pz,
                radius: 2.55,
                alt: 4.45,
                kind: 'palm_block',
              });
            } else if (pb.kind === 'greenhouse') {
              const [gxW, gzW] = customBuildingWorldCenter(pb.kind, pb.gx, pb.gz, pb.rot);
              droneTargets.push({
                key: `gh_${pb.uid}`,
                x: gxW,
                z: gzW,
                radius: 2.0,
                alt: 3.75,
                kind: 'greenhouse',
              });
            }
          }

          // Check if current target still exists (and follow it smoothly if player moved the block!)
          let activeTarget = droneTargets.find((tg) => tg.key === droneFlight.targetKey) ?? null;

          const pickNextDroneTarget = () => {
            let candidates = droneTargets.filter(
              (tg) => !droneFlight.visitedKeys.has(tg.key) && tg.key !== droneFlight.targetKey
            );
            if (candidates.length === 0) {
              droneFlight.visitedKeys.clear();
              candidates = droneTargets.filter((tg) => tg.key !== droneFlight.targetKey);
              if (candidates.length === 0) candidates = droneTargets;
            }
            // Nearest-neighbor with gentle organic variety among top 3 closest unvisited sawit/farm blocks!
            candidates.sort(
              (a, b) =>
                Math.hypot(a.x - droneFlight.x, a.z - droneFlight.z) -
                Math.hypot(b.x - droneFlight.x, b.z - droneFlight.z)
            );
            const pickPool = candidates.slice(0, Math.min(3, candidates.length));
            const chosen = pickPool[Math.floor(Math.random() * pickPool.length)];
            droneFlight.targetKey = chosen.key;
            droneFlight.targetX = chosen.x;
            droneFlight.targetZ = chosen.z;
            droneFlight.targetRadius = chosen.radius;
            droneFlight.targetAlt = chosen.alt;
            droneFlight.targetKind = chosen.kind;
            droneFlight.phase = 'transit';
            droneFlight.orbitAngle = Math.atan2(
              droneFlight.z - chosen.z,
              droneFlight.x - chosen.x
            );
            droneFlight.scanLeft = chosen.kind === 'palm_block' ? 3.2 + Math.random() * 1.6 : 4.2 + Math.random() * 1.8;
            return chosen;
          };

          if (!activeTarget) {
            activeTarget = pickNextDroneTarget();
          } else {
            droneFlight.targetX = activeTarget.x;
            droneFlight.targetZ = activeTarget.z;
            droneFlight.targetRadius = activeTarget.radius;
            droneFlight.targetAlt = activeTarget.alt;
            droneFlight.targetKind = activeTarget.kind;
          }

          let desiredPitch = 0;
          if (droneFlight.phase === 'transit') {
            const entryX = droneFlight.targetX + Math.cos(droneFlight.orbitAngle) * droneFlight.targetRadius;
            const entryZ = droneFlight.targetZ + Math.sin(droneFlight.orbitAngle) * droneFlight.targetRadius;
            const dx = entryX - droneFlight.x;
            const dz = entryZ - droneFlight.z;
            const dist = Math.hypot(dx, dz);
            const cruiseSpeed = dist > 10 ? 7.6 : 5.4;
            if (dist > 0.35) {
              const step = Math.min(dist, cruiseSpeed * dDt);
              droneFlight.x += (dx / dist) * step;
              droneFlight.z += (dz / dist) * step;
              const heading = Math.atan2(dx, dz);
              droneFlight.rot = shortestAngleLerp(droneFlight.rot, heading, 1 - Math.exp(-7 * dtFrame));
              desiredPitch = Math.min(0.22, dist * 0.04);
            } else {
              droneFlight.phase = 'orbit_scan';
              droneFlight.visitedKeys.add(droneFlight.targetKey);
            }
          } else {
            // Orbiting & laser-scanning this Ladang / PKS Sawit / Blok Sawit Mandiri!
            const angularSpd = droneFlight.targetKind === 'palm_block' ? 1.35 : 1.05;
            droneFlight.orbitAngle += angularSpd * dDt;
            const ox = droneFlight.targetX + Math.cos(droneFlight.orbitAngle) * droneFlight.targetRadius;
            const oz = droneFlight.targetZ + Math.sin(droneFlight.orbitAngle) * droneFlight.targetRadius;
            const dx = ox - droneFlight.x;
            const dz = oz - droneFlight.z;
            droneFlight.x = THREE.MathUtils.lerp(droneFlight.x, ox, 1 - Math.exp(-8 * dtFrame));
            droneFlight.z = THREE.MathUtils.lerp(droneFlight.z, oz, 1 - Math.exp(-8 * dtFrame));
            if (Math.hypot(dx, dz) > 0.01) {
              const tangentHeading = Math.atan2(dx, dz);
              droneFlight.rot = shortestAngleLerp(
                droneFlight.rot,
                tangentHeading,
                1 - Math.exp(-8 * dtFrame)
              );
            }
            desiredPitch = 0.06;
            droneFlight.scanLeft -= dDt;
            if (droneFlight.scanLeft <= 0 && droneTargets.length > 1) {
              pickNextDroneTarget();
            }
          }

          const targetAlt =
            (droneFlight.phase === 'transit' ? droneFlight.targetAlt + 0.55 : droneFlight.targetAlt) +
            Math.sin(t * 2.8) * 0.14;
          droneCurAlt = THREE.MathUtils.lerp(droneCurAlt, targetAlt, 1 - Math.exp(-3.5 * dtFrame));
          droneFlight.pitch = THREE.MathUtils.lerp(
            droneFlight.pitch,
            desiredPitch,
            1 - Math.exp(-6 * dtFrame)
          );

          agriDrone.position.set(droneFlight.x, droneCurAlt, droneFlight.z);
          agriDrone.rotation.y = droneFlight.rot;
          agriDrone.rotation.x = droneFlight.pitch;
          for (let r = 0; r < 4; r++) {
            const rotMesh = agriDrone.getObjectByName(`droneRotor_${r}`);
            if (rotMesh) rotMesh.rotation.y += 0.72;
          }
        } else {
          // Safely flies back & lands on Docking Pad during Rain & Storm!
          const dx = dockX - droneFlight.x;
          const dz = dockZ - droneFlight.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.15) {
            const step = Math.min(dist, 6.2 * dDt);
            droneFlight.x += (dx / dist) * step;
            droneFlight.z += (dz / dist) * step;
            droneFlight.rot = shortestAngleLerp(
              droneFlight.rot,
              Math.atan2(dx, dz),
              1 - Math.exp(-6 * dtFrame)
            );
          }
          const targetAlt = dist > 1.2 ? 3.4 : 0.28;
          droneCurAlt = THREE.MathUtils.lerp(droneCurAlt, targetAlt, 1 - Math.exp(-3.5 * dtFrame));
          droneFlight.pitch = THREE.MathUtils.lerp(droneFlight.pitch, 0, 1 - Math.exp(-6 * dtFrame));
          agriDrone.position.set(droneFlight.x, droneCurAlt, droneFlight.z);
          agriDrone.rotation.y = droneFlight.rot;
          agriDrone.rotation.x = droneFlight.pitch;
          if (droneCurAlt > 0.55) {
            for (let r = 0; r < 4; r++) {
              const rotMesh = agriDrone.getObjectByName(`droneRotor_${r}`);
              if (rotMesh) rotMesh.rotation.y += 0.35;
            }
          }
        }
        const scanCone = agriDrone.getObjectByName('droneScanCone') as THREE.Mesh | undefined;
        if (scanCone) {
          const isScanningNow = droneShouldFly && droneCurAlt > 2.2 && droneFlight.phase === 'orbit_scan';
          scanCone.visible = isScanningNow;
          if (scanCone.visible) {
            const scanMat = scanCone.material as THREE.MeshBasicMaterial;
            // Bright emerald laser over Sawit / Blok Sawit Mandiri, crisp cyan over Ladang & Greenhouse!
            scanMat.color.set(
              droneFlight.targetKind === 'palm' || droneFlight.targetKind === 'palm_block'
                ? '#4ade80'
                : '#38bdf8'
            );
            scanMat.opacity = 0.14 + Math.sin(t * 6.5) * 0.07;
          }
        }
      }

      const [fx0, fz0] = curCoords.farmCenter;
      const stakeOffsets: [number, number][] = [
        [-4.2, -3.5],
        [4.2, -3.5],
        [-4.2, 3.5],
        [4.2, 3.5],
      ];
      iotIrrigationStakes.forEach((stMesh, idx) => {
        stMesh.visible = Boolean(curIot.smart_irrigation);
        if (stMesh.visible) {
          stMesh.position.set(fx0 + stakeOffsets[idx][0], 0.12, fz0 + stakeOffsets[idx][1]);
          const led = stMesh.getObjectByName('iotLed');
          if (led) led.scale.setScalar(0.85 + Math.sin(t * 4.5 + idx) * 0.25);
        }
      });

      iotFeederStakes.forEach((stMesh, idx) => {
        stMesh.visible = Boolean(curIot.auto_feeder_iot);
        if (stMesh.visible) {
          const [zx, zz] = idx === 0 ? curCoords.livestockCenter : curCoords.fisheryCenter;
          stMesh.position.set(zx + 4.3, 0.12, zz - 3.3);
          const led = stMesh.getObjectByName('iotLed');
          if (led) led.scale.setScalar(0.85 + Math.sin(t * 5 + idx) * 0.25);
        }
      });

      iotGridStake.visible = Boolean(curIot.smart_grid_iot);
      if (iotGridStake.visible) {
        const [px, pz] = curCoords.processingCenter;
        iotGridStake.position.set(px + 4.4, 0.12, pz - 3.3);
        const led = iotGridStake.getObjectByName('iotLed');
        if (led) led.scale.setScalar(0.9 + Math.sin(t * 6) * 0.3);
      }

      // Sync 3D Construction Scaffolding & Animated Hammering Builder Overlays!
      const curUpgrades = state.activeUpgrades ?? [];
      const activeUpgIds = new Set(curUpgrades.map((u) => u.id));
      for (const [id, mesh] of constructionMap.entries()) {
        if (!activeUpgIds.has(id)) {
          constructionGroup.remove(mesh);
          constructionMap.delete(id);
        }
      }
      curUpgrades.forEach((task, idx) => {
        let cx = 0;
        let cz = 0;
        let cw = 3.2;
        let cd = 3.0;
        if (task.target.kind === 'house') {
          [cx, cz] = curCoords.housePos;
          cw = 4.9;
          cd = 3.9;
        } else if (task.target.kind === 'storage') {
          [cx, cz] = curCoords.storagePos;
          cw = 3.8;
          cd = 2.8;
        } else if (task.target.kind === 'pen') {
          const pen = curCoords.pens[task.target.species];
          cx = pen.x;
          cz = pen.z;
          cw = pen.w;
          cd = pen.d;
        } else if (task.target.kind === 'facility') {
          [cx, cz] = curCoords.facilities[task.target.id];
          cw = 2.6;
          cd = 2.2;
        } else if (task.target.kind === 'pks') {
          [cx, cz] = curCoords.palmPos;
          cw = 6.9;
          cd = 3.9;
        } else if (task.target.kind === 'custom_building') {
          const targetUid = task.target.uid;
          const pb = curPlacedList.find((b) => b.uid === targetUid);
          if (!pb) return;
          [cx, cz] = customBuildingWorldCenter(pb.kind, pb.gx, pb.gz, pb.rot);
          const fp = getCustomBuildingFootprint(pb.kind, pb.rot);
          cw = fp.w;
          cd = fp.h;
        }
        let ov = constructionMap.get(task.id);
        if (!ov) {
          ov = createConstructionOverlayMesh(cw, cd);
          constructionGroup.add(ov);
          constructionMap.set(task.id, ov);
        }
        ov.position.set(cx, 0.08, cz);
        const phase = t * 11 + idx * 1.7;
        const arm = ov.getObjectByName('hammerArm');
        if (arm) arm.rotation.x = -0.35 + Math.sin(phase) * 0.78;
        const spark = ov.getObjectByName('workSpark');
        if (spark) {
          const hit = Math.max(0, Math.sin(phase));
          spark.scale.setScalar(0.35 + hit * 1.05);
          spark.visible = hit > 0.2;
        }
        const bldr = ov.getObjectByName('builder');
        if (bldr) bldr.position.y = 0.08 + Math.abs(Math.sin(phase * 0.5)) * 0.04;
      });

      // === SILKY-SMOOTH 60 FPS ARTICULATED FARMER WALK ===
      const fState = state.farmer;
      const posAlpha = 1 - Math.exp(-11 * dtFrame);
      const prevX = smoothFarmerX;
      const prevZ = smoothFarmerZ;
      smoothFarmerX = THREE.MathUtils.lerp(smoothFarmerX, fState.x, posAlpha);
      smoothFarmerZ = THREE.MathUtils.lerp(smoothFarmerZ, fState.z, posAlpha);

      const moveSpeed = Math.hypot(smoothFarmerX - prevX, smoothFarmerZ - prevZ) / Math.max(0.001, dtFrame);
      const isMovingVisually = moveSpeed > 0.15;

      const rotAlpha = 1 - Math.exp(-10 * dtFrame);
      if (isMovingVisually) {
        const heading = Math.atan2(smoothFarmerX - prevX, smoothFarmerZ - prevZ);
        smoothFarmerRot = shortestAngleLerp(smoothFarmerRot, heading, rotAlpha);
        walkCycle += Math.min(18, moveSpeed * 3.4) * dtFrame;
      } else {
        smoothFarmerRot = shortestAngleLerp(smoothFarmerRot, fState.facing, rotAlpha);
      }

      const legL = farmer.getObjectByName('legL');
      const legR = farmer.getObjectByName('legR');
      const armL = farmer.getObjectByName('armL');
      const armR = farmer.getObjectByName('armR');

      if (isRiotBurning) {
        // Farmer panics in front of burning house waving arms overhead!
        const panicX = curCoords.housePos[0] + Math.sin(t * 3.8) * 1.9;
        const panicZ = curCoords.housePos[1] + 2.4 + Math.cos(t * 2.5) * 0.5;
        smoothFarmerX = THREE.MathUtils.lerp(smoothFarmerX, panicX, 1 - Math.exp(-6 * dtFrame));
        smoothFarmerZ = THREE.MathUtils.lerp(smoothFarmerZ, panicZ, 1 - Math.exp(-6 * dtFrame));
        smoothFarmerRot = shortestAngleLerp(
          smoothFarmerRot,
          Math.atan2(panicX - smoothFarmerX, panicZ - smoothFarmerZ),
          1 - Math.exp(-8 * dtFrame)
        );
        const pSwing = Math.sin(t * 16) * 0.85;
        if (legL) legL.rotation.x = pSwing;
        if (legR) legR.rotation.x = -pSwing;
        if (armL) armL.rotation.x = -2.6 + Math.sin(t * 14) * 0.45;
        if (armR) armR.rotation.x = -2.6 - Math.sin(t * 14) * 0.45;
        farmer.position.y = 0.12 + Math.abs(Math.sin(t * 14)) * 0.16;
        farmer.rotation.x = -0.05;
      } else if (isMovingVisually) {
        const swing = Math.sin(walkCycle) * 0.62;
        if (legL) legL.rotation.x = swing;
        if (legR) legR.rotation.x = -swing;
        if (armL) armL.rotation.x = -swing * 0.75;
        if (armR) armR.rotation.x = swing * 0.75;
        farmer.position.y = 0.12 + Math.abs(Math.cos(walkCycle)) * 0.045;
        farmer.rotation.x = THREE.MathUtils.lerp(farmer.rotation.x, 0.05, 0.15);
      } else if (fState.activity === 'working') {
        const workSwing = Math.sin(t * 9) * 0.5;
        if (legL) legL.rotation.x = THREE.MathUtils.lerp(legL.rotation.x, 0, 0.2);
        if (legR) legR.rotation.x = THREE.MathUtils.lerp(legR.rotation.x, 0, 0.2);
        if (armL) armL.rotation.x = -0.5 + workSwing;
        if (armR) armR.rotation.x = -0.5 - workSwing;
        farmer.position.y = 0.12;
        farmer.rotation.x = THREE.MathUtils.lerp(farmer.rotation.x, 0.18, 0.15);
      } else {
        if (legL) legL.rotation.x = THREE.MathUtils.lerp(legL.rotation.x, 0, 0.2);
        if (legR) legR.rotation.x = THREE.MathUtils.lerp(legR.rotation.x, 0, 0.2);
        if (armL) armL.rotation.x = THREE.MathUtils.lerp(armL.rotation.x, 0, 0.2);
        if (armR) armR.rotation.x = THREE.MathUtils.lerp(armR.rotation.x, 0, 0.2);
        farmer.position.y = 0.12;
        farmer.rotation.x = THREE.MathUtils.lerp(farmer.rotation.x, 0, 0.15);
      }
      farmer.position.x = smoothFarmerX;
      farmer.position.z = smoothFarmerZ;
      farmer.rotation.y = smoothFarmerRot;

      // === ROLE-APPROPRIATE NUSANTARA 3D NPCs (100% Collision-Free Road-Following Patrol!) ===
      const npcSig = [
        curGrid.house.gx,
        curGrid.house.gz,
        curGrid.storage.gx,
        curGrid.storage.gz,
        curGrid.palm.gx,
        curGrid.palm.gz,
        curGrid.farm.gx,
        curGrid.farm.gz,
        curGrid.livestock.gx,
        curGrid.livestock.gz,
        curGrid.processing.gx,
        curGrid.processing.gz,
        curGrid.fishery.gx,
        curGrid.fishery.gz,
        state.palmEstate.unlocked ? 1 : 0,
        curPlacedList.map((b) => `${b.uid}:${b.kind}:${b.gx},${b.gz},${b.rot}`).join(';'),
        curRoads.length,
      ].join('|');

      if (npcSig !== lastNpcSig) {
        lastNpcSig = npcSig;

        const safeStop = (wx: number, wz: number, preferRoad = false): [number, number] =>
          findNearestWalkablePoint(wx, wz, curRoads, curGrid, curPlacedList, preferRoad);

        const dedupeStops = (pts: [number, number][]): [number, number][] => {
          const out: [number, number][] = [];
          for (const p of pts) {
            if (!out.some((e) => Math.hypot(p[0] - e[0], p[1] - e[1]) <= 0.55)) {
              out.push(p);
            }
          }
          return out.length > 0 ? out : [safeStop(0.5, 0.5, true)];
        };

        // Shared village social POIs & role-cluster pools so NPCs roam organically across the ENTIRE estate!
        const roadWorldPts: [number, number][] = [];
        for (let r = 0; r < curRoads.length; r++) {
          const parsed = parseRoadTileKey(curRoads[r]);
          if (!parsed) continue;
          const [rgx, rgz] = parsed;
          if (isCellOccupiedByBuilding(curGrid, rgx, rgz, curPlacedList)) continue;
          roadWorldPts.push([GRID_ORIGIN_X + rgx + 0.5, GRID_ORIGIN_Z + rgz + 0.5]);
        }

        const rawSocialStops: [number, number][] = [
          safeStop(curCoords.housePos[0], curCoords.housePos[1] + 2.6, true),
          safeStop(curCoords.storagePos[0], curCoords.storagePos[1] + 2.1, true),
          safeStop(curCoords.farmCenter[0], curCoords.farmCenter[1] + 4.1, true),
        ];
        const palmClusterStops: [number, number][] = state.palmEstate.unlocked
          ? [
              safeStop(curCoords.palmPos[0] - 2.6, curCoords.palmPos[1] + 2.5, true),
              safeStop(curCoords.palmPos[0] + 2.6, curCoords.palmPos[1] + 2.5, true),
            ]
          : [];
        const ranchClusterStops: [number, number][] = [
          safeStop(curCoords.livestockCenter[0] - 5.1, curCoords.livestockCenter[1], true),
          safeStop(curCoords.livestockCenter[0], curCoords.livestockCenter[1] + 4.1, true),
          safeStop(curCoords.fisheryCenter[0] + 4.8, curCoords.fisheryCenter[1], true),
        ];
        const factoryClusterStops: [number, number][] = [
          safeStop(curCoords.processingCenter[0] - 5.1, curCoords.processingCenter[1], true),
          safeStop(curCoords.processingCenter[0], curCoords.processingCenter[1] + 4.1, true),
          safeStop(curCoords.storagePos[0], curCoords.storagePos[1] + 2.1, true),
        ];
        const logisticsClusterStops: [number, number][] = [
          safeStop(curCoords.storagePos[0], curCoords.storagePos[1] + 2.1, true),
          safeStop(curCoords.processingCenter[0], curCoords.processingCenter[1] + 4.1, true),
        ];

        curPlacedList.forEach((pb) => {
          const [bx, bz] = customBuildingWorldCenter(pb.kind, pb.gx, pb.gz, pb.rot);
          const fp = getCustomBuildingFootprint(pb.kind, pb.rot);
          const front = safeStop(bx, bz + fp.h / 2 + 0.65, true);
          if (pb.kind === 'warung' || pb.kind === 'gazebo' || pb.kind === 'mushola') {
            rawSocialStops.push(front);
          } else if (pb.kind === 'palm_block') {
            palmClusterStops.push(front);
          } else if (
            pb.kind === 'extra_chicken_coop' ||
            pb.kind === 'extra_goat_pen' ||
            pb.kind === 'extra_cow_barn' ||
            pb.kind === 'greenhouse'
          ) {
            ranchClusterStops.push(front);
          } else if (
            pb.kind === 'milk_factory' ||
            pb.kind === 'meat_factory' ||
            pb.kind === 'wool_factory' ||
            pb.kind === 'solar_park'
          ) {
            factoryClusterStops.push(front);
          } else if (
            pb.kind === 'kopdes_office' ||
            pb.kind === 'mbg_kitchen' ||
            pb.kind === 'truck_garage'
          ) {
            logisticsClusterStops.push(front);
            rawSocialStops.push(front);
          }
        });
        // Add 10 evenly-sampled road hubs so social/errand walks explore all boulevards!
        if (roadWorldPts.length > 0) {
          const sampleStep = Math.max(1, Math.floor(roadWorldPts.length / 10));
          for (let ri = 0; ri < roadWorldPts.length; ri += sampleStep) {
            rawSocialStops.push(roadWorldPts[ri]);
          }
        }
        const sharedSocialStops = dedupeStops(rawSocialStops);

        const desiredSpecs: {
          id: string;
          role: NpcRole;
          variant: number;
          workplace: string;
          waypoints: [number, number][];
          socialWaypoints: [number, number][];
          speed: number;
        }[] = [];

        // 1. Anak Kandang / Perawat Ternak & Longyam (roams dynamically across livestock, fishery & extra barns!)
        const lvCenter = curCoords.livestockCenter;
        const fiCenter = curCoords.fisheryCenter;
        desiredSpecs.push({
          id: 'npc_peternak',
          role: 'peternak',
          variant: 0,
          workplace: 'Zona Peternakan & Empang Longyam',
          speed: 1.55,
          waypoints: dedupeStops([
            safeStop(lvCenter[0] - 5.2, lvCenter[1] - 1.5, true),
            safeStop(lvCenter[0] - 5.2, lvCenter[1] + 2.5, true),
            safeStop(fiCenter[0] + 5.2, fiCenter[1] - 2.0, true),
            safeStop(fiCenter[0] + 5.2, fiCenter[1] + 2.0, true),
            ...ranchClusterStops.slice(0, 6),
          ]),
          socialWaypoints: sharedSocialStops,
        });

        // 2. Pekerja Pabrik & Pengolahan (roams across Kompleks Olahan, Factories & Storage!)
        const prCenter = curCoords.processingCenter;
        desiredSpecs.push({
          id: 'npc_pabrik',
          role: 'pekerja_pabrik',
          variant: 1,
          workplace: 'Kompleks Pengolahan & Reaktor Bio-Gas',
          speed: 1.5,
          waypoints: dedupeStops([
            safeStop(prCenter[0] - 5.3, prCenter[1] - 2.5, true),
            safeStop(prCenter[0] - 5.3, prCenter[1] + 2.5, true),
            safeStop(prCenter[0] - 1.5, prCenter[1] - 4.4, true),
            safeStop(prCenter[0] + 3.0, prCenter[1] - 4.4, true),
            ...factoryClusterStops.slice(0, 6),
          ]),
          socialWaypoints: sharedSocialStops,
        });

        // 3. Pemanen Sawit at Palm Estate — stays strictly inside the Palm Estate area!
        if (state.palmEstate.unlocked) {
          const [px, pz] = curCoords.palmPos;
          desiredSpecs.push({
            id: 'npc_palm_estate',
            role: 'pemanen_sawit',
            variant: 2,
            workplace: 'Perkebunan Kelapa Sawit & Pabrik CPO',
            speed: 1.55,
            waypoints: dedupeStops([
              safeStop(px - 3.2, pz + 2.6, false),
              safeStop(px + 3.2, pz + 2.6, false),
              safeStop(px + 4.2, pz, false),
              safeStop(px - 4.2, pz, false),
              safeStop(px + 2.8, pz - 2.6, false),
              safeStop(px - 2.8, pz - 2.6, false),
            ]),
            socialWaypoints: [],
          });
        }

        // 4. Contextual Specialist NPCs per Custom Building (expanded dynamic patrol + cross-building visits!)
        let customNpcBudget = 14;
        curPlacedList.forEach((pb, bIdx) => {
          if (customNpcBudget <= 0) return;
          const [bx, bz] = customBuildingWorldCenter(pb.kind, pb.gx, pb.gz, pb.rot);
          const fp = getCustomBuildingFootprint(pb.kind, pb.rot);
          const frontZ = bz + fp.h / 2 + 0.65;
          const backZ = bz - fp.h / 2 - 0.65;
          const halfW = Math.max(0.8, fp.w / 2 - 0.35);

          if (pb.kind === 'warung') {
            desiredSpecs.push({
              id: `npc_b_${pb.uid}`,
              role: 'penjaga_warung',
              variant: bIdx,
              workplace: `${CUSTOM_BUILDINGS.warung.name} (Lv.${pb.level ?? 1})`,
              speed: 1.28,
              waypoints: dedupeStops([
                safeStop(bx - halfW * 0.75, frontZ, true),
                safeStop(bx + halfW * 0.75, frontZ, true),
                safeStop(bx, frontZ + 0.9, true),
              ]),
              socialWaypoints: sharedSocialStops,
            });
            customNpcBudget -= 1;
          } else if (pb.kind === 'truck_garage') {
            desiredSpecs.push({
              id: `npc_b_${pb.uid}`,
              role: 'supir_truk',
              variant: bIdx,
              workplace: `${CUSTOM_BUILDINGS.truck_garage.name} (Lv.${pb.level ?? 1})`,
              speed: 1.6,
              waypoints: dedupeStops([
                safeStop(bx - halfW * 0.85, frontZ + 0.12, true),
                safeStop(bx + halfW * 0.85, frontZ + 0.12, true),
                ...logisticsClusterStops.slice(0, 5),
              ]),
              socialWaypoints: sharedSocialStops,
            });
            customNpcBudget -= 1;
          } else if (pb.kind === 'boss_hq') {
            desiredSpecs.push({
              id: `npc_hq_sec_${pb.uid}`,
              role: 'satpam',
              variant: bIdx,
              workplace: `${CUSTOM_BUILDINGS.boss_hq.name} (Lv.${pb.level ?? 1})`,
              speed: 1.38,
              waypoints: dedupeStops([
                safeStop(bx - 1.8, frontZ, true),
                safeStop(bx + 1.8, frontZ, true),
                safeStop(bx - 1.8, backZ, true),
                safeStop(curCoords.housePos[0], curCoords.housePos[1] + 2.6, true),
              ]),
              socialWaypoints: sharedSocialStops,
            });
            desiredSpecs.push({
              id: `npc_hq_exec_${pb.uid}`,
              role: 'eksekutif',
              variant: bIdx + 1,
              workplace: `${CUSTOM_BUILDINGS.boss_hq.name} (Lv.${pb.level ?? 1})`,
              speed: 1.65,
              waypoints: dedupeStops([
                safeStop(bx + 2.0, frontZ + 0.55, true),
                safeStop(bx - 2.0, frontZ + 0.55, true),
                ...logisticsClusterStops.slice(0, 4),
                ...palmClusterStops.slice(0, 3),
              ]),
              socialWaypoints: sharedSocialStops,
            });
            customNpcBudget -= 2;
          } else if (pb.kind === 'kopdes_office') {
            desiredSpecs.push({
              id: `npc_b_${pb.uid}`,
              role: 'petugas_kopdes',
              variant: bIdx,
              workplace: `${CUSTOM_BUILDINGS.kopdes_office.name} (Lv.${pb.level ?? 1})`,
              speed: 1.45,
              waypoints: dedupeStops([
                safeStop(bx - 1.6, frontZ, true),
                safeStop(bx + 1.6, frontZ, true),
                ...logisticsClusterStops.slice(0, 5),
              ]),
              socialWaypoints: sharedSocialStops,
            });
            customNpcBudget -= 1;
          } else if (pb.kind === 'palm_block') {
            const sideX = fp.w / 2 + 0.65;
            const nearbyPalmStops = palmClusterStops.filter(
              ([cx, cz]) => Math.hypot(cx - bx, cz - bz) <= 8.5
            );
            desiredSpecs.push({
              id: `npc_b_${pb.uid}`,
              role: 'pemanen_sawit',
              variant: bIdx,
              workplace: `${CUSTOM_BUILDINGS.palm_block.name} (Lv.${pb.level ?? 1})`,
              speed: 1.55,
              waypoints: dedupeStops([
                safeStop(bx - halfW, frontZ, false),
                safeStop(bx + halfW, frontZ, false),
                safeStop(bx + sideX, bz, false),
                safeStop(bx - sideX, bz, false),
                safeStop(bx, backZ, false),
                ...nearbyPalmStops.slice(0, 3),
              ]),
              socialWaypoints: [],
            });
            customNpcBudget -= 1;
          } else if (pb.kind === 'greenhouse') {
            desiredSpecs.push({
              id: `npc_b_${pb.uid}`,
              role: 'peternak',
              variant: bIdx + 2,
              workplace: `${CUSTOM_BUILDINGS.greenhouse.name} (Lv.${pb.level ?? 1})`,
              speed: 1.45,
              waypoints: dedupeStops([
                safeStop(bx - halfW * 0.8, frontZ, true),
                safeStop(bx + halfW * 0.8, frontZ, true),
                safeStop(curCoords.farmCenter[0], curCoords.farmCenter[1] + 4.1, true),
                ...ranchClusterStops.slice(0, 4),
              ]),
              socialWaypoints: sharedSocialStops,
            });
            customNpcBudget -= 1;
          } else if (
            pb.kind === 'milk_factory' ||
            pb.kind === 'meat_factory' ||
            pb.kind === 'wool_factory'
          ) {
            desiredSpecs.push({
              id: `npc_b_${pb.uid}`,
              role: 'pekerja_pabrik',
              variant: bIdx + 3,
              workplace: `${CUSTOM_BUILDINGS[pb.kind].name} (Lv.${pb.level ?? 1})`,
              speed: 1.5,
              waypoints: dedupeStops([
                safeStop(bx - halfW * 0.85, frontZ, true),
                safeStop(bx + halfW * 0.85, frontZ, true),
                ...factoryClusterStops.slice(0, 5),
              ]),
              socialWaypoints: sharedSocialStops,
            });
            customNpcBudget -= 1;
          } else if (pb.kind === 'mbg_kitchen') {
            desiredSpecs.push({
              id: `npc_mbg_chef_${pb.uid}`,
              role: 'petugas_kopdes',
              variant: bIdx + 4,
              workplace: `${CUSTOM_BUILDINGS.mbg_kitchen.name} (Lv.${pb.level ?? 1})`,
              speed: 1.45,
              waypoints: dedupeStops([
                safeStop(bx - 1.6, frontZ, true),
                safeStop(bx + 1.6, frontZ, true),
                ...logisticsClusterStops.slice(0, 4),
              ]),
              socialWaypoints: sharedSocialStops,
            });
            desiredSpecs.push({
              id: `npc_mbg_kurir_${pb.uid}`,
              role: 'supir_truk',
              variant: bIdx + 5,
              workplace: `Dermaga Muat Ompreng — ${CUSTOM_BUILDINGS.mbg_kitchen.name}`,
              speed: 1.58,
              waypoints: dedupeStops([
                safeStop(bx + 1.4, frontZ + 0.45, true),
                safeStop(bx - 1.2, frontZ + 0.45, true),
                ...logisticsClusterStops.slice(0, 5),
              ]),
              socialWaypoints: sharedSocialStops,
            });
            customNpcBudget -= 2;
          }
        });

        // 5. Warga / Pembeli Desa strolling organically across the entire village boulevard network!
        const wargaCount = Math.min(6, 3 + Math.floor(roadWorldPts.length / 120));
        for (let wi = 0; wi < wargaCount; wi++) {
          const pts: [number, number][] =
            roadWorldPts.length >= 6
              ? dedupeStops([
                  roadWorldPts[(wi * 11) % roadWorldPts.length],
                  roadWorldPts[(wi * 11 + Math.floor(roadWorldPts.length * 0.18)) % roadWorldPts.length],
                  roadWorldPts[(wi * 11 + Math.floor(roadWorldPts.length * 0.37)) % roadWorldPts.length],
                  roadWorldPts[(wi * 11 + Math.floor(roadWorldPts.length * 0.56)) % roadWorldPts.length],
                  roadWorldPts[(wi * 11 + Math.floor(roadWorldPts.length * 0.77)) % roadWorldPts.length],
                  ...sharedSocialStops.slice(0, 6),
                ])
              : sharedSocialStops;
          desiredSpecs.push({
            id: `npc_warga_${wi}`,
            role: 'warga',
            variant: wi,
            workplace: 'Jalan Desa & Kawasan Kebun',
            speed: 1.32 + (wi % 3) * 0.14,
            waypoints: pts,
            socialWaypoints: sharedSocialStops,
          });
        }

        const desiredIds = new Set(desiredSpecs.map((sp) => sp.id));
        for (const [eid, active] of npcMap.entries()) {
          if (!desiredIds.has(eid)) {
            npcGroup.remove(active.mesh);
            npcMap.delete(eid);
          }
        }
        for (const sp of desiredSpecs) {
          const existing = npcMap.get(sp.id);
          if (existing) {
            existing.waypoints = sp.waypoints;
            existing.socialWaypoints = sp.socialWaypoints;
            existing.wpIndex = existing.wpIndex % sp.waypoints.length;
            existing.baseSpeed = sp.speed;
            existing.path = [];
            existing.pathIdx = 0;
            // If layout moved onto this NPC, immediately relocate cleanly outside building!
            const curGx = Math.floor(existing.x - GRID_ORIGIN_X);
            const curGz = Math.floor(existing.z - GRID_ORIGIN_Z);
            if (isCellOccupiedByBuilding(curGrid, curGx, curGz, curPlacedList)) {
              const [sx, sz] = safeStop(existing.x, existing.z, true);
              existing.x = sx;
              existing.z = sz;
              existing.mesh.position.set(sx, 0.14, sz);
            }
            existing.profile = buildNpcProfile(sp.id, sp.role, sp.variant, sp.workplace);
            tagEntity(existing.mesh, { kind: 'npc', npc: existing.profile });
          } else {
            const profile = buildNpcProfile(sp.id, sp.role, sp.variant, sp.workplace);
            const mesh = createNpcMesh(sp.role, sp.variant);
            const hitbox = new THREE.Mesh(
              new THREE.CylinderGeometry(0.46, 0.46, 1.38, 8),
              new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false })
            );
            hitbox.position.y = 0.68;
            mesh.add(hitbox);

            const ring = new THREE.Mesh(
              new THREE.RingGeometry(0.36, 0.48, 20),
              new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide })
            );
            ring.rotation.x = -Math.PI / 2;
            ring.position.y = 0.03;
            ring.visible = false;
            mesh.add(ring);

            tagEntity(mesh, { kind: 'npc', npc: profile });
            const [sx, sz] = sp.waypoints[0];
            mesh.position.set(sx, 0.14, sz);
            npcGroup.add(mesh);
            const initDest = sp.waypoints[sp.waypoints.length > 1 ? 1 : 0];
            npcMap.set(sp.id, {
              id: sp.id,
              role: sp.role,
              profile,
              mesh,
              ring,
              waypoints: sp.waypoints,
              socialWaypoints: sp.socialWaypoints,
              wpIndex: sp.waypoints.length > 1 ? 1 : 0,
              currentDest: initDest,
              path: [],
              pathIdx: 0,
              x: sx,
              z: sz,
              rot: Math.random() * Math.PI * 2,
              waitTimer: 0.4 + Math.random() * 2.2,
              baseSpeed: sp.speed,
              speed: sp.speed * (0.9 + Math.random() * 0.2),
              walkPhase: sp.variant * 1.7 + Math.random() * 3,
              idleMode: 'inspect',
              idleBaseRot: 0,
            });
          }
        }
      }

      // Smooth 60 FPS Organic Dynamic NPC Roaming, Social Errands & Expressive Idle/Chat Behavior!
      const selectedNpcId = state.selected?.kind === 'npc' ? state.selected.npc.id : null;
      const npcStepDt = Math.min(0.08, dtFrame) * (state.speed > 0 ? Math.min(2, state.speed) : 0.4);
      const idleModes: ('inspect' | 'work' | 'wave' | 'rest')[] = ['inspect', 'work', 'wave', 'rest'];
      const npcListArr = Array.from(npcMap.values());

      const pickDynamicNpcDestination = (npc: ActiveNpc) => {
        const goSocial =
          npc.role !== 'pemanen_sawit' && npc.socialWaypoints.length > 0 && Math.random() < 0.35;
        const pool = goSocial ? npc.socialWaypoints : npc.waypoints;
        const candidates = pool.filter((pt) => Math.hypot(pt[0] - npc.x, pt[1] - npc.z) > 1.2);
        if (candidates.length === 0) {
          npc.currentDest = pool[Math.floor(Math.random() * pool.length)] ?? [npc.x, npc.z];
        } else {
          // Prefer organic medium-range walks (< 22 units) 75% of the time so NPCs stay lively, 25% long cross-village errands!
          const nearby = candidates.filter((pt) => Math.hypot(pt[0] - npc.x, pt[1] - npc.z) < 22);
          const pickFrom = nearby.length > 0 && Math.random() < 0.75 ? nearby : candidates;
          npc.currentDest = pickFrom[Math.floor(Math.random() * pickFrom.length)];
        }
        npc.speed = npc.baseSpeed * (0.86 + Math.random() * 0.28);
        npc.idleMode = idleModes[Math.floor(Math.random() * idleModes.length)];
        npc.idleBaseRot = npc.rot;
        npc.waitTimer = 1.2 + Math.random() * 3.1;
        npc.path = [];
        npc.pathIdx = 0;
      };

      // Build riot chaos targets (burning buildings + burning vehicles) so EVERY NPC swarms them!
      const riotChaosTargets: [number, number][] = isRiotBurning
        ? [
            curCoords.housePos,
            curCoords.storagePos,
            curCoords.processingCenter,
            curCoords.livestockCenter,
            curCoords.farmCenter,
            ...deliveryVehicles
              .filter((v) => v.mesh.visible && v.state !== 'cooldown')
              .map((v) => [v.x, v.z] as [number, number]),
          ]
        : [];

      for (let ni = 0; ni < npcListArr.length; ni++) {
        const npc = npcListArr[ni];
        const isSelected = npc.id === selectedNpcId;
        npc.ring.visible = isSelected;
        if (isSelected) {
          npc.ring.scale.setScalar(1 + Math.sin(t * 5) * 0.08);
        }

        const nLegL = npc.mesh.getObjectByName('legL');
        const nLegR = npc.mesh.getObjectByName('legR');
        const nArmL = npc.mesh.getObjectByName('armL');
        const nArmR = npc.mesh.getObjectByName('armR');

        if (isRiotBurning && riotChaosTargets.length > 0) {
          // ALL Farm & Village NPCs join the angry riot mob! Sprinting, swarming burning buildings/trucks & raging!
          const [txBase, tzBase] = riotChaosTargets[ni % riotChaosTargets.length];
          const orbAng = t * (1.2 + (ni % 3) * 0.35) * (ni % 2 === 0 ? 1 : -1) + ni * 1.4;
          const orbRad = 2.0 + (ni % 3) * 0.65;
          const destX = txBase + Math.cos(orbAng) * orbRad;
          const destZ = tzBase + Math.sin(orbAng) * orbRad;
          const dxM = destX - npc.x;
          const dzM = destZ - npc.z;
          const distM = Math.hypot(dxM, dzM);
          if (distM > 0.35) {
            const sprint = Math.min(distM, npc.baseSpeed * 2.55 * npcStepDt);
            npc.x += (dxM / distM) * sprint;
            npc.z += (dzM / distM) * sprint;
            npc.rot = shortestAngleLerp(npc.rot, Math.atan2(dxM, dzM), 1 - Math.exp(-10 * dtFrame));
          } else {
            npc.rot = shortestAngleLerp(
              npc.rot,
              Math.atan2(txBase - npc.x, tzBase - npc.z),
              1 - Math.exp(-8 * dtFrame)
            );
          }
          npc.walkPhase += 15 * npcStepDt;
          const rageSwing = Math.sin(npc.walkPhase) * 0.82;
          if (nLegL) nLegL.rotation.x = rageSwing;
          if (nLegR) nLegR.rotation.x = -rageSwing;
          if (nArmL) nArmL.rotation.x = -2.45 + Math.sin(t * 15 + ni) * 0.55;
          if (nArmR) nArmR.rotation.x = -2.45 - Math.sin(t * 15 + ni) * 0.55;
          npc.mesh.position.set(npc.x, 0.14 + Math.abs(Math.sin(t * 13.5 + ni)) * 0.24, npc.z);
          npc.mesh.rotation.y = npc.rot;
          npc.mesh.rotation.x = 0.08;
        } else if (isSelected) {
          const camHeading = Math.atan2(camera.position.x - npc.x, camera.position.z - npc.z);
          npc.rot = shortestAngleLerp(npc.rot, camHeading, 1 - Math.exp(-10 * dtFrame));
          if (nLegL) nLegL.rotation.x = THREE.MathUtils.lerp(nLegL.rotation.x, 0, 0.25);
          if (nLegR) nLegR.rotation.x = THREE.MathUtils.lerp(nLegR.rotation.x, 0, 0.25);
          if (nArmL) nArmL.rotation.x = THREE.MathUtils.lerp(nArmL.rotation.x, 0, 0.25);
          if (nArmR) nArmR.rotation.x = -0.7 + Math.sin(t * 6.5) * 0.35;
          npc.mesh.position.set(npc.x, 0.14, npc.z);
          npc.mesh.rotation.y = npc.rot;
          npc.mesh.rotation.x = THREE.MathUtils.lerp(npc.mesh.rotation.x, 0, 0.2);
        } else if (npc.waitTimer > 0) {
          npc.waitTimer -= npcStepDt;
          if (nLegL) nLegL.rotation.x = THREE.MathUtils.lerp(nLegL.rotation.x, 0, 0.2);
          if (nLegR) nLegR.rotation.x = THREE.MathUtils.lerp(nLegR.rotation.x, 0, 0.2);

          // Live NPC-to-NPC social interaction: if another NPC is nearby while paused, turn to chat & gesture!
          let chatPeer: ActiveNpc | null = null;
          for (let pj = 0; pj < npcListArr.length; pj++) {
            if (pj === ni) continue;
            const other = npcListArr[pj];
            if (Math.hypot(other.x - npc.x, other.z - npc.z) < 2.4) {
              chatPeer = other;
              break;
            }
          }

          if (chatPeer) {
            const peerHeading = Math.atan2(chatPeer.x - npc.x, chatPeer.z - npc.z);
            npc.rot = shortestAngleLerp(npc.rot, peerHeading, 1 - Math.exp(-7 * dtFrame));
            if (nArmL) nArmL.rotation.x = THREE.MathUtils.lerp(nArmL.rotation.x, -0.35 + Math.sin(t * 4.2 + ni) * 0.2, 0.2);
            if (nArmR) nArmR.rotation.x = THREE.MathUtils.lerp(nArmR.rotation.x, -0.45 - Math.sin(t * 4.2 + ni) * 0.25, 0.2);
            npc.mesh.rotation.x = THREE.MathUtils.lerp(npc.mesh.rotation.x, Math.sin(t * 3.5 + ni) * 0.04, 0.2);
          } else if (npc.idleMode === 'inspect') {
            // Dynamically looks around inspecting crops/sawit/buildings!
            const scanHeading = npc.idleBaseRot + Math.sin(t * 1.45 + npc.walkPhase) * 0.65;
            npc.rot = shortestAngleLerp(npc.rot, scanHeading, 1 - Math.exp(-5 * dtFrame));
            if (nArmL) nArmL.rotation.x = THREE.MathUtils.lerp(nArmL.rotation.x, -0.25, 0.18);
            if (nArmR) nArmR.rotation.x = THREE.MathUtils.lerp(nArmR.rotation.x, -0.4 + Math.sin(t * 2.6 + ni) * 0.14, 0.18);
            npc.mesh.rotation.x = THREE.MathUtils.lerp(npc.mesh.rotation.x, 0.05, 0.15);
          } else if (npc.idleMode === 'work') {
            // Rhythmic tending/checking work gesture!
            const workSwing = Math.sin(t * 5.2 + npc.walkPhase) * 0.32;
            if (nArmL) nArmL.rotation.x = THREE.MathUtils.lerp(nArmL.rotation.x, -0.65 + workSwing, 0.22);
            if (nArmR) nArmR.rotation.x = THREE.MathUtils.lerp(nArmR.rotation.x, -0.65 - workSwing, 0.22);
            npc.mesh.rotation.x = THREE.MathUtils.lerp(npc.mesh.rotation.x, 0.1 + Math.abs(workSwing) * 0.08, 0.2);
          } else if (npc.idleMode === 'wave') {
            if (nArmL) nArmL.rotation.x = THREE.MathUtils.lerp(nArmL.rotation.x, 0, 0.2);
            if (nArmR) nArmR.rotation.x = THREE.MathUtils.lerp(nArmR.rotation.x, -0.6 + Math.sin(t * 5.5 + ni) * 0.3, 0.22);
            npc.mesh.rotation.x = THREE.MathUtils.lerp(npc.mesh.rotation.x, 0, 0.2);
          } else {
            const lookAround = npc.idleBaseRot + Math.sin(t * 0.9 + ni) * 0.35;
            npc.rot = shortestAngleLerp(npc.rot, lookAround, 1 - Math.exp(-3.5 * dtFrame));
            if (nArmL) nArmL.rotation.x = THREE.MathUtils.lerp(nArmL.rotation.x, 0, 0.2);
            if (nArmR) nArmR.rotation.x = THREE.MathUtils.lerp(nArmR.rotation.x, 0, 0.2);
            npc.mesh.rotation.x = THREE.MathUtils.lerp(npc.mesh.rotation.x, 0, 0.2);
          }
          npc.mesh.position.set(npc.x, 0.14 + Math.sin(t * 2.5 + ni) * 0.008, npc.z);
          npc.mesh.rotation.y = npc.rot;
        } else {
          // Ensure we have a collision-free Dijkstra path to our dynamic destination!
          if (npc.path.length === 0 || npc.pathIdx >= npc.path.length) {
            const dest = npc.currentDest ?? npc.waypoints[0];
            if (Math.hypot(dest[0] - npc.x, dest[1] - npc.z) > 0.28) {
              npc.path = computeSmartRoadWaypoints(
                npc.x,
                npc.z,
                dest[0],
                dest[1],
                curRoads,
                curGrid,
                curPlacedList
              );
              npc.pathIdx = 0;
              if (npc.path.length === 0) {
                pickDynamicNpcDestination(npc);
              }
            } else {
              pickDynamicNpcDestination(npc);
            }
          }

          const subTarget = npc.path[npc.pathIdx];
          if (subTarget) {
            const dx = subTarget[0] - npc.x;
            const dz = subTarget[1] - npc.z;
            const dist = Math.hypot(dx, dz);
            if (dist > 0.14) {
              const stepDist = Math.min(dist, npc.speed * npcStepDt);
              npc.x += (dx / dist) * stepDist;
              npc.z += (dz / dist) * stepDist;
              const desiredHeading = Math.atan2(dx, dz);
              npc.rot = shortestAngleLerp(npc.rot, desiredHeading, 1 - Math.exp(-10 * dtFrame));
              npc.walkPhase += npc.speed * 4.2 * npcStepDt;
              const swing = Math.sin(npc.walkPhase) * 0.56;
              if (nLegL) nLegL.rotation.x = swing;
              if (nLegR) nLegR.rotation.x = -swing;
              if (nArmL) nArmL.rotation.x = -swing * 0.68;
              if (nArmR) nArmR.rotation.x = swing * 0.68;
              npc.mesh.rotation.x = THREE.MathUtils.lerp(npc.mesh.rotation.x, 0.04, 0.2);
              npc.mesh.position.set(npc.x, 0.14 + Math.abs(Math.cos(npc.walkPhase)) * 0.035, npc.z);
              npc.mesh.rotation.y = npc.rot;
            } else {
              npc.pathIdx += 1;
              if (npc.pathIdx >= npc.path.length) {
                pickDynamicNpcDestination(npc);
              }
            }
          }
        }
      }

      // === SMOOTH 3D LOGISTICS DELIVERY VEHICLES (Strict Road-Only + Pedestrian Yielding + Mobil Distribusi MBG!) ===
      const vDt = Math.min(0.06, dtFrame) * (state.speed > 0 ? Math.min(2.2, state.speed) : 0.35);
      const landBounds = getGridBounds(state.outerParcels);
      const westWorld = GRID_ORIGIN_X + landBounds.minX;
      const eastWorld = GRID_ORIGIN_X + landBounds.maxX;
      const northWorld = GRID_ORIGIN_Z + landBounds.minZ;
      const southWorld = GRID_ORIGIN_Z + landBounds.maxZ;

      // Build strict set of valid, unoccupied paved road tiles — vehicles NEVER drive off-road!
      const validRoadSet = new Set<string>();
      const validRoadCells: [number, number][] = [];
      for (let i = 0; i < curRoads.length; i++) {
        const parsed = parseRoadTileKey(curRoads[i]);
        if (!parsed) continue;
        const [rgx, rgz] = parsed;
        if (isCellOccupiedByBuilding(curGrid, rgx, rgz, curPlacedList)) continue;
        const rk = `${rgx},${rgz}`;
        if (!validRoadSet.has(rk)) {
          validRoadSet.add(rk);
          validRoadCells.push([rgx, rgz]);
        }
      }

      // Check that straight off-screen approach corridor from road gate to outer edge crosses NO building!
      const isStraightCorridorClear = (
        gx: number,
        gz: number,
        side: 'west' | 'east' | 'north' | 'south'
      ): boolean => {
        if (side === 'west') {
          for (let x = gx - 1; x >= landBounds.minX; x--) {
            if (isCellOccupiedByBuilding(curGrid, x, gz, curPlacedList)) return false;
          }
          return true;
        }
        if (side === 'east') {
          for (let x = gx + 1; x < landBounds.maxX; x++) {
            if (isCellOccupiedByBuilding(curGrid, x, gz, curPlacedList)) return false;
          }
          return true;
        }
        if (side === 'north') {
          for (let z = gz - 1; z >= landBounds.minZ; z--) {
            if (isCellOccupiedByBuilding(curGrid, gx, z, curPlacedList)) return false;
          }
          return true;
        }
        for (let z = gz + 1; z < landBounds.maxZ; z++) {
          if (isCellOccupiedByBuilding(curGrid, gx, z, curPlacedList)) return false;
        }
        return true;
      };

      interface RoadHighwayGate {
        side: 'west' | 'east' | 'north' | 'south';
        gx: number;
        gz: number;
        border: [number, number];
        offscreen: [number, number];
      }

      // Discover ONLY real road-connected highway gates at perimeter road endpoints!
      const highwayGates: RoadHighwayGate[] = [];
      if (validRoadCells.length >= 4) {
        const findGateForSide = (
          side: 'west' | 'east' | 'north' | 'south'
        ): RoadHighwayGate | null => {
          let bestCell: [number, number] | null = null;
          let bestScore = Infinity;
          for (const [gx, gz] of validRoadCells) {
            let edgeDist = 999;
            if (side === 'west') edgeDist = gx - landBounds.minX;
            else if (side === 'east') edgeDist = landBounds.maxX - 1 - gx;
            else if (side === 'north') edgeDist = gz - landBounds.minZ;
            else edgeDist = landBounds.maxZ - 1 - gz;
            if (edgeDist > 2) continue;
            if (!isStraightCorridorClear(gx, gz, side)) continue;
            const centerBias =
              side === 'west' || side === 'east' ? Math.abs(gz - 13) : Math.abs(gx - 11);
            const score = edgeDist * 10 + centerBias * 0.25;
            if (score < bestScore) {
              bestScore = score;
              bestCell = [gx, gz];
            }
          }
          if (!bestCell) return null;
          const [gx, gz] = bestCell;
          const wx = GRID_ORIGIN_X + gx + 0.5;
          const wz = GRID_ORIGIN_Z + gz + 0.5;
          const offscreen: [number, number] =
            side === 'west'
              ? [westWorld - 10.5, wz]
              : side === 'east'
                ? [eastWorld + 10.5, wz]
                : side === 'north'
                  ? [wx, northWorld - 10.5]
                  : [wx, southWorld + 10.5];
          return { side, gx, gz, border: [wx, wz], offscreen };
        };

        (['west', 'east', 'south', 'north'] as const).forEach((s) => {
          const gFound = findGateForSide(s);
          if (gFound) highwayGates.push(gFound);
        });
      }

      // Discover ONLY pickup docks that sit directly ON a paved road adjacent to their DEDICATED building!
      // - Mobil Box MBG (box_truck)  -> KHUSUS Dapur SPPG MBG (mbg_kitchen)!
      // - Truk KOPDES (pickup)       -> KHUSUS Gedung Koperasi Desa Merah Putih (kopdes_office)!
      // - Truk Tangki (tanker)       -> Pabrik Susu, Rumah Susu & Kebun Sawit CPO!
      // - Pick-Up Pasar (cargo_pickup) -> Kompleks Pengolahan, Gudang, Pabrik Daging/Wol & Garasi Truk!
      const findAdjacentRoadDock = (targetX: number, targetZ: number, maxDist: number): [number, number] | null => {
        let best: [number, number] | null = null;
        let bestD = maxDist;
        for (const [gx, gz] of validRoadCells) {
          const wx = GRID_ORIGIN_X + gx + 0.5;
          const wz = GRID_ORIGIN_Z + gz + 0.5;
          const d = Math.hypot(wx - targetX, wz - targetZ);
          if (d < bestD) {
            bestD = d;
            best = [gx, gz];
          }
        }
        return best;
      };

      // Check all 1-tile perimeter cells around a custom building (preferring front loading bay first!)
      const findBuildingPerimeterRoadDock = (
        gx: number,
        gz: number,
        w: number,
        h: number,
        preferX: number,
        preferZ: number
      ): [number, number] | null => {
        let best: [number, number] | null = null;
        let bestDist = Infinity;
        for (let x = gx - 1; x <= gx + w; x++) {
          for (let z = gz - 1; z <= gz + h; z++) {
            // Only perimeter ring immediately touching the building footprint
            if (x >= gx && x < gx + w && z >= gz && z < gz + h) continue;
            if (!validRoadSet.has(`${x},${z}`)) continue;
            const wx = GRID_ORIGIN_X + x + 0.5;
            const wz = GRID_ORIGIN_Z + z + 0.5;
            const d = Math.hypot(wx - preferX, wz - preferZ);
            if (d < bestDist) {
              bestDist = d;
              best = [x, z];
            }
          }
        }
        return best;
      };

      const pushUniqueCell = (list: [number, number][], cell: [number, number] | null) => {
        if (!cell) return;
        if (!list.some(([cx, cz]) => cx === cell[0] && cz === cell[1])) {
          list.push(cell);
        }
      };

      const mbgDockCells: [number, number][] = [];
      const kopdesDockCells: [number, number][] = [];
      const tankerDockCells: [number, number][] = [];
      const factoryDockCells: [number, number][] = [];

      if (validRoadCells.length >= 4 && highwayGates.length > 0) {
        curPlacedList.forEach((pb) => {
          const [bx, bz] = customBuildingWorldCenter(pb.kind, pb.gx, pb.gz, pb.rot);
          const fp = getCustomBuildingFootprint(pb.kind, pb.rot);
          const frontX = bx + (pb.kind === 'kopdes_office' ? 1.4 : 0.8);
          const frontZ = bz + fp.h / 2 + 0.6;

          if (pb.kind === 'mbg_kitchen') {
            pushUniqueCell(
              mbgDockCells,
              findBuildingPerimeterRoadDock(pb.gx, pb.gz, fp.w, fp.h, frontX, frontZ) ??
                findAdjacentRoadDock(bx, frontZ, 2.8)
            );
          } else if (pb.kind === 'kopdes_office') {
            pushUniqueCell(
              kopdesDockCells,
              findBuildingPerimeterRoadDock(pb.gx, pb.gz, fp.w, fp.h, frontX, frontZ) ??
                findAdjacentRoadDock(bx, frontZ, 2.8)
            );
          } else if (pb.kind === 'milk_factory') {
            pushUniqueCell(
              tankerDockCells,
              findBuildingPerimeterRoadDock(pb.gx, pb.gz, fp.w, fp.h, bx, frontZ) ??
                findAdjacentRoadDock(bx, frontZ, 2.8)
            );
          } else if (
            pb.kind === 'meat_factory' ||
            pb.kind === 'wool_factory' ||
            pb.kind === 'truck_garage'
          ) {
            pushUniqueCell(
              factoryDockCells,
              findBuildingPerimeterRoadDock(pb.gx, pb.gz, fp.w, fp.h, bx, frontZ) ??
                findAdjacentRoadDock(bx, frontZ, 2.8)
            );
          }
        });

        // General Factory & Warehouse docks (for Pick-Up Ekspedisi Pasar)
        pushUniqueCell(
          factoryDockCells,
          findAdjacentRoadDock(curCoords.processingCenter[0] - 5.2, curCoords.processingCenter[1] - 1.5, 3.0)
        );
        pushUniqueCell(
          factoryDockCells,
          findAdjacentRoadDock(curCoords.processingCenter[0] - 1.0, curCoords.processingCenter[1] - 4.4, 3.0)
        );
        pushUniqueCell(
          factoryDockCells,
          findAdjacentRoadDock(curCoords.storagePos[0] - 2.3, curCoords.storagePos[1] + 0.5, 3.0)
        );

        // Tanker docks (Dairy / Palm CPO)
        if (state.unlockedFacilities.dairy) {
          pushUniqueCell(
            tankerDockCells,
            findAdjacentRoadDock(curCoords.processingCenter[0] - 5.2, curCoords.processingCenter[1] - 1.5, 3.0)
          );
        }
        if (state.palmEstate.unlocked) {
          pushUniqueCell(
            tankerDockCells,
            findAdjacentRoadDock(curCoords.palmPos[0], curCoords.palmPos[1] + 2.6, 3.2)
          );
        }
      }

      const smoothstep01 = (u: number) => {
        const c = Math.max(0, Math.min(1, u));
        return c * c * (3 - 2 * c);
      };

      const getDedicatedDocksForVehicle = (style: DeliveryVehicleStyle): [number, number][] => {
        if (style === 'box_truck') return mbgDockCells; // Mobil MBG -> KHUSUS Dapur MBG!
        if (style === 'pickup') return kopdesDockCells; // Truk KOPDES -> KHUSUS Gedung Kopdes!
        if (style === 'tanker') return tankerDockCells; // Truk Tangki -> Susu & Sawit CPO!
        return factoryDockCells; // Pick-Up Pasar -> Kompleks Olahan, Gudang & Pabrik!
      };

      deliveryVehicles.forEach((veh, vIdx) => {
        const dedicatedDocks = getDedicatedDocksForVehicle(veh.style);

        const cargoObj = veh.mesh.getObjectByName('vehicleCargo');
        const blinkerL = veh.mesh.getObjectByName('blinkerL');
        const blinkerR = veh.mesh.getObjectByName('blinkerR');
        const tailL = veh.mesh.getObjectByName('tailL') as THREE.Mesh | undefined;
        const tailR = veh.mesh.getObjectByName('tailR') as THREE.Mesh | undefined;
        const setBrakeLights = (braking: boolean) => {
          const intensity = braking ? 2.4 : 0.75;
          if (tailL) (tailL.material as THREE.MeshStandardMaterial).emissiveIntensity = intensity;
          if (tailR) (tailR.material as THREE.MeshStandardMaterial).emissiveIntensity = intensity;
        };

        // === RIOT AMBUSH: PASSING VEHICLES ARE STOPPED, ROCKED & SET ON FIRE BY THE MOB! ===
        if (isRiotBurning) {
          // Ensure at least 2 vehicles are trapped & burning dramatically on the road even if all were on cooldown!
          if ((!veh.mesh.visible || veh.state === 'cooldown') && vIdx < 2 && validRoadCells.length > 4) {
            const pickCell = validRoadCells[Math.floor(((vIdx + 1) * validRoadCells.length) / 3) % validRoadCells.length];
            veh.x = GRID_ORIGIN_X + pickCell[0] + 0.5;
            veh.z = GRID_ORIGIN_Z + pickCell[1] + 0.5;
            veh.rot = vIdx === 0 ? 0.35 : -Math.PI / 2 + 0.28;
            veh.state = 'loading';
            veh.curSpeed = 0;
            veh.mesh.visible = true;
            veh.mesh.scale.setScalar(1);
          }

          if (veh.mesh.visible && veh.state !== 'cooldown') {
            veh.curSpeed = THREE.MathUtils.lerp(veh.curSpeed, 0, 1 - Math.exp(-10 * dtFrame));
            setBrakeLights(true);
            const franticFlash = Math.sin(t * 16 + vIdx * 2) > 0;
            if (blinkerL) blinkerL.visible = franticFlash;
            if (blinkerR) blinkerR.visible = franticFlash;
            // Dramatic mob-rocked tilt & jackknifed chassis!
            const rock = Math.sin(t * 11 + vIdx * 1.9) * 0.045;
            const tiltSide = vIdx % 2 === 0 ? 0.14 : -0.14;
            veh.mesh.position.set(veh.x, 0.18 + Math.abs(rock) * 0.4, veh.z);
            veh.mesh.rotation.y = veh.rot + Math.sin(t * 7 + vIdx) * 0.03;
            veh.mesh.rotation.z = tiltSide + rock;
            veh.mesh.rotation.x = Math.cos(t * 9 + vIdx) * 0.035;
          }
          return;
        } else {
          // Restore upright chassis cleanly once calm!
          if (veh.mesh.rotation.z !== 0 || veh.mesh.rotation.x !== 0) {
            veh.mesh.rotation.z = 0;
            veh.mesh.rotation.x = 0;
          }
        }

        // Graceful fade-out abort if the player deleted the road right under a moving vehicle!
        if (veh.fadeOutAbort > 0) {
          veh.fadeOutAbort = Math.max(0, veh.fadeOutAbort - vDt * 2.2);
          veh.mesh.scale.setScalar(Math.max(0.01, veh.fadeOutAbort));
          if (veh.fadeOutAbort <= 0.02) {
            veh.state = 'cooldown';
            veh.cooldownTimer = 3.5;
            veh.mesh.visible = false;
          }
          return;
        }

        if (veh.state === 'cooldown') {
          veh.mesh.visible = false;
          veh.cooldownTimer -= vDt;
          if (veh.cooldownTimer <= 0) {
            // Strictly do NOT spawn if target building isn't built or has no connected road!
            if (highwayGates.length === 0 || dedicatedDocks.length === 0) {
              veh.cooldownTimer = 2.0;
              return;
            }

            // Try to find a 100% road-connected (entryGate -> dedicatedDock -> exitGate) route!
            let chosenEntry: RoadHighwayGate | null = null;
            let chosenDock: [number, number] | null = null;
            let chosenPath: [number, number][] | null = null;

            const tries = Math.min(12, highwayGates.length * dedicatedDocks.length);
            for (let attempt = 0; attempt < tries; attempt++) {
              const gIdx = (deliveryDispatchCounter + vIdx + attempt) % highwayGates.length;
              const dIdx = (deliveryDispatchCounter + vIdx + Math.floor(attempt / highwayGates.length)) % dedicatedDocks.length;
              const gate = highwayGates[gIdx];
              const dock = dedicatedDocks[dIdx];
              const roadPath = computeStrictRoadOnlyPath(
                gate.gx,
                gate.gz,
                dock[0],
                dock[1],
                validRoadSet,
                curGrid,
                curPlacedList
              );
              if (roadPath && roadPath.length > 0) {
                chosenEntry = gate;
                chosenDock = dock;
                chosenPath = roadPath;
                break;
              }
            }

            deliveryDispatchCounter += 1;
            if (!chosenEntry || !chosenDock || !chosenPath) {
              // No road connects highway edge to any factory dock — don't force off-road!
              veh.cooldownTimer = 3.0;
              return;
            }

            // Ensure entry gate isn't already crowded by another vehicle spawning right there
            const spawnBusy = deliveryVehicles.some(
              (other) =>
                other !== veh &&
                other.mesh.visible &&
                Math.hypot(other.x - chosenEntry!.border[0], other.z - chosenEntry!.border[1]) < 4.5
            );
            if (spawnBusy) {
              veh.cooldownTimer = 2.0;
              return;
            }

            veh.entryGateSide = chosenEntry.side;
            veh.dockCell = chosenDock;
            veh.spawnPos = [chosenEntry.offscreen[0], chosenEntry.offscreen[1]];
            veh.x = chosenEntry.offscreen[0];
            veh.z = chosenEntry.offscreen[1];
            veh.path = [chosenEntry.border, ...chosenPath];
            veh.pathIdx = 0;
            veh.curSpeed = veh.maxSpeed * 0.55;
            veh.rot = Math.atan2(chosenEntry.border[0] - veh.x, chosenEntry.border[1] - veh.z);
            veh.state = 'entering';
            veh.loadElapsed = 0;
            veh.yieldTimer = 0;
            veh.bypassPersonTimer = 0;
            veh.laneOffset = 0.24;
            veh.mesh.visible = true;
            veh.mesh.position.set(veh.x, 0.14, veh.z);
            veh.mesh.rotation.y = veh.rot;
            veh.mesh.scale.setScalar(0.02);
            if (cargoObj) cargoObj.visible = false;
            if (blinkerL) blinkerL.visible = false;
            if (blinkerR) blinkerR.visible = false;
            setBrakeLights(false);
          }
        } else if (veh.state === 'loading') {
          veh.loadElapsed += vDt;
          veh.curSpeed = THREE.MathUtils.lerp(veh.curSpeed, 0, 1 - Math.exp(-8 * vDt));
          setBrakeLights(true);
          const blinkOn = Math.sin(t * 7.8 + vIdx) > 0;
          if (blinkerL) blinkerL.visible = blinkOn;
          if (blinkerR) blinkerR.visible = blinkOn;

          if (cargoObj) {
            if (veh.loadElapsed >= 1.65) {
              cargoObj.visible = true;
              const pop = smoothstep01((veh.loadElapsed - 1.65) / 0.45);
              cargoObj.scale.setScalar(0.25 + pop * 0.75);
            } else {
              cargoObj.visible = false;
            }
          }
          veh.mesh.position.set(
            veh.x - Math.cos(veh.rot) * veh.laneOffset,
            0.14 + Math.sin(t * 26 + vIdx) * 0.005,
            veh.z + Math.sin(veh.rot) * veh.laneOffset
          );
          veh.mesh.scale.setScalar(1);

          if (veh.loadElapsed >= veh.loadDuration) {
            // Find a strictly road-connected exit gate (preferring a DIFFERENT side than entry!)
            const orderedGates = [
              ...highwayGates.filter((g) => g.side !== veh.entryGateSide),
              ...highwayGates.filter((g) => g.side === veh.entryGateSide),
            ];
            let chosenExit: RoadHighwayGate | null = null;
            let outRoadPath: [number, number][] | null = null;
            const curGx = Math.floor(veh.x - GRID_ORIGIN_X);
            const curGz = Math.floor(veh.z - GRID_ORIGIN_Z);
            for (const eg of orderedGates) {
              const rp = computeStrictRoadOnlyPath(
                curGx,
                curGz,
                eg.gx,
                eg.gz,
                validRoadSet,
                curGrid,
                curPlacedList
              );
              if (rp && rp.length > 0) {
                chosenExit = eg;
                outRoadPath = rp;
                break;
              }
            }

            if (!chosenExit || !outRoadPath) {
              // Road was erased while parked — smoothly fade out cleanly without driving on grass!
              veh.fadeOutAbort = 1.0;
              return;
            }

            veh.exitPos = [chosenExit.offscreen[0], chosenExit.offscreen[1]];
            veh.path = [...outRoadPath, chosenExit.offscreen];
            veh.pathIdx = 0;
            veh.curSpeed = 0.2;
            veh.yieldTimer = 0;
            veh.state = 'departing';
            if (blinkerL) blinkerL.visible = false;
            if (blinkerR) blinkerR.visible = false;
            setBrakeLights(false);
            if (cargoObj) {
              cargoObj.visible = true;
              cargoObj.scale.setScalar(1);
            }
          }
        } else {
          // Moving smoothly strictly along paved roads ('entering' or 'departing')
          const wp = veh.path[veh.pathIdx];
          if (!wp) {
            if (veh.state === 'entering') {
              veh.state = 'loading';
              veh.loadElapsed = 0;
            } else {
              veh.state = 'cooldown';
              veh.cooldownTimer = 4.5 + vIdx * 2.4;
              veh.mesh.visible = false;
            }
            return;
          }

          // Live guard: if inside estate bounds and next waypoint is NOT offscreen & road was deleted, abort smoothly!
          const isFinalOffscreenWp = veh.state === 'departing' && veh.pathIdx === veh.path.length - 1;
          if (!isFinalOffscreenWp) {
            const wpGx = Math.floor(wp[0] - GRID_ORIGIN_X);
            const wpGz = Math.floor(wp[1] - GRID_ORIGIN_Z);
            if (
              wpGx >= landBounds.minX &&
              wpGx < landBounds.maxX &&
              wpGz >= landBounds.minZ &&
              wpGz < landBounds.maxZ &&
              !validRoadSet.has(`${wpGx},${wpGz}`)
            ) {
              veh.fadeOutAbort = 1.0;
              return;
            }
          }

          // === REAL-TIME PEDESTRIAN YIELDING & DEADLOCK-FREE 2-WAY PASSING (ALA LALU LINTAS INDONESIA!) ===
          const fwdX = Math.sin(veh.rot);
          const fwdZ = Math.cos(veh.rot);
          // Left vector (Indonesian keep-left traffic: shift along leftX, leftZ!)
          const rightX = fwdZ;
          const rightZ = -fwdX;
          const leftX = -rightX;
          const leftZ = -rightZ;

          const visX = veh.x + leftX * veh.laneOffset;
          const visZ = veh.z + leftZ * veh.laneOffset;

          let blockedByPerson = false;
          let blockedByVehicle = false;
          let passingOncoming = false;
          let desiredLaneOffset = 0.24; // Subtle Indonesian keep-left lane discipline

          const checkPersonAhead = (px: number, pz: number): { hit: boolean; fwd: number; lat: number } => {
            const rx = px - visX;
            const rz = pz - visZ;
            const dist = Math.hypot(rx, rz);
            if (dist > 3.6) return { hit: false, fwd: 99, lat: 99 };
            const fwd = rx * fwdX + rz * fwdZ;
            const lat = rx * rightX + rz * rightZ;
            const inCone = fwd > -0.25 && fwd < 3.1 && Math.abs(lat) < 1.05;
            const tooClose = dist < 1.32 && fwd > -0.4;
            return { hit: inCone || tooClose, fwd, lat };
          };

          // 1. Check Main Farmer
          if (checkPersonAhead(smoothFarmerX, smoothFarmerZ).hit) {
            blockedByPerson = true;
          }

          // 2. Check All NPCs (and politely ask idling/crossing NPCs to step aside!)
          npcMap.forEach((npc) => {
            const chk = checkPersonAhead(npc.x, npc.z);
            if (chk.hit) {
              blockedByPerson = true;
              if (npc.waitTimer > 0 && npc.id !== selectedNpcId) {
                npc.waitTimer = 0;
              }
              if (chk.fwd > -0.1 && chk.fwd < 2.8 && Math.abs(chk.lat) < 0.95 && npc.id !== selectedNpcId) {
                const sideSign = chk.lat >= 0 ? 1 : -1;
                const candX = npc.x + rightX * sideSign * 1.25 * dtFrame;
                const candZ = npc.z + rightZ * sideSign * 1.25 * dtFrame;
                const cgx = Math.floor(candX - GRID_ORIGIN_X);
                const cgz = Math.floor(candZ - GRID_ORIGIN_Z);
                if (!isCellOccupiedByBuilding(curGrid, cgx, cgz, curPlacedList)) {
                  npc.x = candX;
                  npc.z = candZ;
                  npc.mesh.position.x = candX;
                  npc.mesh.position.z = candZ;
                }
              }
            }
          });

          // 3. Check Co-op Online Friend Avatars
          coopAvatarMap.forEach((av) => {
            if (checkPersonAhead(av.mesh.position.x, av.mesh.position.z).hit) {
              blockedByPerson = true;
            }
          });

          // 4. Smart Deadlock-Free Vehicle-to-Vehicle Interaction:
          // - Oncoming (papasan): BOTH smoothly pull left (laneOffset -> 0.64) & pass smoothly without stopping!
          // - Parked loading truck: passing truck smoothly overtakes around it!
          // - Same-direction convoy: rear truck smoothly brakes behind lead truck!
          // - Perpendicular crossing: deterministic priority (lower index goes first, higher yields briefly)!
          deliveryVehicles.forEach((other, otherIdx) => {
            if (other === veh || !other.mesh.visible) return;
            const oFwdX = Math.sin(other.rot);
            const oFwdZ = Math.cos(other.rot);
            const oVisX = other.x - oFwdZ * other.laneOffset;
            const oVisZ = other.z + oFwdX * other.laneOffset;

            const rx = oVisX - visX;
            const rz = oVisZ - visZ;
            const dist = Math.hypot(rx, rz);
            if (dist > 6.5) return;

            const fwd = rx * fwdX + rz * fwdZ;
            const lat = rx * rightX + rz * rightZ;
            const headingDot = fwdX * oFwdX + fwdZ * oFwdZ;

            if (other.state === 'loading') {
              // Overtake smoothly around parked loading vehicle instead of getting stuck!
              if (fwd > -0.6 && fwd < 5.0 && Math.abs(lat) < 1.45) {
                passingOncoming = true;
                desiredLaneOffset = lat >= 0 ? 0.72 : -0.72;
              }
            } else if (headingDot < -0.35) {
              // ONCOMING (PAPASAN): Both pull to their own left lane (total 1.28m separation > 1.06m truck width!)
              if (fwd > -1.4 && fwd < 6.4 && Math.abs(lat) < 2.2) {
                passingOncoming = true;
                desiredLaneOffset = Math.max(desiredLaneOffset, 0.64);
              }
            } else if (headingDot > 0.35) {
              // SAME DIRECTION: Safely follow lead vehicle (lead moves ahead -> zero deadlock!)
              if (fwd > 0.15 && fwd < 3.4 && Math.abs(lat) < 0.9) {
                blockedByVehicle = true;
              }
            } else {
              // PERPENDICULAR T-INTERSECTION: Deterministic right-of-way prevents mutual deadlock!
              if (fwd > 0.15 && fwd < 3.4 && Math.abs(lat) < 1.25) {
                const otherIsCloser = dist < 2.6;
                const weYield = vIdx > otherIdx || (otherIsCloser && other.curSpeed > 0.6);
                if (weYield && veh.yieldTimer < 2.2) {
                  blockedByVehicle = true;
                } else {
                  passingOncoming = true;
                  desiredLaneOffset = Math.max(desiredLaneOffset, 0.52);
                }
              }
            }
          });

          // Smoothly ease lateral lane offset ONLY when the vehicle is actually rolling forward!
          // (Prevents stationary trucks from ever sliding left/right while stopped or yielding!)
          if (veh.bypassPersonTimer > 0) {
            veh.bypassPersonTimer = Math.max(0, veh.bypassPersonTimer - vDt);
            blockedByPerson = false;
            passingOncoming = true;
            desiredLaneOffset = Math.max(desiredLaneOffset, 0.66);
          } else if (blockedByPerson && veh.yieldTimer > 2.2) {
            veh.bypassPersonTimer = 3.2;
            blockedByPerson = false;
            passingOncoming = true;
            desiredLaneOffset = Math.max(desiredLaneOffset, 0.66);
          }

          const isYielding = blockedByPerson || blockedByVehicle;
          if (isYielding) {
            veh.yieldTimer += vDt;
          } else {
            veh.yieldTimer = 0;
          }

          // Compute remaining distance along path for smooth braking into dock
          let remDist = Math.hypot(wp[0] - veh.x, wp[1] - veh.z);
          for (let pi = veh.pathIdx; pi < veh.path.length - 1; pi++) {
            remDist += Math.hypot(
              veh.path[pi + 1][0] - veh.path[pi][0],
              veh.path[pi + 1][1] - veh.path[pi][1]
            );
          }

          let targetSpeed = veh.maxSpeed;
          if (isYielding) {
            targetSpeed = 0;
          } else if (veh.state === 'entering' && remDist < 4.2) {
            targetSpeed = Math.max(0.55, veh.maxSpeed * smoothstep01(remDist / 4.2));
          } else if (passingOncoming) {
            targetSpeed *= 0.78;
          }

          const dx = wp[0] - veh.x;
          const dz = wp[1] - veh.z;
          const segDist = Math.hypot(dx, dz);

          const desiredHeading = segDist > 0.02 ? Math.atan2(dx, dz) : veh.rot;
          let angleDiff = desiredHeading - veh.rot;
          while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
          while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
          if (!isYielding && Math.abs(angleDiff) > 0.45) {
            targetSpeed *= 0.6;
          }

          const accelRate = isYielding ? 12.0 : veh.state === 'departing' ? 2.6 : 3.8;
          veh.curSpeed = THREE.MathUtils.lerp(
            veh.curSpeed,
            targetSpeed,
            1 - Math.exp(-accelRate * vDt)
          );
          if (isYielding && veh.curSpeed < 0.08) veh.curSpeed = 0;

          // Only shift lane offset laterally while rolling forward (NEVER crab sideways when stopped!)
          if (!isYielding && veh.curSpeed > 0.25) {
            veh.laneOffset = THREE.MathUtils.lerp(
              veh.laneOffset,
              desiredLaneOffset,
              1 - Math.exp(-4.5 * vDt)
            );
          }

          // Brake lights ON when yielding or braking hard into dock; gentle hazards when waiting for pedestrians!
          const brakingNow = isYielding || (veh.state === 'entering' && remDist < 3.5);
          setBrakeLights(brakingNow);
          const yieldBlink = isYielding && veh.yieldTimer > 0.4 && Math.sin(t * 8 + vIdx) > 0;
          if (blinkerL) blinkerL.visible = yieldBlink;
          if (blinkerR) blinkerR.visible = yieldBlink;

          const stepDist = Math.min(segDist, veh.curSpeed * vDt);
          if (segDist > 0.01 && stepDist > 0.0001) {
            veh.x += (dx / segDist) * stepDist;
            veh.z += (dz / segDist) * stepDist;
            veh.rot = shortestAngleLerp(veh.rot, desiredHeading, 1 - Math.exp(-7.5 * vDt));
          }

          // Spin all 4 wheels accurately based on traveled distance
          veh.wheelAngle += stepDist / 0.19;
          for (let wi = 0; wi < 4; wi++) {
            const wObj = veh.mesh.getObjectByName(`wheel_${wi}`);
            if (wObj) wObj.rotation.x = veh.wheelAngle;
          }

          // Smooth ease-in when entering off-screen & smooth ease-out when leaving off-screen!
          let edgeScale = 1.0;
          if (veh.state === 'entering') {
            const distFromSpawn = Math.hypot(veh.x - veh.spawnPos[0], veh.z - veh.spawnPos[1]);
            edgeScale = 0.02 + 0.98 * smoothstep01(distFromSpawn / 5.5);
          } else if (veh.state === 'departing') {
            const distToExit = Math.hypot(veh.exitPos[0] - veh.x, veh.exitPos[1] - veh.z);
            edgeScale = 0.02 + 0.98 * smoothstep01(distToExit / 6.0);
          }

          const finalLeftX = -Math.cos(veh.rot);
          const finalLeftZ = Math.sin(veh.rot);
          veh.mesh.scale.setScalar(edgeScale);
          veh.mesh.position.set(
            veh.x + finalLeftX * veh.laneOffset,
            0.14 + Math.abs(Math.sin(veh.wheelAngle * 1.3)) * 0.015 * edgeScale,
            veh.z + finalLeftZ * veh.laneOffset
          );
          veh.mesh.rotation.y = veh.rot;

          if (!isYielding && segDist <= 0.22) {
            veh.pathIdx += 1;
            if (veh.pathIdx >= veh.path.length) {
              if (veh.state === 'entering') {
                veh.state = 'loading';
                veh.loadElapsed = 0;
              } else {
                veh.state = 'cooldown';
                veh.cooldownTimer = 4.5 + vIdx * 2.4;
                veh.mesh.visible = false;
              }
            }
          }
        }
      });

      // === LIVE 3D ANIMASI HEWAN DI KANDANG TAMBAHAN (Ayam+, Kambing+ & Sapi+) ===
      const extraAniDt = state.speed === 0 ? 0 : Math.min(0.06, dtFrame) * Math.min(2.2, state.speed);
      customVisualMap.forEach((vis) => {
        if (
          vis.kind !== 'extra_chicken_coop' &&
          vis.kind !== 'extra_goat_pen' &&
          vis.kind !== 'extra_cow_barn'
        ) {
          return;
        }
        for (let ai = 0; ai < 4; ai++) {
          const ani = vis.holder.getObjectByName(`extraAnimal_${ai}`);
          if (!ani || !ani.userData?.extraAnimal) continue;
          const st = ani.userData.extraAnimal as {
            species: AnimalSpecies;
            minX: number;
            maxX: number;
            minZ: number;
            maxZ: number;
            x: number;
            z: number;
            tx: number;
            tz: number;
            rot: number;
            waitTimer: number;
            phase: number;
            speed: number;
          };
          if (extraAniDt <= 0) continue;

          if (st.waitTimer > 0) {
            st.waitTimer -= extraAniDt;
            // Cute idle pecking (chicken) or grazing head-dip (goat/cow)!
            const peckFreq = st.species === 'chicken' ? 8.5 : st.species === 'goat' ? 3.8 : 2.6;
            const dipWave = Math.max(0, Math.sin(t * peckFreq + st.phase));
            ani.rotation.x = THREE.MathUtils.lerp(
              ani.rotation.x,
              dipWave * (st.species === 'chicken' ? 0.28 : 0.16),
              0.22
            );
            ani.position.set(st.x, 0.14, st.z);
            ani.rotation.y = st.rot;
            if (st.waitTimer <= 0) {
              st.tx = st.minX + Math.random() * (st.maxX - st.minX);
              st.tz = st.minZ + Math.random() * (st.maxZ - st.minZ);
            }
          } else {
            const dx = st.tx - st.x;
            const dz = st.tz - st.z;
            const dist = Math.hypot(dx, dz);
            if (dist > 0.08) {
              const step = Math.min(dist, st.speed * extraAniDt);
              st.x += (dx / dist) * step;
              st.z += (dz / dist) * step;
              const heading = Math.atan2(dx, dz);
              st.rot = shortestAngleLerp(st.rot, heading, 1 - Math.exp(-8 * dtFrame));
              st.phase += extraAniDt * (st.species === 'chicken' ? 11.5 : st.species === 'goat' ? 7.8 : 5.2);
              const hopAmp = st.species === 'chicken' ? 0.07 : st.species === 'goat' ? 0.05 : 0.025;
              const hop = Math.abs(Math.sin(st.phase)) * hopAmp;
              ani.position.set(st.x, 0.14 + hop, st.z);
              ani.rotation.y = st.rot;
              ani.rotation.x = THREE.MathUtils.lerp(ani.rotation.x, 0, 0.25);
              ani.rotation.z = Math.sin(st.phase) * (st.species === 'chicken' ? 0.08 : 0.045);
            } else {
              st.waitTimer =
                st.species === 'chicken'
                  ? 0.9 + Math.random() * 1.8
                  : 1.4 + Math.random() * 2.6;
              ani.rotation.z = 0;
            }
          }
        }
      });

      // === LIVE 3D ANIMASI DAPUR SPPG MBG: CUCI OMPRENG & NAIKKAN OMPRENG KE MOBIL MBG! ===
      const mbgVan = deliveryVehicles.find((v) => v.style === 'box_truck');
      customVisualMap.forEach((vis) => {
        if (vis.kind !== 'mbg_kitchen') return;
        const holder = vis.holder;

        // 1. Station Cuci Ompreng: scrubbing tray, washer NPC arms & rising white soap bubbles!
        const scrubTray = holder.getObjectByName('mbgScrubTray');
        if (scrubTray) {
          scrubTray.position.x = -1.32 + Math.sin(t * 7.5) * 0.12;
          scrubTray.rotation.y = Math.sin(t * 6.0) * 0.22;
        }
        const washerNpc = holder.getObjectByName('mbgWasherNpc');
        if (washerNpc) {
          const wArmL = washerNpc.getObjectByName('washerArmL');
          const wArmR = washerNpc.getObjectByName('washerArmR');
          if (wArmL) wArmL.rotation.x = -0.82 + Math.sin(t * 7.5) * 0.28;
          if (wArmR) wArmR.rotation.x = -0.82 - Math.sin(t * 7.5) * 0.28;
          washerNpc.position.y = 0.18 + Math.abs(Math.sin(t * 3.75)) * 0.02;
        }
        for (let bi = 0; bi < 4; bi++) {
          const bub = holder.getObjectByName(`mbgWashBubble_${bi}`) as THREE.Mesh | undefined;
          if (bub) {
            const p = (t * 0.85 + bi * 0.27) % 1;
            bub.position.set(
              -1.5 + bi * 0.12 + Math.sin(t * 4 + bi * 1.9) * 0.05,
              0.78 + p * 0.56,
              1.28 + Math.cos(t * 3.5 + bi) * 0.04
            );
            bub.scale.setScalar(0.55 + Math.sin(p * Math.PI) * 0.85);
            const bm = bub.material as THREE.MeshStandardMaterial;
            bm.opacity = (1 - p) * 0.88;
          }
        }

        // 2. NPC Naikkan Ompreng ke Mobil Box MBG (or shuttle clean ompreng between sink & loading bay!)
        const loaderNpc = holder.getObjectByName('mbgLoaderNpc');
        if (loaderNpc) {
          const legL = loaderNpc.getObjectByName('loaderLegL');
          const legR = loaderNpc.getObjectByName('loaderLegR');
          const armL = loaderNpc.getObjectByName('loaderArmL');
          const armR = loaderNpc.getObjectByName('loaderArmR');
          const carried = loaderNpc.getObjectByName('carriedOmpreng');

          const vanLoadingHere =
            Boolean(mbgVan && mbgVan.mesh.visible && mbgVan.state === 'loading') &&
            Math.hypot(
              mbgVan!.mesh.position.x - holder.position.x,
              mbgVan!.mesh.position.z - holder.position.z
            ) < 7.2;

          if (vanLoadingHere && mbgVan) {
            // Compute parked Mobil Box MBG's rear cargo door position in mbg_kitchen's local coordinates!
            const vanRearWorldX = mbgVan.mesh.position.x - Math.sin(mbgVan.rot) * 1.15;
            const vanRearWorldZ = mbgVan.mesh.position.z - Math.cos(mbgVan.rot) * 1.15;
            const dxW = vanRearWorldX - holder.position.x;
            const dzW = vanRearWorldZ - holder.position.z;
            const cosR = Math.cos(-holder.rotation.y);
            const sinR = Math.sin(-holder.rotation.y);
            const targetLocalX = THREE.MathUtils.clamp(dxW * cosR + dzW * sinR, -3.4, 3.4);
            const targetLocalZ = THREE.MathUtils.clamp(-dxW * sinR + dzW * cosR, -2.6, 3.8);

            const startX = 1.05;
            const startZ = 1.38;
            const trip = (mbgVan.loadElapsed % 3.1) / 3.1; // 2 full loading trips during 6.4s stop!

            if (trip < 0.42) {
              // Carrying ompreng stack from Dapur MBG shutter -> Mobil Box MBG!
              const u = trip / 0.42;
              const lx = THREE.MathUtils.lerp(startX, targetLocalX, u);
              const lz = THREE.MathUtils.lerp(startZ, targetLocalZ, u);
              const stride = Math.sin(t * 12) * 0.55;
              loaderNpc.position.set(lx, 0.18 + Math.abs(Math.cos(t * 12)) * 0.03, lz);
              loaderNpc.rotation.y = Math.atan2(targetLocalX - startX, targetLocalZ - startZ);
              if (legL) legL.rotation.x = stride;
              if (legR) legR.rotation.x = -stride;
              if (armL) armL.rotation.x = -0.92;
              if (armR) armR.rotation.x = -0.92;
              if (carried) {
                carried.visible = true;
                carried.position.set(0, 0.62, 0.3);
              }
            } else if (trip < 0.64) {
              // Hoisting ompreng stack UP into the Mobil Box MBG cargo box!
              const liftU = (trip - 0.42) / 0.22;
              const liftArc = Math.sin(liftU * Math.PI);
              loaderNpc.position.set(targetLocalX, 0.18, targetLocalZ);
              loaderNpc.rotation.y = Math.atan2(targetLocalX - startX, targetLocalZ - startZ);
              if (legL) legL.rotation.x = 0;
              if (legR) legR.rotation.x = 0;
              const armLift = -0.92 - liftArc * 0.82;
              if (armL) armL.rotation.x = armLift;
              if (armR) armR.rotation.x = armLift;
              if (carried) {
                carried.visible = liftU < 0.72;
                carried.position.set(0, 0.62 + liftArc * 0.46, 0.3 + liftU * 0.18);
              }
            } else {
              // Jogging empty-handed back to Dapur MBG loading shutter for next ompreng stack!
              const u = (trip - 0.64) / 0.36;
              const lx = THREE.MathUtils.lerp(targetLocalX, startX, u);
              const lz = THREE.MathUtils.lerp(targetLocalZ, startZ, u);
              const stride = Math.sin(t * 13) * 0.58;
              loaderNpc.position.set(lx, 0.18 + Math.abs(Math.cos(t * 13)) * 0.03, lz);
              loaderNpc.rotation.y = Math.atan2(startX - targetLocalX, startZ - targetLocalZ);
              if (legL) legL.rotation.x = stride;
              if (legR) legR.rotation.x = -stride;
              if (armL) armL.rotation.x = -stride * 0.7;
              if (armR) armR.rotation.x = stride * 0.7;
              if (carried) carried.visible = false;
            }
          } else {
            // While Mobil Box MBG is out delivering: shuttle gleaming clean ompreng from drying rack -> loading bay!
            const shuttle = (t * 0.26) % 1;
            const goingRight = shuttle < 0.5;
            const u = goingRight ? shuttle * 2 : (shuttle - 0.5) * 2;
            const lx = THREE.MathUtils.lerp(goingRight ? -0.58 : 1.08, goingRight ? 1.08 : -0.58, u);
            const stride = Math.sin(t * 9.5) * 0.48;
            loaderNpc.position.set(lx, 0.18 + Math.abs(Math.cos(t * 9.5)) * 0.025, 1.56);
            loaderNpc.rotation.y = goingRight ? Math.PI / 2 : -Math.PI / 2;
            if (legL) legL.rotation.x = stride;
            if (legR) legR.rotation.x = -stride;
            if (armL) armL.rotation.x = goingRight ? -0.9 : -stride * 0.65;
            if (armR) armR.rotation.x = goingRight ? -0.9 : stride * 0.65;
            if (carried) {
              carried.visible = goingRight;
              carried.position.set(0, 0.62, 0.3);
            }
          }
        }
      });

      // Selection highlight ring
      const sel = state.selected;
      if (!sel || state.layoutEditMode) {
        selectRing.visible = false;
      } else {
        selectRing.visible = true;
        if (sel.kind === 'plot') {
          const [sx, sz] = curCoords.plots[sel.id];
          selectRing.position.set(sx, 0.28, sz);
          selectRing.scale.setScalar(1.05);
        } else if (sel.kind === 'pen') {
          const pen = curCoords.pens[sel.species];
          selectRing.position.set(pen.x, 0.22, pen.z);
          selectRing.scale.setScalar(1.8);
        } else if (sel.kind === 'pond') {
          const [sx, sz] = curCoords.ponds[sel.id];
          selectRing.position.set(sx, 0.34, sz);
          selectRing.scale.setScalar(1.65);
        } else if (sel.kind === 'facility') {
          const [sx, sz] = curCoords.facilities[sel.id];
          selectRing.position.set(sx, 0.28, sz);
          selectRing.scale.setScalar(1.3);
        } else if (sel.kind === 'house') {
          selectRing.position.set(curCoords.housePos[0], 0.28, curCoords.housePos[1]);
          selectRing.scale.setScalar(2.35);
        } else if (sel.kind === 'palm') {
          selectRing.position.set(curCoords.palmPos[0], 0.28, curCoords.palmPos[1]);
          selectRing.scale.setScalar(2.7);
        } else if (sel.kind === 'outer_parcel') {
          const [ox, oz] = OUTER_PARCEL_COORDS[sel.id];
          selectRing.position.set(ox, 0.24, oz);
          selectRing.scale.setScalar(3.2);
        } else if (sel.kind === 'custom_building') {
          const pb = (state.placedBuildings ?? []).find((b) => b.uid === sel.uid);
          if (pb) {
            const [cx, cz] = customBuildingWorldCenter(pb.kind, pb.gx, pb.gz, pb.rot);
            selectRing.position.set(cx, 0.28, cz);
            selectRing.scale.setScalar(1.85);
          } else {
            selectRing.visible = false;
          }
        } else if (sel.kind === 'world_info' && sel.infoId === 'delivery_truck') {
          const activeVeh = deliveryVehicles.find((v) => v.mesh.visible);
          if (activeVeh) {
            selectRing.position.set(activeVeh.mesh.position.x, 0.24, activeVeh.mesh.position.z);
            selectRing.scale.setScalar(1.35);
          } else {
            selectRing.visible = false;
          }
        } else if (sel.kind === 'world_info' && sel.infoId === 'farmer') {
          selectRing.position.set(farmer.position.x, 0.2, farmer.position.z);
          selectRing.scale.setScalar(0.65);
        } else {
          selectRing.visible = false;
        }
      }

      // Animate Full 3D Riot Chaos: 18 Building Fires, Burning Trucks, 16 Torch/Placard Rioters & 140 Flying Embers!
      riotFireGroup.visible = isRiotBurning;
      if (isRiotBurning) {
        const hotspots: [number, number][] = [
          curCoords.housePos,
          curCoords.storagePos,
          curCoords.farmCenter,
          curCoords.livestockCenter,
          curCoords.fisheryCenter,
          curCoords.processingCenter,
          curCoords.palmPos,
          [curCoords.housePos[0] + 1.8, curCoords.housePos[1] - 1.4],
          [curCoords.storagePos[0] - 1.5, curCoords.storagePos[1] + 1.5],
          [curCoords.processingCenter[0] + 1.5, curCoords.processingCenter[1] + 1.4],
        ];
        // Include player-placed custom buildings (MBG, KOPDES, Boss HQ, Warung, Factories, etc.) in the inferno!
        for (let ci = 0; ci < curPlacedList.length && hotspots.length < 18; ci++) {
          const pb = curPlacedList[ci];
          const [cx, cz] = customBuildingWorldCenter(pb.kind, pb.gx, pb.gz, pb.rot);
          hotspots.push([cx, cz]);
        }

        const animateFlame = (fn: RiotFlameNode, hx: number, hy: number, hz: number, scaleBase = 1.0) => {
          fn.root.position.set(hx, hy, hz);
          const flick = 0.85 + Math.sin(elapsed * 16 + fn.phase) * 0.32;
          fn.outer.scale.set(
            (0.95 + Math.cos(elapsed * 12 + fn.phase) * 0.2) * scaleBase,
            flick * 1.3 * scaleBase,
            0.95 * scaleBase
          );
          fn.inner.scale.set(0.85 * scaleBase, (0.9 + Math.sin(elapsed * 20 + fn.phase) * 0.34) * scaleBase, 0.85 * scaleBase);
          fn.outer.rotation.y = elapsed * 2.8 + fn.phase;
          for (let s = 0; s < fn.smokes.length; s++) {
            const sm = fn.smokes[s];
            const cycle = (elapsed * 0.9 + fn.phase + s * 0.33) % 1;
            sm.position.y = 1.7 + cycle * 4.8;
            sm.position.x = Math.sin(elapsed * 2.2 + fn.phase + s) * 0.72;
            sm.scale.setScalar((0.68 + cycle * 1.65) * scaleBase);
          }
        };

        for (let i = 0; i < riotFlames.length; i++) {
          const [hx, hz] = hotspots[i % hotspots.length];
          animateFlame(riotFlames[i], hx, 0.25, hz, 1.0);
        }

        // Roaring fires & thick black smoke erupting directly out of every ambushed delivery truck!
        const burningVehTargets: [number, number][] = [];
        deliveryVehicles.forEach((veh, vIdx) => {
          const vf = vehicleFires[vIdx];
          if (!vf) return;
          if (veh.mesh.visible && veh.state !== 'cooldown') {
            vf.root.visible = true;
            animateFlame(vf, veh.x, 0.62, veh.z, 0.92);
            burningVehTargets.push([veh.x, veh.z]);
          } else {
            vf.root.visible = false;
          }
        });

        // Animate 16 Torch & Protest-Placard Rioters swarming burning trucks & buildings!
        const mobTargets: [number, number][] = [...burningVehTargets, ...hotspots];
        const mobDt = Math.min(0.06, dtFrame) * (state.speed > 0 ? Math.min(2, state.speed) : 0.7);
        for (let ri = 0; ri < riotMob.length; ri++) {
          const rm = riotMob[ri];
          rm.retargetTimer -= mobDt;
          if (rm.retargetTimer <= 0 && mobTargets.length > 0) {
            rm.targetIdx = Math.floor(Math.random() * mobTargets.length);
            rm.retargetTimer = 2.4 + Math.random() * 3.2;
          }
          const [tx, tz] = mobTargets[rm.targetIdx % mobTargets.length] ?? [0, 0];
          rm.orbitAngle += (ri % 2 === 0 ? 1 : -1) * (1.2 + (ri % 3) * 0.3) * mobDt;
          const gxM = tx + Math.cos(rm.orbitAngle) * rm.orbitRadius;
          const gzM = tz + Math.sin(rm.orbitAngle) * rm.orbitRadius;
          const dx = gxM - rm.x;
          const dz = gzM - rm.z;
          const distM = Math.hypot(dx, dz);
          if (distM > 0.25) {
            const st = Math.min(distM, rm.speed * mobDt);
            rm.x += (dx / distM) * st;
            rm.z += (dz / distM) * st;
            rm.rot = shortestAngleLerp(rm.rot, Math.atan2(dx, dz), 1 - Math.exp(-9 * dtFrame));
          } else {
            rm.rot = shortestAngleLerp(rm.rot, Math.atan2(tx - rm.x, tz - rm.z), 1 - Math.exp(-8 * dtFrame));
          }
          rm.phase += 16 * mobDt;
          const legL = rm.mesh.getObjectByName('legL');
          const legR = rm.mesh.getObjectByName('legR');
          const armL = rm.mesh.getObjectByName('armL');
          const armR = rm.mesh.getObjectByName('armR');
          const stride = Math.sin(rm.phase) * 0.85;
          if (legL) legL.rotation.x = stride;
          if (legR) legR.rotation.x = -stride;
          if (armL) armL.rotation.x = -2.35 + Math.sin(t * 14 + ri) * 0.5;
          if (armR) armR.rotation.x = -2.65 + Math.cos(t * 15 + ri) * 0.4;
          if (rm.torchFlame) {
            rm.torchFlame.scale.setScalar(0.85 + Math.sin(t * 24 + ri) * 0.35);
          }
          rm.mesh.position.set(rm.x, 0.14 + Math.abs(Math.sin(t * 13 + ri)) * 0.24, rm.z);
          rm.mesh.rotation.y = rm.rot;
          rm.mesh.rotation.x = 0.08;
        }

        // Swirling glowing embers drifting up across the burning estate!
        const eAttr = emberGeo.getAttribute('position') as THREE.BufferAttribute;
        const eArr = eAttr.array as Float32Array;
        for (let ei = 0; ei < EMBER_COUNT; ei++) {
          const ed = emberData[ei];
          ed.y += ed.vy * dtFrame;
          ed.x += Math.sin(t * 2.5 + ed.phase) * 0.65 * dtFrame;
          ed.z += Math.cos(t * 2.1 + ed.phase) * 0.55 * dtFrame;
          if (ed.y > 9.5) {
            const [hx, hz] = hotspots[ei % hotspots.length];
            ed.x = hx + (Math.random() - 0.5) * 4.5;
            ed.y = 0.4 + Math.random() * 0.8;
            ed.z = hz + (Math.random() - 0.5) * 4.5;
          }
          eArr[ei * 3] = ed.x;
          eArr[ei * 3 + 1] = ed.y;
          eArr[ei * 3 + 2] = ed.z;
        }
        eAttr.needsUpdate = true;
      } else {
        for (let vi = 0; vi < vehicleFires.length; vi++) {
          vehicleFires[vi].root.visible = false;
        }
      }

      renderer.render(scene, camera);

      // Update floating Hermes-style pills (with zoom-aware auto-hide in 'smart' mode!)
      const overlay = labelOverlayRef.current;
      if (overlay) {
        const w = container.clientWidth;
        const h = container.clientHeight;
        const camDist = camera.position.length();
        const zoomAutoHidden =
          !state.layoutEditMode && state.labelMode === 'smart' && camDist > 30;
        const currentLabels = labelsRef.current;
        for (let i = 0; i < currentLabels.length; i++) {
          const lbl = currentLabels[i];
          const el = overlay.children[i] as HTMLElement | undefined;
          if (!el) continue;
          if (zoomAutoHidden) {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
            continue;
          }
          el.style.opacity = '1';
          el.style.pointerEvents = 'auto';
          projVec.copy(lbl.pos).project(camera);
          const x = (projVec.x * 0.5 + 0.5) * w;
          const y = (-projVec.y * 0.5 + 0.5) * h;
          el.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0) translate(-50%, -100%)`;
        }
        const fp = farmerPillRef.current;
        if (fp) {
          projVec
            .set(farmer.position.x, farmer.position.y + 1.38, farmer.position.z)
            .project(camera);
          const fx = (projVec.x * 0.5 + 0.5) * w;
          const fy = (-projVec.y * 0.5 + 0.5) * h;
          fp.style.transform = `translate3d(${Math.round(fx)}px, ${Math.round(fy)}px, 0) translate(-50%, -100%)`;
        }
        const fOverlay = friendOverlayRef.current;
        if (fOverlay) {
          members.forEach((m, idx) => {
            const el = fOverlay.children[idx] as HTMLElement | undefined;
            const av = coopAvatarMap.get(m.userId);
            if (!el || !av) return;
            projVec
              .set(av.mesh.position.x, av.mesh.position.y + 1.38, av.mesh.position.z)
              .project(camera);
            const fx = (projVec.x * 0.5 + 0.5) * w;
            const fy = (-projVec.y * 0.5 + 0.5) * h;
            el.style.transform = `translate3d(${Math.round(fx)}px, ${Math.round(fy)}px, 0) translate(-50%, -100%)`;
          });
        }
        // Live Cities: Skylines Drag / Build Badge above dragged or hovered building
        const db = dragBadgeRef.current;
        if (db) {
          if (activeDrag && state.layoutEditMode) {
            const isCore = activeDrag.targetType === 'core' && activeDrag.id;
            const emoji = isCore
              ? GRID_BUILDINGS[activeDrag.id!].emoji
              : CUSTOM_BUILDINGS[activeDrag.customKind!].emoji;
            const name = isCore
              ? GRID_BUILDINGS[activeDrag.id!].name
              : CUSTOM_BUILDINGS[activeDrag.customKind!].name;
            const fp = isCore
              ? getEffectiveFootprint(activeDrag.id!, activeDrag.rot)
              : getCustomBuildingFootprint(activeDrag.customKind!, activeDrag.rot);
            projVec.set(activeDrag.worldX, 3.6, activeDrag.worldZ).project(camera);
            const bx = (projVec.x * 0.5 + 0.5) * w;
            const by = (-projVec.y * 0.5 + 0.5) * h;
            db.style.opacity = '1';
            db.style.transform = `translate3d(${Math.round(bx)}px, ${Math.round(by)}px, 0) translate(-50%, -100%)`;
            db.style.borderColor = activeDrag.valid ? 'rgba(74,222,128,0.85)' : 'rgba(248,113,113,0.9)';
            db.style.backgroundColor = activeDrag.valid ? 'rgba(6,78,59,0.94)' : 'rgba(127,29,29,0.94)';
            const statusText = activeDrag.valid
              ? `✓ Valid — lepas untuk letakkan (${fp.w}×${fp.h} kotak)`
              : activeDrag.collidedWith
                ? `✗ Tabrakan dengan ${activeDrag.collidedWith}!`
                : '✗ Area kavling belum dibuka!';
            db.innerHTML = `<div class="font-extrabold">${emoji} ${name} • ${fp.w}×${fp.h} Kotak (Grid ${activeDrag.gx},${activeDrag.gz})</div><div class="text-[10px] opacity-90">${statusText}</div>`;
          } else if (effectiveBuildGhost && state.layoutEditMode && state.layoutTool === 'build') {
            const def = CUSTOM_BUILDINGS[effectiveBuildGhost.kind];
            projVec.set(effectiveBuildGhost.worldX, 3.2, effectiveBuildGhost.worldZ).project(camera);
            const bx = (projVec.x * 0.5 + 0.5) * w;
            const by = (-projVec.y * 0.5 + 0.5) * h;
            db.style.opacity = '1';
            db.style.transform = `translate3d(${Math.round(bx)}px, ${Math.round(by)}px, 0) translate(-50%, -100%)`;
            db.style.borderColor = effectiveBuildGhost.valid ? 'rgba(74,222,128,0.85)' : 'rgba(248,113,113,0.9)';
            db.style.backgroundColor = effectiveBuildGhost.valid ? 'rgba(6,78,59,0.94)' : 'rgba(127,29,29,0.94)';
            db.innerHTML = `<div class="font-extrabold">${def.emoji} ${def.name} • ${effectiveBuildGhost.w}×${effectiveBuildGhost.h} Kotak (Grid ${effectiveBuildGhost.gx},${effectiveBuildGhost.gz})</div><div class="text-[10px] opacity-90">${effectiveBuildGhost.reason}</div>`;
          } else {
            db.style.opacity = '0';
          }
        }
      }
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onOrientationChange);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('contextmenu', onContextMenu);
      renderer.dispose();
      if (dom.parentElement === container) {
        container.removeChild(dom);
      }
    };
  }, []);

  const rotateCamera = (delta: number) => {
    cameraControlRef.current.yaw += delta;
  };
  const zoomCamera = (delta: number) => {
    cameraControlRef.current.zoom = THREE.MathUtils.clamp(
      cameraControlRef.current.zoom + delta,
      0.42,
      2.4
    );
  };
  const resetCamera = () => {
    cameraControlRef.current = {
      yaw: Math.PI / 4,
      zoom: 1.0,
      targetX: 0,
      targetZ: -1.6,
    };
  };

  return (
    <div className="relative w-full h-full overflow-hidden">
      <div
        ref={containerRef}
        className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
      />

      <div
        ref={labelOverlayRef}
        className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
      >
        {visibleLabels.map((lbl) => {
          const isSelected =
            selected &&
            lbl.entity &&
            selected.kind === lbl.entity.kind &&
            (('id' in selected && 'id' in lbl.entity && selected.id === lbl.entity.id) ||
              ('species' in selected &&
                'species' in lbl.entity &&
                selected.species === lbl.entity.species) ||
              selected.kind === 'house' ||
              selected.kind === 'palm');
          const ringCls =
            lbl.accent === 'ready'
              ? 'border-emerald-400/80 bg-emerald-950/90 text-emerald-100'
              : lbl.accent === 'warn'
                ? 'border-amber-400/80 bg-amber-950/90 text-amber-100'
                : lbl.accent === 'locked'
                  ? 'border-stone-500/50 bg-stone-950/75 text-stone-300'
                  : 'border-white/15 bg-stone-950/85 text-stone-100';

          return (
            <button
              key={lbl.key}
              type="button"
              onClick={() => {
                if (layoutEditMode) return;
                if (lbl.entity?.kind === 'storage') {
                  setActivePanel('inventory');
                } else {
                  setSelected(lbl.entity);
                }
              }}
              className={`${layoutEditMode ? 'pointer-events-none' : 'pointer-events-auto'} absolute top-0 left-0 px-2.5 py-1 rounded-md border shadow-lg backdrop-blur-sm text-[11px] font-semibold leading-tight whitespace-nowrap transition-colors hover:brightness-125 ${ringCls} ${
                isSelected ? 'ring-2 ring-amber-400' : ''
              }`}
            >
              <div>{lbl.text}</div>
              {lbl.sub && (
                <div className="text-[10px] opacity-85 font-medium">{lbl.sub}</div>
              )}
            </button>
          );
        })}

        <button
          ref={farmerPillRef}
          type="button"
          onClick={() => setSelected({ kind: 'house' })}
          className={`${layoutEditMode || labelMode === 'hidden' ? 'hidden' : 'pointer-events-auto'} absolute top-0 left-0 px-2 py-0.5 rounded-full border border-amber-400/70 bg-stone-950/90 text-amber-200 shadow-lg backdrop-blur-sm text-[10px] font-bold whitespace-nowrap hover:brightness-125`}
        >
          {farmerStatusLabel}
        </button>

        {/* Live Cities: Skylines Drag-and-Drop Grid Badge */}
        <div
          ref={dragBadgeRef}
          style={{ opacity: 0 }}
          className="pointer-events-none absolute top-0 left-0 z-30 px-3 py-1.5 rounded-xl border text-white text-[11px] shadow-2xl backdrop-blur-md whitespace-nowrap transition-opacity duration-75"
        />

        {/* Co-op Online Friend floating name badges */}
        <div
          ref={friendOverlayRef}
          className={`${labelMode === 'hidden' ? 'hidden' : ''} pointer-events-none absolute inset-0`}
        >
          {coopFriends.map((m) => (
            <div
              key={m.userId}
              className="absolute top-0 left-0 px-2 py-0.5 rounded-full border border-sky-400/80 bg-sky-950/90 text-sky-100 text-[10px] font-bold shadow-lg whitespace-nowrap"
            >
              🤝 {m.username}
            </div>
          ))}
        </div>
      </div>

      {/* Touch-Friendly 2-Step Build Confirmation Pill (Mobile / Tablet) */}
      {layoutEditMode && layoutTool === 'build' && touchBuildPreview && (() => {
        const def = CUSTOM_BUILDINGS[touchBuildPreview.kind];
        return (
          <div
            style={{ bottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
            className="fixed left-1/2 -translate-x-1/2 z-40 max-w-[94vw] px-2.5 py-1.5 rounded-2xl bg-stone-950/95 border border-amber-400/60 shadow-2xl backdrop-blur-xl flex items-center gap-2 text-xs"
          >
            <div className="min-w-0 leading-tight">
              <div className="font-extrabold text-white truncate">
                {def.emoji} {def.name}{' '}
                <span className="text-[10px] text-amber-300 font-semibold">
                  ({touchBuildPreview.gx},{touchBuildPreview.gz})
                </span>
              </div>
              <div
                className={`text-[10px] font-semibold truncate ${
                  touchBuildPreview.valid ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {touchBuildPreview.reason}
              </div>
            </div>
            <button
              type="button"
              onClick={() => rotateBuildPalette()}
              className="px-2 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-amber-200 font-bold flex items-center gap-1 shrink-0"
              title="Putar 90°"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={!touchBuildPreview.valid}
              onClick={() => {
                buyAndPlaceBuilding(
                  touchBuildPreview.kind,
                  touchBuildPreview.gx,
                  touchBuildPreview.gz,
                  touchBuildPreview.rot
                );
                setTouchBuildPreview(null);
              }}
              className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-stone-700 disabled:text-stone-400 text-stone-950 font-extrabold flex items-center gap-1 shrink-0 shadow"
            >
              <Check className="w-3.5 h-3.5" /> Bangun
            </button>
            <button
              type="button"
              onClick={() => setTouchBuildPreview(null)}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-stone-300 shrink-0"
              title="Batal"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })()}

      {/* Camera controls */}
      <div
        style={
          layoutEditMode
            ? { bottom: 'max(0.5rem, env(safe-area-inset-bottom))' }
            : undefined
        }
        className={`absolute left-2 sm:left-3 ${
          layoutEditMode
            ? ''
            : 'bottom-16 sm:bottom-20 [@media(max-height:520px)]:bottom-14'
        } flex flex-col items-start gap-1 z-20`}
      >
        <div className="flex items-center gap-0.5 sm:gap-1 bg-stone-950/80 backdrop-blur-md border border-white/10 rounded-xl p-1 shadow-xl">
          <button
            type="button"
            title="Putar Kiri"
            onClick={() => rotateCamera(-Math.PI / 6)}
            className="p-1.5 rounded-lg hover:bg-white/10 text-stone-200"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Reset Kamera"
            onClick={resetCamera}
            className="p-1.5 rounded-lg hover:bg-white/10 text-stone-200"
          >
            <Compass className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Putar Kanan"
            onClick={() => rotateCamera(Math.PI / 6)}
            className="p-1.5 rounded-lg hover:bg-white/10 text-stone-200"
          >
            <RotateCw className="w-4 h-4" />
          </button>
          <div className="w-px h-4 bg-white/15 mx-0.5" />
          <button
            type="button"
            title="Perbesar"
            onClick={() => zoomCamera(0.2)}
            className="p-1.5 rounded-lg hover:bg-white/10 text-stone-200"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Perkecil"
            onClick={() => zoomCamera(-0.2)}
            className="p-1.5 rounded-lg hover:bg-white/10 text-stone-200"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <div className="w-px h-4 bg-white/15 mx-0.5" />
          <button
            type="button"
            title="Show/Hide Label 3D (Tombol L)"
            onClick={cycleLabelMode}
            className={`px-2 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition ${
              labelMode === 'hidden'
                ? 'bg-amber-400/20 text-amber-200 hover:bg-amber-400/30'
                : labelMode === 'smart'
                  ? 'bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                  : 'hover:bg-white/10 text-stone-200'
            }`}
          >
            {labelMode === 'hidden' ? (
              <EyeOff className="w-3.5 h-3.5" />
            ) : labelMode === 'smart' ? (
              <Eye className="w-3.5 h-3.5" />
            ) : (
              <Tag className="w-3.5 h-3.5" />
            )}
            <span className="hidden xl:inline [@media(max-height:520px)]:hidden">
              {labelMode === 'hidden'
                ? 'Auto-Hide'
                : labelMode === 'smart'
                  ? 'Ringkas'
                  : 'Semua'}
            </span>
          </button>
        </div>
      </div>

      {/* Crimson fiery atmosphere vignette during Kerusuhan */}
      {(unrestPhase === 'riot' || unrestPhase === 'bankrupt') && (
        <div
          className="pointer-events-none fixed inset-0 z-20 transition-opacity duration-500"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, transparent 45%, rgba(185, 28, 28, 0.36) 100%)',
          }}
        />
      )}
    </div>
  );
};
