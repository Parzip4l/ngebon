import { create } from 'zustand';
import { soundEngine } from './audio';
import {
  buildDynamicNpcDialogue,
  computeContractNegotiationPreview,
  computeWorkerHappiness,
} from './npcDialogue';
import {
  ANIMAL_NAMES,
  ANIMALS,
  AUTO_PLANT_MIN_LEVEL,
  AUTO_SELL_MIN_LEVEL,
  buildGridLayoutFromLegacy,
  checkGridPlacement,
  checkRectPlacement,
  CLIMATE_ANOMALIES,
  computeCustomBuildingBonuses,
  computeSmartRoadWaypoints,
  computeZoneWorldCoords,
  CORPORATE_CONTRACTS,
  createDefaultRoadTiles,
  CROPS,
  CUSTOM_BUILDINGS,
  DAILY_QUESTS,
  DEFAULT_AUTOMATION_CONFIG,
  DEFAULT_FINANCE_STATS,
  DEFAULT_GRID_LAYOUT,
  DEFAULT_IOT_UNLOCKED,
  DEFAULT_ZONE_LAYOUT,
  FACILITIES,
  FACILITY_UPGRADE_TIERS,
  findActiveUpgrade,
  findNearestWalkablePoint,
  FISH,
  formatCountdown,
  generateDynamicNews,
  getCustomBuildingFootprint,
  getCustomBuildingUpgradeCost,
  getEffectiveFootprint,
  getFacilityUpgradeCost,
  getGridBounds,
  getIndonesianCalendar,
  getLevelRank,
  getLevelUnlocks,
  getUpgradeBoostCost,
  getUpgradeDurationSeconds,
  GRID_BUILDINGS,
  HOUSE_DECORS,
  HOUSE_SLOTS,
  IOT_TECHS,
  NPC_HOUSE_VILLAGE_SLOTS,
  NPC_HOUSING_BONUS_COST,
  OUTER_PARCEL_DEFS,
  STAFF_ROLES,
  HOUSE_TIERS,
  IRRIGATION_PUMP_COST,
  isCellOccupiedByBuilding,
  isCellUnlocked,
  ITEMS,
  LONGYAM_COST,
  LONGYAM_UNLOCK_LEVEL,
  MARKET_EVENTS,
  NON_AUTOSELL_ITEMS,
  OUTER_USAGE_COSTS,
  PALM_INITIAL_COST,
  PALM_UNLOCK_LEVEL,
  parseRoadTileKey,
  PEN_TIERS,
  RECIPES,
  ROAD_STYLES,
  roadTileKey,
  SPEED_MULTIPLIERS,
  STORAGE_LEVELS,
  STORY_QUESTS,
  WEATHERS,
  xpForLevel,
} from './catalog';
import { formatHectares, formatRupiah } from './format';
import {
  createDefaultFarmhouse,
  createDefaultOuterParcels,
  createInitialFarmer,
  createInitialSnapshot,
  generateOrder,
  makeUid,
  pickHotItems,
  rollClimateAnomaly,
  rollMarketEvent,
  rollNextWeather,
  rollPriceNoise,
} from './initialState';
import { evaluateDailyQuest, evaluateStoryQuest } from './quests';
import {
  AnimalSpecies,
  AnnualFinanceReport,
  AutomationConfig,
  BuildingLevel,
  BuildingUpgradeTask,
  ClimateAnomaly,
  ContractNegotiationResult,
  CoopRoomInfo,
  CorporateContractId,
  CropId,
  CustomBuildingKind,
  FacilityId,
  FarmerAgentState,
  FertilizerId,
  FinanceStats,
  FishSpecies,
  GameSnapshot,
  GridBuildingId,
  GridPlacement,
  HiredStaff,
  HouseDecorId,
  HouseSlotId,
  HouseTier,
  IotTechId,
  ItemId,
  LayoutTool,
  LevelUpModalData,
  LevelUpUnlockItem,
  MarketEventId,
  NegotiationStance,
  NpcProfile,
  OuterParcelId,
  OuterParcelUsage,
  PenTier,
  PlacedBuilding,
  RiotReport,
  RoadStyle,
  SelectedEntity,
  SimSpeed,
  StaffRoleId,
  UnrestState,
  ViewMode,
  WeatherType,
  VisitingSession,
  ZoneKey,
} from './types';

export type LabelDisplayMode = 'all' | 'smart' | 'hidden';

const LABEL_MODE_KEY = 'ngebon_label_mode_v2';
function readSavedLabelMode(): LabelDisplayMode {
  try {
    const v = window.localStorage.getItem(LABEL_MODE_KEY);
    if (v === 'all' || v === 'smart' || v === 'hidden') return v;
  } catch {
    // ignore storage errors
  }
  return 'hidden';
}

const DEFAULT_UNREST: UnrestState = {
  level: 8,
  phase: 'calm',
  phaseElapsed: 0,
  lastProvocation: '',
  canCalmDuringProtest: true,
  riotReport: null,
  bankruptcyCount: 0,
};

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'warn';
}

export type ActivePanel =
  | null
  | 'shop'
  | 'inventory'
  | 'processing'
  | 'market'
  | 'expand'
  | 'quests'
  | 'layout'
  | 'palm'
  | 'staff'
  | 'iot'
  | 'stats'
  | 'coop'
  | 'account';

interface GameStore extends GameSnapshot {
  speed: SimSpeed;
  viewMode: ViewMode;
  labelMode: LabelDisplayMode;
  selected: SelectedEntity;
  activePanel: ActivePanel;
  farmer: FarmerAgentState;
  coopRoom: CoopRoomInfo | null;
  visiting: VisitingSession | null;
  layoutEditMode: boolean;
  layoutTool: LayoutTool;
  selectedLayoutBuilding: GridBuildingId | null;
  selectedCustomUid: string | null;
  buildPaletteKind: CustomBuildingKind;
  buildPaletteRot: 0 | 1 | 2 | 3;
  toasts: ToastMessage[];
  cameraFocusTarget: { x: number; z: number; zoom?: number; seq: number } | null;
  pendingLevelUp: LevelUpModalData | null;
  pendingAnnualReport: AnnualFinanceReport | null;
  inspectedItemId: ItemId | null;
  hiddenPromptOpen: boolean;
  dirty: boolean;

  // Visiting a Friend's 3D Farm!
  startVisitingFriend: (
    friendUserId: number,
    friendUsername: string,
    friendFarmName: string,
    friendLevel: number,
    friendSnapshot: GameSnapshot
  ) => void;
  markVisitHelped: (actionKey: string, bonusCoins: number, bonusXp: number) => void;
  returnHomeFromVisit: () => void;

  // UI & controls
  setSpeed: (speed: SimSpeed) => void;
  setViewMode: (mode: ViewMode) => void;
  setLabelMode: (mode: LabelDisplayMode) => void;
  cycleLabelMode: () => void;
  setSelected: (sel: SelectedEntity) => void;
  focusCameraOn: (x: number, z: number, zoom?: number) => void;
  dismissLevelUp: () => void;
  dismissAnnualReport: () => void;
  setInspectedItem: (itemId: ItemId | null) => void;
  greetNpc: (npc: NpcProfile) => void;
  lastNpcGreetAt: number;
  hireStaff: (role: StaffRoleId) => void;
  fireStaff: (staffId: string) => void;
  giveHousingBonus: (staffId: string) => void;
  throwStaffFeast: () => void;
  unlockIotTech: (techId: IotTechId) => void;
  setActivePanel: (panel: ActivePanel) => void;
  setFarmName: (name: string) => void;
  setWeather: (weather: WeatherType) => void;
  setClimateAnomaly: (anomaly: ClimateAnomaly) => void;
  setMarketEvent: (event: MarketEventId) => void;
  setCoopRoom: (room: CoopRoomInfo | null) => void;
  applyCoopHelpAction: (
    actionType: 'water_all' | 'feed_all' | 'harvest_boost',
    actorName: string
  ) => void;
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;

  // Kavling Perluasan Lahan Luar
  unlockOuterParcel: (parcelId: OuterParcelId) => void;
  developOuterParcel: (
    parcelId: OuterParcelId,
    usage: Exclude<OuterParcelUsage, 'empty'>
  ) => void;
  harvestOuterParcel: (parcelId: OuterParcelId) => void;

  // Layout Customizer (Cities: Skylines Expandable Grid + Custom Buildings + Roads) & Storage
  setLayoutEditMode: (enabled: boolean) => void;
  setLayoutTool: (tool: LayoutTool) => void;
  setSelectedLayoutBuilding: (id: GridBuildingId | null) => void;
  setSelectedCustomUid: (uid: string | null) => void;
  setBuildPaletteKind: (kind: CustomBuildingKind) => void;
  rotateBuildPalette: () => void;
  buyAndPlaceBuilding: (
    kind: CustomBuildingKind,
    gx: number,
    gz: number,
    rot?: 0 | 1 | 2 | 3
  ) => boolean;
  movePlacedBuilding: (
    uid: string,
    gx: number,
    gz: number,
    rot?: 0 | 1 | 2 | 3
  ) => boolean;
  rotatePlacedBuilding: (uid: string) => boolean;
  demolishPlacedBuilding: (uid: string) => void;
  upgradePlacedBuilding: (uid: string) => void;
  upgradeFacility: (fid: FacilityId) => void;
  boostUpgrade: (taskId: string, mode: 'half' | 'instant') => void;
  moveGridBuilding: (
    id: GridBuildingId,
    gx: number,
    gz: number,
    rot?: 0 | 1 | 2 | 3
  ) => boolean;
  rotateGridBuilding: (id: GridBuildingId) => boolean;
  paintRoadTile: (gx: number, gz: number) => boolean;
  eraseRoadTile: (gx: number, gz: number) => boolean;
  setRoadStyle: (style: RoadStyle) => void;
  clearAllRoads: () => void;
  resetRoadsToDefault: () => void;
  swapZoneLayout: (zoneA: ZoneKey, zoneB: ZoneKey) => void;
  setHouseSlot: (slot: HouseSlotId) => void;
  resetZoneLayout: () => void;
  upgradeStorage: () => void;
  getStorageUsage: () => { used: number; capacity: number };

  // Kemarau & Energi Bio-Gas
  buyIrrigationPump: () => void;
  activateBiogasBoost: () => void;

  // Farmhouse & Farmer AI
  upgradeHouse: () => void;
  setHouseColors: (patch: {
    roofColor?: string;
    wallColor?: string;
    shirtColor?: string;
  }) => void;
  buyOrToggleHouseDecor: (decorId: HouseDecorId) => void;
  toggleFarmerAutoAssist: () => void;

  // Simulation
  tick: (deltaSeconds: number) => void;
  applyOfflineProgress: (elapsedSeconds: number) => void;

  // Perkebunan
  plantCrop: (plotId: number, cropId: CropId) => void;
  waterPlot: (plotId: number) => void;
  fertilizePlot: (plotId: number, fertId: FertilizerId) => void;
  harvestPlot: (plotId: number) => void;
  unlockPlot: (plotId: number) => void;
  harvestAllReady: () => void;

  // Peternakan
  getEffectivePenCapacity: (species: AnimalSpecies) => number;
  buyAnimal: (species: AnimalSpecies) => void;
  feedAnimal: (animalId: string) => void;
  feedPen: (species: AnimalSpecies) => void;
  collectAnimalProduct: (animalId: string) => void;
  collectPenProducts: (species: AnimalSpecies) => void;
  harvestAnimalMeat: (animalId: string) => void;
  expandPen: (species: AnimalSpecies) => void;

  // Perikanan & Longyam
  stockPond: (pondId: number, species: FishSpecies) => void;
  feedPond: (pondId: number) => void;
  harvestPond: (pondId: number) => void;
  harvestLongyamChickens: (pondId: number) => void;
  unlockPond: (pondId: number) => void;
  upgradePondLongyam: (pondId: number) => void;

  // Pengolahan
  unlockFacility: (facilityId: FacilityId) => void;
  startProcessing: (recipeId: string) => void;
  collectProcessing: (jobId: string) => void;

  // Bos Sawit Triliyuner (Agronomi Realistis 10-15x/tahun)
  unlockPalmEstate: () => void;
  buyPalmHectares: (addHa: number) => void;
  getPalmHectareCost: (addHa: number) => number;
  carePalmEstate: () => void;
  replantPalmEstate: () => void;
  harvestPalmEstate: () => void;
  upgradePks: () => void;
  togglePalmAutoExport: () => void;

  // Ekonomi, Pasar & Misi Nusantara
  buyItem: (itemId: ItemId, qty?: number) => void;
  sellItem: (itemId: ItemId, qty?: number) => void;
  sellBulkItems: (entries: { itemId: ItemId; qty: number }[]) => void;
  fulfillOrder: (orderId: string) => void;
  claimQuestReward: (questId: string, isDaily?: boolean) => void;
  getEffectiveBuyPrice: (itemId: ItemId) => number;
  getEffectiveSellPrice: (itemId: ItemId) => number;

  // Keresahan Warga, Hidden Prompt & Kerusuhan Bangkrut Total
  setHiddenPromptOpen: (open: boolean) => void;
  provokeCitizens: (
    kind: 'gossip_salary' | 'pit_mandor' | 'total_riot' | 'custom',
    customText?: string
  ) => void;
  calmCitizens: () => void;
  confirmBankruptcyReset: () => void;

  // Otomasi Level Tinggi (Tanam Otomatis & TTD Kontrak Perusahaan Jual Otomatis Gudang)
  updateAutomation: (patch: Partial<AutomationConfig>) => void;
  signCorporateContract: (contractId: CorporateContractId) => void;
  negotiateCorporateContract: (
    contractId: CorporateContractId,
    stance: NegotiationStance
  ) => ContractNegotiationResult;
  cancelCorporateContract: (contractId: CorporateContractId) => void;
  runAutoSellContracts: (silentIfEmpty?: boolean) => void;
  autoPlantOnePlot: (plotId: number) => void;
  autoRestockOnePond: (pondId: number) => void;

  // Persistence
  exportSnapshot: () => GameSnapshot;
  loadSnapshot: (snap: GameSnapshot, applyOffline?: boolean) => void;
  resetFarm: (farmName?: string) => void;
  markClean: () => void;
}

function addXpState(level: number, xp: number, gain: number, tier: HouseTier = 1) {
  const boostedGain = Math.round(gain * (1 + HOUSE_TIERS[tier].xpBonus));
  let nextLevel = level;
  let nextXp = xp + boostedGain;
  let leveledUp = false;
  let levelBonusCoins = 0;
  const levelBonusItems: { itemId: ItemId; qty: number }[] = [];
  while (nextXp >= xpForLevel(nextLevel)) {
    nextXp -= xpForLevel(nextLevel);
    nextLevel += 1;
    leveledUp = true;
    const rank = getLevelRank(nextLevel);
    levelBonusCoins += rank.bonusCoins;
    if (rank.bonusItem) {
      levelBonusItems.push(rank.bonusItem);
    }
  }
  return { level: nextLevel, xp: nextXp, leveledUp, levelBonusCoins, levelBonusItems };
}

function adjustInv(
  inv: Partial<Record<ItemId, number>>,
  itemId: ItemId,
  delta: number
): Partial<Record<ItemId, number>> {
  const next = { ...inv };
  const val = (next[itemId] ?? 0) + delta;
  if (val <= 0) {
    delete next[itemId];
  } else {
    next[itemId] = val;
  }
  return next;
}

let staffWorkAccum = 0;
let autoSellTickToggle = 0;
let isHydratingSnapshot = false;

function mergeFinance(
  cur: FinanceStats | undefined,
  delta: Partial<{
    salesRev: number;
    orderRev: number;
    passiveRev: number;
    purchaseExp: number;
    buildExp: number;
    salaryExp: number;
    salesCount: number;
    salaryPaymentsCount: number;
  }>
): FinanceStats {
  const base: FinanceStats = cur ?? { ...DEFAULT_FINANCE_STATS, history: [], monthlyHistory: [], annualReports: [] };
  const addInc = (delta.salesRev ?? 0) + (delta.orderRev ?? 0) + (delta.passiveRev ?? 0);
  const addExp = (delta.purchaseExp ?? 0) + (delta.buildExp ?? 0) + (delta.salaryExp ?? 0);
  const addSal = delta.salaryExp ?? 0;
  return {
    ...base,
    totalSalesRevenue: base.totalSalesRevenue + (delta.salesRev ?? 0),
    totalOrderRevenue: base.totalOrderRevenue + (delta.orderRev ?? 0),
    totalPassiveRevenue: base.totalPassiveRevenue + (delta.passiveRev ?? 0),
    totalPurchaseExpense: base.totalPurchaseExpense + (delta.purchaseExp ?? 0),
    totalBuildExpense: base.totalBuildExpense + (delta.buildExp ?? 0),
    totalSalaryExpense: base.totalSalaryExpense + addSal,
    salesCount: base.salesCount + (delta.salesCount ?? 0),
    salaryPaymentsCount: base.salaryPaymentsCount + (delta.salaryPaymentsCount ?? 0),
    todayIncome: base.todayIncome + addInc,
    todayExpense: base.todayExpense + addExp,
    curMonthIncome: (base.curMonthIncome ?? 0) + addInc,
    curMonthExpense: (base.curMonthExpense ?? 0) + addExp,
    curMonthSalary: (base.curMonthSalary ?? 0) + addSal,
    curYearIncome: (base.curYearIncome ?? 0) + addInc,
    curYearExpense: (base.curYearExpense ?? 0) + addExp,
    curYearSalary: (base.curYearSalary ?? 0) + addSal,
  };
}

const initial = createInitialSnapshot();

export const useGameStore = create<GameStore>((set, get) => ({
  ...initial,
  speed: 1,
  viewMode: '3d',
  labelMode: readSavedLabelMode(),
  selected: null,
  activePanel: null,
  farmer: createInitialFarmer(),
  coopRoom: null,
  visiting: null,
  layoutEditMode: false,
  layoutTool: 'move',
  selectedLayoutBuilding: null,
  selectedCustomUid: null,
  buildPaletteKind: 'warung',
  buildPaletteRot: 0,
  toasts: [],
  cameraFocusTarget: null,
  pendingLevelUp: null,
  pendingAnnualReport: null,
  inspectedItemId: null,
  hiddenPromptOpen: false,
  dirty: false,

  startVisitingFriend: (
    friendUserId,
    friendUsername,
    friendFarmName,
    friendLevel,
    friendSnapshot
  ) => {
    const s = get();
    const backup = s.visiting ? s.visiting.ownSnapshotBackup : s.exportSnapshot();
    s.loadSnapshot(friendSnapshot, false);
    set({
      visiting: {
        friendUserId,
        friendUsername,
        friendFarmName,
        friendLevel,
        ownSnapshotBackup: backup,
        helpedActions: [],
      },
      activePanel: null,
      selected: null,
      layoutEditMode: false,
      selectedLayoutBuilding: null,
      dirty: false,
    });
    get().pushToast(
      `🏡 Berkunjung ke kebun ${friendUsername} (${friendFarmName})! Bantu siram, pakan & panen untuk dapat bonus!`,
      'success'
    );
  },

  markVisitHelped: (actionKey, bonusCoins, bonusXp) => {
    const s = get();
    if (!s.visiting) return;
    if (s.visiting.helpedActions.includes(actionKey)) return;
    const backup = s.visiting.ownSnapshotBackup;
    const { level, xp } = addXpState(backup.level, backup.xp, bonusXp, backup.farmhouse.tier);
    const updatedBackup: GameSnapshot = {
      ...backup,
      coins: backup.coins + bonusCoins,
      level,
      xp,
    };
    set({
      visiting: {
        ...s.visiting,
        ownSnapshotBackup: updatedBackup,
        helpedActions: [...s.visiting.helpedActions, actionKey],
      },
    });
    // Also visually apply the help effect on the visited farm right away!
    if (actionKey === 'water_all') {
      set((st) => ({
        plots: st.plots.map((p) => (p.unlocked && p.cropId ? { ...p, watered: true } : p)),
      }));
    } else if (actionKey === 'feed_all') {
      set((st) => ({
        animals: st.animals.map((a) => ({ ...a, hunger: 100 })),
      }));
    } else if (actionKey === 'harvest_boost') {
      set((st) => ({
        plots: st.plots.map((p) =>
          p.unlocked && p.cropId ? { ...p, progress: Math.min(100, p.progress + 30) } : p
        ),
      }));
    }
  },

  returnHomeFromVisit: () => {
    const s = get();
    if (!s.visiting) return;
    const backup = s.visiting.ownSnapshotBackup;
    set({ visiting: null, selected: null, activePanel: null });
    get().loadSnapshot(backup, false);
    set({ dirty: true });
    get().pushToast('🏡 Kembali ke kebunmu sendiri! Bonus gotong royong sudah masuk saldo.', 'success');
  },

  setSpeed: (speed) => set({ speed }),
  setViewMode: (viewMode) => set({ viewMode }),
  setLabelMode: (labelMode) => {
    try {
      window.localStorage.setItem(LABEL_MODE_KEY, labelMode);
    } catch {
      // ignore
    }
    set({ labelMode });
  },
  cycleLabelMode: () => {
    const cur = get().labelMode;
    const next: LabelDisplayMode =
      cur === 'smart' ? 'hidden' : cur === 'hidden' ? 'all' : 'smart';
    get().setLabelMode(next);
    const msg =
      next === 'hidden'
        ? '🙈 Semua label 3D disembunyikan (klik langsung bangunan untuk interaksi).'
        : next === 'smart'
          ? '👁️ Mode Label Ringkas: hanya tampilkan notifikasi penting (Siap Panen / Lapar).'
          : '🏷️ Semua label bangunan 3D ditampilkan.';
    get().pushToast(msg, 'info');
  },
  setSelected: (selected) => set({ selected }),
  focusCameraOn: (x, z, zoom) =>
    set((s) => ({
      cameraFocusTarget: { x, z, zoom, seq: (s.cameraFocusTarget?.seq ?? 0) + 1 },
    })),
  dismissLevelUp: () => set({ pendingLevelUp: null }),
  dismissAnnualReport: () => set({ pendingAnnualReport: null }),
  setInspectedItem: (inspectedItemId) => {
    if (inspectedItemId) soundEngine.playSfx('click');
    set({ inspectedItemId });
  },
  lastNpcGreetAt: 0,
  greetNpc: (npc) => {
    const s = get();
    const now = Date.now();
    const canGainXp = now - s.lastNpcGreetAt >= 8000;
    const { used, capacity } = s.getStorageUsage();
    const dyn = buildDynamicNpcDialogue(
      npc,
      s,
      used,
      capacity,
      Boolean(s.visiting),
      Math.floor(now / 1500) % 7
    );
    const shortQuote =
      dyn.quote.length > 72 ? `${dyn.quote.slice(0, 69).trimEnd()}…` : dyn.quote;
    if (canGainXp) {
      const { level, xp, levelBonusCoins, levelBonusItems } = addXpState(
        s.level,
        s.xp,
        5,
        s.farmhouse.tier
      );
      let inv = s.inventory;
      for (const bi of levelBonusItems) {
        inv = adjustInv(inv, bi.itemId, bi.qty);
      }
      const boostedStaff = (s.staff ?? []).map((st) => ({
        ...st,
        morale: Math.min(100, (st.morale ?? 80) + 1),
      }));
      set({
        level,
        xp,
        coins: s.coins + levelBonusCoins,
        inventory: inv,
        staff: boostedStaff,
        lastNpcGreetAt: now,
        dirty: true,
      });
      s.pushToast(`${npc.emoji} ${npc.name}: "${shortQuote}" (+5 XP)`, 'success');
      soundEngine.playSfx('greet');
    } else {
      s.pushToast(`${npc.emoji} ${npc.name}: "${shortQuote}"`, 'info');
      soundEngine.playSfx('click');
    }
  },

  hireStaff: (role) => {
    const s = get();
    const def = STAFF_ROLES[role];
    const currentStaff = s.staff ?? [];
    if (currentStaff.some((st) => st.role === role)) {
      s.pushToast(`${def.title} sudah direkrut di kebunmu!`, 'warn');
      soundEngine.playSfx('error');
      return;
    }
    if (s.level < def.minLevel) {
      s.pushToast(`${def.title} bisa direkrut mulai Level ${def.minLevel}!`, 'warn');
      soundEngine.playSfx('error');
      return;
    }
    if (
      def.requiresBuilding &&
      !(s.placedBuildings ?? []).some((b) => b.kind === def.requiresBuilding)
    ) {
      const reqName = CUSTOM_BUILDINGS[def.requiresBuilding]?.name ?? 'Dapur SPPG MBG';
      s.pushToast(`Bangun ${reqName} terlebih dahulu di Mode Layout → Bangun!`, 'warn');
      soundEngine.playSfx('error');
      return;
    }
    if (s.coins < def.hireCost) {
      s.pushToast(`Koin kurang! Biaya rekrut ${def.title} ${formatRupiah(def.hireCost)}.`, 'warn');
      soundEngine.playSfx('error');
      return;
    }
    const maxSlots = NPC_HOUSE_VILLAGE_SLOTS.length;
    const usedSlots = new Set(currentStaff.map((st) => st.houseSlotIdx));
    let slotIdx = 0;
    while (usedSlots.has(slotIdx) && slotIdx < maxSlots) slotIdx += 1;
    const newStaff: HiredStaff = {
      id: makeUid('staff'),
      role,
      name: def.defaultName,
      emoji: def.emoji,
      hiredDay: s.day,
      monthlySalary: def.monthlySalary,
      monthsPaid: 0,
      totalWorkDone: 0,
      morale: 100,
      houseLevel: 0,
      houseSavings: 45, // Mulai menabung dari gaji & kerja untuk bangun rumah sendiri!
      houseSlotIdx: slotIdx % maxSlots,
    };
    set({
      coins: s.coins - def.hireCost,
      staff: [...currentStaff, newStaff],
      finance: mergeFinance(s.finance, { buildExp: def.hireCost }),
      dirty: true,
    });
    soundEngine.playSfx('hire');
    s.pushToast(
      `🤝 ${def.defaultName} (${def.title}) bergabung! Gaji bulanan: ${formatRupiah(def.monthlySalary)}/bln.`,
      'success'
    );
  },

  fireStaff: (staffId) => {
    const s = get();
    const target = (s.staff ?? []).find((st) => st.id === staffId);
    if (!target) return;
    set({
      staff: (s.staff ?? []).filter((st) => st.id !== staffId),
      dirty: true,
    });
    soundEngine.playSfx('click');
    s.pushToast(`Kontrak ${target.name} diakhiri. Gaji bulanan berkurang ${formatRupiah(target.monthlySalary)}.`, 'info');
  },

  giveHousingBonus: (staffId) => {
    const s = get();
    const list = s.staff ?? [];
    const target = list.find((st) => st.id === staffId);
    if (!target) return;
    if (target.houseLevel >= 3) {
      s.pushToast(`Rumah ${target.name} sudah maksimal (Lv.3 Minimalis Modern)!`, 'info');
      return;
    }
    const cost = NPC_HOUSING_BONUS_COST * (target.houseLevel + 1);
    if (s.coins < cost) {
      s.pushToast(`Koin kurang! Bonus Perumahan butuh ${formatRupiah(cost)}.`, 'warn');
      soundEngine.playSfx('error');
      return;
    }
    const nextLvl = (target.houseLevel + 1) as 1 | 2 | 3;
    set({
      coins: s.coins - cost,
      staff: list.map((st) =>
        st.id === staffId
          ? { ...st, houseLevel: nextLvl, houseSavings: 0, morale: 100 }
          : st
      ),
      finance: mergeFinance(s.finance, { buildExp: cost }),
      dirty: true,
    });
    soundEngine.playSfx('upgrade');
    s.pushToast(
      `🏡 ${target.name} langsung ${nextLvl === 1 ? 'membangun Rumah Pegawai (Lv.1)' : `meng-upgrade rumahnya ke Lv.${nextLvl}`} di Kampung Pegawai!`,
      'success'
    );
  },

  throwStaffFeast: () => {
    const s = get();
    if (s.visiting) {
      s.pushToast('Tidak bisa menggelar syukuran di kebun teman!', 'warn');
      return;
    }
    const staffList = s.staff ?? [];
    const cost = Math.max(1500, staffList.length * 500);
    if (s.coins < cost) {
      s.pushToast(`Koin kurang! Syukuran & Bonus Tim butuh ${formatRupiah(cost)}.`, 'warn');
      soundEngine.playSfx('error');
      return;
    }
    const nextStaff = staffList.map((st) => ({
      ...st,
      morale: Math.min(100, (st.morale ?? 80) + 16),
      houseSavings: st.houseLevel < 3 ? Math.min(100, st.houseSavings + 8) : st.houseSavings,
    }));
    const curUnrest = s.unrest ?? DEFAULT_UNREST;
    const nextUnrest =
      curUnrest.phase === 'calm'
        ? { ...curUnrest, level: Math.max(0, Math.round(curUnrest.level - 12)) }
        : curUnrest;
    set({
      coins: s.coins - cost,
      staff: nextStaff,
      unrest: nextUnrest,
      finance: mergeFinance(s.finance, { buildExp: cost }),
      dirty: true,
    });
    const afterHappiness = computeWorkerHappiness({
      staff: nextStaff,
      placedBuildings: s.placedBuildings,
      farmhouse: s.farmhouse,
      iotUnlocked: s.iotUnlocked,
      unrest: nextUnrest,
    });
    soundEngine.playSfx('greet');
    s.pushToast(
      `🎉 Syukuran & Bonus Tim sukses! Kebahagiaan Pekerja naik jadi ${afterHappiness.score}% (${afterHappiness.emoji})`,
      'success'
    );
  },

  unlockIotTech: (techId) => {
    const s = get();
    const curIot = s.iotUnlocked ?? { ...DEFAULT_IOT_UNLOCKED };
    if (curIot[techId]) return;
    const def = IOT_TECHS[techId];
    if (s.level < def.minLevel) {
      s.pushToast(`${def.name} terbuka di Level ${def.minLevel}!`, 'warn');
      soundEngine.playSfx('error');
      return;
    }
    if (s.coins < def.cost) {
      s.pushToast(`Saldo kurang! Pasang ${def.name} butuh ${formatRupiah(def.cost)}.`, 'warn');
      soundEngine.playSfx('error');
      return;
    }
    set({
      coins: s.coins - def.cost,
      iotUnlocked: { ...curIot, [techId]: true },
      finance: mergeFinance(s.finance, { buildExp: def.cost }),
      dirty: true,
    });
    soundEngine.playSfx('iot');
    s.pushToast(`🤖 ${def.name} AKTIF! ${def.shortTag}!`, 'success');
  },
  setActivePanel: (activePanel) => set({ activePanel }),
  setFarmName: (farmName) => set({ farmName, dirty: true }),
  setCoopRoom: (coopRoom) => set({ coopRoom }),

  applyCoopHelpAction: (actionType, actorName) => {
    const s = get();
    if (actionType === 'water_all') {
      set({
        plots: s.plots.map((p) => (p.unlocked && p.cropId ? { ...p, watered: true } : p)),
        dirty: true,
      });
      s.pushToast(`🤝 ${actorName} membantu menyiram seluruh kebunmu!`, 'success');
    } else if (actionType === 'feed_all') {
      set({
        animals: s.animals.map((a) => ({ ...a, hunger: 100 })),
        dirty: true,
      });
      s.pushToast(`🤝 ${actorName} membantu memberi makan semua ternakmu!`, 'success');
    } else if (actionType === 'harvest_boost') {
      set({
        plots: s.plots.map((p) =>
          p.unlocked && p.cropId ? { ...p, progress: Math.min(100, p.progress + 35) } : p
        ),
        ponds: s.ponds.map((p) =>
          p.unlocked && p.fishSpecies ? { ...p, progress: Math.min(100, p.progress + 35) } : p
        ),
        coins: s.coins + 120,
        dirty: true,
      });
      s.pushToast(
        `🤝 ${actorName} membantu gotong royong! +35% pertumbuhan kebun/empang & +Rp 120!`,
        'success'
      );
    }
  },

  setWeather: (weather) => {
    set({ weather, weatherTimer: 70, dirty: true });
    const w = WEATHERS[weather];
    get().pushToast(`Cuaca berubah: ${w.emoji} ${w.name} — ${w.effectText}`, 'info');
  },

  setClimateAnomaly: (climateAnomaly) => {
    const cal = getIndonesianCalendar(get().day);
    const nextWeather = rollNextWeather(cal.season, undefined, climateAnomaly);
    set({ climateAnomaly, weather: nextWeather, weatherTimer: 65, dirty: true });
    const info = CLIMATE_ANOMALIES[climateAnomaly];
    get().pushToast(
      `BMKG Nusantara: ${info.emoji} ${info.name} — ${info.desc}`,
      climateAnomaly === 'normal' ? 'info' : 'warn'
    );
  },

  unlockOuterParcel: (parcelId) => {
    const s = get();
    const parcel = s.outerParcels[parcelId];
    if (!parcel || parcel.unlocked) return;
    const reqId = OUTER_PARCEL_DEFS[parcelId].requires;
    if (reqId && !s.outerParcels[reqId]?.unlocked) {
      s.pushToast(
        `Bebaskan ${OUTER_PARCEL_DEFS[reqId].name} terlebih dahulu sebelum membuka ${parcel.name}!`,
        'warn'
      );
      soundEngine.playSfx('error');
      return;
    }
    if (s.coins < parcel.unlockCost) {
      s.pushToast(
        `Saldo kurang! Membeli ${parcel.name} butuh ${formatRupiah(parcel.unlockCost)}.`,
        'warn'
      );
      soundEngine.playSfx('error');
      return;
    }
    set({
      coins: s.coins - parcel.unlockCost,
      outerParcels: {
        ...s.outerParcels,
        [parcelId]: { ...parcel, unlocked: true },
      },
      finance: mergeFinance(s.finance, { buildExp: parcel.unlockCost }),
      dirty: true,
    });
    soundEngine.playSfx('upgrade');
    s.pushToast(
      `🗺️ ${parcel.name} berhasil dibebaskan! Wilayah kebun kini makin luas menyatu — siap bangun pabrik & kandang baru!`,
      'success'
    );
  },

  developOuterParcel: (parcelId, usage) => {
    const s = get();
    const parcel = s.outerParcels[parcelId];
    if (!parcel || !parcel.unlocked) return;
    if (parcel.usage === usage) return;
    const uDef = OUTER_USAGE_COSTS[usage];
    if (s.coins < uDef.cost) {
      s.pushToast(
        `Saldo kurang! Membangun ${uDef.name} butuh ${formatRupiah(uDef.cost)}.`,
        'warn'
      );
      return;
    }

    let nextPalm = s.palmEstate;
    let nextFacilities = s.unlockedFacilities;
    if (usage === 'palm') {
      const addedHa = parcel.usage === 'palm' ? 0 : parcel.palmBonusHa;
      nextPalm = {
        ...s.palmEstate,
        unlocked: true,
        hectares: s.palmEstate.hectares + addedHa,
        pksLevel: Math.max(1, s.palmEstate.pksLevel),
      };
      nextFacilities = { ...s.unlockedFacilities, pks: true };
    }

    set({
      coins: s.coins - uDef.cost,
      outerParcels: {
        ...s.outerParcels,
        [parcelId]: { ...parcel, usage, progress: 0 },
      },
      palmEstate: nextPalm,
      unlockedFacilities: nextFacilities,
      dirty: true,
    });
    s.pushToast(
      usage === 'palm'
        ? `🌴 ${parcel.name} kini jadi Kebun Kelapa Sawit (+${parcel.palmBonusHa} Ha & +30% Profit CPO)!`
        : `${uDef.emoji} ${parcel.name} kini beroperasi sebagai ${uDef.name}!`,
      'success'
    );
  },

  harvestOuterParcel: (parcelId) => {
    const s = get();
    const parcel = s.outerParcels[parcelId];
    if (!parcel || !parcel.unlocked || parcel.usage === 'empty' || parcel.progress < 100) {
      return;
    }
    let inv = { ...s.inventory };
    let bonusCoins = 0;
    let label = '';
    if (parcel.usage === 'paddy') {
      inv = adjustInv(inv, 'crop_rice', 4);
      inv = adjustInv(inv, 'crop_corn', 3);
      label = '+4 Padi & +3 Jagung';
    } else if (parcel.usage === 'aquaculture') {
      inv = adjustInv(inv, 'fish_tilapia', 3);
      inv = adjustInv(inv, 'fish_gourami', 2);
      label = '+3 Nila & +2 Gurame';
    } else if (parcel.usage === 'palm') {
      inv = adjustInv(inv, 'palm_tbs', 2);
      bonusCoins = parcel.palmBonusHa * 15_000;
      label = `+2 Ton TBS Sawit & +${formatRupiah(bonusCoins)}`;
    }
    const { level, xp, levelBonusCoins, levelBonusItems } = addXpState(
      s.level,
      s.xp,
      45,
      s.farmhouse.tier
    );
    for (const bi of levelBonusItems) {
      inv = adjustInv(inv, bi.itemId, bi.qty);
    }
    set({
      coins: s.coins + bonusCoins + levelBonusCoins,
      inventory: inv,
      level,
      xp,
      outerParcels: {
        ...s.outerParcels,
        [parcelId]: { ...parcel, progress: 0 },
      },
      stats: {
        ...s.stats,
        totalEarned: s.stats.totalEarned + bonusCoins,
      },
      dirty: true,
    });
    s.pushToast(`Panen ${parcel.name}: ${label}!`, 'success');
  },

  setMarketEvent: (marketEvent) => {
    const s = get();
    const cal = getIndonesianCalendar(s.day);
    const article = generateDynamicNews(
      marketEvent,
      cal.formattedDate,
      cal.seasonLabel,
      s.climateAnomaly
    );
    set({
      marketEvent,
      newsFeed: [article, ...s.newsFeed].slice(0, 8),
      priceNoise: rollPriceNoise(),
      dirty: true,
    });
    get().pushToast(
      `${article.emoji} ${article.headline}`,
      article.tone === 'warn' ? 'warn' : 'info'
    );
  },

  pushToast: (text, tone = 'info') => {
    const id = makeUid('toast');
    set((s) => ({ toasts: [...s.toasts.slice(-1), { id, text, tone }] }));
    window.setTimeout(() => {
      get().dismissToast(id);
    }, 2400);
  },

  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  setLayoutEditMode: (enabled) => {
    const s = get();
    if (enabled && s.visiting) {
      s.pushToast('Tidak bisa mengubah tata letak saat berkunjung ke kebun teman!', 'warn');
      return;
    }
    set({
      layoutEditMode: enabled,
      layoutTool: enabled ? s.layoutTool : 'move',
      selectedLayoutBuilding: enabled ? s.selectedLayoutBuilding ?? 'house' : null,
      selected: enabled ? null : s.selected,
      activePanel: enabled ? null : s.activePanel,
    });
  },

  setLayoutTool: (tool) => set({ layoutTool: tool }),

  setSelectedLayoutBuilding: (id) =>
    set({ selectedLayoutBuilding: id, selectedCustomUid: null }),

  setSelectedCustomUid: (uid) =>
    set({ selectedCustomUid: uid, selectedLayoutBuilding: null }),

  setBuildPaletteKind: (kind) => set({ buildPaletteKind: kind, buildPaletteRot: 0 }),

  rotateBuildPalette: () =>
    set((s) => ({ buildPaletteRot: (((s.buildPaletteRot ?? 0) + 1) % 4) as 0 | 1 | 2 | 3 })),

  buyAndPlaceBuilding: (kind, gx, gz, rot) => {
    const s = get();
    if (s.visiting) return false;
    const def = CUSTOM_BUILDINGS[kind];
    if (!def) return false;
    if (s.level < def.minLevel) {
      s.pushToast(`🔒 ${def.name} terbuka mulai Level ${def.minLevel}!`, 'warn');
      return false;
    }
    const curPlaced = s.placedBuildings ?? [];
    const sameCount = curPlaced.filter((b) => b.kind === kind).length;
    if (sameCount >= def.maxCount) {
      s.pushToast(`Maksimal ${def.maxCount} unit ${def.name} sudah dibangun!`, 'warn');
      return false;
    }
    if (s.coins < def.cost) {
      s.pushToast(`Koin kurang! Membangun ${def.name} butuh ${formatRupiah(def.cost)}.`, 'warn');
      return false;
    }
    const useRot = (rot ?? s.buildPaletteRot ?? 0) as 0 | 1 | 2 | 3;
    const fp = getCustomBuildingFootprint(kind, useRot);
    const curLayout =
      s.gridLayout ?? buildGridLayoutFromLegacy(s.zoneLayout, s.houseSlot);
    const check = checkRectPlacement(
      curLayout,
      curPlaced,
      s.outerParcels,
      gx,
      gz,
      fp.w,
      fp.h
    );
    if (!check.valid) {
      s.pushToast(
        check.outOfBounds
          ? 'Area belum terbuka! Beli kavling perluasan di sisi itu terlebih dahulu.'
          : `Tidak bisa membangun — bertabrakan dengan ${check.collidedLabel}!`,
        'warn'
      );
      return false;
    }
    const uid = makeUid(`bld_${kind}`);
    const nextPlaced: PlacedBuilding[] = [
      ...curPlaced,
      { uid, kind, gx, gz, rot: useRot, level: 1 },
    ];
    const curRoads = s.roadTiles ?? createDefaultRoadTiles(curLayout);
    const cleanedRoads = curRoads.filter((rk) => {
      const parsed = parseRoadTileKey(rk);
      if (!parsed) return false;
      return !isCellOccupiedByBuilding(curLayout, parsed[0], parsed[1], nextPlaced);
    });
    let nextPalm = s.palmEstate;
    if (def.palmHectaresBonus) {
      nextPalm = {
        ...s.palmEstate,
        unlocked: true,
        hectares: s.palmEstate.hectares + def.palmHectaresBonus,
        pksLevel: Math.max(1, s.palmEstate.pksLevel),
      };
    }
    const { level, xp, levelBonusCoins } = addXpState(s.level, s.xp, 30, s.farmhouse.tier);
    set({
      coins: s.coins - def.cost + levelBonusCoins,
      level,
      xp,
      placedBuildings: nextPlaced,
      roadTiles: cleanedRoads,
      palmEstate: nextPalm,
      selectedCustomUid: uid,
      dirty: true,
    });
    s.pushToast(
      `🏗️ ${def.emoji} ${def.name} (${fp.w}×${fp.h}) berhasil dibangun! ${def.effectText}`,
      'success'
    );
    return true;
  },

  movePlacedBuilding: (uid, gx, gz, rot) => {
    const s = get();
    if (s.visiting) return false;
    if (findActiveUpgrade(s.activeUpgrades, { kind: 'custom_building', uid })) {
      s.pushToast('🚧 Bangunan sedang di-upgrade! Tunggu selesai atau gunakan ⚡ Boost Time.', 'warn');
      return false;
    }
    const curPlaced = s.placedBuildings ?? [];
    const target = curPlaced.find((b) => b.uid === uid);
    if (!target) return false;
    const useRot = (rot ?? target.rot ?? 0) as 0 | 1 | 2 | 3;
    const fp = getCustomBuildingFootprint(target.kind, useRot);
    const curLayout =
      s.gridLayout ?? buildGridLayoutFromLegacy(s.zoneLayout, s.houseSlot);
    const check = checkRectPlacement(
      curLayout,
      curPlaced,
      s.outerParcels,
      gx,
      gz,
      fp.w,
      fp.h,
      undefined,
      uid
    );
    if (!check.valid) {
      s.pushToast(
        check.outOfBounds
          ? 'Lokasi berada di kavling yang belum dibuka!'
          : `Bertabrakan dengan ${check.collidedLabel}!`,
        'warn'
      );
      return false;
    }
    const nextPlaced = curPlaced.map((b) =>
      b.uid === uid ? { ...b, gx, gz, rot: useRot } : b
    );
    const curRoads = s.roadTiles ?? createDefaultRoadTiles(curLayout);
    const cleanedRoads = curRoads.filter((rk) => {
      const parsed = parseRoadTileKey(rk);
      if (!parsed) return false;
      return !isCellOccupiedByBuilding(curLayout, parsed[0], parsed[1], nextPlaced);
    });
    const def = CUSTOM_BUILDINGS[target.kind];
    set({
      placedBuildings: nextPlaced,
      roadTiles: cleanedRoads,
      farmer: { ...s.farmer, task: null, waypoints: [] },
      dirty: true,
    });
    s.pushToast(
      `${def.emoji} ${def.name} (${fp.w}×${fp.h}) dipindahkan ke grid (${gx}, ${gz})!`,
      'success'
    );
    return true;
  },

  rotatePlacedBuilding: (uid) => {
    const s = get();
    if (s.visiting) return false;
    const curPlaced = s.placedBuildings ?? [];
    const target = curPlaced.find((b) => b.uid === uid);
    if (!target) return false;
    const nextRot = (((target.rot ?? 0) + 1) % 4) as 0 | 1 | 2 | 3;
    const fp = getCustomBuildingFootprint(target.kind, nextRot);
    const bounds = getGridBounds(s.outerParcels);
    const clampedGx = Math.max(bounds.minX, Math.min(bounds.maxX - fp.w, target.gx));
    const clampedGz = Math.max(bounds.minZ, Math.min(bounds.maxZ - fp.h, target.gz));
    return s.movePlacedBuilding(uid, clampedGx, clampedGz, nextRot);
  },

  demolishPlacedBuilding: (uid) => {
    const s = get();
    if (s.visiting) return;
    if (findActiveUpgrade(s.activeUpgrades, { kind: 'custom_building', uid })) {
      s.pushToast('🚧 Tidak bisa bongkar bangunan yang sedang dalam proses upgrade!', 'warn');
      return;
    }
    const curPlaced = s.placedBuildings ?? [];
    const target = curPlaced.find((b) => b.uid === uid);
    if (!target) return;
    const def = CUSTOM_BUILDINGS[target.kind];
    const refund = Math.round(def.cost * 0.5);
    let nextPalm = s.palmEstate;
    if (def.palmHectaresBonus) {
      nextPalm = {
        ...s.palmEstate,
        hectares: Math.max(1, s.palmEstate.hectares - def.palmHectaresBonus),
      };
    }
    set({
      coins: s.coins + refund,
      placedBuildings: curPlaced.filter((b) => b.uid !== uid),
      palmEstate: nextPalm,
      selectedCustomUid: s.selectedCustomUid === uid ? null : s.selectedCustomUid,
      selected: s.selected?.kind === 'custom_building' && s.selected.uid === uid ? null : s.selected,
      dirty: true,
    });
    s.pushToast(`🧹 ${def.name} dibongkar! Pengembalian dana +${formatRupiah(refund)}.`, 'info');
  },

  upgradePlacedBuilding: (uid) => {
    const s = get();
    if (s.visiting) return;
    const target = (s.placedBuildings ?? []).find((b) => b.uid === uid);
    if (!target) return;
    const curLvl = (target.level ?? 1) as BuildingLevel;
    if (curLvl >= 3) {
      s.pushToast(`${CUSTOM_BUILDINGS[target.kind].name} sudah di level maksimal (Lv.3)!`, 'info');
      return;
    }
    if (findActiveUpgrade(s.activeUpgrades, { kind: 'custom_building', uid })) {
      s.pushToast('🚧 Bangunan ini sedang dikerjakan tukang!', 'warn');
      return;
    }
    const nextLvl = (curLvl + 1) as 2 | 3;
    const def = CUSTOM_BUILDINGS[target.kind];
    const cost = getCustomBuildingUpgradeCost(target.kind, nextLvl);
    if (s.coins < cost) {
      s.pushToast(`Saldo kurang! Upgrade ${def.name} ke Lv.${nextLvl} butuh ${formatRupiah(cost)}.`, 'warn');
      return;
    }
    const duration = getUpgradeDurationSeconds({ kind: 'custom_building', uid }, nextLvl);
    const task: BuildingUpgradeTask = {
      id: makeUid('upg'),
      target: { kind: 'custom_building', uid },
      label: def.name,
      emoji: def.emoji,
      fromLevel: curLvl,
      toLevel: nextLvl,
      durationSeconds: duration,
      remainingSeconds: duration,
      baseCost: cost,
    };
    set({
      coins: s.coins - cost,
      activeUpgrades: [...(s.activeUpgrades ?? []), task],
      dirty: true,
    });
    s.pushToast(
      `🔨 Tukang mulai meng-upgrade ${def.name} ke Lv.${nextLvl} (${formatCountdown(duration)})! Nonaktif sementara selama pengerjaan.`,
      'info'
    );
  },

  upgradeFacility: (fid) => {
    const s = get();
    if (s.visiting) return;
    if (!s.unlockedFacilities[fid]) {
      s.pushToast(`Bangun ${FACILITIES[fid].name} terlebih dahulu!`, 'warn');
      return;
    }
    const curLvl = (s.facilityLevels?.[fid] ?? 1) as BuildingLevel;
    if (curLvl >= 3) {
      s.pushToast(`${FACILITIES[fid].name} sudah di level maksimal (Lv.3 Modern)!`, 'info');
      return;
    }
    if (findActiveUpgrade(s.activeUpgrades, { kind: 'facility', id: fid })) {
      s.pushToast(`🚧 ${FACILITIES[fid].name} sedang dalam proses upgrade!`, 'warn');
      return;
    }
    const nextLvl = (curLvl + 1) as 2 | 3;
    const cost = getFacilityUpgradeCost(fid, nextLvl);
    if (s.coins < cost) {
      s.pushToast(
        `Saldo kurang! Upgrade ${FACILITIES[fid].name} ke Lv.${nextLvl} butuh ${formatRupiah(cost)}.`,
        'warn'
      );
      return;
    }
    const duration = getUpgradeDurationSeconds({ kind: 'facility', id: fid }, nextLvl);
    const fac = FACILITIES[fid];
    const task: BuildingUpgradeTask = {
      id: makeUid('upg'),
      target: { kind: 'facility', id: fid },
      label: fac.name,
      emoji: fac.emoji,
      fromLevel: curLvl,
      toLevel: nextLvl,
      durationSeconds: duration,
      remainingSeconds: duration,
      baseCost: cost,
    };
    set({
      coins: s.coins - cost,
      activeUpgrades: [...(s.activeUpgrades ?? []), task],
      dirty: true,
    });
    s.pushToast(
      `🔨 Tukang mulai merenovasi ${fac.name} ke Lv.${nextLvl} (${formatCountdown(duration)})! Mesin tidak bisa digunakan selama upgrade.`,
      'info'
    );
  },

  boostUpgrade: (taskId, mode) => {
    const s = get();
    const list = s.activeUpgrades ?? [];
    const task = list.find((t) => t.id === taskId);
    if (!task) return;
    const cost = getUpgradeBoostCost(task, mode);
    if (s.coins < cost) {
      s.pushToast(`Koin kurang! Boost waktu butuh ${formatRupiah(cost)}.`, 'warn');
      return;
    }
    if (mode === 'half') {
      const nextRem = Math.max(2, task.remainingSeconds * 0.5);
      set({
        coins: s.coins - cost,
        activeUpgrades: list.map((t) =>
          t.id === taskId ? { ...t, remainingSeconds: nextRem } : t
        ),
        dirty: true,
      });
      s.pushToast(
        `⚡ Boost -50% waktu untuk ${task.label}! Sisa ${formatCountdown(nextRem)}.`,
        'success'
      );
      return;
    }
    // Instant complete!
    set({
      coins: s.coins - cost,
      activeUpgrades: list.map((t) =>
        t.id === taskId ? { ...t, remainingSeconds: 0 } : t
      ),
      dirty: true,
    });
    // Trigger immediate completion via 0.05s tick logic
    get().tick(0.05);
  },

  moveGridBuilding: (id, gx, gz, rot) => {
    const s = get();
    if (s.visiting) return false;
    const curLayout: Record<GridBuildingId, GridPlacement> =
      s.gridLayout ?? buildGridLayoutFromLegacy(s.zoneLayout, s.houseSlot);
    const curPlaced = s.placedBuildings ?? [];
    const nextRot = rot ?? curLayout[id]?.rot ?? 0;
    const check = checkGridPlacement(
      curLayout,
      id,
      gx,
      gz,
      nextRot,
      curPlaced,
      s.outerParcels
    );
    if (!check.valid) {
      if (check.outOfBounds) {
        s.pushToast('Lokasi berada di kavling yang belum dibuka!', 'warn');
      } else if (check.collidedWith) {
        s.pushToast(
          `Tidak bisa diletakkan — bertabrakan dengan ${check.collidedWith}!`,
          'warn'
        );
      }
      return false;
    }
    const nextLayout: Record<GridBuildingId, GridPlacement> = {
      ...curLayout,
      [id]: { gx, gz, rot: nextRot },
    };
    const def = GRID_BUILDINGS[id];
    const fp = getEffectiveFootprint(id, nextRot);
    // Automatically clear any road tiles underneath the newly placed building!
    const curRoads = s.roadTiles ?? createDefaultRoadTiles(curLayout);
    const cleanedRoads = curRoads.filter((rk) => {
      const parsed = parseRoadTileKey(rk);
      if (!parsed) return false;
      return !isCellOccupiedByBuilding(nextLayout, parsed[0], parsed[1], curPlaced);
    });
    set({
      gridLayout: nextLayout,
      roadTiles: cleanedRoads,
      farmer: { ...s.farmer, task: null, waypoints: [] },
      dirty: true,
    });
    s.pushToast(
      `${def.emoji} ${def.name} (${fp.w}×${fp.h} kotak) dipindahkan ke grid (${gx}, ${gz})!`,
      'success'
    );
    return true;
  },

  rotateGridBuilding: (id) => {
    const s = get();
    if (s.visiting) return false;
    const def = GRID_BUILDINGS[id];
    if (!def.canRotate) {
      s.pushToast(`${def.emoji} ${def.name} orientasinya tetap.`, 'info');
      return false;
    }
    const curLayout: Record<GridBuildingId, GridPlacement> =
      s.gridLayout ?? buildGridLayoutFromLegacy(s.zoneLayout, s.houseSlot);
    const curPlaced = s.placedBuildings ?? [];
    const cur = curLayout[id] ?? DEFAULT_GRID_LAYOUT[id];
    const nextRot = (((cur.rot ?? 0) + 1) % 4) as 0 | 1 | 2 | 3;
    const fp = getEffectiveFootprint(id, nextRot);
    const b = getGridBounds(s.outerParcels);
    const clampedGx = Math.max(b.minX, Math.min(b.maxX - fp.w, cur.gx));
    const clampedGz = Math.max(b.minZ, Math.min(b.maxZ - fp.h, cur.gz));
    const check = checkGridPlacement(
      curLayout,
      id,
      clampedGx,
      clampedGz,
      nextRot,
      curPlaced,
      s.outerParcels
    );
    if (!check.valid) {
      s.pushToast(
        check.collidedWith
          ? `Tidak cukup ruang putar 90° — terhalang ${check.collidedWith}. Geser dulu ke area kosong!`
          : 'Tidak cukup ruang di tepi lahan untuk memutar bangunan.',
        'warn'
      );
      return false;
    }
    const nextLayout: Record<GridBuildingId, GridPlacement> = {
      ...curLayout,
      [id]: { gx: clampedGx, gz: clampedGz, rot: nextRot },
    };
    const curRoads = s.roadTiles ?? createDefaultRoadTiles(curLayout);
    const cleanedRoads = curRoads.filter((rk) => {
      const parsed = parseRoadTileKey(rk);
      if (!parsed) return false;
      return !isCellOccupiedByBuilding(nextLayout, parsed[0], parsed[1], curPlaced);
    });
    set({
      gridLayout: nextLayout,
      roadTiles: cleanedRoads,
      farmer: { ...s.farmer, task: null, waypoints: [] },
      dirty: true,
    });
    s.pushToast(`🔄 ${def.name} diputar 90° (${fp.w}×${fp.h} kotak)!`, 'success');
    return true;
  },

  paintRoadTile: (gx, gz) => {
    const s = get();
    if (s.visiting) return false;
    if (!isCellUnlocked(gx, gz, s.outerParcels)) return false;
    const curLayout =
      s.gridLayout ?? buildGridLayoutFromLegacy(s.zoneLayout, s.houseSlot);
    const curPlaced = s.placedBuildings ?? [];
    if (isCellOccupiedByBuilding(curLayout, gx, gz, curPlaced)) return false;
    const curRoads = s.roadTiles ?? createDefaultRoadTiles(curLayout);
    const key = roadTileKey(gx, gz);
    if (curRoads.includes(key)) return false;
    set({
      roadTiles: [...curRoads, key],
      dirty: true,
    });
    return true;
  },

  eraseRoadTile: (gx, gz) => {
    const s = get();
    if (s.visiting) return false;
    const curLayout =
      s.gridLayout ?? buildGridLayoutFromLegacy(s.zoneLayout, s.houseSlot);
    const curRoads = s.roadTiles ?? createDefaultRoadTiles(curLayout);
    const key = roadTileKey(gx, gz);
    if (!curRoads.includes(key)) return false;
    set({
      roadTiles: curRoads.filter((k) => k !== key),
      dirty: true,
    });
    return true;
  },

  setRoadStyle: (style) => {
    set({ roadStyle: style, dirty: true });
    const info = ROAD_STYLES[style];
    get().pushToast(`${info.emoji} Permukaan jalan diganti ke ${info.name}!`, 'success');
  },

  clearAllRoads: () => {
    if (get().visiting) return;
    set({ roadTiles: [], dirty: true });
    get().pushToast('🧹 Semua jalan telah dihapus. Gambar jalur jalan barumu!', 'info');
  },

  resetRoadsToDefault: () => {
    const s = get();
    if (s.visiting) return;
    const curLayout =
      s.gridLayout ?? buildGridLayoutFromLegacy(s.zoneLayout, s.houseSlot);
    set({
      roadTiles: createDefaultRoadTiles(curLayout),
      dirty: true,
    });
    s.pushToast('🛤️ Jalur jalan desa dikembalikan ke jalur standar.', 'info');
  },

  swapZoneLayout: (zoneA, zoneB) => {
    if (zoneA === zoneB) return;
    set((s) => {
      const next = { ...s.zoneLayout };
      const tmp = next[zoneA];
      next[zoneA] = next[zoneB];
      next[zoneB] = tmp;
      const curGrid = s.gridLayout ?? buildGridLayoutFromLegacy(s.zoneLayout, s.houseSlot);
      const nextGrid: Record<GridBuildingId, GridPlacement> = {
        ...curGrid,
        [zoneA]: { ...curGrid[zoneB] },
        [zoneB]: { ...curGrid[zoneA] },
      };
      return {
        zoneLayout: next,
        gridLayout: nextGrid,
        farmer: { ...s.farmer, task: null, waypoints: [] },
        dirty: true,
      };
    });
    get().pushToast('🏗️ Layout perkebunan berhasil ditukar!', 'success');
  },

  setHouseSlot: (houseSlot) => {
    const cfg = HOUSE_SLOTS[houseSlot];
    const s = get();
    const curGrid = s.gridLayout ?? buildGridLayoutFromLegacy(s.zoneLayout, s.houseSlot);
    const legacyTarget = buildGridLayoutFromLegacy(s.zoneLayout, houseSlot).house;
    const check = checkGridPlacement(curGrid, 'house', legacyTarget.gx, legacyTarget.gz, 0);
    set((st) => ({
      houseSlot,
      gridLayout: check.valid
        ? { ...curGrid, house: { ...legacyTarget } }
        : curGrid,
      farmer: { ...st.farmer, task: null, waypoints: [] },
      dirty: true,
    }));
    get().pushToast(`🏡 Rumah Petani dipindahkan ke ${cfg.name}!`, 'success');
  },

  resetZoneLayout: () => {
    set((s) => ({
      zoneLayout: { ...DEFAULT_ZONE_LAYOUT },
      houseSlot: 'north_east',
      gridLayout: {
        palm: { ...DEFAULT_GRID_LAYOUT.palm },
        house: { ...DEFAULT_GRID_LAYOUT.house },
        storage: { ...DEFAULT_GRID_LAYOUT.storage },
        farm: { ...DEFAULT_GRID_LAYOUT.farm },
        livestock: { ...DEFAULT_GRID_LAYOUT.livestock },
        fishery: { ...DEFAULT_GRID_LAYOUT.fishery },
        processing: { ...DEFAULT_GRID_LAYOUT.processing },
      },
      roadTiles: createDefaultRoadTiles(DEFAULT_GRID_LAYOUT),
      roadStyle: 'stone',
      farmer: { ...s.farmer, task: null, waypoints: [] },
      dirty: true,
    }));
    get().pushToast('Layout grid 24×24, posisi bangunan & jalan direset ke awal.', 'info');
  },

  getStorageUsage: () => {
    const s = get();
    const used = Object.values(s.inventory).reduce((acc, v) => acc + (v ?? 0), 0);
    const bBonuses = computeCustomBuildingBonuses(s.placedBuildings ?? [], s.activeUpgrades ?? []);
    const capacity =
      (STORAGE_LEVELS[s.storageLevel] ?? STORAGE_LEVELS[1]).capacity +
      bBonuses.storageBonus;
    return { used, capacity };
  },

  upgradeStorage: () => {
    const s = get();
    if (s.storageLevel >= 5) {
      s.pushToast('Gudang penyimpanan sudah di level maksimal!', 'info');
      return;
    }
    if (findActiveUpgrade(s.activeUpgrades, { kind: 'storage' })) {
      s.pushToast('🚧 Gudang sedang di-upgrade! Tunggu selesai atau gunakan ⚡ Boost Time.', 'warn');
      return;
    }
    const nextLvl = s.storageLevel + 1;
    const cfg = STORAGE_LEVELS[nextLvl];
    if (s.coins < cfg.upgradeCost) {
      s.pushToast(`Saldo kurang! Upgrade Gudang butuh ${formatRupiah(cfg.upgradeCost)}.`, 'warn');
      return;
    }
    const duration = getUpgradeDurationSeconds({ kind: 'storage' }, nextLvl);
    const task: BuildingUpgradeTask = {
      id: makeUid('upg'),
      target: { kind: 'storage' },
      label: `Gudang (${cfg.name})`,
      emoji: '📦',
      fromLevel: s.storageLevel,
      toLevel: nextLvl,
      durationSeconds: duration,
      remainingSeconds: duration,
      baseCost: cfg.upgradeCost,
    };
    set({
      coins: s.coins - cfg.upgradeCost,
      activeUpgrades: [...(s.activeUpgrades ?? []), task],
      dirty: true,
    });
    s.pushToast(
      `🔨 Renovasi Gudang ke Lv.${nextLvl} dimulai (${formatCountdown(duration)})! Gudang terkunci selama pengerjaan.`,
      'info'
    );
  },

  buyIrrigationPump: () => {
    const s = get();
    if (s.hasIrrigationPump) return;
    if (s.coins < IRRIGATION_PUMP_COST) {
      s.pushToast(
        `Koin kurang! Pompa Irigasi & Embung butuh ${formatRupiah(IRRIGATION_PUMP_COST)}.`,
        'warn'
      );
      return;
    }
    set({
      coins: s.coins - IRRIGATION_PUMP_COST,
      hasIrrigationPump: true,
      dirty: true,
    });
    s.pushToast(
      '💧 Pompa Irigasi & Embung terpasang! Kebun & empang kini tahan Musim Kemarau!',
      'success'
    );
  },

  activateBiogasBoost: () => {
    const s = get();
    if ((s.inventory.biogas_cylinder ?? 0) < 1) {
      s.pushToast(
        'Tabung Bio-Gas kosong! Olah Kotoran Sapi di Reaktor Bio-Gas dulu.',
        'warn'
      );
      return;
    }
    set({
      inventory: adjustInv(s.inventory, 'biogas_cylinder', -1),
      biogasBoostSeconds: s.biogasBoostSeconds + 120,
      dirty: true,
    });
    s.pushToast(
      '⛽ Energi Bio-Gas menyala! Mesin olah 2x lebih cepat & kebal Mafia Pupuk selama 2 menit!',
      'success'
    );
  },

  upgradeHouse: () => {
    const s = get();
    if (s.farmhouse.tier >= 3) {
      s.pushToast('Rumah petani sudah level maksimal (Pendopo Agung Nusantara)!', 'info');
      return;
    }
    if (findActiveUpgrade(s.activeUpgrades, { kind: 'house' })) {
      s.pushToast('🚧 Rumah sedang direnovasi tukang! Tunggu selesai atau gunakan ⚡ Boost Time.', 'warn');
      return;
    }
    const nextTier = (s.farmhouse.tier + 1) as HouseTier;
    const cost = HOUSE_TIERS[nextTier].upgradeCost;
    if (s.coins < cost) {
      s.pushToast(`Koin kurang! Butuh ${formatRupiah(cost)} untuk upgrade rumah.`, 'warn');
      return;
    }
    const duration = getUpgradeDurationSeconds({ kind: 'house' }, nextTier);
    const task: BuildingUpgradeTask = {
      id: makeUid('upg'),
      target: { kind: 'house' },
      label: HOUSE_TIERS[nextTier].name,
      emoji: '🏡',
      fromLevel: s.farmhouse.tier,
      toLevel: nextTier,
      durationSeconds: duration,
      remainingSeconds: duration,
      baseCost: cost,
    };
    set({
      coins: s.coins - cost,
      activeUpgrades: [...(s.activeUpgrades ?? []), task],
      dirty: true,
    });
    s.pushToast(
      `🔨 Renovasi Rumah menjadi ${HOUSE_TIERS[nextTier].name} dimulai (${formatCountdown(duration)})!`,
      'info'
    );
  },

  setHouseColors: (patch) => {
    if (findActiveUpgrade(get().activeUpgrades, { kind: 'house' })) {
      get().pushToast('🚧 Rumah sedang di-upgrade! Tunggu selesai untuk kustomisasi.', 'warn');
      return;
    }
    set((s) => ({
      farmhouse: {
        ...s.farmhouse,
        ...(patch.roofColor ? { roofColor: patch.roofColor } : {}),
        ...(patch.wallColor ? { wallColor: patch.wallColor } : {}),
        ...(patch.shirtColor ? { shirtColor: patch.shirtColor } : {}),
      },
      dirty: true,
    }));
  },

  buyOrToggleHouseDecor: (decorId) => {
    const s = get();
    if (findActiveUpgrade(s.activeUpgrades, { kind: 'house' })) {
      s.pushToast('🚧 Rumah sedang di-upgrade! Tunggu selesai untuk pasang dekorasi.', 'warn');
      return;
    }
    const def = HOUSE_DECORS[decorId];
    const unlocked = s.farmhouse.unlockedDecor[decorId];
    if (!unlocked) {
      if (s.coins < def.cost) {
        s.pushToast(`Koin kurang! Harga ${def.name} ${formatRupiah(def.cost)}.`, 'warn');
        return;
      }
      set({
        coins: s.coins - def.cost,
        farmhouse: {
          ...s.farmhouse,
          unlockedDecor: { ...s.farmhouse.unlockedDecor, [decorId]: true },
          enabledDecor: { ...s.farmhouse.enabledDecor, [decorId]: true },
        },
        dirty: true,
      });
      s.pushToast(`${def.emoji} ${def.name} terpasang di rumah petani!`, 'success');
      return;
    }
    const nextOn = !s.farmhouse.enabledDecor[decorId];
    set({
      farmhouse: {
        ...s.farmhouse,
        enabledDecor: { ...s.farmhouse.enabledDecor, [decorId]: nextOn },
      },
      dirty: true,
    });
  },

  toggleFarmerAutoAssist: () => {
    const next = !get().farmerAutoAssist;
    set({ farmerAutoAssist: next, dirty: true });
    get().pushToast(
      next
        ? '🧑‍🌾 Petani aktif membantu menyiram, panen & rawat ternak!'
        : '🧑‍🌾 Mode santai: petani hanya keliling & berteduh saat badai.',
      'info'
    );
  },

  tick: (deltaSeconds) => {
    const state = get();
    const mult = SPEED_MULTIPLIERS[state.speed];
    if (mult <= 0 || deltaSeconds <= 0) return;

    const dt = deltaSeconds * mult;
    const prevCal = getIndonesianCalendar(state.day);

    // Advance day/time (relaxed realistic pace: 1 full 24h day = 420 sim-seconds = 7 min at 1x!)
    let timeOfDay = state.timeOfDay + (dt / 420) * 24;
    let day = state.day;
    let hotItems = state.hotItems;
    let marketEvent = state.marketEvent;
    let newsFeed = state.newsFeed;
    let priceNoise = state.priceNoise;
    let dayChanged = false;
    if (timeOfDay >= 24) {
      const daysPassed = Math.floor(timeOfDay / 24);
      timeOfDay = timeOfDay % 24;
      day += daysPassed;
      hotItems = pickHotItems();
      marketEvent = rollMarketEvent(state.level);
      priceNoise = rollPriceNoise();
      dayChanged = true;
    }

    const cal = getIndonesianCalendar(day);
    const yearChanged = cal.year !== prevCal.year;
    const seasonChanged = cal.season !== prevCal.season;
    let climateAnomaly = state.climateAnomaly;
    let anomalyChanged = false;
    if (seasonChanged) {
      climateAnomaly = rollClimateAnomaly();
      anomalyChanged = climateAnomaly !== state.climateAnomaly;
    }
    const anomalyDef = CLIMATE_ANOMALIES[climateAnomaly];

    if (dayChanged) {
      const freshNews = generateDynamicNews(
        marketEvent,
        cal.formattedDate,
        cal.seasonLabel,
        climateAnomaly
      );
      newsFeed = [freshNews, ...newsFeed].slice(0, 8);
    }

    // Indonesian 6-month Kemarau / 6-month Penghujan weather + El Nino / La Nina
    let weather = state.weather;
    let weatherTimer = state.weatherTimer - dt;
    let weatherChanged = false;
    if (weatherTimer <= 0 || seasonChanged) {
      weather = rollNextWeather(cal.season, weather, climateAnomaly);
      weatherTimer = 50 + Math.random() * 35;
      weatherChanged = true;
    }
    const iot = state.iotUnlocked ?? DEFAULT_IOT_UNLOCKED;
    const activeStaff = state.staff ?? [];
    const weatherDef = WEATHERS[weather];
    const isDrySeason = cal.season === 'kemarau' || climateAnomaly === 'el_nino';
    const droughtPenaltyActive =
      isDrySeason && !state.hasIrrigationPump && !iot.smart_irrigation && !weatherDef.autoWatersCrops;

    // Biogas boost countdown
    const biogasBoostSeconds = Math.max(0, state.biogasBoostSeconds - dt);

    // Plots growth (with Musim Kemarau & El Nino drought challenge + Smart Irrigation & Agri-Drone IoT!)
    const plots = state.plots.map((plot) => {
      if (!plot.unlocked || !plot.cropId) return plot;
      let isWatered =
        plot.watered || weatherDef.autoWatersCrops || state.hasIrrigationPump || iot.smart_irrigation;
      if (
        droughtPenaltyActive &&
        isWatered &&
        timeOfDay > 10 &&
        timeOfDay < 16 &&
        Math.random() < dt * (climateAnomaly === 'el_nino' ? 0.025 : 0.012)
      ) {
        isWatered = false;
      }
      if (plot.progress >= 100) {
        return isWatered !== plot.watered ? { ...plot, watered: isWatered } : plot;
      }
      const crop = CROPS[plot.cropId];
      const bBonuses = computeCustomBuildingBonuses(
        state.placedBuildings ?? [],
        state.activeUpgrades ?? []
      );
      const droneFlying = Boolean(iot.agri_drone && weather !== 'rainy' && weather !== 'stormy');
      let rate =
        weatherDef.cropSpeedMult *
        (1 + bBonuses.cropSpeedBonus) *
        (droneFlying ? 1.25 : 1.0);
      if (isWatered) {
        rate *= 1.3;
      } else if (droughtPenaltyActive) {
        rate *= anomalyDef.cropDroughtPenalty; // -40% Kemarau, -55% saat El Nino!
      }
      if (plot.fertilizer === 'fert_compost') rate *= 1.35;
      if (plot.fertilizer === 'fert_npk') rate *= 1.6;
      const inc = (dt / crop.growSeconds) * 100 * rate;
      return {
        ...plot,
        watered: isWatered,
        progress: Math.min(100, plot.progress + inc),
      };
    });

    // Animals hunger, production, growth (+20% speed with Auto-Feeder IoT!)
    const iotAnimalMult = iot.auto_feeder_iot ? 1.2 : 1.0;
    const animals = state.animals.map((a) => {
      const def = ANIMALS[a.species];
      const hungerDrain =
        (dt / 120) * 100 * weatherDef.hungerDrainMult * (isDrySeason ? 1.15 : 1.0) * (iot.auto_feeder_iot ? 0.72 : 1.0);
      const nextHunger = Math.max(0, a.hunger - hungerDrain);
      const fedFactor = a.hunger > 10 ? 1 : 0.2;
      const prodInc = (dt / def.produceSeconds) * 100 * fedFactor * iotAnimalMult;
      const growInc = (dt / def.growSeconds) * 100 * fedFactor * iotAnimalMult;
      return {
        ...a,
        hunger: nextHunger,
        produceProgress: Math.min(100, a.produceProgress + prodInc),
        growth: Math.min(100, a.growth + growInc),
      };
    });

    // Ponds growth (Longyam auto-feeds & produces harvestable chickens/eggs independently!)
    const ponds = state.ponds.map((pond) => {
      if (!pond.unlocked) return pond;
      let nextProgress = pond.progress;
      let nextFed = pond.fed;

      if (pond.fishSpecies && pond.progress < 100) {
        const def = FISH[pond.fishSpecies];
        const effectivelyFed = pond.fed || pond.hasLongyam;
        let rate =
          (effectivelyFed ? 1.9 : 0.8) *
          weatherDef.fishSpeedMult *
          anomalyDef.fishBonusMult *
          (iot.auto_feeder_iot ? 1.2 : 1.0);
        if (droughtPenaltyActive && !pond.hasLongyam) {
          rate *= 0.75;
        }
        if (cal.season === 'penghujan') {
          rate *= 1.15;
        }
        const inc = (dt / def.growSeconds) * 100 * rate;
        nextFed = effectivelyFed;
        nextProgress = Math.min(100, pond.progress + inc);
      }

      let nextChickenProg = pond.longyamChickenProgress ?? 0;
      if (pond.hasLongyam && nextChickenProg < 100) {
        const synergyBoost = pond.fishSpecies ? 1.2 : 1.0;
        const chickenInc = (dt / 26) * 100 * synergyBoost;
        nextChickenProg = Math.min(100, nextChickenProg + chickenInc);
      }

      if (
        nextProgress === pond.progress &&
        nextFed === pond.fed &&
        nextChickenProg === (pond.longyamChickenProgress ?? 0)
      ) {
        return pond;
      }
      return {
        ...pond,
        fed: nextFed,
        progress: nextProgress,
        longyamChickenProgress: nextChickenProg,
      };
    });

    // Outer Expansion Parcels growth
    const outerParcels = { ...state.outerParcels };
    (Object.keys(outerParcels) as OuterParcelId[]).forEach((pid) => {
      const p = outerParcels[pid];
      if (!p.unlocked || p.usage === 'empty' || p.progress >= 100) return;
      outerParcels[pid] = {
        ...p,
        progress: Math.min(100, p.progress + (dt / 32) * 100),
      };
    });

    // Processing jobs (solar roof +20%, custom solar parks, facility upgrade speed, Bio-Gas 2x; PAUSED if facility is upgrading!)
    const bBonuses = computeCustomBuildingBonuses(
      state.placedBuildings ?? [],
      state.activeUpgrades ?? []
    );
    const hasOlahanStaff = activeStaff.some((st) => st.role === 'olahan');
    const hasMbgKitchen = (state.placedBuildings ?? []).some((b) => b.kind === 'mbg_kitchen');
    const hasMbgChef = hasMbgKitchen && activeStaff.some((st) => st.role === 'mbg_chef');
    const solarMult =
      (state.farmhouse.enabledDecor.solar ? 1.2 : 1.0) *
      (1 + bBonuses.processSpeedBonus) *
      (iot.smart_grid_iot ? 1.3 : 1.0) *
      (hasOlahanStaff ? 1.15 : 1.0) *
      (hasMbgChef ? 1.1 : 1.0);
    const biogasMult = biogasBoostSeconds > 0 ? 2.0 : 1.0;
    const processingJobs = state.processingJobs.map((job) => {
      if (job.progress >= 100) return job;
      if (findActiveUpgrade(state.activeUpgrades, { kind: 'facility', id: job.facilityId })) {
        return job; // Paused while facility is under construction!
      }
      const rec = RECIPES.find((r) => r.id === job.recipeId);
      if (!rec) return job;
      const facLvl = (state.facilityLevels?.[job.facilityId] ?? 1) as BuildingLevel;
      const facSpeedMult = FACILITY_UPGRADE_TIERS[facLvl]?.speedMult ?? 1.0;
      const inc = (dt / rec.durationSeconds) * 100 * solarMult * biogasMult * facSpeedMult;
      return { ...job, progress: Math.min(100, job.progress + inc) };
    });

    // Realistic Oil Palm Agronomy (10–15x harvests/year = every 8–12 in-game days, age 2.5–25 yrs!)
    // Synchronized strictly to real calendar: 1 in-game day = 420 sim-seconds; 1 month = 10 days; 1 year = 120 days.
    let palmEstate = state.palmEstate;
    let autoExportPalm = false;
    if (palmEstate.unlocked && palmEstate.hectares > 0) {
      const simDaysDelta = dt / 420;
      // Tree ages smoothly during TBM nursery (<30 mos) with good care, then natural 1 mo / 10 days
      const ageGain =
        palmEstate.treeAgeMonths < 30
          ? simDaysDelta * (palmEstate.fertilized ? 0.25 : 0.14)
          : simDaysDelta * 0.1;
      const nextAge = palmEstate.treeAgeMonths + ageGain;

      // Maintenance slowly declines over days (faster during drought/El Nino)
      const maintDrain = simDaysDelta * (isDrySeason ? 6.5 : 4.2);
      const nextMaint = Math.max(0, palmEstate.maintenance - maintDrain);
      const nextHarvestsYear = yearChanged ? 0 : palmEstate.harvestsThisYear;

      let nextProg = palmEstate.harvestProgress;
      // Only bears mature TBS fruit bunches starting at 2.5 years (30 months)!
      if (nextAge >= 30) {
        // Target rotation length: 8 days (15x/yr) when well-maintained & fertilized,
        // 10 days (12x/yr) average, 12 days (10x/yr) during trek / muddy storm / drought!
        let rotationDays = 10;
        if (nextMaint >= 70 && palmEstate.fertilized) rotationDays = 8;
        else if (nextMaint < 35) rotationDays = 12;
        if (weather === 'stormy') rotationDays += 1.2; // Akses kebun berlumpur saat badai
        if (droughtPenaltyActive) rotationDays += 1.0;

        nextProg = Math.min(100, nextProg + (simDaysDelta / rotationDays) * 100);
      }

      palmEstate = {
        ...palmEstate,
        treeAgeMonths: nextAge,
        maintenance: nextMaint,
        harvestProgress: nextProg,
        harvestsThisYear: nextHarvestsYear,
      };
      if (nextProg >= 100 && palmEstate.autoExport) {
        autoExportPalm = true;
      }
    }

    // Farmer AI with smooth road-following waypoints
    const coords = computeZoneWorldCoords(state.zoneLayout, state.houseSlot, state.gridLayout);
    const tierMult =
      HOUSE_TIERS[state.farmhouse.tier].farmerSpeedMult * (1 + bBonuses.farmerSpeedBonus);
    const curGrid =
      state.gridLayout ?? buildGridLayoutFromLegacy(state.zoneLayout, state.houseSlot);
    const curRoads = state.roadTiles ?? createDefaultRoadTiles(curGrid);
    const curPlaced = state.placedBuildings ?? [];
    const [porchX, porchZ] = findNearestWalkablePoint(
      coords.housePorch[0],
      coords.housePorch[1],
      curRoads,
      curGrid,
      curPlaced,
      true
    );
    const farmer: FarmerAgentState = {
      ...state.farmer,
      waypoints: [...state.farmer.waypoints],
    };
    let pendingAction: (() => void) | null = null;

    const isNightRest = timeOfDay >= 22 || timeOfDay < 5;
    const isStormShelter = weather === 'stormy';

    const setFarmerDestination = (tx: number, tz: number, label: string) => {
      const [safeX, safeZ] = findNearestWalkablePoint(tx, tz, curRoads, curGrid, curPlaced);
      farmer.targetX = safeX;
      farmer.targetZ = safeZ;
      farmer.waypoints = computeSmartRoadWaypoints(
        farmer.x,
        farmer.z,
        safeX,
        safeZ,
        curRoads,
        curGrid,
        curPlaced
      );
      farmer.statusLabel = label;
    };

    if (isStormShelter || isNightRest) {
      farmer.task = null;
      farmer.workTimer = 0;
      const distHome = Math.hypot(porchX - farmer.x, porchZ - farmer.z);
      if (distHome > 0.3) {
        if (Math.hypot(farmer.targetX - porchX, farmer.targetZ - porchZ) > 0.4) {
          setFarmerDestination(
            porchX,
            porchZ,
            isStormShelter ? '⛈️ Lari ke Rumah' : '🌙 Pulang Istirahat'
          );
        }
      } else {
        farmer.waypoints = [];
        farmer.activity = isStormShelter ? 'sheltering' : 'resting';
        farmer.statusLabel = isStormShelter
          ? '🏠 Berteduh (Badai)'
          : '💤 Istirahat di Rumah';
      }
    } else {
      farmer.cooldown = Math.max(0, farmer.cooldown - dt);

      if (!farmer.task && farmer.cooldown <= 0) {
        if (state.farmerAutoAssist) {
          const unwateredPlot = plots.find(
            (p) => p.unlocked && p.cropId && !p.watered && p.progress < 100
          );
          const readyPlot = plots.find(
            (p) => p.unlocked && p.cropId && p.progress >= 100
          );
          const readyAnimal = animals.find((a) => a.produceProgress >= 100);
          const hungrySpecies = (['chicken', 'goat', 'cow'] as AnimalSpecies[]).find(
            (sp) =>
              animals.some((a) => a.species === sp && a.hunger < 45) &&
              (state.inventory[ANIMALS[sp].feedItemId] ?? 0) > 0
          );
          const readyPond = ponds.find(
            (p) => p.unlocked && p.fishSpecies && p.progress >= 100
          );
          const readyJob = processingJobs.find((j) => j.progress >= 100);

          if (unwateredPlot) {
            const [tx, tz] = coords.plots[unwateredPlot.id];
            farmer.task = { kind: 'water_plot', plotId: unwateredPlot.id };
            setFarmerDestination(tx, tz + 0.9, `💧 Siram Petak #${unwateredPlot.id + 1}`);
          } else if (readyPlot) {
            const [tx, tz] = coords.plots[readyPlot.id];
            farmer.task = { kind: 'harvest_plot', plotId: readyPlot.id };
            setFarmerDestination(tx, tz + 0.9, `🌾 Panen Petak #${readyPlot.id + 1}`);
          } else if (readyAnimal) {
            const pen = coords.pens[readyAnimal.species];
            farmer.task = { kind: 'collect_pen', species: readyAnimal.species };
            setFarmerDestination(
              pen.x - pen.w / 2 - 0.35,
              pen.z,
              `${ANIMALS[readyAnimal.species].emoji} Ambil Hasil`
            );
          } else if (hungrySpecies) {
            const pen = coords.pens[hungrySpecies];
            farmer.task = { kind: 'feed_pen', species: hungrySpecies };
            setFarmerDestination(
              pen.x - pen.w / 2 - 0.35,
              pen.z,
              `🥣 Kasih Pakan ${ANIMALS[hungrySpecies].name}`
            );
          } else if (readyPond) {
            const [tx, tz] = coords.ponds[readyPond.id];
            farmer.task = { kind: 'harvest_pond', pondId: readyPond.id };
            setFarmerDestination(tx + 1.9, tz, `🐟 Panen Empang #${readyPond.id + 1}`);
          } else if (readyJob) {
            const [tx, tz] = coords.facilities[readyJob.facilityId];
            farmer.task = {
              kind: 'collect_job',
              jobId: readyJob.id,
              facilityId: readyJob.facilityId,
            };
            setFarmerDestination(tx, tz + 1.2, '📦 Ambil Olahan');
          }
        }

        if (!farmer.task) {
          const spots: [number, number, string][] = [
            [porchX, porchZ, '☕ Santai di Teras'],
            [coords.farmCenter[0] + 4.8, coords.farmCenter[1], '🌱 Cek Perkebunan'],
            [coords.livestockCenter[0] - 4.6, coords.livestockCenter[1], '🐄 Cek Peternakan'],
            [coords.fisheryCenter[0] + 4.5, coords.fisheryCenter[1], '🐟 Cek Empang'],
            [coords.processingCenter[0] - 4.6, coords.processingCenter[1], '🏭 Cek Olahan'],
          ];
          const pick = spots[Math.floor(Math.random() * spots.length)];
          farmer.task = { kind: 'patrol' };
          setFarmerDestination(pick[0], pick[1], pick[2]);
        }
      }
    }

    // Advance smoothly along waypoints
    if (farmer.waypoints.length > 0) {
      let remaining = dt * 3.2 * tierMult;
      while (remaining > 0 && farmer.waypoints.length > 0) {
        const [wx, wz] = farmer.waypoints[0];
        const dx = wx - farmer.x;
        const dz = wz - farmer.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= remaining) {
          farmer.x = wx;
          farmer.z = wz;
          remaining -= dist;
          farmer.waypoints.shift();
          if (dist > 0.01) farmer.facing = Math.atan2(dx, dz);
        } else {
          farmer.x += (dx / dist) * remaining;
          farmer.z += (dz / dist) * remaining;
          farmer.facing = Math.atan2(dx, dz);
          remaining = 0;
        }
      }
      farmer.activity = farmer.waypoints.length > 0 ? 'walking' : farmer.activity;
    }

    if (farmer.waypoints.length === 0 && !isStormShelter && !isNightRest && farmer.task) {
      if (farmer.task.kind === 'patrol') {
        farmer.activity = 'idle';
        farmer.task = null;
        farmer.cooldown = 3.5;
      } else {
        farmer.activity = 'working';
        farmer.workTimer += dt;
        if (farmer.workTimer >= 1.0 / tierMult) {
          const completed = farmer.task;
          farmer.task = null;
          farmer.workTimer = 0;
          farmer.cooldown = 3.8 / tierMult;
          farmer.activity = 'idle';
          if (completed.kind === 'water_plot') {
            pendingAction = () => get().waterPlot(completed.plotId);
          } else if (completed.kind === 'harvest_plot') {
            pendingAction = () => get().harvestPlot(completed.plotId);
          } else if (completed.kind === 'collect_pen') {
            pendingAction = () => get().collectPenProducts(completed.species);
          } else if (completed.kind === 'feed_pen') {
            pendingAction = () => get().feedPen(completed.species);
          } else if (completed.kind === 'harvest_pond') {
            pendingAction = () => get().harvestPond(completed.pondId);
          } else if (completed.kind === 'collect_job') {
            pendingAction = () => get().collectProcessing(completed.jobId);
          }
        }
      }
    }

    let dailyPassiveCoins = 0;
    let nextInventory = state.inventory;
    let nextCoins = state.coins;
    let nextStaff = activeStaff;
    let nextFinance: FinanceStats = state.finance ?? { ...DEFAULT_FINANCE_STATS, history: [] };
    let nextPayrollMonthKey = state.lastPayrollMonthKey ?? `${prevCal.year}-${prevCal.monthIndex}`;
    const payrollToasts: { text: string; tone: ToastMessage['tone'] }[] = [];

    if (dayChanged && !state.visiting) {
      dailyPassiveCoins = bBonuses.dailyCoins;
      if (dailyPassiveCoins > 0) {
        nextCoins += dailyPassiveCoins;
        nextFinance = mergeFinance(nextFinance, { passiveRev: dailyPassiveCoins });
      }
      // Daily SPPG MBG Crew Operational Catering Revenue (Chef, Driver, Ompreng Washer, Nutritionist!)
      if (hasMbgKitchen && nextStaff.length > 0) {
        let mbgCrewCoins = 0;
        nextStaff.forEach((st) => {
          const rDef = STAFF_ROLES[st.role];
          if (rDef?.requiresBuilding === 'mbg_kitchen' && rDef.dailyCoins) {
            mbgCrewCoins += rDef.dailyCoins;
          }
        });
        if (mbgCrewCoins > 0) {
          nextCoins += mbgCrewCoins;
          nextFinance = mergeFinance(nextFinance, { orderRev: mbgCrewCoins });
          payrollToasts.push({
            text: `🍱 Tim Dapur SPPG MBG menyelesaikan distribusi porsi harian! +${formatRupiah(mbgCrewCoins)}`,
            tone: 'success',
          });
        }
      }
      if (bBonuses.greenhouseCount > 0) {
        nextInventory = adjustInv(nextInventory, 'crop_tomato', bBonuses.greenhouseCount);
        nextInventory = adjustInv(nextInventory, 'crop_strawberry', bBonuses.greenhouseCount);
      }
      // Daily auto-production from standalone Livestock Factories (Milk/Meat/Wool) & Extra Pens!
      (Object.entries(bBonuses.dailyItems) as [ItemId, number][]).forEach(([itemId, qty]) => {
        if (qty > 0) {
          nextInventory = adjustInv(nextInventory, itemId, qty);
        }
      });

      // Daily Estate Operational Upkeep (listrik, air, perawatan lahan & bangunan — bikin P&L makin realistis!)
      const unlockedPlotsCount = plots.filter((p) => p.unlocked).length;
      const dailyUpkeep =
        state.level >= 2
          ? Math.round(
              unlockedPlotsCount * 22 +
                (state.placedBuildings?.length ?? 0) * 85 +
                (palmEstate.unlocked ? palmEstate.hectares * 45 : 0)
            )
          : 0;
      if (dailyUpkeep > 0) {
        const paidUpkeep = Math.min(nextCoins, dailyUpkeep);
        nextCoins -= paidUpkeep;
        if (paidUpkeep > 0) {
          nextFinance = mergeFinance(nextFinance, { purchaseExp: paidUpkeep });
        }
      }

      // Monthly Payroll Cycle (Gaji Bulanan saat berganti bulan di kalender Indonesia!)
      const curMonthKey = `${cal.year}-${cal.monthIndex}`;
      if (curMonthKey !== nextPayrollMonthKey && nextStaff.length > 0) {
        nextPayrollMonthKey = curMonthKey;
        const totalPayroll = nextStaff.reduce((acc, st) => acc + st.monthlySalary, 0);
        if (nextCoins >= totalPayroll) {
          nextCoins -= totalPayroll;
          nextFinance = mergeFinance(nextFinance, {
            salaryExp: totalPayroll,
            salaryPaymentsCount: 1,
          });
          nextStaff = nextStaff.map((st) => {
            const nextSav = st.houseSavings + 68;
            if (nextSav >= 100 && st.houseLevel < 3) {
              const nl = (st.houseLevel + 1) as 1 | 2 | 3;
              payrollToasts.push({
                text: `🏡 ${st.name} menabung dari gaji & ${nl === 1 ? 'membangun Rumah Sendiri (Lv.1)' : `upgrade rumahnya ke Lv.${nl}`} di Kampung Pegawai!`,
                tone: 'success',
              });
              return {
                ...st,
                monthsPaid: st.monthsPaid + 1,
                morale: Math.min(100, st.morale + 10),
                houseLevel: nl,
                houseSavings: nextSav - 100,
              };
            }
            return {
              ...st,
              monthsPaid: st.monthsPaid + 1,
              morale: Math.min(100, st.morale + 5),
              houseSavings: Math.min(100, nextSav),
            };
          });
          payrollToasts.push({
            text: `💸 Gaji Bulanan (${cal.monthName} ${cal.year}): ${formatRupiah(totalPayroll)} dibayarkan ke ${nextStaff.length} pegawai!`,
            tone: 'info',
          });
          soundEngine.playSfx('payroll');
        } else {
          nextStaff = nextStaff.map((st) => ({
            ...st,
            morale: Math.max(30, st.morale - 15),
          }));
          payrollToasts.push({
            text: `⚠️ Saldo tidak cukup untuk Gaji Bulanan (${formatRupiah(totalPayroll)})! Semangat pegawai menurun.`,
            tone: 'warn',
          });
          soundEngine.playSfx('error');
        }
      }

      // Snapshot previous day into Daily P&L History (last 14 days)
      const dayRecord = {
        day: prevCal.dateOfMonth,
        label: prevCal.formattedDate.split(' ').slice(0, 2).join(' '),
        income: nextFinance.todayIncome,
        expense: nextFinance.todayExpense,
        net: nextFinance.todayIncome - nextFinance.todayExpense,
      };
      let nextMonthlyHistory = [...(nextFinance.monthlyHistory ?? [])];
      let nextAnnualReports = [...(nextFinance.annualReports ?? [])];
      let curMonthIncome = nextFinance.curMonthIncome ?? 0;
      let curMonthExpense = nextFinance.curMonthExpense ?? 0;
      let curMonthSalary = nextFinance.curMonthSalary ?? 0;
      let curYearIncome = nextFinance.curYearIncome ?? 0;
      let curYearExpense = nextFinance.curYearExpense ?? 0;
      let curYearSalary = nextFinance.curYearSalary ?? 0;

      // Monthly PnL Rollup when calendar month transitions!
      if (cal.monthIndex !== prevCal.monthIndex || yearChanged) {
        nextMonthlyHistory = [
          ...nextMonthlyHistory,
          {
            key: `${prevCal.year}-${prevCal.monthIndex}`,
            label: `${prevCal.monthShort} ${prevCal.year}`,
            income: curMonthIncome,
            expense: curMonthExpense,
            salaryExpense: curMonthSalary,
            net: curMonthIncome - curMonthExpense,
          },
        ].slice(-24);
        curMonthIncome = 0;
        curMonthExpense = 0;
        curMonthSalary = 0;
      }

      // Annual Financial Report generated AUTOMATICALLY at end of every calendar year!
      if (yearChanged) {
        const yrNet = curYearIncome - curYearExpense;
        const yrMargin = curYearIncome > 0 ? Math.round((yrNet / curYearIncome) * 100) : 0;
        const grade: 'S' | 'A' | 'B' | 'C' =
          yrNet >= 1_000_000 || (yrNet > 0 && yrMargin >= 50)
            ? 'S'
            : yrNet > 0 && yrMargin >= 20
              ? 'A'
              : yrNet >= 0
                ? 'B'
                : 'C';
        const report: AnnualFinanceReport = {
          year: prevCal.year,
          income: curYearIncome,
          expense: curYearExpense,
          salaryExpense: curYearSalary,
          net: yrNet,
          profitMargin: yrMargin,
          cropsHarvested: state.stats.cropsHarvested,
          palmHectares: palmEstate.unlocked ? palmEstate.hectares : 0,
          staffCount: nextStaff.length,
          grade,
        };
        nextAnnualReports = [...nextAnnualReports, report].slice(-15);
        curYearIncome = 0;
        curYearExpense = 0;
        curYearSalary = 0;
        set({ pendingAnnualReport: report });
        soundEngine.playSfx('upgrade');
      }

      nextFinance = {
        ...nextFinance,
        todayIncome: 0,
        todayExpense: 0,
        curMonthIncome,
        curMonthExpense,
        curMonthSalary,
        curYearIncome,
        curYearExpense,
        curYearSalary,
        history: [...nextFinance.history, dayRecord].slice(-14),
        monthlyHistory: nextMonthlyHistory,
        annualReports: nextAnnualReports,
      };
    }

    // Autonomous Staff Duties (runs every ~4.5 sim-seconds for all hired employees!)
    const staffActionsToRun: (() => void)[] = [];
    if (!state.visiting && nextStaff.length > 0) {
      staffWorkAccum += dt;
      if (staffWorkAccum >= 4.5) {
        staffWorkAccum = 0;
        autoSellTickToggle += 1;
        const autoCfg = state.automation ?? DEFAULT_AUTOMATION_CONFIG;
        const workedIds = new Set<string>();
        for (const st of nextStaff) {
          if (st.role === 'kebun') {
            const readyPlot = plots.find((p) => p.unlocked && p.cropId && p.progress >= 100);
            if (readyPlot) {
              staffActionsToRun.push(() => get().harvestPlot(readyPlot.id));
              workedIds.add(st.id);
            } else {
              const emptyPlot =
                state.level >= AUTO_PLANT_MIN_LEVEL && autoCfg.autoPlantEnabled
                  ? plots.find((p) => p.unlocked && !p.cropId)
                  : undefined;
              if (emptyPlot) {
                staffActionsToRun.push(() => get().autoPlantOnePlot(emptyPlot.id));
                workedIds.add(st.id);
              } else {
                const dryPlot = plots.find((p) => p.unlocked && p.cropId && !p.watered);
                if (dryPlot) {
                  staffActionsToRun.push(() => get().waterPlot(dryPlot.id));
                  workedIds.add(st.id);
                }
              }
            }
          } else if (st.role === 'ternak') {
            const readyAnimal = animals.find((a) => a.produceProgress >= 100);
            if (readyAnimal) {
              staffActionsToRun.push(() => get().collectPenProducts(readyAnimal.species));
              workedIds.add(st.id);
            } else {
              const hungryAnimal = animals.find((a) => a.hunger < 45);
              if (hungryAnimal) {
                const feedId = ANIMALS[hungryAnimal.species].feedItemId;
                if ((nextInventory[feedId] ?? 0) > 0) {
                  staffActionsToRun.push(() => get().feedPen(hungryAnimal.species));
                  workedIds.add(st.id);
                }
              }
            }
          } else if (st.role === 'empang') {
            const readyPond = ponds.find((p) => p.unlocked && p.fishSpecies && p.progress >= 100);
            const readyLongyam = ponds.find(
              (p) => p.unlocked && p.hasLongyam && (p.longyamChickenProgress ?? 0) >= 100
            );
            if (readyPond) {
              staffActionsToRun.push(() => get().harvestPond(readyPond.id));
              workedIds.add(st.id);
            } else if (readyLongyam) {
              staffActionsToRun.push(() => get().harvestLongyamChickens(readyLongyam.id));
              workedIds.add(st.id);
            } else {
              const emptyPond =
                state.level >= AUTO_PLANT_MIN_LEVEL && autoCfg.autoRestockFishEnabled
                  ? ponds.find((p) => p.unlocked && !p.fishSpecies)
                  : undefined;
              if (emptyPond) {
                staffActionsToRun.push(() => get().autoRestockOnePond(emptyPond.id));
                workedIds.add(st.id);
              } else {
                const unfedPond = ponds.find((p) => p.unlocked && p.fishSpecies && !p.fed);
                if (unfedPond && (nextInventory.feed_fish ?? 0) > 0) {
                  staffActionsToRun.push(() => get().feedPond(unfedPond.id));
                  workedIds.add(st.id);
                }
              }
            }
          } else if (st.role === 'olahan') {
            const readyJob = processingJobs.find((j) => j.progress >= 100);
            if (readyJob) {
              staffActionsToRun.push(() => get().collectProcessing(readyJob.id));
              workedIds.add(st.id);
            }
          } else if (st.role === 'sawit') {
            if (palmEstate.unlocked && palmEstate.harvestProgress >= 100 && palmEstate.treeAgeMonths >= 30) {
              staffActionsToRun.push(() => get().harvestPalmEstate());
              workedIds.add(st.id);
            } else if (palmEstate.unlocked && palmEstate.maintenance < 72) {
              staffActionsToRun.push(() => get().carePalmEstate());
              workedIds.add(st.id);
            }
          } else if (st.role === 'logistik') {
            const readyParcel = (Object.keys(outerParcels) as OuterParcelId[]).find(
              (pid) => outerParcels[pid].unlocked && outerParcels[pid].usage !== 'empty' && outerParcels[pid].progress >= 100
            );
            if (readyParcel) {
              staffActionsToRun.push(() => get().harvestOuterParcel(readyParcel));
              workedIds.add(st.id);
            } else if (
              autoSellTickToggle % 2 === 0 &&
              state.level >= AUTO_SELL_MIN_LEVEL &&
              autoCfg.autoSellEnabled &&
              autoCfg.signedContracts.length > 0
            ) {
              staffActionsToRun.push(() => get().runAutoSellContracts(true));
              workedIds.add(st.id);
            }
          } else if (st.role === 'mbg_driver' && hasMbgKitchen) {
            const readyMbgOrder = state.orders.find(
              (o) =>
                o.badge === 'MBG' &&
                o.items.every((req) => (nextInventory[req.itemId] ?? 0) >= req.qty)
            );
            if (readyMbgOrder) {
              staffActionsToRun.push(() => get().fulfillOrder(readyMbgOrder.id));
              workedIds.add(st.id);
            }
          } else if (
            (st.role === 'mbg_chef' || st.role === 'mbg_washer' || st.role === 'mbg_nutritionist') &&
            hasMbgKitchen
          ) {
            // Active daily kitchen cooking, ompreng sterilizing & BGN nutrition QC shift!
            if (Math.random() < 0.28) {
              workedIds.add(st.id);
            }
          }
        }
        if (workedIds.size > 0) {
          const workerHappyScore = computeWorkerHappiness(state).score;
          const happySavingsGain = workerHappyScore >= 80 ? 18 : workerHappyScore < 45 ? 10 : 14;
          nextStaff = nextStaff.map((st) => {
            if (!workedIds.has(st.id)) return st;
            const nextSav = st.houseSavings + happySavingsGain;
            if (nextSav >= 100 && st.houseLevel < 3) {
              const nl = (st.houseLevel + 1) as 1 | 2 | 3;
              payrollToasts.push({
                text: `🏡 ${st.name} rajin bekerja & berhasil ${nl === 1 ? 'membangun Rumah Pegawai (Lv.1)' : `meng-upgrade rumahnya ke Lv.${nl}`}!`,
                tone: 'success',
              });
              soundEngine.playSfx('build');
              return {
                ...st,
                totalWorkDone: st.totalWorkDone + 1,
                houseLevel: nl,
                houseSavings: nextSav - 100,
              };
            }
            return {
              ...st,
              totalWorkDone: st.totalWorkDone + 1,
              houseSavings: Math.min(100, nextSav),
            };
          });
        }
      }
    }

    // Advance Timed Building Upgrades & complete any finished projects!
    let nextFarmhouse = state.farmhouse;
    let nextStorageLevel = state.storageLevel;
    let nextPens = state.pens;
    let nextFacilityLevels = { ...(state.facilityLevels ?? {}) };
    let nextPlacedBuildings = state.placedBuildings ?? [];
    const completedUpgradeMsgs: string[] = [];
    const remainingUpgrades: BuildingUpgradeTask[] = [];
    for (const task of state.activeUpgrades ?? []) {
      const rem = task.remainingSeconds - dt;
      if (rem > 0) {
        remainingUpgrades.push({ ...task, remainingSeconds: rem });
      } else {
        const tgt = task.target;
        if (tgt.kind === 'house') {
          const nt = Math.min(3, task.toLevel) as HouseTier;
          nextFarmhouse = { ...nextFarmhouse, tier: nt };
          completedUpgradeMsgs.push(`🎉 Upgrade selesai! Rumah kini menjadi ${HOUSE_TIERS[nt].name}!`);
        } else if (tgt.kind === 'storage') {
          nextStorageLevel = Math.min(5, task.toLevel);
          const cfg = STORAGE_LEVELS[nextStorageLevel];
          completedUpgradeMsgs.push(
            `🎉 Upgrade selesai! Gudang Lv.${nextStorageLevel} (${cfg.name}) — kapasitas ${cfg.capacity.toLocaleString('id-ID')} item!`
          );
        } else if (tgt.kind === 'pen') {
          const nt = Math.min(3, task.toLevel) as PenTier;
          const cfg = PEN_TIERS[tgt.species][nt];
          const afterCost = nt < 3 ? PEN_TIERS[tgt.species][(nt + 1) as PenTier].upgradeCost : 0;
          nextPens = {
            ...nextPens,
            [tgt.species]: {
              ...nextPens[tgt.species],
              tier: nt,
              capacity: cfg.capacity,
              upgradeCost: afterCost,
            },
          };
          completedUpgradeMsgs.push(
            `🎉 Upgrade selesai! Kandang ${ANIMALS[tgt.species].name} kini Tier ${nt} (${cfg.name})!`
          );
        } else if (tgt.kind === 'facility') {
          const nl = Math.min(3, task.toLevel) as BuildingLevel;
          nextFacilityLevels = { ...nextFacilityLevels, [tgt.id]: nl };
          completedUpgradeMsgs.push(
            `🎉 Upgrade selesai! ${FACILITIES[tgt.id].name} kini Lv.${nl} (${FACILITY_UPGRADE_TIERS[nl].name})!`
          );
        } else if (tgt.kind === 'pks') {
          palmEstate = { ...palmEstate, pksLevel: Math.min(6, task.toLevel) };
          completedUpgradeMsgs.push(
            `🎉 Upgrade selesai! Pabrik Kelapa Sawit (PKS) kini Skala Lv.${palmEstate.pksLevel}!`
          );
        } else if (tgt.kind === 'custom_building') {
          const nl = Math.min(3, task.toLevel) as BuildingLevel;
          nextPlacedBuildings = nextPlacedBuildings.map((b) =>
            b.uid === tgt.uid ? { ...b, level: nl } : b
          );
          completedUpgradeMsgs.push(
            `🎉 Upgrade selesai! ${task.emoji} ${task.label} kini Lv.${nl} (Desain Modern & Efek Meningkat)!`
          );
        }
      }
    }

    // === METERAN KERESAHAN WARGA (ORGANIK + 3-FASE KERUSUHAN & PENJARAHAN) ===
    let nextUnrest: UnrestState = {
      ...DEFAULT_UNREST,
      ...(state.unrest ?? {}),
    };
    let nextAutomation: AutomationConfig = {
      ...DEFAULT_AUTOMATION_CONFIG,
      ...(state.automation ?? {}),
      signedContracts: [...(state.automation?.signedContracts ?? [])],
      contractProgress: { ...(state.automation?.contractProgress ?? {}) },
    };
    let automationChanged = false;
    let nextPalmEstate = palmEstate;
    let nextPlacedAfterRiot = nextPlacedBuildings;
    let nextStaffAfterRiot = nextStaff;
    let riotForcedSpeed: SimSpeed | null = null;
    const unrestToasts: { text: string; tone: 'warn' | 'info' | 'success' }[] = [];

    // === EVALUASI SLA TARGET KONTRAK PERUSAHAAN (SETIAP 7 HARI: BONUS PRESTASI vs DENDA WANPRESTASI!) ===
    if (dayChanged && !state.visiting && nextAutomation.signedContracts.length > 0) {
      const survivingContracts: CorporateContractId[] = [];
      const nextProgMap = { ...(nextAutomation.contractProgress ?? {}) };
      for (const cid of nextAutomation.signedContracts) {
        const cDef = CORPORATE_CONTRACTS[cid];
        if (!cDef) continue;
        const curProg = nextProgMap[cid] ?? {
          deliveredQty: 0,
          dueDay: day + cDef.cycleDays,
          missedStreak: 0,
          fulfilledCount: 0,
          penaltyPaidTotal: 0,
        };
        if (day >= curProg.dueDay) {
          automationChanged = true;
          const effTarget = curProg.negotiatedTargetQty ?? cDef.cycleTargetQty;
          if (curProg.deliveredQty >= effTarget) {
            // SLA Target Met -> Bonus Prestasi!
            nextCoins += cDef.slaBonus;
            nextFinance = mergeFinance(nextFinance, { orderRev: cDef.slaBonus });
            nextAutomation.contractRevenueTotal =
              (nextAutomation.contractRevenueTotal ?? 0) + cDef.slaBonus;
            nextProgMap[cid] = {
              deliveredQty: 0,
              dueDay: day + cDef.cycleDays,
              missedStreak: 0,
              fulfilledCount: curProg.fulfilledCount + 1,
              penaltyPaidTotal: curProg.penaltyPaidTotal,
              negotiatedPriceBonus: curProg.negotiatedPriceBonus,
              negotiatedTargetQty: curProg.negotiatedTargetQty,
            };
            survivingContracts.push(cid);
            payrollToasts.push({
              text: `🏆 Target Kontrak ${cDef.companyName} terpenuhi (${curProg.deliveredQty}/${effTarget})! Bonus SLA +${formatRupiah(cDef.slaBonus)}!`,
              tone: 'success',
            });
            soundEngine.playSfx('coin');
          } else {
            // SLA Missed -> Denda Wanprestasi! (2x berturut-turut = Kontrak diputus sepihak!)
            const actualPenalty = Math.min(nextCoins, cDef.penaltyFee);
            nextCoins = Math.max(0, nextCoins - cDef.penaltyFee);
            nextFinance = mergeFinance(nextFinance, { buildExp: actualPenalty });
            nextAutomation.contractPenaltyTotal =
              (nextAutomation.contractPenaltyTotal ?? 0) + cDef.penaltyFee;
            const nextStreak = curProg.missedStreak + 1;
            if (nextUnrest.phase === 'calm') {
              nextUnrest = {
                ...nextUnrest,
                level: Math.min(100, nextUnrest.level + 5),
              };
            }
            soundEngine.playSfx('error');
            if (nextStreak >= 2) {
              delete nextProgMap[cid];
              payrollToasts.push({
                text: `🚨 WANPRESTASI 2×! ${cDef.companyName} memutus kontrak sepihak & menagih denda -${formatRupiah(cDef.penaltyFee)}!`,
                tone: 'warn',
              });
            } else {
              nextProgMap[cid] = {
                deliveredQty: 0,
                dueDay: day + cDef.cycleDays,
                missedStreak: nextStreak,
                fulfilledCount: curProg.fulfilledCount,
                penaltyPaidTotal: curProg.penaltyPaidTotal + cDef.penaltyFee,
                negotiatedPriceBonus: curProg.negotiatedPriceBonus,
                negotiatedTargetQty: curProg.negotiatedTargetQty,
              };
              survivingContracts.push(cid);
              payrollToasts.push({
                text: `⚠️ DENDA KONTRAK (SP1)! Target ${cDef.companyName} gagal (${curProg.deliveredQty}/${effTarget}) — Denda -${formatRupiah(cDef.penaltyFee)}!`,
                tone: 'warn',
              });
            }
          }
        } else {
          nextProgMap[cid] = curProg;
          survivingContracts.push(cid);
        }
      }
      if (automationChanged) {
        nextAutomation = {
          ...nextAutomation,
          signedContracts: survivingContracts,
          autoSellEnabled:
            survivingContracts.length > 0 ? nextAutomation.autoSellEnabled : false,
          contractProgress: nextProgMap,
        };
      }
    }

    if (!state.visiting) {
      if (nextUnrest.phase === 'calm') {
        const staffCount = nextStaffAfterRiot.length;
        const avgMorale =
          staffCount > 0
            ? nextStaffAfterRiot.reduce((sum, st) => sum + st.morale, 0) / staffCount
            : 85;
        const monthlyPayroll = nextStaffAfterRiot.reduce(
          (sum, st) => sum + st.monthlySalary,
          0
        );
        const calmingBuildings = nextPlacedAfterRiot.filter(
          (b) =>
            b.kind === 'mushola' ||
            b.kind === 'gazebo' ||
            b.kind === 'mbg_kitchen' ||
            b.kind === 'kopdes_office'
        ).length;

        let driftPerSec = 0;
        if (staffCount === 0 && nextPlacedAfterRiot.length < 3) {
          driftPerSec -= 0.08;
        }
        if (staffCount > 0 && avgMorale < 58) {
          driftPerSec += 0.35;
        }
        if (staffCount >= 2 && nextCoins < monthlyPayroll) {
          driftPerSec += 0.48;
        }
        if (marketEvent === 'mafia_pupuk' || marketEvent === 'tengkulak_mentah') {
          driftPerSec += 0.24;
        }
        if (climateAnomaly === 'el_nino') {
          driftPerSec += 0.18;
        }
        if (
          (nextPlacedAfterRiot.length >= 4 || nextPalmEstate.unlocked) &&
          calmingBuildings === 0
        ) {
          driftPerSec += 0.16;
        }
        driftPerSec -= Math.min(0.38, calmingBuildings * 0.13);
        if (staffCount > 0 && avgMorale >= 82) {
          driftPerSec -= 0.12;
        }

        const prevLvl = nextUnrest.level;
        const nextLvl = Math.max(0, Math.min(100, prevLvl + driftPerSec * dt));
        nextUnrest = { ...nextUnrest, level: nextLvl };

        if (prevLvl < 75 && nextLvl >= 75) {
          unrestToasts.push({
            text: '⚠️ Keresahan warga tinggi (75%)! Tenangkan warga atau bangun fasilitas sosial sebelum pecah kerusuhan!',
            tone: 'warn',
          });
        }
        if (nextLvl >= 100) {
          nextUnrest = {
            ...nextUnrest,
            level: 100,
            phase: 'protest',
            phaseElapsed: 0,
            canCalmDuringProtest: true,
            lastProvocation:
              nextUnrest.lastProvocation ||
              'Keresahan warga memuncak karena krisis ekonomi & kesejahteraan!',
          };
          newsFeed = [
            {
              id: makeUid('news'),
              dateLabel: cal.formattedDate,
              emoji: '🔥',
              headline: 'KERESAHAN WARGA MELEDAK! Massa mulai berkumpul di depan Gapura!',
              detail:
                'Warga memprotes kondisi kebun dan harga pasar. Segera tenangkan warga sebelum kerusuhan pecah!',
              tone: 'warn' as const,
            },
            ...newsFeed,
          ].slice(0, 8);
          unrestToasts.push({
            text: '🚨 WARGA MULAI DEMO! Segera tenangkan warga sebelum terjadi pembakaran & penjarahan!',
            tone: 'warn',
          });
          soundEngine.playSfx('error');
        }
      } else if (nextUnrest.phase === 'protest') {
        const nextElapsed = nextUnrest.phaseElapsed + deltaSeconds;
        if (nextElapsed >= 9) {
          const initReport: RiotReport = {
            triggerReason:
              nextUnrest.lastProvocation || 'Keresahan warga meledak menjadi kerusuhan massal!',
            startedAtCoins: nextCoins,
            coinsLost: 0,
            itemsLooted: 0,
            buildingsBurned: 0,
            palmHectaresBurned: 0,
            staffFled: 0,
          };
          nextUnrest = {
            ...nextUnrest,
            phase: 'riot',
            phaseElapsed: 0,
            riotReport: initReport,
          };
          newsFeed = [
            {
              id: makeUid('news'),
              dateLabel: cal.formattedDate,
              emoji: '🔥',
              headline: 'KERUSUHAN PECAH! Penjarahan & pembakaran melanda seluruh kebun!',
              detail:
                'Massa yang terhasut menjarah gudang, membakar bangunan, dan menguras kas kebun!',
              tone: 'warn' as const,
            },
            ...newsFeed,
          ].slice(0, 8);
          unrestToasts.push({
            text: '🔥 PEMBAKARAN & PENJARAHAN DIMULAI! Semua aset kebun sedang dijarah habis!',
            tone: 'warn',
          });
          soundEngine.playSfx('error');
        } else {
          nextUnrest = { ...nextUnrest, phaseElapsed: nextElapsed };
        }
      } else if (nextUnrest.phase === 'riot') {
        const prevElapsed = nextUnrest.phaseElapsed;
        const nextElapsed = prevElapsed + deltaSeconds;
        const report: RiotReport = nextUnrest.riotReport
          ? { ...nextUnrest.riotReport }
          : {
              triggerReason: nextUnrest.lastProvocation || 'Kerusuhan massal!',
              startedAtCoins: nextCoins,
              coinsLost: 0,
              itemsLooted: 0,
              buildingsBurned: 0,
              palmHectaresBurned: 0,
              staffFled: 0,
            };

        if (nextCoins > 0) {
          const drainFrac = Math.min(1, deltaSeconds * 0.22);
          const drain = Math.max(Math.ceil(nextCoins * drainFrac), Math.min(nextCoins, 50000));
          const actualDrain = Math.min(nextCoins, drain);
          nextCoins -= actualDrain;
          report.coinsLost += actualDrain;
        }

        if (Math.floor(nextElapsed / 1.1) > Math.floor(prevElapsed / 1.1)) {
          const invCopy = { ...nextInventory };
          let lootedNow = 0;
          (Object.keys(invCopy) as ItemId[]).forEach((k) => {
            const qty = invCopy[k] ?? 0;
            if (qty > 0) {
              const take = Math.max(1, Math.ceil(qty * 0.35));
              invCopy[k] = Math.max(0, qty - take);
              lootedNow += Math.min(qty, take);
            }
          });
          if (lootedNow > 0) {
            nextInventory = invCopy;
            report.itemsLooted += lootedNow;
          }

          if (nextPlacedAfterRiot.length > 0) {
            nextPlacedAfterRiot = nextPlacedAfterRiot.slice(0, -1);
            report.buildingsBurned += 1;
          }

          if (nextPalmEstate.unlocked && nextPalmEstate.hectares > 0) {
            const burnHa = Math.max(1, Math.ceil(nextPalmEstate.hectares * 0.28));
            const actualBurn = Math.min(nextPalmEstate.hectares, burnHa);
            nextPalmEstate = {
              ...nextPalmEstate,
              hectares: Math.max(0, nextPalmEstate.hectares - actualBurn),
              harvestProgress: 0,
            };
            report.palmHectaresBurned += actualBurn;
          }

          if (nextStaffAfterRiot.length > 0) {
            nextStaffAfterRiot = nextStaffAfterRiot.slice(0, -1);
            report.staffFled += 1;
          }
        }

        if (nextElapsed >= 15) {
          if (nextCoins > 0) {
            report.coinsLost += nextCoins;
            nextCoins = 0;
          }
          (Object.keys(nextInventory) as ItemId[]).forEach((k) => {
            const q = nextInventory[k] ?? 0;
            if (q > 0) report.itemsLooted += q;
          });
          nextInventory = {};
          report.buildingsBurned += nextPlacedAfterRiot.length;
          nextPlacedAfterRiot = [];
          if (nextPalmEstate.unlocked && nextPalmEstate.hectares > 0) {
            report.palmHectaresBurned += nextPalmEstate.hectares;
            nextPalmEstate = { ...nextPalmEstate, hectares: 0, harvestProgress: 0 };
          }
          report.staffFled += nextStaffAfterRiot.length;
          nextStaffAfterRiot = [];

          nextUnrest = {
            ...nextUnrest,
            phase: 'bankrupt',
            phaseElapsed: 15,
            riotReport: report,
          };
          riotForcedSpeed = 0;
          soundEngine.playSfx('error');
        } else {
          nextUnrest = {
            ...nextUnrest,
            phaseElapsed: nextElapsed,
            riotReport: report,
          };
        }
      }
    }

    set({
      day,
      timeOfDay,
      weather,
      weatherTimer,
      climateAnomaly,
      marketEvent,
      newsFeed,
      priceNoise,
      biogasBoostSeconds,
      hotItems,
      plots,
      animals,
      ponds,
      outerParcels,
      processingJobs,
      palmEstate: nextPalmEstate,
      farmhouse: nextFarmhouse,
      storageLevel: nextStorageLevel,
      pens: nextPens,
      facilityLevels: nextFacilityLevels,
      placedBuildings: nextPlacedAfterRiot,
      activeUpgrades: remainingUpgrades,
      farmer,
      staff: nextStaffAfterRiot,
      finance: nextFinance,
      lastPayrollMonthKey: nextPayrollMonthKey,
      unrest: nextUnrest,
      ...(automationChanged ? { automation: nextAutomation, dirty: true } : {}),
      ...(riotForcedSpeed !== null ? { speed: riotForcedSpeed, dirty: true } : {}),
      ...(completedUpgradeMsgs.length > 0 ? { dirty: true } : {}),
      ...(nextCoins !== state.coins ? { coins: nextCoins } : {}),
      ...(nextInventory !== state.inventory ? { inventory: nextInventory } : {}),
      ...(dayChanged
        ? {
            dailyStats: {
              day,
              cropsHarvested: 0,
              itemsProcessed: 0,
              ordersFulfilled: 0,
            },
            claimedDailyQuests: [],
          }
        : {}),
    });

    unrestToasts.forEach((ut) => get().pushToast(ut.text, ut.tone));

    if (completedUpgradeMsgs.length > 0) {
      soundEngine.playSfx('upgrade');
      completedUpgradeMsgs.forEach((msg) => get().pushToast(msg, 'success'));
    }
    payrollToasts.forEach((pt) => get().pushToast(pt.text, pt.tone));

    if (dailyPassiveCoins > 0) {
      get().pushToast(
        `🏘️ Pendapatan harian bangunan desa: +${formatRupiah(dailyPassiveCoins)}${
          bBonuses.greenhouseCount > 0
            ? ` & +${bBonuses.greenhouseCount} Tomat/Stroberi Greenhouse!`
            : '!'
        }`,
        'success'
      );
    }

    if (pendingAction) pendingAction();
    staffActionsToRun.forEach((fn) => fn());
    if (autoExportPalm) get().harvestPalmEstate();

    if (seasonChanged || anomalyChanged) {
      get().pushToast(
        `${cal.formattedDate} • ${cal.seasonLabel} (${anomalyDef.emoji} ${anomalyDef.name})`,
        cal.season === 'kemarau' || climateAnomaly === 'el_nino' ? 'warn' : 'success'
      );
    } else if (weatherChanged) {
      get().pushToast(
        `Cuaca ${cal.formattedDate}: ${weatherDef.emoji} ${weatherDef.name}`,
        'info'
      );
    }

    if (dayChanged && newsFeed.length > 0) {
      const latest = newsFeed[0];
      get().pushToast(
        `${cal.formattedDate} • ${latest.emoji} ${latest.headline}`,
        latest.tone === 'warn' ? 'warn' : 'info'
      );
    }
  },

  applyOfflineProgress: (elapsedSeconds) => {
    const capped = Math.min(elapsedSeconds, 12 * 3600);
    if (capped < 5) return;
    const prevSpeed = get().speed;
    set({ speed: 1 });
    const steps = Math.min(60, Math.ceil(capped / 30));
    const chunk = capped / steps;
    for (let i = 0; i < steps; i += 1) {
      get().tick(chunk);
    }
    set({ speed: prevSpeed });
    const mins = Math.floor(capped / 60);
    const label = mins >= 1 ? `${mins} menit` : `${Math.round(capped)} detik`;
    get().pushToast(
      `Selamat datang kembali! Progres real-time (${label}) sudah diterapkan.`,
      'success'
    );
  },

  plantCrop: (plotId, cropId) => {
    const s = get();
    const plot = s.plots.find((p) => p.id === plotId);
    const crop = CROPS[cropId];
    if (!plot || !plot.unlocked || plot.cropId) return;
    if ((s.inventory[crop.seedId] ?? 0) < 1) {
      s.pushToast(`Bibit ${crop.name} habis! Beli dulu di Toko.`, 'warn');
      return;
    }
    set({
      inventory: adjustInv(s.inventory, crop.seedId, -1),
      plots: s.plots.map((p) =>
        p.id === plotId
          ? { ...p, cropId, progress: 0, watered: s.hasIrrigationPump, fertilizer: null }
          : p
      ),
      dirty: true,
    });
    soundEngine.playSfx('plant');
    s.pushToast(`Menanam ${crop.name} di Petak #${plotId + 1}`, 'info');
  },

  waterPlot: (plotId) => {
    const s = get();
    const plot = s.plots.find((p) => p.id === plotId);
    if (!plot || !plot.cropId || plot.watered) return;
    set({
      plots: s.plots.map((p) => (p.id === plotId ? { ...p, watered: true } : p)),
      dirty: true,
    });
    soundEngine.playSfx('water');
    s.pushToast(`Petak #${plotId + 1} disiram (+30% cepat & bebas kekeringan)`, 'info');
  },

  fertilizePlot: (plotId, fertId) => {
    const s = get();
    const plot = s.plots.find((p) => p.id === plotId);
    if (!plot || !plot.cropId) return;
    if (plot.fertilizer) {
      s.pushToast('Petak ini sudah diberi pupuk.', 'warn');
      return;
    }
    if ((s.inventory[fertId] ?? 0) < 1) {
      s.pushToast(`${ITEMS[fertId].name} habis! Olah Srintil Kambing di Rumah Kompos atau beli di Toko.`, 'warn');
      return;
    }
    set({
      inventory: adjustInv(s.inventory, fertId, -1),
      plots: s.plots.map((p) =>
        p.id === plotId ? { ...p, fertilizer: fertId } : p
      ),
      dirty: true,
    });
    s.pushToast(`${ITEMS[fertId].name} diberikan ke Petak #${plotId + 1}!`, 'success');
  },

  harvestPlot: (plotId) => {
    const s = get();
    const plot = s.plots.find((p) => p.id === plotId);
    if (!plot || !plot.cropId || plot.progress < 100) return;
    const crop = CROPS[plot.cropId];
    const bonus =
      plot.fertilizer === 'fert_npk' ? 2 : plot.fertilizer === 'fert_compost' ? 1 : 0;
    const qty = crop.baseYield + bonus;
    const { level, xp, leveledUp, levelBonusCoins, levelBonusItems } = addXpState(
      s.level,
      s.xp,
      crop.xp,
      s.farmhouse.tier
    );
    let nextInv = adjustInv(s.inventory, crop.harvestItemId, qty);
    for (const bi of levelBonusItems) {
      nextInv = adjustInv(nextInv, bi.itemId, bi.qty);
    }
    set({
      coins: s.coins + levelBonusCoins,
      inventory: nextInv,
      plots: s.plots.map((p) =>
        p.id === plotId
          ? { ...p, cropId: null, progress: 0, watered: false, fertilizer: null }
          : p
      ),
      level,
      xp,
      stats: { ...s.stats, cropsHarvested: s.stats.cropsHarvested + qty },
      dailyStats: {
        ...s.dailyStats,
        cropsHarvested: s.dailyStats.cropsHarvested + qty,
      },
      dirty: true,
    });
    soundEngine.playSfx('harvest');
    if (leveledUp) {
      const rank = getLevelRank(level);
      s.pushToast(
        `🎉 Naik Level ${level} (${rank.badge} ${rank.title})! Bonus +${formatRupiah(levelBonusCoins)}!`,
        'success'
      );
    } else {
      s.pushToast(`Panen +${qty} ${ITEMS[crop.harvestItemId].name}!`, 'success');
    }
  },

  unlockPlot: (plotId) => {
    const s = get();
    const plot = s.plots.find((p) => p.id === plotId);
    if (!plot || plot.unlocked) return;
    if (s.coins < plot.unlockCost) {
      s.pushToast(`Koin kurang! Butuh ${formatRupiah(plot.unlockCost)}.`, 'warn');
      return;
    }
    set({
      coins: s.coins - plot.unlockCost,
      plots: s.plots.map((p) =>
        p.id === plotId ? { ...p, unlocked: true } : p
      ),
      dirty: true,
    });
    s.pushToast(`Petak Kebun #${plotId + 1} berhasil diperluas!`, 'success');
  },

  harvestAllReady: () => {
    const s = get();
    let count = 0;
    s.plots.forEach((p) => {
      if (p.unlocked && p.cropId && p.progress >= 100) {
        get().harvestPlot(p.id);
        count += 1;
      }
    });
    s.animals.forEach((a) => {
      if (a.produceProgress >= 100) {
        get().collectAnimalProduct(a.id);
        count += 1;
      }
    });
    s.ponds.forEach((p) => {
      if (p.unlocked && p.fishSpecies && p.progress >= 100) {
        get().harvestPond(p.id);
        count += 1;
      }
      if (p.unlocked && p.hasLongyam && (p.longyamChickenProgress ?? 0) >= 100) {
        get().harvestLongyamChickens(p.id);
        count += 1;
      }
    });
    s.processingJobs.forEach((j) => {
      if (j.progress >= 100) {
        get().collectProcessing(j.id);
        count += 1;
      }
    });
    if (s.palmEstate.unlocked && s.palmEstate.harvestProgress >= 100) {
      get().harvestPalmEstate();
      count += 1;
    }
    (Object.keys(s.outerParcels) as OuterParcelId[]).forEach((pid) => {
      const op = s.outerParcels[pid];
      if (op.unlocked && op.usage !== 'empty' && op.progress >= 100) {
        get().harvestOuterParcel(pid);
        count += 1;
      }
    });
    if (count === 0) {
      get().pushToast('Belum ada hasil yang siap dipanen saat ini.', 'info');
    }
  },

  getEffectivePenCapacity: (species) => {
    const s = get();
    const bBonuses = computeCustomBuildingBonuses(
      s.placedBuildings ?? [],
      s.activeUpgrades ?? []
    );
    return (s.pens[species]?.capacity ?? 0) + (bBonuses.extraPenCap[species] ?? 0);
  },

  buyAnimal: (species) => {
    const s = get();
    if (findActiveUpgrade(s.activeUpgrades, { kind: 'pen', species })) {
      s.pushToast(
        `🚧 Kandang ${ANIMALS[species].name} sedang di-upgrade! Tunggu selesai atau gunakan ⚡ Boost Time.`,
        'warn'
      );
      return;
    }
    const def = ANIMALS[species];
    const totalCap = s.getEffectivePenCapacity(species);
    const currentCount = s.animals.filter((a) => a.species === species).length;
    if (currentCount >= totalCap) {
      s.pushToast(
        `Kandang ${def.name} penuh (${currentCount}/${totalCap}). Upgrade kandang atau bangun Kandang Tambahan di Layout!`,
        'warn'
      );
      soundEngine.playSfx('error');
      return;
    }
    if (s.coins < def.buyPrice) {
      s.pushToast(`Koin kurang! Harga ${def.name} ${formatRupiah(def.buyPrice)}.`, 'warn');
      soundEngine.playSfx('error');
      return;
    }
    const pool = ANIMAL_NAMES[species];
    const name = `${pool[currentCount % pool.length]}`;
    set({
      coins: s.coins - def.buyPrice,
      finance: mergeFinance(s.finance, { purchaseExp: def.buyPrice }),
      animals: [
        ...s.animals,
        {
          id: makeUid('ani'),
          species,
          name,
          hunger: 100,
          produceProgress: 0,
          growth: 10,
        },
      ],
      dirty: true,
    });
    s.pushToast(`${def.emoji} ${def.name} "${name}" bergabung ke kandang!`, 'success');
  },

  feedAnimal: (animalId) => {
    const s = get();
    const ani = s.animals.find((a) => a.id === animalId);
    if (!ani) return;
    if (findActiveUpgrade(s.activeUpgrades, { kind: 'pen', species: ani.species })) {
      s.pushToast(
        `🚧 Kandang ${ANIMALS[ani.species].name} sedang di-upgrade! Tidak bisa digunakan sementara.`,
        'warn'
      );
      return;
    }
    const def = ANIMALS[ani.species];
    if ((s.inventory[def.feedItemId] ?? 0) < 1) {
      s.pushToast(`${ITEMS[def.feedItemId].name} habis! Olah hasil kebun atau beli di Toko.`, 'warn');
      return;
    }
    set({
      inventory: adjustInv(s.inventory, def.feedItemId, -1),
      animals: s.animals.map((a) =>
        a.id === animalId ? { ...a, hunger: 100 } : a
      ),
      dirty: true,
    });
    s.pushToast(`${ani.name} (${def.name}) diberi makan dan kenyang!`, 'info');
  },

  feedPen: (species) => {
    const s = get();
    const targets = s.animals.filter((a) => a.species === species && a.hunger < 90);
    if (targets.length === 0) {
      s.pushToast(`Semua ${ANIMALS[species].name} masih kenyang.`, 'info');
      return;
    }
    let fedCount = 0;
    for (const a of targets) {
      const curr = get();
      const feedId = ANIMALS[species].feedItemId;
      if ((curr.inventory[feedId] ?? 0) < 1) break;
      curr.feedAnimal(a.id);
      fedCount += 1;
    }
    if (fedCount === 0) {
      s.pushToast(`Stok ${ITEMS[ANIMALS[species].feedItemId].name} kosong!`, 'warn');
    }
  },

  collectAnimalProduct: (animalId) => {
    const s = get();
    const ani = s.animals.find((a) => a.id === animalId);
    if (!ani || ani.produceProgress < 100) return;
    if (findActiveUpgrade(s.activeUpgrades, { kind: 'pen', species: ani.species })) {
      s.pushToast(
        `🚧 Kandang ${ANIMALS[ani.species].name} sedang di-upgrade! Tunggu selesai atau Boost Time.`,
        'warn'
      );
      return;
    }
    const def = ANIMALS[ani.species];
    const manureQty = ani.species === 'cow' ? 2 : 1;
    let inv = adjustInv(s.inventory, def.routineProductId, 1);
    inv = adjustInv(inv, def.manureItemId, manureQty);
    const { level, xp, leveledUp, levelBonusCoins, levelBonusItems } = addXpState(
      s.level,
      s.xp,
      def.routineXp,
      s.farmhouse.tier
    );
    for (const bi of levelBonusItems) {
      inv = adjustInv(inv, bi.itemId, bi.qty);
    }
    set({
      coins: s.coins + levelBonusCoins,
      inventory: inv,
      animals: s.animals.map((a) =>
        a.id === animalId ? { ...a, produceProgress: 0 } : a
      ),
      level,
      xp,
      stats: { ...s.stats, productsCollected: s.stats.productsCollected + 1 },
      dirty: true,
    });
    if (leveledUp) {
      const rank = getLevelRank(level);
      s.pushToast(
        `🎉 Naik Level ${level} (${rank.badge} ${rank.title})! Bonus +${formatRupiah(levelBonusCoins)}!`,
        'success'
      );
    } else {
      s.pushToast(
        `Panen +1 ${ITEMS[def.routineProductId].name} & +${manureQty} ${ITEMS[def.manureItemId].name}!`,
        'success'
      );
    }
  },

  collectPenProducts: (species) => {
    const ready = get().animals.filter(
      (a) => a.species === species && a.produceProgress >= 100
    );
    if (ready.length === 0) {
      get().pushToast(`Belum ada hasil siap ambil di kandang ${ANIMALS[species].name}.`, 'info');
      return;
    }
    ready.forEach((a) => get().collectAnimalProduct(a.id));
  },

  harvestAnimalMeat: (animalId) => {
    const s = get();
    const ani = s.animals.find((a) => a.id === animalId);
    if (!ani || ani.growth < 100) return;
    if (findActiveUpgrade(s.activeUpgrades, { kind: 'pen', species: ani.species })) {
      s.pushToast(
        `🚧 Kandang ${ANIMALS[ani.species].name} sedang di-upgrade! Tidak bisa digunakan sementara.`,
        'warn'
      );
      return;
    }
    const def = ANIMALS[ani.species];
    const meatQty = 2;
    const { level, xp, levelBonusCoins, levelBonusItems } = addXpState(
      s.level,
      s.xp,
      def.meatXp,
      s.farmhouse.tier
    );
    let inv = adjustInv(s.inventory, def.meatProductId, meatQty);
    for (const bi of levelBonusItems) {
      inv = adjustInv(inv, bi.itemId, bi.qty);
    }
    set({
      coins: s.coins + levelBonusCoins,
      inventory: inv,
      animals: s.animals.filter((a) => a.id !== animalId),
      level,
      xp,
      stats: { ...s.stats, productsCollected: s.stats.productsCollected + meatQty },
      dirty: true,
    });
    s.pushToast(`Panen +${meatQty} ${ITEMS[def.meatProductId].name} dari ${ani.name}!`, 'success');
  },

  expandPen: (species) => {
    const s = get();
    const pen = s.pens[species];
    if (pen.tier >= 3) {
      s.pushToast(`Kandang ${ANIMALS[species].name} sudah di Tier Maksimal (Lv.3)!`, 'info');
      return;
    }
    if (findActiveUpgrade(s.activeUpgrades, { kind: 'pen', species })) {
      s.pushToast(`🚧 Kandang ${ANIMALS[species].name} sedang dalam proses upgrade!`, 'warn');
      return;
    }
    const nextTier = (pen.tier + 1) as PenTier;
    const cfg = PEN_TIERS[species][nextTier];
    if (s.coins < cfg.upgradeCost) {
      s.pushToast(`Koin kurang! Upgrade kandang butuh ${formatRupiah(cfg.upgradeCost)}.`, 'warn');
      return;
    }
    const duration = getUpgradeDurationSeconds({ kind: 'pen', species }, nextTier);
    const task: BuildingUpgradeTask = {
      id: makeUid('upg'),
      target: { kind: 'pen', species },
      label: `Kandang ${ANIMALS[species].name} (${cfg.name})`,
      emoji: ANIMALS[species].emoji,
      fromLevel: pen.tier,
      toLevel: nextTier,
      durationSeconds: duration,
      remainingSeconds: duration,
      baseCost: cfg.upgradeCost,
    };
    set({
      coins: s.coins - cfg.upgradeCost,
      activeUpgrades: [...(s.activeUpgrades ?? []), task],
      dirty: true,
    });
    s.pushToast(
      `🔨 Tukang mulai merenovasi Kandang ${ANIMALS[species].name} ke T${nextTier} (${formatCountdown(duration)})! Kandang terkunci sementara.`,
      'info'
    );
  },

  stockPond: (pondId, species) => {
    const s = get();
    const pond = s.ponds.find((p) => p.id === pondId);
    const def = FISH[species];
    if (!pond || !pond.unlocked || pond.fishSpecies) return;
    if ((s.inventory[def.fryId] ?? 0) < 1) {
      s.pushToast(`${ITEMS[def.fryId].name} habis! Beli dulu di Toko.`, 'warn');
      return;
    }
    set({
      inventory: adjustInv(s.inventory, def.fryId, -1),
      ponds: s.ponds.map((p) =>
        p.id === pondId
          ? { ...p, fishSpecies: species, progress: 0, fed: p.hasLongyam }
          : p
      ),
      dirty: true,
    });
    s.pushToast(`Menebar ${ITEMS[def.fryId].name} ke Empang #${pondId + 1}`, 'info');
  },

  feedPond: (pondId) => {
    const s = get();
    const pond = s.ponds.find((p) => p.id === pondId);
    if (!pond || !pond.fishSpecies || pond.fed) return;
    if ((s.inventory.feed_fish ?? 0) < 1) {
      s.pushToast('Pelet Ikan habis! Beli di Toko atau giling Jagung.', 'warn');
      return;
    }
    set({
      inventory: adjustInv(s.inventory, 'feed_fish', -1),
      ponds: s.ponds.map((p) => (p.id === pondId ? { ...p, fed: true } : p)),
      dirty: true,
    });
    s.pushToast(`Empang #${pondId + 1} diberi pelet (tumbuh 2x lebih cepat)!`, 'success');
  },

  harvestPond: (pondId) => {
    const s = get();
    const pond = s.ponds.find((p) => p.id === pondId);
    if (!pond || !pond.fishSpecies || pond.progress < 100) return;
    const def = FISH[pond.fishSpecies];
    const qty = pond.fed || pond.hasLongyam ? def.baseYield + 1 : def.baseYield;
    const { level, xp, levelBonusCoins, levelBonusItems } = addXpState(
      s.level,
      s.xp,
      def.xp,
      s.farmhouse.tier
    );
    let inv = adjustInv(s.inventory, def.harvestItemId, qty);
    if (pond.hasLongyam) {
      inv = adjustInv(inv, 'egg', 2); // Bonus sinergi Longyam!
    }
    for (const bi of levelBonusItems) {
      inv = adjustInv(inv, bi.itemId, bi.qty);
    }
    set({
      coins: s.coins + levelBonusCoins,
      inventory: inv,
      ponds: s.ponds.map((p) =>
        p.id === pondId
          ? { ...p, fishSpecies: null, progress: 0, fed: p.hasLongyam }
          : p
      ),
      level,
      xp,
      stats: { ...s.stats, fishHarvested: s.stats.fishHarvested + qty },
      dirty: true,
    });
    s.pushToast(
      `Panen +${qty} ${ITEMS[def.harvestItemId].name}${pond.hasLongyam ? ' & +2 Telur (Longyam!)' : ''}!`,
      'success'
    );
  },

  harvestLongyamChickens: (pondId) => {
    const s = get();
    const pond = s.ponds.find((p) => p.id === pondId);
    if (!pond || !pond.unlocked || !pond.hasLongyam || (pond.longyamChickenProgress ?? 0) < 100) {
      return;
    }
    const { level, xp, levelBonusCoins, levelBonusItems } = addXpState(
      s.level,
      s.xp,
      22,
      s.farmhouse.tier
    );
    let inv = adjustInv(s.inventory, 'egg', 3);
    inv = adjustInv(inv, 'meat_chicken', 1);
    for (const bi of levelBonusItems) {
      inv = adjustInv(inv, bi.itemId, bi.qty);
    }
    set({
      coins: s.coins + levelBonusCoins,
      inventory: inv,
      ponds: s.ponds.map((p) =>
        p.id === pondId ? { ...p, longyamChickenProgress: 0 } : p
      ),
      level,
      xp,
      stats: { ...s.stats, productsCollected: s.stats.productsCollected + 4 },
      dirty: true,
    });
    soundEngine.playSfx('harvest');
    s.pushToast(
      `🐔 Panen Ayam Longyam Empang #${pondId + 1}: +3 Telur & +1 Daging Ayam!`,
      'success'
    );
  },

  unlockPond: (pondId) => {
    const s = get();
    const pond = s.ponds.find((p) => p.id === pondId);
    if (!pond || pond.unlocked) return;
    if (s.coins < pond.unlockCost) {
      s.pushToast(`Koin kurang! Butuh ${formatRupiah(pond.unlockCost)}.`, 'warn');
      return;
    }
    set({
      coins: s.coins - pond.unlockCost,
      ponds: s.ponds.map((p) =>
        p.id === pondId ? { ...p, unlocked: true } : p
      ),
      dirty: true,
    });
    s.pushToast(`Empang Ikan #${pondId + 1} berhasil digali!`, 'success');
  },

  upgradePondLongyam: (pondId) => {
    const s = get();
    const pond = s.ponds.find((p) => p.id === pondId);
    if (!pond || !pond.unlocked || pond.hasLongyam) return;
    if (s.level < LONGYAM_UNLOCK_LEVEL) {
      s.pushToast(
        `Sistem Longyam (Ayam di atas Empang) terbuka di Level ${LONGYAM_UNLOCK_LEVEL}!`,
        'warn'
      );
      return;
    }
    if (s.coins < LONGYAM_COST) {
      s.pushToast(`Koin kurang! Bangun Longyam butuh ${formatRupiah(LONGYAM_COST)}.`, 'warn');
      return;
    }
    set({
      coins: s.coins - LONGYAM_COST,
      ponds: s.ponds.map((p) =>
        p.id === pondId
          ? { ...p, hasLongyam: true, fed: true, longyamChickenProgress: 25 }
          : p
      ),
      dirty: true,
    });
    s.pushToast(
      `🐔🐟 Kandang Ayam Longyam dibangun di atas Empang #${pondId + 1}! Ikan otomatis kenyang & ayamnya bisa dipanen rutin!`,
      'success'
    );
  },

  unlockFacility: (facilityId) => {
    const s = get();
    const fac = FACILITIES[facilityId];
    if (s.unlockedFacilities[facilityId]) return;
    if (s.level < fac.minLevel) {
      s.pushToast(`${fac.name} terbuka bertahap di Level ${fac.minLevel}!`, 'warn');
      return;
    }
    if (s.coins < fac.unlockCost) {
      s.pushToast(`Koin kurang! Butuh ${formatRupiah(fac.unlockCost)}.`, 'warn');
      return;
    }
    set({
      coins: s.coins - fac.unlockCost,
      unlockedFacilities: { ...s.unlockedFacilities, [facilityId]: true },
      dirty: true,
    });
    s.pushToast(`${fac.emoji} ${fac.name} kini terbuka!`, 'success');
  },

  startProcessing: (recipeId) => {
    const s = get();
    const rec = RECIPES.find((r) => r.id === recipeId);
    if (!rec) return;
    if (findActiveUpgrade(s.activeUpgrades, { kind: 'facility', id: rec.facilityId })) {
      s.pushToast(
        `🚧 ${FACILITIES[rec.facilityId].name} sedang di-upgrade! Tunggu selesai atau klik ⚡ Boost Time.`,
        'warn'
      );
      return;
    }
    if (!s.unlockedFacilities[rec.facilityId]) {
      s.pushToast(`Buka ${FACILITIES[rec.facilityId].name} dulu!`, 'warn');
      return;
    }
    const activeInFacility = s.processingJobs.filter(
      (j) => j.facilityId === rec.facilityId
    ).length;
    if (activeInFacility >= 3) {
      s.pushToast('Antrean mesin penuh (maks 3). Ambil hasil selesai dulu.', 'warn');
      return;
    }
    for (const [itemId, need] of Object.entries(rec.inputs) as [ItemId, number][]) {
      if ((s.inventory[itemId] ?? 0) < need) {
        s.pushToast(`Bahan ${ITEMS[itemId].name} kurang (butuh ${need}).`, 'warn');
        return;
      }
    }
    let inv = { ...s.inventory };
    for (const [itemId, need] of Object.entries(rec.inputs) as [ItemId, number][]) {
      inv = adjustInv(inv, itemId, -need);
    }
    set({
      inventory: inv,
      processingJobs: [
        ...s.processingJobs,
        {
          id: makeUid('job'),
          facilityId: rec.facilityId,
          recipeId: rec.id,
          progress: 0,
        },
      ],
      dirty: true,
    });
    s.pushToast(`Memproses ${rec.name}...`, 'info');
  },

  collectProcessing: (jobId) => {
    const s = get();
    const job = s.processingJobs.find((j) => j.id === jobId);
    if (!job || job.progress < 100) return;
    if (findActiveUpgrade(s.activeUpgrades, { kind: 'facility', id: job.facilityId })) {
      s.pushToast(
        `🚧 ${FACILITIES[job.facilityId].name} sedang di-upgrade! Tunggu selesai untuk ambil hasil.`,
        'warn'
      );
      return;
    }
    const rec = RECIPES.find((r) => r.id === job.recipeId);
    if (!rec) return;
    const facLvl = (s.facilityLevels?.[job.facilityId] ?? 1) as BuildingLevel;
    const bonusChance = FACILITY_UPGRADE_TIERS[facLvl]?.bonusYieldChance ?? 0;
    const bonusExtra = bonusChance > 0 && Math.random() < bonusChance ? 1 : 0;
    const finalQty = rec.outputQty + bonusExtra;
    const { level, xp, leveledUp, levelBonusCoins, levelBonusItems } = addXpState(
      s.level,
      s.xp,
      rec.xp,
      s.farmhouse.tier
    );
    let nextInv = adjustInv(s.inventory, rec.outputItemId, finalQty);
    for (const bi of levelBonusItems) {
      nextInv = adjustInv(nextInv, bi.itemId, bi.qty);
    }
    set({
      coins: s.coins + levelBonusCoins,
      inventory: nextInv,
      processingJobs: s.processingJobs.filter((j) => j.id !== jobId),
      level,
      xp,
      stats: { ...s.stats, itemsProcessed: s.stats.itemsProcessed + finalQty },
      dailyStats: {
        ...s.dailyStats,
        itemsProcessed: s.dailyStats.itemsProcessed + finalQty,
      },
      dirty: true,
    });
    if (leveledUp) {
      const rank = getLevelRank(level);
      s.pushToast(
        `🎉 Naik Level ${level} (${rank.badge} ${rank.title})! Bonus +${formatRupiah(levelBonusCoins)}!`,
        'success'
      );
    } else {
      s.pushToast(
        `Hasil olahan siap: +${finalQty} ${ITEMS[rec.outputItemId].name}${
          bonusExtra > 0 ? ' (Bonus Mesin Modern +1!)' : ''
        }!`,
        'success'
      );
    }
  },

  // ENDGAME BOS SAWIT TRILIYUNER
  unlockPalmEstate: () => {
    const s = get();
    if (s.palmEstate.unlocked) return;
    if (s.level < PALM_UNLOCK_LEVEL) {
      s.pushToast(
        `Perkebunan Kelapa Sawit terbuka mulai Level ${PALM_UNLOCK_LEVEL}!`,
        'warn'
      );
      return;
    }
    if (s.coins < PALM_INITIAL_COST) {
      s.pushToast(
        `Modal izin lahan sawit pertama butuh ${formatRupiah(PALM_INITIAL_COST)}!`,
        'warn'
      );
      return;
    }
    set({
      coins: s.coins - PALM_INITIAL_COST,
      palmEstate: {
        unlocked: true,
        hectares: 1,
        treeAgeMonths: 24,
        maintenance: 90,
        fertilized: true,
        harvestProgress: 0,
        harvestsThisYear: 0,
        pksLevel: 1,
        autoExport: false,
      },
      unlockedFacilities: { ...s.unlockedFacilities, pks: true },
      dirty: true,
    });
    s.pushToast(
      '🌴 Konsesi Sawit 1 Ha & PKS dibuka! Bibit umur 2,0 thn — rawat & pupuk agar mulai berbuah di usia 2,5 thn (10–15x panen/tahun)!',
      'success'
    );
  },

  carePalmEstate: () => {
    const s = get();
    const pe = s.palmEstate;
    if (!pe.unlocked) return;
    const hasNpk = (s.inventory.fert_npk ?? 0) >= 1;
    const hasCompost = (s.inventory.fert_compost ?? 0) >= 1;
    const cashCost = Math.max(120, Math.round(pe.hectares * 150));
    let inv = { ...s.inventory };
    let paidCoins = 0;
    let fertLabel = '';
    if (hasNpk) {
      inv = adjustInv(inv, 'fert_npk', -1);
      fertLabel = 'Pupuk NPK Super';
    } else if (hasCompost) {
      inv = adjustInv(inv, 'fert_compost', -1);
      fertLabel = 'Pupuk Kompos';
    } else {
      if (s.coins < cashCost) {
        s.pushToast(`Butuh 1 Pupuk atau ${formatRupiah(cashCost)} untuk perawatan blok sawit!`, 'warn');
        return;
      }
      paidCoins = cashCost;
      fertLabel = 'Perawatan & Pemupukan Blok';
    }
    const ageBoost = pe.treeAgeMonths < 30 ? 3 : 0; // Perawatan intensif mempercepat masa TBM!
    set({
      coins: s.coins - paidCoins,
      inventory: inv,
      palmEstate: {
        ...pe,
        maintenance: 100,
        fertilized: true,
        treeAgeMonths: pe.treeAgeMonths + ageBoost,
      },
      dirty: true,
    });
    s.pushToast(
      `🌿 Blok sawit dirawat (${fertLabel})! Terhindar dari musim trek${ageBoost > 0 ? ' & tumbuh +3 bulan!' : '!'}`,
      'success'
    );
  },

  replantPalmEstate: () => {
    const s = get();
    const pe = s.palmEstate;
    if (!pe.unlocked) return;
    const cost = Math.max(500, Math.round(pe.hectares * 600));
    if (s.coins < cost) {
      s.pushToast(`Biaya peremajaan (replanting) butuh ${formatRupiah(cost)}.`, 'warn');
      return;
    }
    set({
      coins: s.coins - cost,
      palmEstate: {
        ...pe,
        treeAgeMonths: 24,
        maintenance: 100,
        fertilized: true,
        harvestProgress: 0,
      },
      dirty: true,
    });
    s.pushToast('🌱 Peremajaan (Replanting) sawit selesai! Bibit unggul baru ditanam.', 'success');
  },

  getPalmHectareCost: (addHa) => {
    const s = get();
    // Realistic escalating Indonesian land acquisition cost (starts Rp 22.000/Ha, scales smoothly with estate size!)
    const basePerHa = 22_000 * Math.pow(1 + s.palmEstate.hectares / 20, 0.52);
    return Math.round(basePerHa * addHa);
  },

  buyPalmHectares: (addHa) => {
    const s = get();
    if (!s.palmEstate.unlocked) return;
    const cost = s.getPalmHectareCost(addHa);
    if (s.coins < cost) {
      s.pushToast(
        `Saldo kurang! Beli +${formatHectares(addHa)} butuh ${formatRupiah(cost)}.`,
        'warn'
      );
      return;
    }
    const nextHa = s.palmEstate.hectares + addHa;
    set({
      coins: s.coins - cost,
      palmEstate: { ...s.palmEstate, hectares: nextHa },
      dirty: true,
    });
    s.pushToast(
      `🌴 Ekspansi Sawit! Total konsesi kini ${formatHectares(nextHa)}!`,
      'success'
    );
  },

  harvestPalmEstate: () => {
    const s = get();
    if (findActiveUpgrade(s.activeUpgrades, { kind: 'pks' })) {
      s.pushToast('🚧 Pabrik PKS Sawit sedang di-upgrade! Tunggu selesai atau Boost Time.', 'warn');
      return;
    }
    const pe = s.palmEstate;
    if (!pe.unlocked || pe.hectares <= 0 || pe.harvestProgress < 100) return;
    if (pe.treeAgeMonths < 30) {
      s.pushToast('Tanaman sawit masih masa TBM (< 2,5 tahun), belum berbuah TBS!', 'warn');
      return;
    }
    const ev = MARKET_EVENTS[s.marketEvent];
    // Age productivity factor: 2.5–3 yrs (0.7x), 3–25 yrs prime (1.0x–1.25x), >25 yrs old (0.5x)
    const ageYears = pe.treeAgeMonths / 12;
    const ageMult =
      ageYears < 3 ? 0.7 : ageYears <= 25 ? 1.15 : 0.5;
    // Musim Trek penalty when maintenance < 35
    const trekMult = pe.maintenance < 35 ? 0.5 : pe.fertilized ? 1.15 : 0.92;
    const pksMult = Math.pow(1.85, Math.max(0, pe.pksLevel - 1));
    const bioMult = s.biogasBoostSeconds > 0 ? 1.25 : 1.0;
    const outerPalmCount = (Object.keys(s.outerParcels) as OuterParcelId[]).filter(
      (pid) => s.outerParcels[pid].unlocked && s.outerParcels[pid].usage === 'palm'
    ).length;
    const outerPalmMult = 1 + outerPalmCount * 0.15;
    // Realistic harvest margin: ~Rp 3.600/Ha base at PKS Lv.1 (~5-6 harvests to repay Rp 22.000/Ha land!)
    const grossRevenue = Math.round(
      pe.hectares *
        3_600 *
        pksMult *
        ev.palmSellMult *
        bioMult *
        outerPalmMult *
        ageMult *
        trekMult
    );
    const tbsUnits = Math.max(1, Math.min(12, Math.ceil(Math.log10(pe.hectares + 1) * 1.5)));
    const xpGain = Math.min(320, Math.round(45 + Math.log10(pe.hectares + 1) * 65));

    const { level, xp, leveledUp, levelBonusCoins, levelBonusItems } = addXpState(
      s.level,
      s.xp,
      xpGain,
      s.farmhouse.tier
    );
    let inv = adjustInv(s.inventory, 'palm_tbs', tbsUnits);
    for (const bi of levelBonusItems) {
      inv = adjustInv(inv, bi.itemId, bi.qty);
    }
    const totalCoins = grossRevenue + levelBonusCoins;

    set({
      coins: s.coins + totalCoins,
      inventory: inv,
      level,
      xp,
      palmEstate: {
        ...pe,
        harvestProgress: 0,
        fertilized: false, // Perlu pemupukan rutin lagi pasca-panen!
        harvestsThisYear: pe.harvestsThisYear + 1,
      },
      stats: {
        ...s.stats,
        totalEarned: s.stats.totalEarned + grossRevenue,
        palmHarvested: (s.stats.palmHarvested ?? 0) + pe.hectares,
      },
      finance: mergeFinance(s.finance, { passiveRev: grossRevenue }),
      dirty: true,
    });
    soundEngine.playSfx('harvest');
    if (leveledUp) {
      const rank = getLevelRank(level);
      s.pushToast(
        `👑 PANEN TBS & BRONDOLAN +${formatRupiah(grossRevenue)} & Naik Level ${level} (${rank.badge} ${rank.title})!`,
        'success'
      );
    } else if (!pe.autoExport) {
      s.pushToast(
        `🌴 Panen Rotasi ke-${pe.harvestsThisYear + 1} (${formatHectares(pe.hectares)}): +${formatRupiah(grossRevenue)}!`,
        'success'
      );
    }
  },

  upgradePks: () => {
    const s = get();
    const pe = s.palmEstate;
    if (!pe.unlocked || pe.pksLevel >= 6) return;
    if (findActiveUpgrade(s.activeUpgrades, { kind: 'pks' })) {
      s.pushToast('🚧 Pabrik PKS sedang dikerjakan tukang!', 'warn');
      return;
    }
    const nextLvl = pe.pksLevel + 1;
    const cost = Math.round(150_000 * Math.pow(8, pe.pksLevel - 1));
    if (s.coins < cost) {
      s.pushToast(`Saldo kurang! Upgrade Pabrik PKS butuh ${formatRupiah(cost)}.`, 'warn');
      return;
    }
    const duration = getUpgradeDurationSeconds({ kind: 'pks' }, nextLvl);
    const task: BuildingUpgradeTask = {
      id: makeUid('upg'),
      target: { kind: 'pks' },
      label: `Pabrik PKS Sawit Lv.${nextLvl}`,
      emoji: '🏭',
      fromLevel: pe.pksLevel,
      toLevel: nextLvl,
      durationSeconds: duration,
      remainingSeconds: duration,
      baseCost: cost,
    };
    set({
      coins: s.coins - cost,
      activeUpgrades: [...(s.activeUpgrades ?? []), task],
      dirty: true,
    });
    s.pushToast(
      `🔨 Konstruksi Pabrik PKS Lv.${nextLvl} dimulai (${formatCountdown(duration)})! Ekspor CPO dijeda sementara.`,
      'info'
    );
  },

  togglePalmAutoExport: () => {
    set((s) => ({
      palmEstate: { ...s.palmEstate, autoExport: !s.palmEstate.autoExport },
      dirty: true,
    }));
  },

  // DYNAMIC PRICING (Mafia Pasar + Fluktuasi Harian + Bio-Gas immunity)
  getEffectiveBuyPrice: (itemId) => {
    const s = get();
    const item = ITEMS[itemId];
    if (!item.buyPrice) return 0;
    const ev = MARKET_EVENTS[s.marketEvent];
    const noise = s.priceNoise[itemId] ?? 1.0;
    let mult = noise;
    if (item.category === 'supply') {
      // Bio-Gas aktif melindungi dari Mafia Pupuk!
      const mafiaMult = s.biogasBoostSeconds > 0 && ev.buySupplyMult > 1 ? 1.0 : ev.buySupplyMult;
      mult *= mafiaMult;
    }
    return Math.max(5, Math.round(item.buyPrice * mult));
  },

  getEffectiveSellPrice: (itemId) => {
    const s = get();
    const item = ITEMS[itemId];
    const ev = MARKET_EVENTS[s.marketEvent];
    const anomalyDef = CLIMATE_ANOMALIES[s.climateAnomaly];
    const noise = s.priceNoise[itemId] ?? 1.0;
    let mult = noise * anomalyDef.marketPriceBonus;
    const iot = s.iotUnlocked ?? DEFAULT_IOT_UNLOCKED;
    const hasLogistik = (s.staff ?? []).some((st) => st.role === 'logistik');
    const hasMbgKitchen = (s.placedBuildings ?? []).some((b) => b.kind === 'mbg_kitchen');
    const mbgStaffSellBonus = hasMbgKitchen
      ? (s.staff ?? []).reduce(
          (acc, st) => acc + (STAFF_ROLES[st.role]?.sellBonus ?? 0),
          0
        )
      : 0;
    const softenCrash = (rawMult: number) =>
      iot.ai_market_bot && rawMult < 1 ? 1 - (1 - rawMult) * 0.5 : rawMult;

    if (item.category === 'palm') {
      mult *= softenCrash(ev.palmSellMult);
    } else if (item.category === 'processed') {
      mult *= softenCrash(ev.processedSellMult);
    } else if (['crop', 'livestock_product', 'fish'].includes(item.category)) {
      mult *= softenCrash(ev.rawSellMult);
    }
    const bBonuses = computeCustomBuildingBonuses(
      s.placedBuildings ?? [],
      s.activeUpgrades ?? []
    );
    if (s.hotItems.includes(itemId)) {
      mult *= 1.35;
    }
    mult *=
      1 +
      bBonuses.sellBonus +
      (hasLogistik ? 0.08 : 0) +
      mbgStaffSellBonus +
      (iot.ai_market_bot ? 0.12 : 0);
    return Math.max(5, Math.round(item.sellPrice * mult));
  },

  buyItem: (itemId, qty = 1) => {
    const s = get();
    const item = ITEMS[itemId];
    if (!item.buyPrice) return;
    const unit = s.getEffectiveBuyPrice(itemId);
    const cost = unit * qty;
    if (s.coins < cost) {
      s.pushToast(`Koin kurang! Butuh ${formatRupiah(cost)}.`, 'warn');
      soundEngine.playSfx('error');
      return;
    }
    set({
      coins: s.coins - cost,
      inventory: adjustInv(s.inventory, itemId, qty),
      finance: mergeFinance(s.finance, { purchaseExp: cost }),
      dirty: true,
    });
    soundEngine.playSfx('click');
    s.pushToast(`Membeli ${qty}x ${item.name} (${formatRupiah(cost)})`, 'info');
  },

  sellItem: (itemId, qty = 1) => {
    const s = get();
    if (findActiveUpgrade(s.activeUpgrades, { kind: 'storage' })) {
      s.pushToast(
        '🚧 Gudang sedang di-upgrade! Tidak bisa mengeluarkan barang sampai selesai atau di-Boost.',
        'warn'
      );
      return;
    }
    const have = s.inventory[itemId] ?? 0;
    const sellQty = Math.min(have, qty);
    if (sellQty <= 0) return;
    const unitPrice = s.getEffectiveSellPrice(itemId);
    const earn = unitPrice * sellQty;
    set({
      coins: s.coins + earn,
      inventory: adjustInv(s.inventory, itemId, -sellQty),
      stats: { ...s.stats, totalEarned: s.stats.totalEarned + earn },
      finance: mergeFinance(s.finance, { salesRev: earn, salesCount: 1 }),
      dirty: true,
    });
    soundEngine.playSfx('coin');
    s.pushToast(`Terjual ${sellQty}x ${ITEMS[itemId].name} (+${formatRupiah(earn)})`, 'success');
  },

  sellBulkItems: (entries) => {
    const s = get();
    let inv = { ...s.inventory };
    let totalEarn = 0;
    let totalCount = 0;
    for (const entry of entries) {
      const have = inv[entry.itemId] ?? 0;
      const qty = Math.min(have, Math.max(0, Math.floor(entry.qty)));
      if (qty <= 0) continue;
      totalEarn += s.getEffectiveSellPrice(entry.itemId) * qty;
      totalCount += qty;
      inv = adjustInv(inv, entry.itemId, -qty);
    }
    if (totalCount <= 0) {
      s.pushToast('Pilih barang yang ingin dijual terlebih dahulu.', 'warn');
      return;
    }
    set({
      coins: s.coins + totalEarn,
      inventory: inv,
      stats: { ...s.stats, totalEarned: s.stats.totalEarned + totalEarn },
      finance: mergeFinance(s.finance, { salesRev: totalEarn, salesCount: 1 }),
      dirty: true,
    });
    soundEngine.playSfx('coin');
    s.pushToast(
      `💰 Jual massal berhasil! ${totalCount} barang terjual (+${formatRupiah(totalEarn)})`,
      'success'
    );
  },

  fulfillOrder: (orderId) => {
    const s = get();
    const order = s.orders.find((o) => o.id === orderId);
    if (!order) return;
    for (const req of order.items) {
      if ((s.inventory[req.itemId] ?? 0) < req.qty) {
        s.pushToast(`Stok ${ITEMS[req.itemId].name} belum cukup!`, 'warn');
        soundEngine.playSfx('error');
        return;
      }
    }
    let inv = { ...s.inventory };
    for (const req of order.items) {
      inv = adjustInv(inv, req.itemId, -req.qty);
    }
    const { level, xp, leveledUp, levelBonusCoins, levelBonusItems } = addXpState(
      s.level,
      s.xp,
      order.rewardXp,
      s.farmhouse.tier
    );
    for (const bi of levelBonusItems) {
      inv = adjustInv(inv, bi.itemId, bi.qty);
    }
    set({
      coins: s.coins + order.rewardCoins + levelBonusCoins,
      inventory: inv,
      level,
      xp,
      orders: s.orders.map((o) => (o.id === orderId ? generateOrder(level) : o)),
      stats: {
        ...s.stats,
        totalEarned: s.stats.totalEarned + order.rewardCoins,
        ordersFulfilled: (s.stats.ordersFulfilled ?? 0) + 1,
      },
      finance: mergeFinance(s.finance, { orderRev: order.rewardCoins }),
      dailyStats: {
        ...s.dailyStats,
        ordersFulfilled: s.dailyStats.ordersFulfilled + 1,
      },
      dirty: true,
    });
    soundEngine.playSfx('coin');
    if (leveledUp) {
      const rank = getLevelRank(level);
      s.pushToast(
        `🎉 Pesanan terkirim & Naik Level ${level} (${rank.badge} ${rank.title})!`,
        'success'
      );
    } else {
      s.pushToast(
        `Pesanan ${order.customerName} terkirim! +${formatRupiah(order.rewardCoins)}`,
        'success'
      );
    }
  },

  claimQuestReward: (questId, isDaily = false) => {
    const s = get();
    const list = isDaily ? DAILY_QUESTS : STORY_QUESTS;
    const q = list.find((item) => item.id === questId);
    if (!q) return;
    const view = isDaily
      ? evaluateDailyQuest(s, q)
      : evaluateStoryQuest(s, q);
    if (!view.done || view.claimed) return;

    const { level, xp, leveledUp, levelBonusCoins, levelBonusItems } = addXpState(
      s.level,
      s.xp,
      q.rewardXp,
      s.farmhouse.tier
    );
    let inv = { ...s.inventory };
    if (q.rewardItems) {
      for (const [itemId, qty] of Object.entries(q.rewardItems) as [
        ItemId,
        number,
      ][]) {
        inv = adjustInv(inv, itemId, qty);
      }
    }
    for (const bi of levelBonusItems) {
      inv = adjustInv(inv, bi.itemId, bi.qty);
    }

    set({
      coins: s.coins + q.rewardCoins + levelBonusCoins,
      inventory: inv,
      level,
      xp,
      claimedQuests: isDaily
        ? s.claimedQuests
        : [...s.claimedQuests, q.id],
      claimedDailyQuests: isDaily
        ? [...s.claimedDailyQuests, q.id]
        : s.claimedDailyQuests,
      dirty: true,
    });
    const rank = getLevelRank(level);
    s.pushToast(
      `🏆 Misi "${q.title}" diklaim! +${formatRupiah(q.rewardCoins + levelBonusCoins)}${leveledUp ? ` • Level ${level} (${rank.title})!` : ''}`,
      'success'
    );
  },

  updateAutomation: (patch) => {
    const s = get();
    const cur = s.automation ?? DEFAULT_AUTOMATION_CONFIG;
    const hasKebun = (s.staff ?? []).some((st) => st.role === 'kebun');
    const hasEmpang = (s.staff ?? []).some((st) => st.role === 'empang');
    const hasLogistik = (s.staff ?? []).some((st) => st.role === 'logistik');

    if (patch.autoPlantEnabled) {
      if (s.level < AUTO_PLANT_MIN_LEVEL) {
        s.pushToast(`🔒 Tanam Otomatis terbuka mulai Level ${AUTO_PLANT_MIN_LEVEL}!`, 'warn');
        return;
      }
      if (!hasKebun) {
        s.pushToast('👷 Rekrut Mandor Perkebunan dulu di menu Pegawai untuk Tanam Otomatis!', 'warn');
        return;
      }
    }
    if (patch.autoRestockFishEnabled) {
      if (s.level < AUTO_PLANT_MIN_LEVEL) {
        s.pushToast(`🔒 Tebar Ikan Otomatis terbuka mulai Level ${AUTO_PLANT_MIN_LEVEL}!`, 'warn');
        return;
      }
      if (!hasEmpang) {
        s.pushToast('👷 Rekrut Teknisi Empang & Longyam dulu di menu Pegawai!', 'warn');
        return;
      }
    }
    if (patch.autoSellEnabled) {
      if (s.level < AUTO_SELL_MIN_LEVEL) {
        s.pushToast(`🔒 Jual Otomatis Gudang terbuka mulai Level ${AUTO_SELL_MIN_LEVEL}!`, 'warn');
        return;
      }
      if (!hasLogistik) {
        s.pushToast('💼 Rekrut Koordinator Pasar & Kavling dulu di menu Pegawai!', 'warn');
        return;
      }
      if ((patch.signedContracts ?? cur.signedContracts).length === 0) {
        s.pushToast('✍️ TTD minimal 1 Kontrak Perusahaan dulu agar barang gudang terserap otomatis!', 'warn');
        return;
      }
    }

    set({
      automation: {
        ...DEFAULT_AUTOMATION_CONFIG,
        ...cur,
        ...patch,
      },
      dirty: true,
    });
    soundEngine.playSfx('click');
  },

  signCorporateContract: (contractId) => {
    get().negotiateCorporateContract(contractId, 'safe');
  },

  negotiateCorporateContract: (contractId, stance) => {
    const s = get();
    const def = CORPORATE_CONTRACTS[contractId];
    const cur = s.automation ?? DEFAULT_AUTOMATION_CONFIG;
    const preview = computeContractNegotiationPreview(contractId, stance, s);
    if (!def || cur.signedContracts.includes(contractId)) {
      return {
        success: false,
        contractId,
        stance,
        chancePct: preview.chancePct,
        costPaid: 0,
        message: 'Kontrak sudah aktif.',
      };
    }
    const hasLogistik = (s.staff ?? []).some((st) => st.role === 'logistik');
    if (s.level < def.minLevel) {
      const msg = `🔒 Kontrak ${def.companyName} butuh Level ${def.minLevel}!`;
      s.pushToast(msg, 'warn');
      return { success: false, contractId, stance, chancePct: preview.chancePct, costPaid: 0, message: msg };
    }
    if (!hasLogistik) {
      const msg = '💼 Rekrut Koordinator Pasar & Kavling dulu di menu Pegawai!';
      s.pushToast(msg, 'warn');
      return { success: false, contractId, stance, chancePct: preview.chancePct, costPaid: 0, message: msg };
    }
    if (preview.cooldownDaysLeft > 0) {
      const msg = `⏳ ${def.companyName} masih evaluasi ulang. Coba nego lagi ${preview.cooldownDaysLeft} hari lagi!`;
      s.pushToast(msg, 'warn');
      soundEngine.playSfx('error');
      return {
        success: false,
        contractId,
        stance,
        chancePct: preview.chancePct,
        costPaid: 0,
        cooldownDays: preview.cooldownDaysLeft,
        message: msg,
      };
    }
    if (s.coins < def.signFee) {
      const msg = `Koin kurang! Siapkan minimal ${formatRupiah(def.signFee)} untuk biaya materai & jaminan kontrak.`;
      s.pushToast(msg, 'warn');
      soundEngine.playSfx('error');
      return { success: false, contractId, stance, chancePct: preview.chancePct, costPaid: 0, message: msg };
    }

    const roll = Math.random() * 100;
    const dealSuccess = roll < preview.chancePct;

    if (dealSuccess) {
      const nextCooldowns = { ...(cur.contractCooldownUntil ?? {}) };
      delete nextCooldowns[contractId];
      set({
        coins: s.coins - def.signFee,
        finance: mergeFinance(s.finance, { buildExp: def.signFee }),
        automation: {
          ...DEFAULT_AUTOMATION_CONFIG,
          ...cur,
          autoSellEnabled: true,
          signedContracts: [...cur.signedContracts, contractId],
          contractCooldownUntil: nextCooldowns,
          contractProgress: {
            ...(cur.contractProgress ?? {}),
            [contractId]: {
              deliveredQty: 0,
              dueDay: s.day + def.cycleDays,
              missedStreak: 0,
              fulfilledCount: 0,
              penaltyPaidTotal: 0,
              negotiatedPriceBonus: preview.effectivePriceBonus,
              negotiatedTargetQty: preview.effectiveTargetQty,
            },
          },
        },
        dirty: true,
      });
      soundEngine.playSfx('coin');
      const dealMsg =
        stance === 'aggressive'
          ? `🔥 DEAL NEGO KERAS! Direktur ${def.companyName} setuju harga +${Math.round(preview.effectivePriceBonus * 100)}% & target ringan ${preview.effectiveTargetQty} item/${def.cycleDays}h!`
          : `🤝 DEAL! ${def.companyName} resmi teken kontrak (+${Math.round(preview.effectivePriceBonus * 100)}% harga • Target ${preview.effectiveTargetQty} item/${def.cycleDays}h)!`;
      s.pushToast(dealMsg, 'success');
      return {
        success: true,
        contractId,
        stance,
        chancePct: preview.chancePct,
        costPaid: def.signFee,
        effectivePriceBonus: preview.effectivePriceBonus,
        effectiveTargetQty: preview.effectiveTargetQty,
        message: dealMsg,
      };
    }

    // GAGAL NEGO! Biaya proposal 20% hangus & masuk masa tunggu 2 hari!
    const cooldownDays = 2;
    const failReasons =
      (s.unrest?.level ?? 0) >= 35
        ? `Direktur ${def.companyName} menolak karena situasi kebun sedang resah!`
        : stance === 'aggressive'
          ? `Manajemen ${def.companyName} menilai permintaan harga Bos terlalu tinggi — negosiasi buntu!`
          : `Komite pengadaan ${def.companyName} belum sepakat dengan proposal kebun kali ini!`;

    set({
      coins: Math.max(0, s.coins - preview.proposalFee),
      finance: mergeFinance(s.finance, { buildExp: preview.proposalFee }),
      automation: {
        ...DEFAULT_AUTOMATION_CONFIG,
        ...cur,
        contractCooldownUntil: {
          ...(cur.contractCooldownUntil ?? {}),
          [contractId]: s.day + cooldownDays,
        },
      },
      dirty: true,
    });
    soundEngine.playSfx('error');
    const failToast = `❌ GAGAL NEGO ${def.companyName}! Biaya proposal -${formatRupiah(preview.proposalFee)} hangus (coba lagi ${cooldownDays}h).`;
    s.pushToast(failToast, 'warn');
    return {
      success: false,
      contractId,
      stance,
      chancePct: preview.chancePct,
      costPaid: preview.proposalFee,
      cooldownDays,
      message: failReasons,
    };
  },

  cancelCorporateContract: (contractId) => {
    const s = get();
    const def = CORPORATE_CONTRACTS[contractId];
    const cur = s.automation ?? DEFAULT_AUTOMATION_CONFIG;
    const nextContracts = cur.signedContracts.filter((c) => c !== contractId);
    set({
      automation: {
        ...DEFAULT_AUTOMATION_CONFIG,
        ...cur,
        signedContracts: nextContracts,
        autoSellEnabled: nextContracts.length > 0 ? cur.autoSellEnabled : false,
      },
      dirty: true,
    });
    soundEngine.playSfx('click');
    if (def) {
      s.pushToast(`Kontrak ${def.companyName} diputus.`, 'info');
    }
  },

  autoPlantOnePlot: (plotId) => {
    const s = get();
    const cur = s.automation ?? DEFAULT_AUTOMATION_CONFIG;
    if (s.level < AUTO_PLANT_MIN_LEVEL || !cur.autoPlantEnabled) return;
    const plot = s.plots.find((p) => p.id === plotId);
    if (!plot || !plot.unlocked || plot.cropId) return;

    const cropId = CROPS[cur.autoPlantCrop] ? cur.autoPlantCrop : 'corn';
    const crop = CROPS[cropId];
    let inv = { ...s.inventory };
    let coins = s.coins;
    let purchaseCost = 0;

    if ((inv[crop.seedId] ?? 0) >= 1) {
      inv = adjustInv(inv, crop.seedId, -1);
    } else {
      const seedCost = s.getEffectiveBuyPrice(crop.seedId);
      if (coins < seedCost) return; // Tunggu saldo cukup untuk gulung modal
      coins -= seedCost;
      purchaseCost = seedCost;
    }

    let appliedFert: FertilizerId | null = null;
    if (cur.autoPlantUseFert) {
      if ((inv.fert_npk ?? 0) >= 1) {
        inv = adjustInv(inv, 'fert_npk', -1);
        appliedFert = 'fert_npk';
      } else if ((inv.fert_compost ?? 0) >= 1) {
        inv = adjustInv(inv, 'fert_compost', -1);
        appliedFert = 'fert_compost';
      }
    }

    set({
      coins,
      inventory: inv,
      plots: s.plots.map((p) =>
        p.id === plotId
          ? {
              ...p,
              cropId,
              progress: 0,
              watered: s.hasIrrigationPump || s.weather === 'rainy' || s.weather === 'stormy',
              fertilizer: appliedFert,
            }
          : p
      ),
      finance: purchaseCost > 0 ? mergeFinance(s.finance, { purchaseExp: purchaseCost }) : s.finance,
      dirty: true,
    });
  },

  autoRestockOnePond: (pondId) => {
    const s = get();
    const cur = s.automation ?? DEFAULT_AUTOMATION_CONFIG;
    if (s.level < AUTO_PLANT_MIN_LEVEL || !cur.autoRestockFishEnabled) return;
    const pond = s.ponds.find((p) => p.id === pondId);
    if (!pond || !pond.unlocked || pond.fishSpecies) return;

    const sp: FishSpecies = FISH[cur.autoRestockFishSpecies] ? cur.autoRestockFishSpecies : 'catfish';
    const def = FISH[sp];
    let inv = { ...s.inventory };
    let coins = s.coins;
    let purchaseCost = 0;

    if ((inv[def.fryId] ?? 0) >= 1) {
      inv = adjustInv(inv, def.fryId, -1);
    } else {
      const fryCost = s.getEffectiveBuyPrice(def.fryId);
      if (coins < fryCost) return;
      coins -= fryCost;
      purchaseCost = fryCost;
    }

    set({
      coins,
      inventory: inv,
      ponds: s.ponds.map((p) =>
        p.id === pondId ? { ...p, fishSpecies: sp, progress: 0, fed: p.hasLongyam } : p
      ),
      finance: purchaseCost > 0 ? mergeFinance(s.finance, { purchaseExp: purchaseCost }) : s.finance,
      dirty: true,
    });
  },

  runAutoSellContracts: (silentIfEmpty = false) => {
    const s = get();
    const cur = s.automation ?? DEFAULT_AUTOMATION_CONFIG;
    const hasLogistik = (s.staff ?? []).some((st) => st.role === 'logistik');
    if (s.level < AUTO_SELL_MIN_LEVEL || !hasLogistik || cur.signedContracts.length === 0) {
      if (!silentIfEmpty) {
        s.pushToast('Pastikan Level 6+, Koordinator Pasar direkrut & minimal 1 kontrak aktif!', 'warn');
      }
      return;
    }

    const activeDefs = cur.signedContracts
      .map((cid) => CORPORATE_CONTRACTS[cid])
      .filter(Boolean);
    const keepBuffer = Math.max(0, cur.autoSellKeepBuffer ?? 5);

    let inv = { ...s.inventory };
    let totalEarn = 0;
    let totalQty = 0;
    const usedCompanies = new Set<string>();
    const qtyByContract: Partial<Record<CorporateContractId, number>> = {};

    (Object.keys(inv) as ItemId[]).forEach((itemId) => {
      if (NON_AUTOSELL_ITEMS.has(itemId)) return;
      const itemDef = ITEMS[itemId];
      if (!itemDef) return;
      if (itemDef.category === 'seed' || itemDef.category === 'supply' || itemDef.category === 'fry') {
        return;
      }
      const matched = activeDefs.find((c) => c.category === itemDef.category);
      if (!matched) return;

      const have = inv[itemId] ?? 0;
      const sellQty = have - keepBuffer;
      if (sellQty <= 0) return;

      const effPriceBonus =
        cur.contractProgress?.[matched.id]?.negotiatedPriceBonus ?? matched.priceBonus;
      const unitPrice = Math.round(s.getEffectiveSellPrice(itemId) * (1 + effPriceBonus));
      totalEarn += unitPrice * sellQty;
      totalQty += sellQty;
      qtyByContract[matched.id] = (qtyByContract[matched.id] ?? 0) + sellQty;
      usedCompanies.add(matched.companyName.split(' ').slice(0, 2).join(' '));
      inv = adjustInv(inv, itemId, -sellQty);
    });

    if (totalQty <= 0) {
      if (!silentIfEmpty) {
        s.pushToast(`Belum ada surplus barang di atas cadangan (${keepBuffer} item) untuk dikirim.`, 'info');
      }
      return;
    }

    const updatedProgress = { ...(cur.contractProgress ?? {}) };
    (Object.keys(qtyByContract) as CorporateContractId[]).forEach((cid) => {
      const def = CORPORATE_CONTRACTS[cid];
      const addQ = qtyByContract[cid] ?? 0;
      const prev = updatedProgress[cid] ?? {
        deliveredQty: 0,
        dueDay: s.day + def.cycleDays,
        missedStreak: 0,
        fulfilledCount: 0,
        penaltyPaidTotal: 0,
      };
      updatedProgress[cid] = {
        ...prev,
        deliveredQty: prev.deliveredQty + addQ,
      };
    });

    set({
      coins: s.coins + totalEarn,
      inventory: inv,
      stats: { ...s.stats, totalEarned: s.stats.totalEarned + totalEarn },
      finance: mergeFinance(s.finance, { salesRev: totalEarn, salesCount: 1 }),
      automation: {
        ...DEFAULT_AUTOMATION_CONFIG,
        ...cur,
        contractProgress: updatedProgress,
        contractRevenueTotal: (cur.contractRevenueTotal ?? 0) + totalEarn,
        contractShipmentsCount: (cur.contractShipmentsCount ?? 0) + 1,
      },
      dirty: true,
    });
    soundEngine.playSfx('coin');
    const compLabel = Array.from(usedCompanies).slice(0, 2).join(' & ');
    s.pushToast(
      `📑 Kontrak ${compLabel}: kirim ${totalQty} barang gudang (+${formatRupiah(totalEarn)})!`,
      'success'
    );
  },

  exportSnapshot: () => {
    const s = get();
    return {
      version: s.version,
      farmName: s.farmName,
      coins: s.coins,
      xp: s.xp,
      level: s.level,
      day: s.day,
      timeOfDay: s.timeOfDay,
      weather: s.weather,
      weatherTimer: s.weatherTimer,
      climateAnomaly: s.climateAnomaly,
      marketEvent: s.marketEvent,
      newsFeed: s.newsFeed,
      priceNoise: s.priceNoise,
      hasIrrigationPump: s.hasIrrigationPump,
      biogasBoostSeconds: s.biogasBoostSeconds,
      zoneLayout: s.zoneLayout,
      houseSlot: s.houseSlot,
      gridLayout: s.gridLayout ?? buildGridLayoutFromLegacy(s.zoneLayout, s.houseSlot),
      placedBuildings: s.placedBuildings ?? [],
      facilityLevels: s.facilityLevels ?? {},
      activeUpgrades: s.activeUpgrades ?? [],
      roadTiles: s.roadTiles ?? createDefaultRoadTiles(s.gridLayout ?? DEFAULT_GRID_LAYOUT),
      roadStyle: s.roadStyle ?? 'stone',
      storageLevel: s.storageLevel,
      outerParcels: s.outerParcels,
      farmhouse: s.farmhouse,
      farmerAutoAssist: s.farmerAutoAssist,
      palmEstate: s.palmEstate,
      inventory: s.inventory,
      plots: s.plots,
      pens: s.pens,
      animals: s.animals,
      ponds: s.ponds,
      unlockedFacilities: s.unlockedFacilities,
      processingJobs: s.processingJobs,
      hotItems: s.hotItems,
      orders: s.orders,
      stats: s.stats,
      dailyStats: s.dailyStats,
      claimedQuests: s.claimedQuests,
      claimedDailyQuests: s.claimedDailyQuests,
      staff: s.staff ?? [],
      iotUnlocked: s.iotUnlocked ?? { ...DEFAULT_IOT_UNLOCKED },
      finance: s.finance ?? { ...DEFAULT_FINANCE_STATS, history: [] },
      lastPayrollMonthKey: s.lastPayrollMonthKey ?? '2026-0',
      unrest: s.unrest ?? { ...DEFAULT_UNREST },
      automation: s.automation ?? { ...DEFAULT_AUTOMATION_CONFIG, signedContracts: [] },
      lastSavedAt: Date.now(),
    };
  },

  loadSnapshot: (snap, applyOffline = true) => {
    const base = createInitialSnapshot(snap.farmName);
    const defaultHouse = createDefaultFarmhouse();
    // Migrate older v1 pen saves safely
    const mergedPens = { ...base.pens };
    (['chicken', 'goat', 'cow'] as AnimalSpecies[]).forEach((sp) => {
      const oldPen = snap.pens?.[sp];
      if (oldPen) {
        const tier = (oldPen.tier ?? (oldPen.capacity >= 6 ? 3 : oldPen.capacity >= 4 ? 2 : 1)) as PenTier;
        mergedPens[sp] = {
          ...base.pens[sp],
          ...oldPen,
          tier,
          maxCapacity: PEN_TIERS[sp][3].capacity,
        };
      }
    });
    const mergedPonds = (snap.ponds ?? base.ponds).map((p, idx) => ({
      ...base.ponds[idx],
      ...p,
      hasLongyam: Boolean(p.hasLongyam),
      longyamChickenProgress:
        typeof p.longyamChickenProgress === 'number'
          ? p.longyamChickenProgress
          : p.hasLongyam
            ? 50
            : 0,
    }));
    const defaultParcels = createDefaultOuterParcels();
    const mergedParcels = { ...defaultParcels };
    (Object.keys(defaultParcels) as OuterParcelId[]).forEach((pid) => {
      if (snap.outerParcels?.[pid]) {
        mergedParcels[pid] = { ...defaultParcels[pid], ...snap.outerParcels[pid] };
      }
    });
    const resolvedGrid = snap.gridLayout
      ? {
          ...DEFAULT_GRID_LAYOUT,
          ...snap.gridLayout,
        }
      : buildGridLayoutFromLegacy(
          { ...base.zoneLayout, ...(snap.zoneLayout ?? {}) },
          snap.houseSlot ?? 'north_east'
        );
    const merged: GameSnapshot = {
      ...base,
      ...snap,
      zoneLayout: { ...base.zoneLayout, ...(snap.zoneLayout ?? {}) },
      houseSlot: snap.houseSlot ?? 'north_east',
      gridLayout: resolvedGrid,
      placedBuildings: Array.isArray(snap.placedBuildings) ? snap.placedBuildings : [],
      facilityLevels: {
        mill: 1,
        composter: 1,
        kitchen: 1,
        dairy: 1,
        smokehouse: 1,
        biogas: 1,
        pks: 1,
        ...(snap.facilityLevels ?? {}),
      },
      activeUpgrades: Array.isArray(snap.activeUpgrades) ? snap.activeUpgrades : [],
      roadTiles: Array.isArray(snap.roadTiles)
        ? snap.roadTiles
        : createDefaultRoadTiles(resolvedGrid),
      roadStyle: snap.roadStyle ?? 'stone',
      storageLevel: snap.storageLevel ?? 1,
      newsFeed:
        Array.isArray(snap.newsFeed) && snap.newsFeed.length > 0
          ? snap.newsFeed
          : base.newsFeed,
      outerParcels: mergedParcels,
      palmEstate: { ...base.palmEstate, ...(snap.palmEstate ?? {}) },
      staff: Array.isArray(snap.staff) ? snap.staff : [],
      iotUnlocked: { ...DEFAULT_IOT_UNLOCKED, ...(snap.iotUnlocked ?? {}) },
      finance: {
        ...DEFAULT_FINANCE_STATS,
        ...(snap.finance ?? {}),
        history: Array.isArray(snap.finance?.history) ? snap.finance.history : [],
        monthlyHistory: Array.isArray(snap.finance?.monthlyHistory) ? snap.finance.monthlyHistory : [],
        annualReports: Array.isArray(snap.finance?.annualReports) ? snap.finance.annualReports : [],
      },
      lastPayrollMonthKey: snap.lastPayrollMonthKey ?? '2026-0',
      unrest: {
        ...DEFAULT_UNREST,
        ...(snap.unrest ?? {}),
      },
      automation: {
        ...DEFAULT_AUTOMATION_CONFIG,
        ...(snap.automation ?? {}),
        signedContracts: Array.isArray(snap.automation?.signedContracts)
          ? snap.automation!.signedContracts
          : [],
      },
      farmhouse: {
        ...defaultHouse,
        ...(snap.farmhouse ?? {}),
        unlockedDecor: {
          ...defaultHouse.unlockedDecor,
          ...(snap.farmhouse?.unlockedDecor ?? {}),
        },
        enabledDecor: {
          ...defaultHouse.enabledDecor,
          ...(snap.farmhouse?.enabledDecor ?? {}),
        },
      },
      pens: mergedPens,
      ponds: mergedPonds,
      unlockedFacilities: {
        ...base.unlockedFacilities,
        ...(snap.unlockedFacilities ?? {}),
      },
      stats: { ...base.stats, ...(snap.stats ?? {}) },
      dailyStats: { ...base.dailyStats, ...(snap.dailyStats ?? {}) },
      claimedQuests: snap.claimedQuests ?? [],
      claimedDailyQuests: snap.claimedDailyQuests ?? [],
    };
    isHydratingSnapshot = true;
    try {
      set({ ...merged, farmer: createInitialFarmer(), pendingLevelUp: null, dirty: false });
    } finally {
      isHydratingSnapshot = false;
    }
    if (applyOffline && snap.lastSavedAt) {
      const elapsedSec = (Date.now() - snap.lastSavedAt) / 1000;
      if (elapsedSec > 5) {
        get().applyOfflineProgress(elapsedSec);
      }
    }
  },

  setHiddenPromptOpen: (hiddenPromptOpen) => set({ hiddenPromptOpen }),

  provokeCitizens: (kind, customText) => {
    const s = get();
    if (s.visiting) {
      s.pushToast('Tidak bisa menghasut di kebun teman!', 'warn');
      return;
    }
    const cur: UnrestState = { ...DEFAULT_UNREST, ...(s.unrest ?? {}) };
    if (cur.phase === 'riot' || cur.phase === 'bankrupt') {
      s.pushToast('🔥 Kerusuhan sudah pecah! Tidak bisa dihentikan lagi!', 'warn');
      return;
    }
    const cal = getIndonesianCalendar(s.day);
    let delta = 25;
    let headline = 'Bisikan provokator menyebar di desa!';
    let detail = 'Warga mulai saling curiga dan mengeluh soal kebun.';
    let forceTotal = false;

    if (kind === 'gossip_salary') {
      delta = 28;
      headline = 'GOSIP LIAR: Isu gaji pegawai nunggak & bos pelit menyebar!';
      detail = 'Warga komplek mulai kasak-kusuk di warung dan Pos Ronda.';
    } else if (kind === 'pit_mandor') {
      delta = 48;
      headline = 'ADU DOMBA: Warga komplek bentrok argumen dengan mandor kebun!';
      detail = 'Suasana memanas! Kerumunan mulai terbentuk di dekat Gapura.';
    } else if (kind === 'total_riot') {
      delta = 100;
      forceTotal = true;
      headline = 'HASUTAN TOTAL! Provokator membakar emosi seluruh warga desa!';
      detail = 'Massa tidak terkendali dan bersiap menjarah & membakar kebun!';
    } else {
      const clean = (customText ?? '').trim();
      const lower = clean.toLowerCase();
      const extreme =
        lower.includes('bakar') ||
        lower.includes('jarah') ||
        lower.includes('rusuh') ||
        lower.includes('bangkrut') ||
        lower.includes('hasut total') ||
        lower.includes('hancur');
      delta = extreme ? 100 : 38;
      forceTotal = extreme;
      headline = clean
        ? `BISIKAN RAHASIA: "${clean.slice(0, 72)}"`
        : 'BISIKAN RAHASIA menyulut emosi warga desa!';
      detail = extreme
        ? 'Provokasi ekstrem langsung meledakkan amarah massa!'
        : 'Warga termakan hasutan dan keresahan melonjak tajam!';
    }

    const nextLvl = Math.min(100, cur.level + delta);
    const shouldExplode = forceTotal || nextLvl >= 100;
    const nextUnrest: UnrestState = shouldExplode
      ? {
          ...cur,
          level: 100,
          phase: 'protest',
          phaseElapsed: forceTotal ? 5.5 : 0,
          canCalmDuringProtest: !forceTotal,
          lastProvocation: headline,
        }
      : {
          ...cur,
          level: nextLvl,
          lastProvocation: headline,
        };

    const freshNews = {
      id: makeUid('news'),
      dateLabel: cal.formattedDate,
      emoji: shouldExplode ? '🔥' : '🗣️',
      headline,
      detail,
      tone: 'warn' as const,
    };

    soundEngine.playSfx('error');
    set({
      unrest: nextUnrest,
      hiddenPromptOpen: false,
      speed: s.speed === 0 ? 1 : s.speed,
      newsFeed: [freshNews, ...s.newsFeed].slice(0, 8),
      dirty: true,
    });
    s.pushToast(
      shouldExplode
        ? '🔥 HASUTAN BERHASIL! Warga murka — kerusuhan & pembakaran segera pecah!'
        : `🗣️ Bisikan tersebar! Keresahan warga naik menjadi ${Math.round(nextLvl)}%.`,
      'warn'
    );
  },

  calmCitizens: () => {
    const s = get();
    if (s.visiting) return;
    const cur: UnrestState = { ...DEFAULT_UNREST, ...(s.unrest ?? {}) };
    if (cur.phase === 'riot' || cur.phase === 'bankrupt') {
      s.pushToast('🔥 Sudah terlambat! Api & penjarahan tidak bisa diredam lagi!', 'warn');
      return;
    }
    if (cur.phase === 'protest' && cur.canCalmDuringProtest === false) {
      s.pushToast('🔥 Massa sudah terhasut total — tidak mau berdamai!', 'warn');
      return;
    }
    const cost = Math.max(25000, Math.round(s.coins * 0.08));
    if (s.coins < cost) {
      soundEngine.playSfx('error');
      s.pushToast(
        `Kas kurang! Butuh ${formatRupiah(cost)} untuk bagi sembako & tenangkan warga.`,
        'warn'
      );
      return;
    }
    const nextLvl = Math.max(0, cur.level - 35);
    soundEngine.playSfx('coin');
    set({
      coins: s.coins - cost,
      unrest: {
        ...cur,
        level: nextLvl,
        phase: 'calm',
        phaseElapsed: 0,
        canCalmDuringProtest: true,
      },
      dirty: true,
    });
    s.pushToast(
      `🕊️ Bagi sembako & santunan (${formatRupiah(cost)})! Keresahan warga turun ke ${Math.round(nextLvl)}%.`,
      'success'
    );
  },

  confirmBankruptcyReset: () => {
    const s = get();
    const prevBankruptcies = s.unrest?.bankruptcyCount ?? 0;
    const currentFarmName = s.farmName;
    isHydratingSnapshot = true;
    try {
      const fresh = createInitialSnapshot(currentFarmName);
      set({
        ...fresh,
        unrest: {
          ...DEFAULT_UNREST,
          level: 0,
          phase: 'calm',
          phaseElapsed: 0,
          lastProvocation: '',
          canCalmDuringProtest: true,
          riotReport: null,
          bankruptcyCount: prevBankruptcies + 1,
        },
        farmer: createInitialFarmer(),
        selected: null,
        activePanel: null,
        layoutEditMode: false,
        hiddenPromptOpen: false,
        pendingLevelUp: null,
        pendingAnnualReport: null,
        speed: 1,
        dirty: true,
      });
    } finally {
      isHydratingSnapshot = false;
    }
    soundEngine.playSfx('click');
    get().pushToast(
      '🌱 Bangkrut total! Kamu resmi memulai lagi dari 0 di Saung Bambu.',
      'warn'
    );
  },

  resetFarm: (farmName) => {
    isHydratingSnapshot = true;
    try {
      const fresh = createInitialSnapshot(farmName ?? get().farmName);
      set({ ...fresh, farmer: createInitialFarmer(), selected: null, pendingLevelUp: null, pendingAnnualReport: null, dirty: true });
    } finally {
      isHydratingSnapshot = false;
    }
    get().pushToast('Kebun baru dimulai!', 'info');
  },

  markClean: () => set({ dirty: false }),
}));

// Global reactive Level-Up Celebration Trigger (catches EVERY XP source in the game, ignores login/hydration!)
useGameStore.subscribe((state, prevState) => {
  if (isHydratingSnapshot || state.visiting || prevState.visiting) return;
  if (state.level > prevState.level) {
    let bonusCoins = 0;
    const bonusItems: { itemId: ItemId; qty: number }[] = [];
    const unlocks: LevelUpUnlockItem[] = [];
    for (let lvl = prevState.level + 1; lvl <= state.level; lvl++) {
      const r = getLevelRank(lvl);
      bonusCoins += r.bonusCoins;
      if (r.bonusItem) bonusItems.push(r.bonusItem);
      unlocks.push(...getLevelUnlocks(lvl));
    }
    const finalRank = getLevelRank(state.level);
    soundEngine.playSfx('upgrade');
    useGameStore.setState({
      pendingLevelUp: {
        newLevel: state.level,
        rankBadge: finalRank.badge,
        rankTitle: finalRank.title,
        bonusCoins,
        bonusItems,
        unlocks,
      },
    });
  }
});
