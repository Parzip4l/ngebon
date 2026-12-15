import {
  createDefaultRoadTiles,
  CUSTOMER_NAMES,
  DEFAULT_AUTOMATION_CONFIG,
  DEFAULT_FINANCE_STATS,
  DEFAULT_GRID_LAYOUT,
  DEFAULT_IOT_UNLOCKED,
  DEFAULT_ZONE_LAYOUT,
  generateDynamicNews,
  ITEMS,
  OUTER_PARCEL_DEFS,
  PEN_TIERS,
  SELLABLE_FOR_ORDERS,
  WORLD_COORDS,
} from './catalog';
import {
  AnimalSpecies,
  ClimateAnomaly,
  FarmerAgentState,
  FarmhouseConfig,
  FarmPlot,
  FishPond,
  GameSnapshot,
  ItemId,
  LivestockPen,
  MarketEventId,
  MarketOrder,
  OuterParcel,
  OuterParcelId,
  SeasonType,
  WeatherType,
} from './types';

export function createDefaultOuterParcels(): Record<OuterParcelId, OuterParcel> {
  const make = (id: OuterParcelId): OuterParcel => ({
    id,
    name: OUTER_PARCEL_DEFS[id].name,
    unlocked: false,
    unlockCost: OUTER_PARCEL_DEFS[id].unlockCost,
    usage: 'empty',
    progress: 0,
    palmBonusHa: OUTER_PARCEL_DEFS[id].palmBonusHa,
  });
  return {
    west: make('west'),
    east: make('east'),
    south: make('south'),
    north: make('north'),
    west_2: make('west_2'),
    east_2: make('east_2'),
    south_2: make('south_2'),
    north_2: make('north_2'),
  };
}

export function rollClimateAnomaly(): ClimateAnomaly {
  const r = Math.random();
  if (r < 0.56) return 'normal';
  if (r < 0.78) return 'el_nino';
  return 'la_nina';
}

let uidCounter = 1;
export function makeUid(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter.toString(36)}`;
}

/** Roll cuaca sesuai 6 bulan Kemarau / 6 bulan Penghujan Indonesia + anomali El Nino / La Nina */
export function rollNextWeather(
  season: SeasonType,
  current?: WeatherType,
  anomaly: ClimateAnomaly = 'normal'
): WeatherType {
  let weights: { type: WeatherType; w: number }[];
  if (anomaly === 'el_nino') {
    weights =
      season === 'kemarau'
        ? [
            { type: 'sunny', w: 88 },
            { type: 'cloudy', w: 12 },
          ]
        : [
            { type: 'sunny', w: 48 },
            { type: 'cloudy', w: 30 },
            { type: 'rainy', w: 22 },
          ];
  } else if (anomaly === 'la_nina') {
    weights =
      season === 'kemarau'
        ? [
            { type: 'sunny', w: 28 },
            { type: 'cloudy', w: 27 },
            { type: 'rainy', w: 35 },
            { type: 'stormy', w: 10 },
          ]
        : [
            { type: 'cloudy', w: 15 },
            { type: 'rainy', w: 48 },
            { type: 'stormy', w: 37 },
          ];
  } else {
    weights =
      season === 'kemarau'
        ? [
            { type: 'sunny', w: 72 },
            { type: 'cloudy', w: 22 },
            { type: 'rainy', w: 6 },
          ]
        : [
            { type: 'sunny', w: 18 },
            { type: 'cloudy', w: 22 },
            { type: 'rainy', w: 42 },
            { type: 'stormy', w: 18 },
          ];
  }
  const filtered = current
    ? weights.filter((x) => x.type !== current)
    : weights;
  const pool = filtered.length > 0 ? filtered : weights;
  const total = pool.reduce((s, x) => s + x.w, 0);
  let r = Math.random() * total;
  for (const item of pool) {
    r -= item.w;
    if (r <= 0) return item.type;
  }
  return season === 'kemarau' ? 'sunny' : 'rainy';
}

export function rollMarketEvent(level: number): MarketEventId {
  const pool: { id: MarketEventId; w: number }[] = [
    { id: 'normal', w: 22 },
    { id: 'mafia_pupuk', w: 22 },
    { id: 'tengkulak_mentah', w: 22 },
    { id: 'panen_raya_anjlok', w: 16 },
    { id: 'ekspor_olahan', w: 14 },
    { id: 'panen_lebaran', w: 12 },
  ];
  if (level >= 5) {
    pool.push({ id: 'boom_sawit', w: 20 });
  }
  const total = pool.reduce((s, x) => s + x.w, 0);
  let r = Math.random() * total;
  for (const p of pool) {
    r -= p.w;
    if (r <= 0) return p.id;
  }
  return 'normal';
}

export function rollPriceNoise(): Partial<Record<ItemId, number>> {
  const noise: Partial<Record<ItemId, number>> = {};
  (Object.keys(ITEMS) as ItemId[]).forEach((id) => {
    noise[id] = Number((0.9 + Math.random() * 0.22).toFixed(2));
  });
  return noise;
}

export function createDefaultFarmhouse(): FarmhouseConfig {
  return {
    tier: 1,
    roofColor: '#c2410c',
    wallColor: '#f5ebe0',
    shirtColor: '#d97706',
    unlockedDecor: {
      flowers: true,
      fence: false,
      lanterns: false,
      sakura_bench: false,
      solar: false,
    },
    enabledDecor: {
      flowers: true,
      fence: false,
      lanterns: false,
      sakura_bench: false,
      solar: false,
    },
  };
}

export function createInitialFarmer(): FarmerAgentState {
  const [px, pz] = WORLD_COORDS.housePorch;
  return {
    x: px,
    z: pz,
    waypoints: [],
    targetX: px,
    targetZ: pz,
    facing: 0,
    activity: 'idle',
    statusLabel: '🧑‍🌾 Siap Kerja',
    task: null,
    workTimer: 0,
    cooldown: 1.2,
  };
}

export function pickHotItems(): ItemId[] {
  const pool = [...SELLABLE_FOR_ORDERS];
  const picked: ItemId[] = [];
  while (picked.length < 3 && pool.length > 0) {
    const idx = Math.floor(Math.random() * pool.length);
    picked.push(pool.splice(idx, 1)[0]);
  }
  return picked;
}

export function generateOrder(
  level: number,
  forceBadge?: 'MBG' | 'KOPDES'
): MarketOrder {
  const tierMax = Math.min(SELLABLE_FOR_ORDERS.length, 6 + level * 2);
  let pool = SELLABLE_FOR_ORDERS.slice(0, tierMax);
  const badge: 'MBG' | 'KOPDES' | 'LOKAL' =
    forceBadge ??
    (Math.random() < 0.35 ? 'MBG' : Math.random() < 0.55 ? 'KOPDES' : 'LOKAL');

  if (badge === 'MBG') {
    // Dapur MBG prioritizes nutritious protein & produce (eggs, milk, fish, crops)
    const mbgPool: ItemId[] = [
      'egg',
      'milk_goat',
      'milk_cow',
      'fish_catfish',
      'fish_tilapia',
      'crop_corn',
      'crop_rice',
      'crop_tomato',
      'salted_egg',
      'yogurt',
      'fish_nugget',
    ];
    pool = mbgPool.slice(0, Math.min(mbgPool.length, 5 + level));
  }

  const count = Math.random() > 0.45 ? 2 : 1;
  const chosen = new Set<ItemId>();
  while (chosen.size < count) {
    chosen.add(pool[Math.floor(Math.random() * pool.length)]);
  }
  const items = Array.from(chosen).map((itemId) => ({
    itemId,
    qty: Math.max(1, Math.floor(Math.random() * 2) + 1),
  }));

  const baseValue = items.reduce(
    (sum, it) => sum + ITEMS[it.itemId].sellPrice * it.qty,
    0
  );
  const bonusMult = badge === 'MBG' ? 1.5 : badge === 'KOPDES' ? 1.45 : 1.35;
  const rewardCoins = Math.round(baseValue * bonusMult);
  const rewardXp = Math.max(30, Math.round(baseValue * (badge === 'MBG' ? 0.24 : 0.2)));

  const mbgNames = ['Dapur MBG SD Nusantara', 'Dapur MBG Kecamatan', 'Dapur MBG Pesantren'];
  const kopdesNames = ['Kopdes Merah Putih Desa', 'Kopdes Makmur Bersama', 'Koperasi Tani Nusantara'];
  const customerName =
    badge === 'MBG'
      ? mbgNames[Math.floor(Math.random() * mbgNames.length)]
      : badge === 'KOPDES'
        ? kopdesNames[Math.floor(Math.random() * kopdesNames.length)]
        : CUSTOMER_NAMES[Math.floor(Math.random() * CUSTOMER_NAMES.length)];

  return {
    id: makeUid('ord'),
    customerName,
    badge,
    items,
    rewardCoins,
    rewardXp,
  };
}

export function createInitialSnapshot(farmName = 'Kebun Nusantara'): GameSnapshot {
  const plots: FarmPlot[] = Array.from({ length: 12 }, (_, idx) => ({
    id: idx,
    unlocked: idx < 4,
    unlockCost: idx < 4 ? 0 : 180 + (idx - 4) * 110,
    cropId: idx === 0 ? 'corn' : idx === 1 ? 'grass' : null,
    progress: idx === 0 ? 55 : idx === 1 ? 75 : 0,
    watered: idx < 2,
    fertilizer: null,
  }));

  const pens: Record<AnimalSpecies, LivestockPen> = {
    chicken: {
      species: 'chicken',
      unlocked: true,
      unlockCost: 0,
      tier: 1,
      capacity: PEN_TIERS.chicken[1].capacity,
      maxCapacity: PEN_TIERS.chicken[3].capacity,
      upgradeCost: PEN_TIERS.chicken[2].upgradeCost,
    },
    goat: {
      species: 'goat',
      unlocked: true,
      unlockCost: 0,
      tier: 1,
      capacity: PEN_TIERS.goat[1].capacity,
      maxCapacity: PEN_TIERS.goat[3].capacity,
      upgradeCost: PEN_TIERS.goat[2].upgradeCost,
    },
    cow: {
      species: 'cow',
      unlocked: true,
      unlockCost: 0,
      tier: 1,
      capacity: PEN_TIERS.cow[1].capacity,
      maxCapacity: PEN_TIERS.cow[3].capacity,
      upgradeCost: PEN_TIERS.cow[2].upgradeCost,
    },
  };

  const ponds: FishPond[] = Array.from({ length: 4 }, (_, idx) => ({
    id: idx,
    unlocked: idx === 0,
    unlockCost: idx === 0 ? 0 : 280 + (idx - 1) * 180,
    fishSpecies: idx === 0 ? 'catfish' : null,
    progress: idx === 0 ? 50 : 0,
    fed: idx === 0,
    hasLongyam: false,
    longyamChickenProgress: 0,
  }));

  return {
    version: 2,
    farmName,
    coins: 650,
    xp: 0,
    level: 1,
    day: 1,
    timeOfDay: 8.5,
    weather: 'rainy', // 1 Jan 2026 = Musim Penghujan di Indonesia!
    weatherTimer: 60,
    climateAnomaly: 'normal',
    marketEvent: 'normal',
    newsFeed: [generateDynamicNews('normal', '1 Jan 2026', 'Musim Hujan', 'normal')],
    priceNoise: rollPriceNoise(),
    hasIrrigationPump: false,
    biogasBoostSeconds: 0,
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
    placedBuildings: [],
    facilityLevels: {
      mill: 1,
      composter: 1,
      kitchen: 1,
      dairy: 1,
      smokehouse: 1,
      biogas: 1,
      pks: 1,
    },
    activeUpgrades: [],
    roadTiles: createDefaultRoadTiles(DEFAULT_GRID_LAYOUT),
    roadStyle: 'stone',
    storageLevel: 1,
    outerParcels: createDefaultOuterParcels(),
    farmhouse: createDefaultFarmhouse(),
    farmerAutoAssist: true,
    palmEstate: {
      unlocked: false,
      hectares: 0,
      treeAgeMonths: 24, // Mulai dari bibit sawit siap tanam usia 2 thn -> panen perdana di 2,5 thn!
      maintenance: 85,
      fertilized: true,
      harvestProgress: 0,
      harvestsThisYear: 0,
      pksLevel: 0,
      autoExport: false,
    },
    inventory: {
      seed_grass: 3,
      seed_corn: 3,
      seed_rice: 2,
      fert_compost: 2,
      feed_poultry: 4,
      feed_livestock: 3,
      feed_fish: 3,
      fry_catfish: 2,
      crop_corn: 2,
      goat_manure: 2,
    },
    plots,
    pens,
    animals: [
      {
        id: makeUid('ani'),
        species: 'chicken',
        name: 'Piko',
        hunger: 85,
        produceProgress: 65,
        growth: 55,
      },
      {
        id: makeUid('ani'),
        species: 'chicken',
        name: 'Kukur',
        hunger: 75,
        produceProgress: 40,
        growth: 40,
      },
      {
        id: makeUid('ani'),
        species: 'goat',
        name: 'Embek',
        hunger: 80,
        produceProgress: 50,
        growth: 45,
      },
    ],
    ponds,
    unlockedFacilities: {
      mill: true,
      composter: true,
      kitchen: false,
      dairy: false,
      smokehouse: false,
      biogas: false,
      pks: false,
    },
    processingJobs: [],
    hotItems: pickHotItems(),
    orders: [
      generateOrder(1, 'MBG'),
      generateOrder(1, 'KOPDES'),
      generateOrder(1),
    ],
    stats: {
      totalEarned: 0,
      cropsHarvested: 0,
      productsCollected: 0,
      fishHarvested: 0,
      itemsProcessed: 0,
      ordersFulfilled: 0,
      palmHarvested: 0,
    },
    dailyStats: {
      day: 1,
      cropsHarvested: 0,
      itemsProcessed: 0,
      ordersFulfilled: 0,
    },
    claimedQuests: [],
    claimedDailyQuests: [],
    staff: [],
    iotUnlocked: { ...DEFAULT_IOT_UNLOCKED },
    finance: { ...DEFAULT_FINANCE_STATS, history: [] },
    lastPayrollMonthKey: '2026-0',
    unrest: {
      level: 8,
      phase: 'calm',
      phaseElapsed: 0,
      lastProvocation: '',
      canCalmDuringProtest: true,
      riotReport: null,
      bankruptcyCount: 0,
    },
    automation: { ...DEFAULT_AUTOMATION_CONFIG, signedContracts: [] },
    lastSavedAt: Date.now(),
  };
}
