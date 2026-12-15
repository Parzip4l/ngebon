export type ItemCategory =
  | 'seed'
  | 'supply'
  | 'fry'
  | 'crop'
  | 'livestock_product'
  | 'fish'
  | 'processed'
  | 'palm';

export type ItemId =
  // Seeds
  | 'seed_grass'
  | 'seed_corn'
  | 'seed_rice'
  | 'seed_tomato'
  | 'seed_strawberry'
  // Supplies (fertilizer, feed, energy)
  | 'fert_compost'
  | 'fert_npk'
  | 'feed_poultry'
  | 'feed_livestock'
  | 'feed_fish'
  // Fish fry (8 Nusantara species!)
  | 'fry_catfish'
  | 'fry_tilapia'
  | 'fry_gourami'
  | 'fry_patin'
  | 'fry_carp'
  | 'fry_milkfish'
  | 'fry_shrimp'
  | 'fry_arowana'
  // Raw crops
  | 'crop_grass'
  | 'crop_corn'
  | 'crop_rice'
  | 'crop_tomato'
  | 'crop_strawberry'
  // Raw livestock
  | 'egg'
  | 'meat_chicken'
  | 'milk_goat'
  | 'meat_goat'
  | 'wool'
  | 'milk_cow'
  | 'meat_cow'
  | 'manure' // Kotoran Ayam / umum
  | 'goat_manure' // Kotoran Kambing (Srintil -> Pupuk Kompos Alami!)
  | 'cow_manure' // Kotoran Sapi (-> Digester Bio-Gas!)
  // Raw fish (8 Nusantara species!)
  | 'fish_catfish'
  | 'fish_tilapia'
  | 'fish_gourami'
  | 'fish_patin'
  | 'fish_carp'
  | 'fish_milkfish'
  | 'fish_shrimp'
  | 'fish_arowana'
  // Processed goods
  | 'flour'
  | 'cheese'
  | 'yogurt'
  | 'uht_milk'
  | 'strawberry_milk'
  | 'salted_egg'
  | 'sausage'
  | 'packaged_meat'
  | 'wool_fabric'
  | 'satay_goat'
  | 'rendang'
  | 'smoked_catfish'
  | 'smoked_patin'
  | 'presto_milkfish'
  | 'shrimp_tempura'
  | 'fish_nugget'
  | 'abon_gourami'
  | 'biogas_cylinder'
  // Endgame Bos Sawit
  | 'palm_tbs'
  | 'palm_cpo'
  | 'palm_biodiesel';

export type CropId = 'grass' | 'corn' | 'rice' | 'tomato' | 'strawberry';
export type FertilizerId = 'fert_compost' | 'fert_npk';
export type AnimalSpecies = 'chicken' | 'goat' | 'cow';
export type FishSpecies =
  | 'catfish'
  | 'tilapia'
  | 'gourami'
  | 'patin'
  | 'carp'
  | 'milkfish'
  | 'shrimp'
  | 'arowana';
export type FacilityId =
  | 'mill'
  | 'composter'
  | 'kitchen'
  | 'dairy'
  | 'smokehouse'
  | 'biogas'
  | 'pks';

export type SimSpeed = 0 | 1 | 2 | 3;
export type ViewMode = '3d' | '2d';
export type WeatherType = 'sunny' | 'cloudy' | 'rainy' | 'stormy';
export type SeasonType = 'kemarau' | 'penghujan';
export type ClimateAnomaly = 'normal' | 'el_nino' | 'la_nina';
export type OuterParcelId =
  | 'west'
  | 'east'
  | 'south'
  | 'north'
  | 'west_2'
  | 'east_2'
  | 'south_2'
  | 'north_2';
export type OuterParcelUsage = 'empty' | 'palm' | 'paddy' | 'aquaculture';
export type HouseTier = 1 | 2 | 3;
export type PenTier = 1 | 2 | 3;
export type HouseDecorId = 'flowers' | 'lanterns' | 'fence' | 'sakura_bench' | 'solar';

export type MarketEventId =
  | 'normal'
  | 'mafia_pupuk'
  | 'tengkulak_mentah'
  | 'panen_raya_anjlok'
  | 'ekspor_olahan'
  | 'panen_lebaran'
  | 'boom_sawit';

export type FarmerOutfitTier = 'petani' | 'juragan' | 'bos_sawit';

export interface FriendSummary {
  userId: number;
  username: string;
  farmName: string;
  level: number;
  coins: number;
  day: number;
  houseTier: HouseTier;
  palmHectares: number;
  unlockedPlots: number;
  animalCount: number;
  isFriend: boolean;
}

export interface VisitingSession {
  friendUserId: number;
  friendUsername: string;
  friendFarmName: string;
  friendLevel: number;
  ownSnapshotBackup: GameSnapshot;
  helpedActions: string[];
}

export type ZoneKey = 'farm' | 'livestock' | 'fishery' | 'processing';
export type ZoneSlotId = 'nw' | 'ne' | 'sw' | 'se';
export type HouseSlotId = 'north_east' | 'north_west' | 'south_east' | 'south_west';

export type GridBuildingId =
  | 'house'
  | 'storage'
  | 'palm'
  | 'farm'
  | 'livestock'
  | 'fishery'
  | 'processing';

export interface GridPlacement {
  gx: number; // Top-left grid column (0 .. GRID_SIZE - w)
  gz: number; // Top-left grid row (0 .. GRID_SIZE - h)
  rot?: 0 | 1 | 2 | 3; // 0°, 90°, 180°, 270°
}

export type RoadStyle = 'stone' | 'paving' | 'asphalt';
export type LayoutTool = 'move' | 'build' | 'road_paint' | 'road_erase';

export type CustomBuildingKind =
  | 'warung'
  | 'water_tower'
  | 'gazebo'
  | 'mushola'
  | 'greenhouse'
  | 'solar_park'
  | 'kopdes_office'
  | 'mbg_kitchen'
  | 'truck_garage'
  | 'extra_chicken_coop'
  | 'extra_goat_pen'
  | 'extra_cow_barn'
  | 'milk_factory'
  | 'meat_factory'
  | 'wool_factory'
  | 'palm_block'
  | 'boss_hq';

export interface CustomBuildingDef {
  id: CustomBuildingKind;
  name: string;
  emoji: string;
  w: number;
  h: number;
  cost: number;
  minLevel: number;
  maxCount: number;
  color: string;
  desc: string;
  effectText: string;
  dailyCoins?: number;
  cropSpeedBonus?: number;
  processSpeedBonus?: number;
  storageBonus?: number;
  xpBonus?: number;
  farmerSpeedBonus?: number;
  sellBonus?: number;
  palmHectaresBonus?: number;
  greenhouseYield?: boolean;
  extraPenSpecies?: AnimalSpecies;
  extraPenCap?: number;
  dailyItems?: { itemId: ItemId; qty: number }[];
}

export type BuildingLevel = 1 | 2 | 3;

export interface PlacedBuilding {
  uid: string;
  kind: CustomBuildingKind;
  gx: number;
  gz: number;
  rot: 0 | 1 | 2 | 3;
  level?: BuildingLevel; // 1 = Desa, 2 = Modern, 3 = Mewah/Canggih
}

export type UpgradeTarget =
  | { kind: 'house' }
  | { kind: 'storage' }
  | { kind: 'pen'; species: AnimalSpecies }
  | { kind: 'facility'; id: FacilityId }
  | { kind: 'pks' }
  | { kind: 'custom_building'; uid: string };

export interface BuildingUpgradeTask {
  id: string;
  target: UpgradeTarget;
  label: string;
  emoji: string;
  fromLevel: number;
  toLevel: number;
  durationSeconds: number;
  remainingSeconds: number;
  baseCost: number;
}

export interface GridBuildingDef {
  id: GridBuildingId;
  name: string;
  emoji: string;
  w: number; // Width in grid cells
  h: number; // Depth in grid cells
  color: string;
  canRotate: boolean;
}

export interface NewsArticle {
  id: string;
  dateLabel: string;
  emoji: string;
  headline: string;
  detail: string;
  tone: 'warn' | 'good' | 'neutral';
}

export interface ItemDef {
  id: ItemId;
  name: string;
  category: ItemCategory;
  emoji: string;
  buyPrice?: number;
  sellPrice: number;
  description: string;
  color: string;
}

export interface CropDef {
  id: CropId;
  name: string;
  seedId: ItemId;
  harvestItemId: ItemId;
  growSeconds: number;
  baseYield: number;
  xp: number;
  color: string;
  emoji: string;
}

export interface AnimalDef {
  species: AnimalSpecies;
  name: string;
  buyPrice: number;
  feedItemId: ItemId;
  routineProductId: ItemId;
  meatProductId: ItemId;
  manureItemId: ItemId;
  produceSeconds: number;
  growSeconds: number;
  routineXp: number;
  meatXp: number;
  emoji: string;
  color: string;
}

export interface FishDef {
  species: FishSpecies;
  name: string;
  fryId: ItemId;
  harvestItemId: ItemId;
  growSeconds: number;
  baseYield: number;
  xp: number;
  emoji: string;
  color: string;
}

export interface FacilityDef {
  id: FacilityId;
  name: string;
  description: string;
  unlockCost: number;
  minLevel: number;
  emoji: string;
  color: string;
}

export interface RecipeDef {
  id: string;
  facilityId: FacilityId;
  name: string;
  inputs: Partial<Record<ItemId, number>>;
  outputItemId: ItemId;
  outputQty: number;
  durationSeconds: number;
  xp: number;
}

export interface FarmPlot {
  id: number;
  unlocked: boolean;
  unlockCost: number;
  cropId: CropId | null;
  progress: number;
  watered: boolean;
  fertilizer: FertilizerId | null;
}

export interface AnimalUnit {
  id: string;
  species: AnimalSpecies;
  name: string;
  hunger: number;
  produceProgress: number;
  growth: number;
}

export interface LivestockPen {
  species: AnimalSpecies;
  unlocked: boolean;
  unlockCost: number;
  tier: PenTier;
  capacity: number;
  maxCapacity: number;
  upgradeCost: number;
}

export interface FishPond {
  id: number;
  unlocked: boolean;
  unlockCost: number;
  fishSpecies: FishSpecies | null;
  progress: number;
  fed: boolean;
  hasLongyam: boolean; // Kandang ayam terpadu di atas empang!
  longyamChickenProgress?: number; // 0..100 progress panen ayam & telur Longyam!
}

export interface ProcessingJob {
  id: string;
  facilityId: FacilityId;
  recipeId: string;
  progress: number;
}

export interface MarketOrder {
  id: string;
  customerName: string;
  badge?: 'MBG' | 'KOPDES' | 'LOKAL';
  items: { itemId: ItemId; qty: number }[];
  rewardCoins: number;
  rewardXp: number;
}

export interface QuestDef {
  id: string;
  chapter?: number;
  title: string;
  subtitle: string;
  emoji: string;
  isDaily?: boolean;
  rewardCoins: number;
  rewardXp: number;
  rewardItems?: Partial<Record<ItemId, number>>;
}

export interface DailyStats {
  day: number;
  cropsHarvested: number;
  itemsProcessed: number;
  ordersFulfilled: number;
}

export interface FarmhouseConfig {
  tier: HouseTier;
  roofColor: string;
  wallColor: string;
  shirtColor: string;
  unlockedDecor: Record<HouseDecorId, boolean>;
  enabledDecor: Record<HouseDecorId, boolean>;
}

export interface PalmEstateState {
  unlocked: boolean;
  hectares: number; // 1 -> 10 -> 100 -> 10.000 -> 1.000.000 Ha!
  treeAgeMonths: number; // 0..360 bulan (mulai panen >= 30 bulan / 2,5 thn; produktif 3–25 thn)
  maintenance: number; // 0..100 (perawatan & pemupukan; < 35 = musim trek!)
  fertilized: boolean;
  harvestProgress: number; // 0..100 (rotasi realistis 10–15x per tahun = tiap 8–12 hari in-game!)
  harvestsThisYear: number;
  pksLevel: number; // 0 = belum punya PKS, 1..6 = skala pabrik CPO ekspor!
  autoExport: boolean;
}

export type FarmerActivity = 'idle' | 'walking' | 'working' | 'sheltering' | 'resting';

export interface FarmerAgentState {
  x: number;
  z: number;
  waypoints: [number, number][];
  targetX: number;
  targetZ: number;
  facing: number;
  activity: FarmerActivity;
  statusLabel: string;
  task:
    | null
    | { kind: 'water_plot'; plotId: number }
    | { kind: 'harvest_plot'; plotId: number }
    | { kind: 'collect_pen'; species: AnimalSpecies }
    | { kind: 'feed_pen'; species: AnimalSpecies }
    | { kind: 'harvest_pond'; pondId: number }
    | { kind: 'collect_job'; jobId: string; facilityId: FacilityId }
    | { kind: 'patrol' };
  workTimer: number;
  cooldown: number;
}

export interface OuterParcel {
  id: OuterParcelId;
  name: string;
  unlocked: boolean;
  unlockCost: number;
  usage: OuterParcelUsage;
  progress: number; // 0..100 passive/harvestable yield timer
  palmBonusHa: number;
}

export interface CoopMemberView {
  userId: number;
  username: string;
  role: 'host' | 'helper';
  lastActiveAt: number;
  shirtColor: string;
}

export interface CoopActionLog {
  id: number;
  actorName: string;
  actionType: 'water_all' | 'feed_all' | 'harvest_boost' | 'chat';
  message: string;
  createdAt: string;
}

export interface CoopRoomInfo {
  inviteCode: string;
  hostUserId: number;
  hostUsername: string;
  farmName: string;
  role: 'host' | 'helper';
  members: CoopMemberView[];
  recentActions: CoopActionLog[];
}

export type StaffRoleId =
  | 'kebun'
  | 'ternak'
  | 'empang'
  | 'olahan'
  | 'sawit'
  | 'logistik'
  | 'mbg_chef'
  | 'mbg_driver'
  | 'mbg_washer'
  | 'mbg_nutritionist';

export interface HiredStaff {
  id: string;
  role: StaffRoleId;
  name: string;
  emoji: string;
  hiredDay: number;
  monthlySalary: number;
  monthsPaid: number;
  totalWorkDone: number;
  morale: number; // 0..100
  houseLevel: 0 | 1 | 2 | 3; // 0 = belum punya rumah, 1..3 = rumah sendiri di Kampung Pegawai!
  houseSavings: number; // 0..100 progress menuju bangun/upgrade rumah sendiri!
  houseSlotIdx: number; // 0..5 lokasi kavling rumah di Kampung Pegawai
}

export type IotTechId =
  | 'smart_irrigation'
  | 'agri_drone'
  | 'auto_feeder_iot'
  | 'smart_grid_iot'
  | 'ai_market_bot';

export interface FinanceDayRecord {
  day: number;
  label: string;
  income: number;
  expense: number;
  net: number;
}

export interface FinancePeriodRecord {
  key: string;
  label: string;
  income: number;
  expense: number;
  salaryExpense: number;
  net: number;
}

export interface AnnualFinanceReport {
  year: number;
  income: number;
  expense: number;
  salaryExpense: number;
  net: number;
  profitMargin: number;
  cropsHarvested: number;
  palmHectares: number;
  staffCount: number;
  grade: 'S' | 'A' | 'B' | 'C';
}

export interface LevelUpUnlockItem {
  emoji: string;
  name: string;
  category: string;
}

export interface LevelUpModalData {
  newLevel: number;
  rankBadge: string;
  rankTitle: string;
  bonusCoins: number;
  bonusItems: { itemId: ItemId; qty: number }[];
  unlocks: LevelUpUnlockItem[];
}

export interface FinanceStats {
  totalSalesRevenue: number;
  totalOrderRevenue: number;
  totalPassiveRevenue: number;
  totalPurchaseExpense: number;
  totalBuildExpense: number;
  totalSalaryExpense: number;
  salesCount: number;
  salaryPaymentsCount: number;
  todayIncome: number;
  todayExpense: number;
  curMonthIncome?: number;
  curMonthExpense?: number;
  curMonthSalary?: number;
  curYearIncome?: number;
  curYearExpense?: number;
  curYearSalary?: number;
  history: FinanceDayRecord[];
  monthlyHistory?: FinancePeriodRecord[];
  annualReports?: AnnualFinanceReport[];
}

export interface NpcProfile {
  id: string;
  role: string;
  name: string;
  title: string;
  emoji: string;
  workplace: string;
  status: string;
  specialty: string;
  quote: string;
  accentHex: string;
}

export type WorldInfoId =
  | 'farmer'
  | 'irrigation'
  | 'agri_drone'
  | 'iot_sensor'
  | 'scarecrow'
  | 'village_avenue'
  | 'delivery_truck';

export type SelectedEntity =
  | { kind: 'plot'; id: number }
  | { kind: 'pen'; species: AnimalSpecies }
  | { kind: 'pond'; id: number }
  | { kind: 'facility'; id: FacilityId }
  | { kind: 'house' }
  | { kind: 'palm' }
  | { kind: 'storage' }
  | { kind: 'outer_parcel'; id: OuterParcelId }
  | { kind: 'custom_building'; uid: string }
  | { kind: 'npc'; npc: NpcProfile }
  | { kind: 'npc_house'; staffId: string }
  | { kind: 'world_info'; infoId: WorldInfoId }
  | null;

export type RiotPhase = 'calm' | 'protest' | 'riot' | 'bankrupt';

export interface RiotReport {
  triggerReason: string;
  startedAtCoins: number;
  coinsLost: number;
  itemsLooted: number;
  buildingsBurned: number;
  palmHectaresBurned: number;
  staffFled: number;
}

export interface UnrestState {
  level: number; // 0..100
  phase: RiotPhase;
  phaseElapsed: number; // seconds elapsed in protest/riot phase
  lastProvocation?: string;
  canCalmDuringProtest?: boolean; // false when Hasut Total is triggered
  riotReport?: RiotReport | null;
  bankruptcyCount?: number;
}

export type CorporateContractId =
  | 'pt_bulog_pangan'
  | 'pt_indolakto_ternak'
  | 'pt_bahari_ikan'
  | 'pt_indofood_olahan'
  | 'pt_wilmar_sawit';

export interface CorporateContractDef {
  id: CorporateContractId;
  companyName: string;
  sectorLabel: string;
  emoji: string;
  category: 'crop' | 'livestock_product' | 'fish' | 'processed' | 'palm';
  minLevel: number;
  signFee: number;
  priceBonus: number; // e.g. 0.12 = +12% harga jual kontrak!
  cycleDays: number; // Evaluasi target setiap N hari (7 hari)
  cycleTargetQty: number; // Minimum jumlah barang terkirim per siklus
  slaBonus: number; // Bonus prestasi jika target tercapai!
  penaltyFee: number; // Denda wanprestasi jika gagal memenuhi target!
  accentHex: string;
  desc: string;
}

export type NegotiationStance = 'safe' | 'standard' | 'aggressive';

export interface ContractNegotiationResult {
  success: boolean;
  contractId: CorporateContractId;
  stance: NegotiationStance;
  chancePct: number;
  costPaid: number;
  message: string;
  cooldownDays?: number;
  effectivePriceBonus?: number;
  effectiveTargetQty?: number;
}

export interface ContractCycleProgress {
  deliveredQty: number;
  dueDay: number;
  missedStreak: number; // 1 = SP1, 2 = Putus kontrak sepihak!
  fulfilledCount: number;
  penaltyPaidTotal: number;
  negotiatedPriceBonus?: number;
  negotiatedTargetQty?: number;
}

export interface AutomationConfig {
  autoPlantEnabled: boolean;
  autoPlantCrop: CropId;
  autoPlantUseFert: boolean;
  autoRestockFishEnabled: boolean;
  autoRestockFishSpecies: FishSpecies;
  autoSellEnabled: boolean;
  autoSellKeepBuffer: number; // Sisakan cadangan stok di gudang (0, 5, 10, 20)
  signedContracts: CorporateContractId[];
  contractProgress?: Partial<Record<CorporateContractId, ContractCycleProgress>>;
  contractCooldownUntil?: Partial<Record<CorporateContractId, number>>;
  contractRevenueTotal: number;
  contractPenaltyTotal?: number;
  contractShipmentsCount: number;
}

export interface GameSnapshot {
  version: number;
  farmName: string;
  coins: number;
  xp: number;
  level: number;
  day: number;
  timeOfDay: number; // 0..24
  weather: WeatherType;
  weatherTimer: number;
  climateAnomaly: ClimateAnomaly;
  marketEvent: MarketEventId;
  newsFeed: NewsArticle[];
  priceNoise: Partial<Record<ItemId, number>>;
  hasIrrigationPump: boolean; // Mitigasi tantangan Musim Kemarau!
  biogasBoostSeconds: number; // Energi Bio-Gas aktif (2x kecepatan olah & kebal mafia!)
  zoneLayout: Record<ZoneKey, ZoneSlotId>; // Legacy slot compatibility
  houseSlot: HouseSlotId; // Legacy house slot compatibility
  gridLayout?: Record<GridBuildingId, GridPlacement>; // Cities: Skylines expandable grid placement!
  placedBuildings?: PlacedBuilding[]; // Purchasable custom buildings placed freely on grid!
  facilityLevels?: Partial<Record<FacilityId, BuildingLevel>>; // Upgrade levels 1..3 for processing facilities!
  activeUpgrades?: BuildingUpgradeTask[]; // Timed construction queue with visual builder & boost!
  roadTiles?: string[]; // Custom player-drawn road cells ("gx,gz") on expandable grid!
  roadStyle?: RoadStyle; // Surface style for custom roads
  storageLevel: number; // Level Gudang Penyimpanan (1..5)
  outerParcels: Record<OuterParcelId, OuterParcel>; // Kavling perluasan luar (bisa jadi Sawit/Sawah/Tambak!)
  farmhouse: FarmhouseConfig;
  farmerAutoAssist: boolean;
  palmEstate: PalmEstateState;
  inventory: Partial<Record<ItemId, number>>;
  plots: FarmPlot[];
  pens: Record<AnimalSpecies, LivestockPen>;
  animals: AnimalUnit[];
  ponds: FishPond[];
  unlockedFacilities: Record<FacilityId, boolean>;
  processingJobs: ProcessingJob[];
  hotItems: ItemId[];
  orders: MarketOrder[];
  stats: {
    totalEarned: number;
    cropsHarvested: number;
    productsCollected: number;
    fishHarvested: number;
    itemsProcessed: number;
    ordersFulfilled: number;
    palmHarvested: number;
  };
  dailyStats: DailyStats;
  claimedQuests: string[];
  claimedDailyQuests: string[];
  staff?: HiredStaff[];
  iotUnlocked?: Record<IotTechId, boolean>;
  finance?: FinanceStats;
  lastPayrollMonthKey?: string;
  unrest?: UnrestState;
  automation?: AutomationConfig;
  lastSavedAt: number;
}

export interface AuthUser {
  id: number;
  username: string;
  farmName: string;
  role?: 'player' | 'superadmin' | string;
  isSuperadmin?: boolean;
}
