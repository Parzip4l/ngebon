import {
  AnimalDef,
  AnimalSpecies,
  AutomationConfig,
  BuildingLevel,
  BuildingUpgradeTask,
  ClimateAnomaly,
  CorporateContractDef,
  CorporateContractId,
  CropDef,
  CropId,
  CustomBuildingDef,
  CustomBuildingKind,
  FacilityDef,
  FacilityId,
  FarmerOutfitTier,
  FishDef,
  FishSpecies,
  GridBuildingDef,
  GridBuildingId,
  GridPlacement,
  HouseDecorId,
  HouseSlotId,
  HouseTier,
  IotTechId,
  ItemDef,
  ItemId,
  LevelUpUnlockItem,
  MarketEventId,
  NewsArticle,
  OuterParcel,
  OuterParcelId,
  OuterParcelUsage,
  PenTier,
  PlacedBuilding,
  QuestDef,
  RecipeDef,
  RoadStyle,
  SeasonType,
  StaffRoleId,
  UpgradeTarget,
  WeatherType,
  ZoneKey,
  ZoneSlotId,
} from './types';

export const ITEMS: Record<ItemId, ItemDef> = {
  // Bibit Tanaman (modal awal terasa realistis — bisa rugi kalau jual mentah saat pasar anjlok!)
  seed_grass: {
    id: 'seed_grass',
    name: 'Bibit Rumput Gajah',
    category: 'seed',
    emoji: '🌱',
    buyPrice: 28,
    sellPrice: 10,
    description: 'Cepat tumbuh, bahan pakan kambing & sapi.',
    color: '#4ade80',
  },
  seed_corn: {
    id: 'seed_corn',
    name: 'Bibit Jagung',
    category: 'seed',
    emoji: '🌽',
    buyPrice: 52,
    sellPrice: 20,
    description: 'Pakan ayam favorit & bahan pelet ikan.',
    color: '#facc15',
  },
  seed_rice: {
    id: 'seed_rice',
    name: 'Bibit Padi',
    category: 'seed',
    emoji: '🌾',
    buyPrice: 78,
    sellPrice: 30,
    description: 'Diolah jadi tepung untuk aneka olahan bernilai tinggi.',
    color: '#eab308',
  },
  seed_tomato: {
    id: 'seed_tomato',
    name: 'Bibit Tomat',
    category: 'seed',
    emoji: '🍅',
    buyPrice: 115,
    sellPrice: 45,
    description: 'Sayuran segar bumbu sate, rendang, dan abon.',
    color: '#ef4444',
  },
  seed_strawberry: {
    id: 'seed_strawberry',
    name: 'Bibit Stroberi',
    category: 'seed',
    emoji: '🍓',
    buyPrice: 190,
    sellPrice: 75,
    description: 'Buah premium bernilai jual tinggi jika pasar sedang bagus.',
    color: '#f43f5e',
  },

  // Pupuk & Pakan (mahal jika beli saat Mafia Pupuk — dorong mandiri Kompos & Pakan sendiri!)
  fert_compost: {
    id: 'fert_compost',
    name: 'Pupuk Kompos',
    category: 'supply',
    emoji: '🌿',
    buyPrice: 45,
    sellPrice: 18,
    description: 'Percepat panen +35% & hasil +1. Lebih hemat olah Srintil Kambing!',
    color: '#84cc16',
  },
  fert_npk: {
    id: 'fert_npk',
    name: 'Pupuk NPK Super',
    category: 'supply',
    emoji: '✨',
    buyPrice: 95,
    sellPrice: 38,
    description: 'Percepat panen +60% & hasil panen +2!',
    color: '#38bdf8',
  },
  feed_poultry: {
    id: 'feed_poultry',
    name: 'Pakan Ayam',
    category: 'supply',
    emoji: '🥣',
    buyPrice: 32,
    sellPrice: 12,
    description: 'Pakan bergizi untuk ayam petelur/pedaging.',
    color: '#fbbf24',
  },
  feed_livestock: {
    id: 'feed_livestock',
    name: 'Pakan Kambing & Sapi',
    category: 'supply',
    emoji: '🧺',
    buyPrice: 55,
    sellPrice: 20,
    description: 'Hijauan & konsentrat untuk kambing dan sapi.',
    color: '#a3e635',
  },
  feed_fish: {
    id: 'feed_fish',
    name: 'Pelet Ikan',
    category: 'supply',
    emoji: '🫧',
    buyPrice: 42,
    sellPrice: 16,
    description: 'Mempercepat pertumbuhan ikan di empang hingga 2x lipat.',
    color: '#60a5fa',
  },

  // Benih Ikan
  fry_catfish: {
    id: 'fry_catfish',
    name: 'Benih Lele',
    category: 'fry',
    emoji: '🐟',
    buyPrice: 95,
    sellPrice: 35,
    description: 'Tebar di empang, panen cepat dan tangguh.',
    color: '#64748b',
  },
  fry_tilapia: {
    id: 'fry_tilapia',
    name: 'Benih Nila',
    category: 'fry',
    emoji: '🐠',
    buyPrice: 165,
    sellPrice: 60,
    description: 'Ikan air tawar populer, olah jadi Nugget biar anti rugi.',
    color: '#fb923c',
  },
  fry_gourami: {
    id: 'fry_gourami',
    name: 'Benih Gurame',
    category: 'fry',
    emoji: '🐡',
    buyPrice: 295,
    sellPrice: 110,
    description: 'Ikan premium favorit restoran — waspada jual saat tengkulak!',
    color: '#c084fc',
  },
  fry_patin: {
    id: 'fry_patin',
    name: 'Benih Ikan Patin',
    category: 'fry',
    emoji: '🦈',
    buyPrice: 210,
    sellPrice: 80,
    description: 'Ikan patin sungai berdaging lembut, cocok diasap jadi Patin Asap.',
    color: '#94a3b8',
  },
  fry_carp: {
    id: 'fry_carp',
    name: 'Benih Ikan Mas',
    category: 'fry',
    emoji: '🎏',
    buyPrice: 245,
    sellPrice: 92,
    description: 'Ikan Mas Nusantara favorit rumah makan & pesanan Kopdes.',
    color: '#f59e0b',
  },
  fry_milkfish: {
    id: 'fry_milkfish',
    name: 'Benih Bandeng',
    category: 'fry',
    emoji: '🐟',
    buyPrice: 340,
    sellPrice: 130,
    description: 'Ikan tambak pesisir gurih — olah jadi Bandeng Presto bernilai tinggi!',
    color: '#38bdf8',
  },
  fry_shrimp: {
    id: 'fry_shrimp',
    name: 'Benur Udang Vaname',
    category: 'fry',
    emoji: '🦐',
    buyPrice: 480,
    sellPrice: 185,
    description: 'Komoditas tambak ekspor bernilai mahal, olah jadi Udang Tempura!',
    color: '#fb7185',
  },
  fry_arowana: {
    id: 'fry_arowana',
    name: 'Bibit Arwana Super Red',
    category: 'fry',
    emoji: '🐉',
    buyPrice: 1_250,
    sellPrice: 480,
    description: 'Ikan hias sultan asli Kalimantan! Harga jualnya melesat berkali lipat!',
    color: '#ef4444',
  },

  // Hasil Kebun (margin tipis bila dijual mentah: 2x hasil bisa rugi kalau kena Tengkulak/Panen Raya!)
  crop_grass: {
    id: 'crop_grass',
    name: 'Rumput Gajah',
    category: 'crop',
    emoji: '🌿',
    sellPrice: 19,
    description: 'Lebih untung digiling jadi pakan ternak daripada dijual mentah.',
    color: '#22c55e',
  },
  crop_corn: {
    id: 'crop_corn',
    name: 'Jagung Manis',
    category: 'crop',
    emoji: '🌽',
    sellPrice: 36,
    description: 'Jual saat harga naik atau giling jadi Pakan Ayam & Pelet Ikan.',
    color: '#facc15',
  },
  crop_rice: {
    id: 'crop_rice',
    name: 'Padi Panen',
    category: 'crop',
    emoji: '🌾',
    sellPrice: 54,
    description: 'Hati-hati rugi kalau jual gabah saat tengkulak! Giling jadi Tepung Beras.',
    color: '#eab308',
  },
  crop_tomato: {
    id: 'crop_tomato',
    name: 'Tomat Segar',
    category: 'crop',
    emoji: '🍅',
    sellPrice: 82,
    description: 'Bahan penting bumbu dapur daging & olahan ikan.',
    color: '#ef4444',
  },
  crop_strawberry: {
    id: 'crop_strawberry',
    name: 'Stroberi Merah',
    category: 'crop',
    emoji: '🍓',
    sellPrice: 138,
    description: 'Olah jadi Susu Stroberi agar untung besar & kebal tengkulak!',
    color: '#f43f5e',
  },

  // Hasil Peternakan
  egg: {
    id: 'egg',
    name: 'Telur Ayam',
    category: 'livestock_product',
    emoji: '🥚',
    sellPrice: 62,
    description: 'Hasil rutin ayam sehat. Olah jadi Telur Asin agar lebih mahal.',
    color: '#fef3c7',
  },
  meat_chicken: {
    id: 'meat_chicken',
    name: 'Daging Ayam',
    category: 'livestock_product',
    emoji: '🍗',
    sellPrice: 165,
    description: 'Panen dari ayam dewasa. Olah jadi Sosis Ayam.',
    color: '#fdba74',
  },
  milk_goat: {
    id: 'milk_goat',
    name: 'Susu Kambing',
    category: 'livestock_product',
    emoji: '🥛',
    sellPrice: 105,
    description: 'Susu kambing murni, olah jadi Yogurt di Rumah Susu.',
    color: '#f8fafc',
  },
  meat_goat: {
    id: 'meat_goat',
    name: 'Daging Kambing',
    category: 'livestock_product',
    emoji: '🍖',
    sellPrice: 310,
    description: 'Daging kambing pilihan, olah jadi Sate & Gulai Kambing.',
    color: '#f87171',
  },
  milk_cow: {
    id: 'milk_cow',
    name: 'Susu Sapi',
    category: 'livestock_product',
    emoji: '🍼',
    sellPrice: 150,
    description: 'Susu sapi segar untuk Keju Artisan & Susu Stroberi.',
    color: '#e0f2fe',
  },
  meat_cow: {
    id: 'meat_cow',
    name: 'Daging Sapi',
    category: 'livestock_product',
    emoji: '🥩',
    sellPrice: 480,
    description: 'Daging sapi berkualitas tinggi, olah jadi Rendang Sapi.',
    color: '#dc2626',
  },
  manure: {
    id: 'manure',
    name: 'Kotoran Ayam',
    category: 'livestock_product',
    emoji: '💩',
    sellPrice: 12,
    description: 'Bisa diolah jadi kompos dasar atau pakan alami kolam.',
    color: '#92400e',
  },
  goat_manure: {
    id: 'goat_manure',
    name: 'Kotoran Kambing (Srintil)',
    category: 'livestock_product',
    emoji: '🫘',
    sellPrice: 18,
    description: 'Bahan terbaik Pupuk Kompos Alami di Rumah Kompos!',
    color: '#78350f',
  },
  cow_manure: {
    id: 'cow_manure',
    name: 'Kotoran Sapi',
    category: 'livestock_product',
    emoji: '🟤',
    sellPrice: 22,
    description: 'Olah di Reaktor Bio-Gas (Lv.4) menjadi Energi Bio-Gas mandiri!',
    color: '#57361a',
  },
  wool: {
    id: 'wool',
    name: 'Bulu Wol Domba',
    category: 'livestock_product',
    emoji: '🧶',
    sellPrice: 145,
    description: 'Hasil cukur Domba & Kambing Wol! Olah di Pabrik Wol jadi Kain Wol premium.',
    color: '#f8fafc',
  },

  // Hasil Perikanan (8 Jenis Ikan Nusantara!)
  fish_catfish: {
    id: 'fish_catfish',
    name: 'Ikan Lele',
    category: 'fish',
    emoji: '🐟',
    sellPrice: 95,
    description: 'Lele segar hasil kolam. Olah jadi Lele Asap.',
    color: '#64748b',
  },
  fish_tilapia: {
    id: 'fish_tilapia',
    name: 'Ikan Nila',
    category: 'fish',
    emoji: '🐠',
    sellPrice: 155,
    description: 'Nila berdaging tebal. Olah jadi Nugget Nila.',
    color: '#fb923c',
  },
  fish_gourami: {
    id: 'fish_gourami',
    name: 'Ikan Gurame',
    category: 'fish',
    emoji: '🐡',
    sellPrice: 280,
    description: 'Gurame besar premium. Olah jadi Abon Gurame.',
    color: '#a855f7',
  },
  fish_patin: {
    id: 'fish_patin',
    name: 'Ikan Patin Sungai',
    category: 'fish',
    emoji: '🦈',
    sellPrice: 205,
    description: 'Patin segar berdaging lembut — olah jadi Patin Asap.',
    color: '#94a3b8',
  },
  fish_carp: {
    id: 'fish_carp',
    name: 'Ikan Mas Nusantara',
    category: 'fish',
    emoji: '🎏',
    sellPrice: 240,
    description: 'Ikan Mas warna emas favorit restoran Sunda & Nusantara.',
    color: '#f59e0b',
  },
  fish_milkfish: {
    id: 'fish_milkfish',
    name: 'Ikan Bandeng',
    category: 'fish',
    emoji: '🐟',
    sellPrice: 335,
    description: 'Bandeng tambak gurih — olah jadi Bandeng Presto premium!',
    color: '#38bdf8',
  },
  fish_shrimp: {
    id: 'fish_shrimp',
    name: 'Udang Vaname',
    category: 'fish',
    emoji: '🦐',
    sellPrice: 490,
    description: 'Udang tambak ekspor segar — olah jadi Udang Tempura!',
    color: '#fb7185',
  },
  fish_arowana: {
    id: 'fish_arowana',
    name: 'Arwana Super Red',
    category: 'fish',
    emoji: '🐉',
    sellPrice: 1_950,
    description: 'Ikan hias mewah khas Kalimantan — langsung cuan besar di pasar kolektor!',
    color: '#ef4444',
  },

  // Produk Olahan
  flour: {
    id: 'flour',
    name: 'Tepung Beras',
    category: 'processed',
    emoji: '🥟',
    sellPrice: 235,
    description: 'Hasil gilingan padi. Bahan sosis & nugget ikan.',
    color: '#fef9c3',
  },
  cheese: {
    id: 'cheese',
    name: 'Keju Artisan',
    category: 'processed',
    emoji: '🧀',
    sellPrice: 520,
    description: 'Olahan susu sapi bernilai jual sangat tinggi.',
    color: '#fbbf24',
  },
  yogurt: {
    id: 'yogurt',
    name: 'Yogurt Kambing',
    category: 'processed',
    emoji: '🍨',
    sellPrice: 365,
    description: 'Olahan susu kambing sehat favorit pasar.',
    color: '#fde68a',
  },
  strawberry_milk: {
    id: 'strawberry_milk',
    name: 'Susu Stroberi',
    category: 'processed',
    emoji: '🥤',
    sellPrice: 610,
    description: 'Perpaduan susu sapi segar & stroberi merah.',
    color: '#fb7185',
  },
  salted_egg: {
    id: 'salted_egg',
    name: 'Telur Asin',
    category: 'processed',
    emoji: '🥚',
    sellPrice: 215,
    description: 'Telur ayam olahan tahan lama, untung berlipat.',
    color: '#cbd5e1',
  },
  sausage: {
    id: 'sausage',
    name: 'Sosis Ayam',
    category: 'processed',
    emoji: '🌭',
    sellPrice: 590,
    description: 'Olahan daging ayam + tepung beras.',
    color: '#f97316',
  },
  satay_goat: {
    id: 'satay_goat',
    name: 'Sate & Gulai Kambing',
    category: 'processed',
    emoji: '🍢',
    sellPrice: 690,
    description: 'Hidangan spesial daging kambing & tomat.',
    color: '#ea580c',
  },
  rendang: {
    id: 'rendang',
    name: 'Rendang Sapi',
    category: 'processed',
    emoji: '🍛',
    sellPrice: 1050,
    description: 'Olahan daging sapi paling laris dan bernilai tertinggi!',
    color: '#b91c1c',
  },
  smoked_catfish: {
    id: 'smoked_catfish',
    name: 'Lele Asap',
    category: 'processed',
    emoji: '🔥',
    sellPrice: 340,
    description: 'Lele asap harum khas rumahan.',
    color: '#78716c',
  },
  fish_nugget: {
    id: 'fish_nugget',
    name: 'Nugget Nila',
    category: 'processed',
    emoji: '🍤',
    sellPrice: 575,
    description: 'Nugget ikan nila renyah berbalut tepung beras.',
    color: '#f59e0b',
  },
  abon_gourami: {
    id: 'abon_gourami',
    name: 'Abon Gurame',
    category: 'processed',
    emoji: '🥫',
    sellPrice: 740,
    description: 'Abon gurame premium dengan bumbu tomat segar.',
    color: '#c084fc',
  },
  uht_milk: {
    id: 'uht_milk',
    name: 'Susu UHT Kemasan',
    category: 'processed',
    emoji: '🥛',
    sellPrice: 520,
    description: 'Susu steril kemasan kotak dari Pabrik Susu Modern — favorit Dapur MBG!',
    color: '#38bdf8',
  },
  packaged_meat: {
    id: 'packaged_meat',
    name: 'Daging Kemasan Vakum',
    category: 'processed',
    emoji: '🥩',
    sellPrice: 680,
    description: 'Potongan daging higienis kemasan dingin dari Pabrik Daging Modern.',
    color: '#ef4444',
  },
  wool_fabric: {
    id: 'wool_fabric',
    name: 'Kain Wol Nusantara',
    category: 'processed',
    emoji: '🧣',
    sellPrice: 620,
    description: 'Tekstil wol halus tenunan Pabrik Wol — harga jual ekspor sangat stabil!',
    color: '#f59e0b',
  },
  smoked_patin: {
    id: 'smoked_patin',
    name: 'Patin Asap Riau',
    category: 'processed',
    emoji: '🐟',
    sellPrice: 590,
    description: 'Ikan patin salai khas Sumatera dengan aroma asap autentik.',
    color: '#f97316',
  },
  presto_milkfish: {
    id: 'presto_milkfish',
    name: 'Bandeng Presto Duri Lunak',
    category: 'processed',
    emoji: '🍱',
    sellPrice: 780,
    description: 'Bandeng presto khas Semarang — nilai jual tinggi & laris di Kopdes!',
    color: '#0ea5e9',
  },
  shrimp_tempura: {
    id: 'shrimp_tempura',
    name: 'Udang Tempura Ekspor',
    category: 'processed',
    emoji: '🍤',
    sellPrice: 1_050,
    description: 'Olahan Udang Vaname renyah kualitas ekspor pasar modern.',
    color: '#fb7185',
  },
  biogas_cylinder: {
    id: 'biogas_cylinder',
    name: 'Tabung Bio-Gas',
    category: 'processed',
    emoji: '⛽',
    sellPrice: 460,
    description: 'Dari kotoran sapi! Jual mahal atau nyalakan untuk boost 2x olahan & kebal mafia!',
    color: '#22d3ee',
  },
  palm_tbs: {
    id: 'palm_tbs',
    name: 'TBS Kelapa Sawit (Ton)',
    category: 'palm',
    emoji: '🌴',
    sellPrice: 3_800,
    description: 'Tandan Buah Segar sawit! Olah di PKS jadi CPO Ekspor & Biodiesel B40.',
    color: '#ea580c',
  },
  palm_cpo: {
    id: 'palm_cpo',
    name: 'Minyak CPO Ekspor',
    category: 'palm',
    emoji: '🛢️',
    sellPrice: 14_500,
    description: 'Crude Palm Oil kualitas ekspor dunia — kunci menuju Bos Sawit Triliyuner!',
    color: '#f59e0b',
  },
  palm_biodiesel: {
    id: 'palm_biodiesel',
    name: 'Biodiesel B40 Nusantara',
    category: 'palm',
    emoji: '⚡',
    sellPrice: 48_000,
    description: 'Energi hijau sawit + Bio-Gas dengan margin ekspor tertinggi!',
    color: '#10b981',
  },
};

export const CROPS: Record<CropId, CropDef> = {
  grass: {
    id: 'grass',
    name: 'Rumput Gajah',
    seedId: 'seed_grass',
    harvestItemId: 'crop_grass',
    growSeconds: 36,
    baseYield: 2,
    xp: 6,
    color: '#4ade80',
    emoji: '🌿',
  },
  corn: {
    id: 'corn',
    name: 'Jagung',
    seedId: 'seed_corn',
    harvestItemId: 'crop_corn',
    growSeconds: 52,
    baseYield: 2,
    xp: 10,
    color: '#facc15',
    emoji: '🌽',
  },
  rice: {
    id: 'rice',
    name: 'Padi',
    seedId: 'seed_rice',
    harvestItemId: 'crop_rice',
    growSeconds: 72,
    baseYield: 2,
    xp: 14,
    color: '#eab308',
    emoji: '🌾',
  },
  tomato: {
    id: 'tomato',
    name: 'Tomat',
    seedId: 'seed_tomato',
    harvestItemId: 'crop_tomato',
    growSeconds: 98,
    baseYield: 2,
    xp: 18,
    color: '#ef4444',
    emoji: '🍅',
  },
  strawberry: {
    id: 'strawberry',
    name: 'Stroberi',
    seedId: 'seed_strawberry',
    harvestItemId: 'crop_strawberry',
    growSeconds: 135,
    baseYield: 2,
    xp: 26,
    color: '#f43f5e',
    emoji: '🍓',
  },
};

export const ANIMALS: Record<AnimalSpecies, AnimalDef> = {
  chicken: {
    species: 'chicken',
    name: 'Ayam',
    buyPrice: 160,
    feedItemId: 'feed_poultry',
    routineProductId: 'egg',
    meatProductId: 'meat_chicken',
    manureItemId: 'manure',
    produceSeconds: 46,
    growSeconds: 125,
    routineXp: 9,
    meatXp: 20,
    emoji: '🐔',
    color: '#fef08a',
  },
  goat: {
    species: 'goat',
    name: 'Kambing',
    buyPrice: 380,
    feedItemId: 'feed_livestock',
    routineProductId: 'milk_goat',
    meatProductId: 'meat_goat',
    manureItemId: 'goat_manure',
    produceSeconds: 66,
    growSeconds: 165,
    routineXp: 15,
    meatXp: 32,
    emoji: '🐐',
    color: '#e7e5e4',
  },
  cow: {
    species: 'cow',
    name: 'Sapi',
    buyPrice: 750,
    feedItemId: 'feed_livestock',
    routineProductId: 'milk_cow',
    meatProductId: 'meat_cow',
    manureItemId: 'cow_manure',
    produceSeconds: 88,
    growSeconds: 215,
    routineXp: 22,
    meatXp: 50,
    emoji: '🐄',
    color: '#f8fafc',
  },
};

export const PEN_TIERS: Record<
  AnimalSpecies,
  Record<PenTier, { name: string; capacity: number; upgradeCost: number }>
> = {
  chicken: {
    1: { name: 'Kandang Bambu', capacity: 3, upgradeCost: 0 },
    2: { name: 'Kandang Jati Luas', capacity: 6, upgradeCost: 340 },
    3: { name: 'Peternakan Ayam Juragan', capacity: 9, upgradeCost: 850 },
  },
  goat: {
    1: { name: 'Kandang Panggung Kecil', capacity: 2, upgradeCost: 0 },
    2: { name: 'Kandang Jati Panggung', capacity: 4, upgradeCost: 480 },
    3: { name: 'Sentra Kambing Perah', capacity: 6, upgradeCost: 1150 },
  },
  cow: {
    1: { name: 'Saung Sapi Desa', capacity: 2, upgradeCost: 0 },
    2: { name: 'Kandang Sapi Semi-Modern', capacity: 4, upgradeCost: 680 },
    3: { name: 'Peternakan Sapi Terpadu', capacity: 6, upgradeCost: 1650 },
  },
};

export const LONGYAM_UNLOCK_LEVEL = 3;
export const LONGYAM_COST = 680;
export const IRRIGATION_PUMP_COST = 850;
export const PALM_UNLOCK_LEVEL = 6;
export const PALM_INITIAL_COST = 45_000;

export const FISH: Record<FishSpecies, FishDef> = {
  catfish: {
    species: 'catfish',
    name: 'Ikan Lele',
    fryId: 'fry_catfish',
    harvestItemId: 'fish_catfish',
    growSeconds: 62,
    baseYield: 2,
    xp: 14,
    emoji: '🐟',
    color: '#64748b',
  },
  tilapia: {
    species: 'tilapia',
    name: 'Ikan Nila',
    fryId: 'fry_tilapia',
    harvestItemId: 'fish_tilapia',
    growSeconds: 88,
    baseYield: 2,
    xp: 22,
    emoji: '🐠',
    color: '#fb923c',
  },
  gourami: {
    species: 'gourami',
    name: 'Ikan Gurame',
    fryId: 'fry_gourami',
    harvestItemId: 'fish_gourami',
    growSeconds: 128,
    baseYield: 2,
    xp: 34,
    emoji: '🐡',
    color: '#c084fc',
  },
  patin: {
    species: 'patin',
    name: 'Ikan Patin',
    fryId: 'fry_patin',
    harvestItemId: 'fish_patin',
    growSeconds: 96,
    baseYield: 2,
    xp: 25,
    emoji: '🦈',
    color: '#94a3b8',
  },
  carp: {
    species: 'carp',
    name: 'Ikan Mas',
    fryId: 'fry_carp',
    harvestItemId: 'fish_carp',
    growSeconds: 112,
    baseYield: 2,
    xp: 30,
    emoji: '🎏',
    color: '#f59e0b',
  },
  milkfish: {
    species: 'milkfish',
    name: 'Ikan Bandeng',
    fryId: 'fry_milkfish',
    harvestItemId: 'fish_milkfish',
    growSeconds: 136,
    baseYield: 2,
    xp: 40,
    emoji: '🐟',
    color: '#38bdf8',
  },
  shrimp: {
    species: 'shrimp',
    name: 'Udang Vaname',
    fryId: 'fry_shrimp',
    harvestItemId: 'fish_shrimp',
    growSeconds: 155,
    baseYield: 2,
    xp: 50,
    emoji: '🦐',
    color: '#fb7185',
  },
  arowana: {
    species: 'arowana',
    name: 'Arwana Super Red',
    fryId: 'fry_arowana',
    harvestItemId: 'fish_arowana',
    growSeconds: 240,
    baseYield: 1,
    xp: 95,
    emoji: '🐉',
    color: '#ef4444',
  },
};

export const FACILITIES: Record<FacilityId, FacilityDef> = {
  mill: {
    id: 'mill',
    name: 'Lumbung & Gilingan',
    description: 'Olah padi jadi tepung & hasil kebun jadi pakan ternak/ikan.',
    unlockCost: 0,
    minLevel: 1,
    emoji: '⚙️',
    color: '#d97706',
  },
  composter: {
    id: 'composter',
    name: 'Rumah Kompos',
    description: 'Olah kotoran kambing (srintil) & ayam jadi Pupuk Kompos Organik.',
    unlockCost: 0,
    minLevel: 1,
    emoji: '♻️',
    color: '#65a30d',
  },
  kitchen: {
    id: 'kitchen',
    name: 'Pawon Daging & Telur',
    description: 'Olah telur & daging ayam/kambing/sapi jadi produk siap saji.',
    unlockCost: 350,
    minLevel: 1,
    emoji: '🍳',
    color: '#ea580c',
  },
  dairy: {
    id: 'dairy',
    name: 'Rumah Susu',
    description: 'Olah susu kambing & sapi jadi Yogurt, Keju, dan Susu Stroberi.',
    unlockCost: 480,
    minLevel: 2,
    emoji: '🧀',
    color: '#0284c7',
  },
  smokehouse: {
    id: 'smokehouse',
    name: 'Saung Asap Ikan',
    description: 'Olah Lele, Nila, dan Gurame jadi Lele Asap, Nugget & Abon.',
    unlockCost: 420,
    minLevel: 2,
    emoji: '🔥',
    color: '#7c3aed',
  },
  biogas: {
    id: 'biogas',
    name: 'Reaktor Bio-Gas',
    description: 'Terbuka Lv.4! Ubah kotoran sapi jadi Tabung Bio-Gas (boost 2x olahan & kebal mafia).',
    unlockCost: 750,
    minLevel: 4,
    emoji: '⛽',
    color: '#06b6d4',
  },
  pks: {
    id: 'pks',
    name: 'Pabrik Sawit (PKS)',
    description: 'Terbuka Lv.5! Olah TBS Kelapa Sawit jadi Minyak CPO Ekspor & Biodiesel B40.',
    unlockCost: 4500,
    minLevel: 5,
    emoji: '🏭',
    color: '#f59e0b',
  },
};

export const RECIPES: RecipeDef[] = [
  // Penggilingan
  {
    id: 'rec_flour',
    facilityId: 'mill',
    name: 'Tepung Beras',
    inputs: { crop_rice: 2 },
    outputItemId: 'flour',
    outputQty: 1,
    durationSeconds: 18,
    xp: 18,
  },
  {
    id: 'rec_feed_poultry',
    facilityId: 'mill',
    name: 'Pakan Ayam (x3)',
    inputs: { crop_corn: 1 },
    outputItemId: 'feed_poultry',
    outputQty: 3,
    durationSeconds: 12,
    xp: 10,
  },
  {
    id: 'rec_feed_livestock',
    facilityId: 'mill',
    name: 'Pakan Ternak (x3)',
    inputs: { crop_grass: 2 },
    outputItemId: 'feed_livestock',
    outputQty: 3,
    durationSeconds: 14,
    xp: 12,
  },
  {
    id: 'rec_feed_fish',
    facilityId: 'mill',
    name: 'Pelet Ikan (x3)',
    inputs: { crop_corn: 1 },
    outputItemId: 'feed_fish',
    outputQty: 3,
    durationSeconds: 14,
    xp: 12,
  },

  // Rumah Kompos (Srintil Kambing & Kotoran Ayam -> Pupuk Alami)
  {
    id: 'rec_compost_goat',
    facilityId: 'composter',
    name: 'Kompos Srintil Kambing (x3)',
    inputs: { goat_manure: 2 },
    outputItemId: 'fert_compost',
    outputQty: 3,
    durationSeconds: 14,
    xp: 18,
  },
  {
    id: 'rec_compost',
    facilityId: 'composter',
    name: 'Pupuk Kompos Ayam (x2)',
    inputs: { manure: 2 },
    outputItemId: 'fert_compost',
    outputQty: 2,
    durationSeconds: 15,
    xp: 14,
  },
  // Reaktor Bio-Gas (Kotoran Sapi -> Tabung Bio-Gas)
  {
    id: 'rec_biogas',
    facilityId: 'biogas',
    name: 'Tabung Bio-Gas Sapi',
    inputs: { cow_manure: 2 },
    outputItemId: 'biogas_cylinder',
    outputQty: 1,
    durationSeconds: 20,
    xp: 40,
  },
  // Pabrik Kelapa Sawit (PKS)
  {
    id: 'rec_palm_cpo',
    facilityId: 'pks',
    name: 'Minyak CPO Ekspor',
    inputs: { palm_tbs: 2 },
    outputItemId: 'palm_cpo',
    outputQty: 1,
    durationSeconds: 18,
    xp: 90,
  },
  {
    id: 'rec_palm_biodiesel',
    facilityId: 'pks',
    name: 'Biodiesel B40 Nusantara',
    inputs: { palm_cpo: 2, biogas_cylinder: 1 },
    outputItemId: 'palm_biodiesel',
    outputQty: 1,
    durationSeconds: 22,
    xp: 160,
  },

  // Dapur Daging & Telur
  {
    id: 'rec_salted_egg',
    facilityId: 'kitchen',
    name: 'Telur Asin',
    inputs: { egg: 2 },
    outputItemId: 'salted_egg',
    outputQty: 1,
    durationSeconds: 20,
    xp: 22,
  },
  {
    id: 'rec_sausage',
    facilityId: 'kitchen',
    name: 'Sosis Ayam',
    inputs: { meat_chicken: 1, flour: 1 },
    outputItemId: 'sausage',
    outputQty: 1,
    durationSeconds: 26,
    xp: 35,
  },
  {
    id: 'rec_satay_goat',
    facilityId: 'kitchen',
    name: 'Sate & Gulai Kambing',
    inputs: { meat_goat: 1, crop_tomato: 1 },
    outputItemId: 'satay_goat',
    outputQty: 1,
    durationSeconds: 32,
    xp: 45,
  },
  {
    id: 'rec_rendang',
    facilityId: 'kitchen',
    name: 'Rendang Sapi',
    inputs: { meat_cow: 1, crop_tomato: 1 },
    outputItemId: 'rendang',
    outputQty: 1,
    durationSeconds: 40,
    xp: 65,
  },

  // Rumah Susu
  {
    id: 'rec_yogurt',
    facilityId: 'dairy',
    name: 'Yogurt Kambing',
    inputs: { milk_goat: 2 },
    outputItemId: 'yogurt',
    outputQty: 1,
    durationSeconds: 24,
    xp: 30,
  },
  {
    id: 'rec_cheese',
    facilityId: 'dairy',
    name: 'Keju Artisan',
    inputs: { milk_cow: 2 },
    outputItemId: 'cheese',
    outputQty: 1,
    durationSeconds: 30,
    xp: 42,
  },
  {
    id: 'rec_strawberry_milk',
    facilityId: 'dairy',
    name: 'Susu Stroberi',
    inputs: { milk_cow: 1, crop_strawberry: 1 },
    outputItemId: 'strawberry_milk',
    outputQty: 1,
    durationSeconds: 26,
    xp: 48,
  },

  // Rumah Asap Ikan
  {
    id: 'rec_smoked_catfish',
    facilityId: 'smokehouse',
    name: 'Lele Asap',
    inputs: { fish_catfish: 2 },
    outputItemId: 'smoked_catfish',
    outputQty: 1,
    durationSeconds: 22,
    xp: 28,
  },
  {
    id: 'rec_fish_nugget',
    facilityId: 'smokehouse',
    name: 'Nugget Nila',
    inputs: { fish_tilapia: 1, flour: 1 },
    outputItemId: 'fish_nugget',
    outputQty: 1,
    durationSeconds: 28,
    xp: 40,
  },
  {
    id: 'rec_abon_gourami',
    facilityId: 'smokehouse',
    name: 'Abon Gurame',
    inputs: { fish_gourami: 1, crop_tomato: 1 },
    outputItemId: 'abon_gourami',
    outputQty: 1,
    durationSeconds: 34,
    xp: 55,
  },
  {
    id: 'rec_smoked_patin',
    facilityId: 'smokehouse',
    name: 'Patin Asap Riau',
    inputs: { fish_patin: 2 },
    outputItemId: 'smoked_patin',
    outputQty: 1,
    durationSeconds: 28,
    xp: 42,
  },
  {
    id: 'rec_presto_milkfish',
    facilityId: 'smokehouse',
    name: 'Bandeng Presto',
    inputs: { fish_milkfish: 2 },
    outputItemId: 'presto_milkfish',
    outputQty: 1,
    durationSeconds: 36,
    xp: 58,
  },
  {
    id: 'rec_shrimp_tempura',
    facilityId: 'kitchen',
    name: 'Udang Tempura Ekspor',
    inputs: { fish_shrimp: 1, flour: 1 },
    outputItemId: 'shrimp_tempura',
    outputQty: 1,
    durationSeconds: 38,
    xp: 72,
  },
  {
    id: 'rec_uht_milk',
    facilityId: 'dairy',
    name: 'Susu UHT Kemasan',
    inputs: { milk_cow: 2 },
    outputItemId: 'uht_milk',
    outputQty: 2,
    durationSeconds: 26,
    xp: 46,
  },
  {
    id: 'rec_packaged_meat',
    facilityId: 'kitchen',
    name: 'Daging Kemasan Vakum',
    inputs: { meat_cow: 1, meat_chicken: 1 },
    outputItemId: 'packaged_meat',
    outputQty: 2,
    durationSeconds: 32,
    xp: 58,
  },
  {
    id: 'rec_wool_fabric',
    facilityId: 'mill',
    name: 'Kain Wol Nusantara',
    inputs: { wool: 2 },
    outputItemId: 'wool_fabric',
    outputQty: 1,
    durationSeconds: 30,
    xp: 52,
  },
];

export const ANIMAL_NAMES: Record<AnimalSpecies, string[]> = {
  chicken: ['Piko', 'Kukur', 'Jago', 'Kiki', 'Bulu', 'Chiko', 'Nugget', 'Riri'],
  goat: ['Embek', 'Bandot', 'Putih', 'Gembul', 'Bima', 'Sari'],
  cow: ['Momo', 'Bela', 'Lemu', 'Susu', 'Bintang', 'Toro'],
};

export const CUSTOMER_NAMES = [
  'Dapur MBG SD Nusantara',
  'Dapur MBG Kecamatan',
  'Kopdes Merah Putih Desa',
  'Kopdes Makmur Bersama',
  'Warung Bu Siti',
  'Kafe Nusantara',
  'Restoran Nelayan',
  'Pasar Induk Pagi',
  'Hotel Lembah Hijau',
];

export const STORAGE_LEVELS: Record<
  number,
  { capacity: number; upgradeCost: number; name: string }
> = {
  1: { capacity: 120, upgradeCost: 0, name: 'Lumbung Gudang Dasar' },
  2: { capacity: 280, upgradeCost: 360, name: 'Gudang Kayu Jati' },
  3: { capacity: 650, upgradeCost: 950, name: 'Gudang Hasil Bumi Luas' },
  4: { capacity: 1600, upgradeCost: 2800, name: 'Gudang Logistik & Pendingin' },
  5: { capacity: 5000, upgradeCost: 9500, name: 'Sentra Logistik Nusantara' },
};

export const HOUSE_SLOTS: Record<
  HouseSlotId,
  { name: string; pos: [number, number]; porch: [number, number] }
> = {
  north_east: {
    name: 'Utara-Timur (Standar)',
    pos: [2.6, -10.3],
    porch: [2.6, -8.3],
  },
  north_west: {
    name: 'Utara-Barat (Dekat Sawit)',
    pos: [-2.8, -10.3],
    porch: [-2.8, -8.3],
  },
  south_east: {
    name: 'Selatan-Timur (Tepi Desa)',
    pos: [8.4, 9.6],
    porch: [8.4, 7.6],
  },
  south_west: {
    name: 'Selatan-Barat (Tepi Empang)',
    pos: [-8.2, 9.6],
    porch: [-8.2, 7.6],
  },
};

export const STORAGE_POS: [number, number] = [9.2, -10.4];

/** Generator berita pasar dinamis Nusantara (tidak pernah statis!) */
export function generateDynamicNews(
  eventId: MarketEventId,
  dateLabel: string,
  seasonLabel: string,
  anomaly: ClimateAnomaly
): NewsArticle {
  const regions = [
    'Jawa Barat',
    'Lampung',
    'Riau',
    'Kalimantan Tengah',
    'Sumatra Utara',
    'Sulawesi Selatan',
    'Jawa Timur',
    'Banten',
  ];
  const reg = regions[Math.floor(Math.random() * regions.length)];
  const ev = MARKET_EVENTS[eventId];

  const templates: Record<MarketEventId, { headline: string; detail: string }[]> = {
    normal: [
      {
        headline: `Distribusi hasil panen ${reg} lancar di ${seasonLabel}`,
        detail: `Pasokan dari Kopdes Merah Putih & pasar desa stabil. Harga jual-beli bergerak normal.`,
      },
      {
        headline: `Dapur MBG ${reg} mulai kontrak pasokan telur, susu & ikan lokal`,
        detail: `Peluang bagus untuk petani lokal memenuhi papan pesanan bergizi dengan bonus XP & Koin.`,
      },
    ],
    mafia_pupuk: [
      {
        headline: `Satgas soroti penimbunan pupuk & pakan di jalur ${reg}!`,
        detail: `Permainan oknum mafia membuat harga beli Pupuk & Pakan melonjak +50%. Olah Kompos Srintil Kambing & Bio-Gas untuk bertahan!`,
      },
      {
        headline: `Kartel distribusi pakan ternak ${reg} picu kenaikan harga +50%`,
        detail: `Petani mandiri yang mengolah jagung/rumput sendiri & menyalakan Bio-Gas tetap kebal dari lonjakan biaya.`,
      },
    ],
    tengkulak_mentah: [
      {
        headline: `Tengkulak di ${reg} tekan harga beli hasil bumi mentah -45%!`,
        detail: `Jual mentah hari ini bisa RUGI! Simpan hasil panen di Gudang atau olah di Pawon, Rumah Susu, dan Saung Asap agar tetap untung.`,
      },
      {
        headline: `Oknum tengkulak ${reg} kuasai pasar, harga gabah & ikan jatuh`,
        detail: `Produk olahan siap saji, Dapur MBG & Kopdes tetap memberi harga adil di atas modal.`,
      },
    ],
    panen_raya_anjlok: [
      {
        headline: `Banjir pasokan panen raya di ${reg}, harga mentah jatuh -48%!`,
        detail: `Petani yang terburu-buru jual mentah bakal merugi. Simpan di Gudang sambil tunggu harga pulih atau olah dulu!`,
      },
      {
        headline: `Over-supply panen serentak ${reg} tekan harga komoditas di bawah modal`,
        detail: `Saat tepat untuk memperbesar kapasitas Gudang & mengolah hasil bumi sebelum dijual.`,
      },
    ],
    ekspor_olahan: [
      {
        headline: `Kapal ekspor produk olahan Nusantara dari ${reg} tambah kuota!`,
        detail: `Keju, rendang, abon gurame, dan sosis buatan desa laris manis +45% hari ini.`,
      },
      {
        headline: `Kopdes Merah Putih ${reg} buka jalur ekspor olahan UMKM desa`,
        detail: `Nilai jual seluruh produk olahan melonjak +45% — saat tepat panen besar dari mesin olahan!`,
      },
    ],
    panen_lebaran: [
      {
        headline: `Permintaan daging, telur & ikan segar di ${reg} melonjak jelang hari raya!`,
        detail: `Harga hasil peternakan, empang, dan masakan olahan naik hingga +45%!`,
      },
      {
        headline: `Dapur MBG & katering desa ${reg} borong pasokan protein lokal`,
        detail: `Daging sapi/kambing/ayam, telur, dan ikan air tawar laku keras dengan harga premium.`,
      },
    ],
    boom_sawit: [
      {
        headline: `Harga CPO & Biodiesel B40 di pelabuhan ${reg} melesat +75%!`,
        detail: `Permintaan minyak sawit global mencetak rekor baru. Pastikan kebun sawit bebas musim trek agar panen maksimal!`,
      },
      {
        headline: `Kontrak ekspor CPO ${reg} & Biodiesel Nusantara pecah rekor!`,
        detail: `Lahan sawit yang dirawat dan dipupuk rutin menuai cuan ekspor +75% di rotasi panen kali ini.`,
      },
    ],
  };

  const list = templates[eventId];
  const pick = list[Math.floor(Math.random() * list.length)];
  const anomalyNote =
    anomaly === 'el_nino'
      ? ' (BMKG: Waspada El Niño — harga hasil bumi terdongkrak +20%!)'
      : anomaly === 'la_nina'
        ? ' (BMKG: La Niña aktif — hujan deras & empang subur +35%!)'
        : '';

  return {
    id: `news_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    dateLabel,
    emoji: ev.emoji,
    headline: pick.headline,
    detail: pick.detail + anomalyNote,
    tone: ev.tone,
  };
}

export const SELLABLE_FOR_ORDERS: ItemId[] = [
  'crop_corn',
  'crop_rice',
  'crop_tomato',
  'crop_strawberry',
  'egg',
  'milk_goat',
  'milk_cow',
  'fish_catfish',
  'fish_tilapia',
  'fish_gourami',
  'flour',
  'salted_egg',
  'yogurt',
  'cheese',
  'smoked_catfish',
  'sausage',
  'fish_nugget',
  'satay_goat',
  'rendang',
  'abon_gourami',
];

export const SPEED_MULTIPLIERS: Record<0 | 1 | 2 | 3, number> = {
  0: 0,
  1: 1,
  2: 2,
  3: 3.5,
};

export function xpForLevel(level: number): number {
  return Math.round(180 * Math.pow(1.62, level - 1));
}

export interface WeatherDef {
  id: WeatherType;
  name: string;
  emoji: string;
  effectText: string;
  cropSpeedMult: number;
  fishSpeedMult: number;
  hungerDrainMult: number;
  autoWatersCrops: boolean;
}

export const WEATHERS: Record<WeatherType, WeatherDef> = {
  sunny: {
    id: 'sunny',
    name: 'Cerah',
    emoji: '☀️',
    effectText: 'Tanaman tumbuh +10% lebih cepat saat siang.',
    cropSpeedMult: 1.1,
    fishSpeedMult: 1.0,
    hungerDrainMult: 1.0,
    autoWatersCrops: false,
  },
  cloudy: {
    id: 'cloudy',
    name: 'Berawan',
    emoji: '⛅',
    effectText: 'Udara sejuk — ternak 25% lebih awet kenyang.',
    cropSpeedMult: 1.0,
    fishSpeedMult: 1.05,
    hungerDrainMult: 0.75,
    autoWatersCrops: false,
  },
  rainy: {
    id: 'rainy',
    name: 'Hujan',
    emoji: '🌧️',
    effectText: 'Otomatis menyiram semua kebun & ikan tumbuh +15%!',
    cropSpeedMult: 1.05,
    fishSpeedMult: 1.15,
    hungerDrainMult: 0.9,
    autoWatersCrops: true,
  },
  stormy: {
    id: 'stormy',
    name: 'Hujan Deras',
    emoji: '⛈️',
    effectText: 'Kebun tersiram otomatis, ikan +25%, petani berteduh di rumah.',
    cropSpeedMult: 0.95,
    fishSpeedMult: 1.25,
    hungerDrainMult: 0.85,
    autoWatersCrops: true,
  },
};

export const HOUSE_TIERS: Record<
  HouseTier,
  { name: string; upgradeCost: number; desc: string; farmerSpeedMult: number; xpBonus: number }
> = {
  1: {
    name: 'Saung Panggung Sunda',
    upgradeCost: 0,
    desc: 'Rumah panggung bambu & genteng tanah liat khas perkebunan Nusantara.',
    farmerSpeedMult: 1.0,
    xpBonus: 0,
  },
  2: {
    name: 'Rumah Joglo Jawa',
    upgradeCost: 450,
    desc: 'Atap Joglo bertingkat & pendopo kayu jati — petani 25% lebih gesit & +5% XP!',
    farmerSpeedMult: 1.25,
    xpBonus: 0.05,
  },
  3: {
    name: 'Pendopo Agung Nusantara',
    upgradeCost: 1150,
    desc: 'Joglo megah + gapura bata merah & kolam teratai — petani 50% lebih gesit & +15% XP!',
    farmerSpeedMult: 1.5,
    xpBonus: 0.15,
  },
};

export interface LevelRankDef {
  level: number;
  title: string;
  badge: string;
  bonusCoins: number;
  bonusItem?: { itemId: ItemId; qty: number };
}

export const LEVEL_RANKS: LevelRankDef[] = [
  { level: 1, title: 'Perintis Saung', badge: '🌱', bonusCoins: 0 },
  {
    level: 2,
    title: 'Petani Muda Desa',
    badge: '🌾',
    bonusCoins: 150,
    bonusItem: { itemId: 'fert_compost', qty: 2 },
  },
  {
    level: 3,
    title: 'Juragan Longyam & Sawah',
    badge: '🏡',
    bonusCoins: 300,
    bonusItem: { itemId: 'fert_npk', qty: 2 },
  },
  {
    level: 4,
    title: 'Pionir Bio-Gas & Ternak',
    badge: '⛽',
    bonusCoins: 600,
    bonusItem: { itemId: 'fry_tilapia', qty: 2 },
  },
  {
    level: 5,
    title: 'Juragan Koperasi & Dapur MBG',
    badge: '🍱',
    bonusCoins: 1_200,
    bonusItem: { itemId: 'fert_npk', qty: 3 },
  },
  {
    level: 6,
    title: 'Perintis Perkebunan Sawit',
    badge: '🌴',
    bonusCoins: 2_500,
    bonusItem: { itemId: 'fry_gourami', qty: 2 },
  },
  {
    level: 7,
    title: 'Konglomerat Agraria',
    badge: '🚢',
    bonusCoins: 6_000,
    bonusItem: { itemId: 'fert_npk', qty: 4 },
  },
  {
    level: 8,
    title: 'Taipan CPO Nusantara',
    badge: '💎',
    bonusCoins: 15_000,
  },
  {
    level: 9,
    title: 'Miliarder Perkebunan',
    badge: '🌟',
    bonusCoins: 40_000,
  },
  {
    level: 10,
    title: 'BOS SAWIT TRILIYUNER',
    badge: '👑',
    bonusCoins: 100_000,
  },
];

export const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const MONTH_SHORT_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

/**
 * Kalender Penuh Iklim Indonesia (Tanggal, Bulan, Tahun — mulai 1 Jan 2026).
 * 1 bulan = 10 hari in-game (ditampilkan sebagai tgl 1, 4, 7, ..., 28 agar terasa realistis
 * namun musim 6 bulan Kemarau Apr–Sep & 6 bulan Penghujan Okt–Mar tetap terasa dinamis!).
 */
export function getIndonesianCalendar(day: number): {
  year: number;
  monthIndex: number; // 0..11
  monthName: string;
  monthShort: string;
  dateOfMonth: number; // 1..30
  formattedDate: string;
  season: SeasonType;
  seasonLabel: string;
  daysToNextSeason: number;
  nextSeasonLabel: string;
} {
  const DAYS_PER_MONTH = 10;
  const zeroDay = Math.max(0, day - 1);
  const totalMonths = Math.floor(zeroDay / DAYS_PER_MONTH);
  const dayInMonth = zeroDay % DAYS_PER_MONTH; // 0..9
  const dateOfMonth = Math.min(30, dayInMonth * 3 + 1);
  const year = 2026 + Math.floor(totalMonths / 12);
  const monthIndex = totalMonths % 12;
  const season: SeasonType =
    monthIndex >= 3 && monthIndex <= 8 ? 'kemarau' : 'penghujan';

  // Compute remaining in-game days until the next season transition (Apr 1 or Oct 1)
  const monthsLeft =
    season === 'kemarau'
      ? 9 - monthIndex // until Oct (index 9)
      : monthIndex < 3
        ? 3 - monthIndex // until Apr (index 3)
        : 15 - monthIndex; // Oct..Dec until next Apr
  const daysToNextSeason = monthsLeft * DAYS_PER_MONTH - dayInMonth;

  return {
    year,
    monthIndex,
    monthName: MONTH_NAMES[monthIndex],
    monthShort: MONTH_SHORT_NAMES[monthIndex],
    dateOfMonth,
    formattedDate: `${dateOfMonth} ${MONTH_SHORT_NAMES[monthIndex]} ${year}`,
    season,
    seasonLabel: season === 'kemarau' ? 'Musim Kemarau' : 'Musim Hujan',
    daysToNextSeason,
    nextSeasonLabel: season === 'kemarau' ? 'Musim Hujan (Okt)' : 'Musim Kemarau (Apr)',
  };
}

export const CLIMATE_ANOMALIES: Record<
  ClimateAnomaly,
  {
    id: ClimateAnomaly;
    name: string;
    emoji: string;
    desc: string;
    cropDroughtPenalty: number;
    fishBonusMult: number;
    marketPriceBonus: number;
  }
> = {
  normal: {
    id: 'normal',
    name: 'Normal (Netral)',
    emoji: '🌏',
    desc: 'Iklim tropis Indonesia normal: 6 bulan Hujan & 6 bulan Kemarau seimbang.',
    cropDroughtPenalty: 0.6,
    fishBonusMult: 1.0,
    marketPriceBonus: 1.0,
  },
  el_nino: {
    id: 'el_nino',
    name: 'EL NIÑO (Kemarau Ekstrem)',
    emoji: '🔥',
    desc: 'Suhu tinggi & hujan langka! Tanpa Pompa Irigasi kebun melambat -55%, tapi harga jual hasil bumi naik +20%!',
    cropDroughtPenalty: 0.45,
    fishBonusMult: 0.85,
    marketPriceBonus: 1.2,
  },
  la_nina: {
    id: 'la_nina',
    name: 'LA NIÑA (Hujan Ekstrem)',
    emoji: '🌊',
    desc: 'Curah hujan & badai sangat tinggi meski di musim kemarau! Ikan empang +35% cepat, kebun tersiram terus.',
    cropDroughtPenalty: 0.85,
    fishBonusMult: 1.35,
    marketPriceBonus: 1.05,
  },
};

export const OUTER_PARCEL_ORDER: OuterParcelId[] = [
  'west',
  'east',
  'south',
  'north',
  'west_2',
  'east_2',
  'south_2',
  'north_2',
];

export const OUTER_PARCEL_COORDS: Record<OuterParcelId, [number, number]> = {
  west: [-15.0, -2.0],
  east: [15.0, -2.0],
  south: [0.0, 13.0],
  north: [0.0, -17.0],
  west_2: [-21.0, -2.0],
  east_2: [21.0, -2.0],
  south_2: [0.0, 19.0],
  north_2: [0.0, -23.0],
};

export const OUTER_PARCEL_DEFS: Record<
  OuterParcelId,
  { name: string; unlockCost: number; palmBonusHa: number; desc: string; requires?: OuterParcelId }
> = {
  west: {
    name: 'Perluasan Barat I (+144 Kotak)',
    unlockCost: 2_800,
    palmBonusHa: 15,
    desc: 'Menyatu langsung dengan tepi barat lahan utama! Bebas bangun pabrik, kandang tambahan & jalan.',
  },
  east: {
    name: 'Perluasan Timur I (+144 Kotak)',
    unlockCost: 6_500,
    palmBonusHa: 50,
    desc: 'Menyatu langsung dengan tepi timur lahan utama! Perluas area pabrik susu/daging, garasi & blok sawit.',
  },
  south: {
    name: 'Perluasan Selatan I (+144 Kotak)',
    unlockCost: 15_000,
    palmBonusHa: 150,
    desc: 'Menyatu langsung dengan tepi selatan lahan utama menuju arah Kampung Pegawai!',
  },
  north: {
    name: 'Perluasan Utara I (+144 Kotak)',
    unlockCost: 35_000,
    palmBonusHa: 500,
    desc: 'Menyatu langsung dengan tepi utara lahan utama! Lengkapi ekspansi Ring 1 hingga 36×36 (1.296 kotak)!',
  },
  west_2: {
    name: 'Mega Wilayah Barat II (+216 Kotak)',
    unlockCost: 75_000,
    palmBonusHa: 1_200,
    requires: 'west',
    desc: 'Ekspansi wilayah besar tahap 2 ke barat! Luas lahan makin masif untuk deretan kandang & pabrik.',
  },
  east_2: {
    name: 'Mega Wilayah Timur II (+216 Kotak)',
    unlockCost: 120_000,
    palmBonusHa: 2_500,
    requires: 'east',
    desc: 'Ekspansi wilayah besar tahap 2 ke timur untuk kawasan industri peternakan & logistik!',
  },
  south_2: {
    name: 'Mega Wilayah Selatan II (+216 Kotak)',
    unlockCost: 185_000,
    palmBonusHa: 4_000,
    requires: 'south',
    desc: 'Ekspansi wilayah besar selatan yang menyambung langsung ke gerbang Kampung Rumah Pegawai!',
  },
  north_2: {
    name: 'Mega Wilayah Utara II (+216 Kotak)',
    unlockCost: 260_000,
    palmBonusHa: 8_000,
    requires: 'north',
    desc: 'Ekspansi maksimal penuh hingga 48×48 (2.304 kotak grid) — imperium agribisnis raksasa!',
  },
};

export const OUTER_USAGE_COSTS: Record<
  Exclude<OuterParcelUsage, 'empty'>,
  { name: string; emoji: string; cost: number; desc: string }
> = {
  palm: {
    name: 'Kebun Kelapa Sawit',
    emoji: '🌴',
    cost: 1_500,
    desc: 'Tanami kavling luar dengan Kelapa Sawit! Tambah hektar sawit & +30% profit CPO!',
  },
  paddy: {
    name: 'Sawah Nusantara Luas',
    emoji: '🌾',
    cost: 900,
    desc: 'Hamparan sawah otomatis yang panen Padi & Jagung melimpah secara berkala.',
  },
  aquaculture: {
    name: 'Tambak Empang Besar',
    emoji: '🐟',
    cost: 1_100,
    desc: 'Tambak ikan skala besar yang panen Nila & Gurame secara berkala.',
  },
};

export interface MarketEventDef {
  id: MarketEventId;
  title: string;
  emoji: string;
  headline: string;
  buySupplyMult: number; // multiplier harga beli pupuk & pakan
  rawSellMult: number; // multiplier jual bahan mentah
  processedSellMult: number; // multiplier jual produk olahan
  palmSellMult: number; // multiplier jual TBS/CPO/Biodiesel
  tone: 'warn' | 'good' | 'neutral';
}

export const MARKET_EVENTS: Record<MarketEventId, MarketEventDef> = {
  normal: {
    id: 'normal',
    title: 'Pasar Desa Stabil',
    emoji: '⚖️',
    headline: 'Harga jual-beli normal. Pilih momen jual yang tepat agar tidak rugi modal.',
    buySupplyMult: 1.0,
    rawSellMult: 1.0,
    processedSellMult: 1.05,
    palmSellMult: 1.0,
    tone: 'neutral',
  },
  mafia_pupuk: {
    id: 'mafia_pupuk',
    title: 'Mafia Pupuk & Pakan Menimbun!',
    emoji: '🕶️',
    headline: 'Harga beli Pupuk & Pakan naik +65%! Beli sekarang bisa bikin rugi — olah Kompos Kambing & Bio-Gas!',
    buySupplyMult: 1.65,
    rawSellMult: 0.95,
    processedSellMult: 1.1,
    palmSellMult: 1.0,
    tone: 'warn',
  },
  tengkulak_mentah: {
    id: 'tengkulak_mentah',
    title: 'Tengkulak Bermain — Harga Mentah Anjlok!',
    emoji: '🕵️',
    headline: 'Jual bahan mentah hari ini RUGI -45%! Simpan di Gudang atau olah dulu di Pawon/Pabrik!',
    buySupplyMult: 1.1,
    rawSellMult: 0.55,
    processedSellMult: 1.25,
    palmSellMult: 0.95,
    tone: 'warn',
  },
  panen_raya_anjlok: {
    id: 'panen_raya_anjlok',
    title: 'Banjir Pasokan Panen Raya (-48%)!',
    emoji: '📉',
    headline: 'Hasil tani & empang membludak di pasar, harga mentah jatuh di bawah modal! Tahan di Gudang dulu!',
    buySupplyMult: 0.95,
    rawSellMult: 0.52,
    processedSellMult: 1.15,
    palmSellMult: 1.0,
    tone: 'warn',
  },
  ekspor_olahan: {
    id: 'ekspor_olahan',
    title: 'Keran Ekspor Olahan Nusantara Dibuka!',
    emoji: '🚢',
    headline: 'Permintaan luar negeri melonjak! Harga produk olahan naik +48%.',
    buySupplyMult: 1.0,
    rawSellMult: 1.12,
    processedSellMult: 1.48,
    palmSellMult: 1.35,
    tone: 'good',
  },
  panen_lebaran: {
    id: 'panen_lebaran',
    title: 'Puncak Permintaan Hari Raya Nusantara!',
    emoji: '🎊',
    headline: 'Semua hasil ternak, ikan & olahan laris manis +45%!',
    buySupplyMult: 1.15,
    rawSellMult: 1.4,
    processedSellMult: 1.5,
    palmSellMult: 1.2,
    tone: 'good',
  },
  boom_sawit: {
    id: 'boom_sawit',
    title: 'Harga CPO & Sawit Dunia Meroket!',
    emoji: '🌴',
    headline: 'Ekspor Sawit & Biodiesel melonjak +85%! Saatnya Juragan Sawit panen cuan sultan!',
    buySupplyMult: 0.95,
    rawSellMult: 1.05,
    processedSellMult: 1.18,
    palmSellMult: 1.85,
    tone: 'good',
  },
};

export function getFarmerOutfitTier(
  level: number,
  palmHectares: number,
  coins: number
): { tier: FarmerOutfitTier; label: string; badge: string; desc: string } {
  if (level >= 7 || palmHectares >= 10 || coins >= 1_000_000) {
    return {
      tier: 'bos_sawit',
      label: 'Setelan Bos Sawit (Jas & Kacamata Hitam)',
      badge: '🕶️👑',
      desc: 'Outfit sultan otomatis terbuka saat jadi Juragan Sawit / Lv.7+!',
    };
  }
  if (level >= 4 || palmHectares >= 1) {
    return {
      tier: 'juragan',
      label: 'Batik Juragan Nusantara & Peci',
      badge: '🎩',
      desc: 'Outfit juragan desa terbuka mulai Lv.4 atau saat membuka Sawit!',
    };
  }
  return {
    tier: 'petani',
    label: 'Pakaian Petani & Caping Bambu',
    badge: '🌾',
    desc: 'Outfit perintis kebun. Naik ke Lv.4 / jadi Juragan Sawit untuk ganti outfit!',
  };
}

export const ZONE_SLOT_CENTERS: Record<ZoneSlotId, [number, number]> = {
  nw: [-6.0, -4.7],
  ne: [5.9, -4.2],
  sw: [-5.9, 4.6],
  se: [6.0, 4.5],
};

export const ZONE_LABELS: Record<ZoneKey, { name: string; emoji: string }> = {
  farm: { name: 'Perkebunan', emoji: '🌱' },
  livestock: { name: 'Peternakan', emoji: '🐄' },
  fishery: { name: 'Perikanan (Empang)', emoji: '🐟' },
  processing: { name: 'Kompleks Olahan', emoji: '🏭' },
};

export const PALM_ESTATE_POS: [number, number] = [-7.8, -10.4];

// === CITIES: SKYLINES-STYLE MEGA EXPANDABLE GRID (24x24 -> 36x36 -> up to 48x48 Unified!) ===
export const GRID_SIZE = 24;
export const GRID_EXTEND = 12; // Ring 1 = +6 cells, Ring 2 = +12 cells outward (-12..35 = 48x48 = 2.304 kotak!)
export const GRID_MIN = -GRID_EXTEND;
export const GRID_MAX = GRID_SIZE + GRID_EXTEND; // 36 (cells -12..35)
export const GRID_ORIGIN_X = -12; // Core X: -12..+12, Ring 1: -18..+18, Full 48x48 X: -24..+24
export const GRID_ORIGIN_Z = -14; // Core Z: -14..+10, Ring 1: -20..+16, Full 48x48 Z: -26..+22

export const CUSTOM_BUILDINGS: Record<CustomBuildingKind, CustomBuildingDef> = {
  warung: {
    id: 'warung',
    name: 'Warung Sembako Desa',
    emoji: '🏪',
    w: 3,
    h: 3,
    cost: 450,
    minLevel: 1,
    maxCount: 4,
    color: '#f97316',
    desc: 'Warung khas Nusantara yang menjual hasil kebun harian langsung ke warga desa.',
    effectText: '+Rp 45/hari & +3% harga jual',
    dailyCoins: 45,
    sellBonus: 0.03,
  },
  water_tower: {
    id: 'water_tower',
    name: 'Menara Toren Air',
    emoji: '💧',
    w: 2,
    h: 2,
    cost: 650,
    minLevel: 1,
    maxCount: 4,
    color: '#0ea5e9',
    desc: 'Menara distribusi air bersih untuk mempercepat pertumbuhan tanaman & tahan kemarau.',
    effectText: 'Tanaman +12% lebih cepat',
    cropSpeedBonus: 0.12,
  },
  gazebo: {
    id: 'gazebo',
    name: 'Saung Gazebo & Kolam',
    emoji: '🛖',
    w: 3,
    h: 3,
    cost: 950,
    minLevel: 2,
    maxCount: 4,
    color: '#10b981',
    desc: 'Saung santai bambu & kolam hias yang membuat petani bekerja lebih gesit.',
    effectText: 'Petani +15% lebih cepat & +Rp 35/hari',
    farmerSpeedBonus: 0.15,
    dailyCoins: 35,
  },
  mushola: {
    id: 'mushola',
    name: 'Mushola & Balai Desa',
    emoji: '🕌',
    w: 4,
    h: 4,
    cost: 1_200,
    minLevel: 2,
    maxCount: 2,
    color: '#14b8a6',
    desc: 'Pusat kebersamaan warga desa Nusantara dengan kubah hijau & serambi kayu jati.',
    effectText: '+15% XP panen & +Rp 60/hari',
    xpBonus: 0.15,
    dailyCoins: 60,
  },
  greenhouse: {
    id: 'greenhouse',
    name: 'Greenhouse Hidroponik',
    emoji: '🌿',
    w: 4,
    h: 3,
    cost: 1_850,
    minLevel: 2,
    maxCount: 4,
    color: '#84cc16',
    desc: 'Rumah kaca modern anti-kemarau yang panen otomatis sayur & buah tiap hari.',
    effectText: '+2 Tomat/Stroberi tiap hari & +8% kebun',
    cropSpeedBonus: 0.08,
    greenhouseYield: true,
  },
  solar_park: {
    id: 'solar_park',
    name: 'Kebun Panel Surya',
    emoji: '⚡',
    w: 3,
    h: 3,
    cost: 2_600,
    minLevel: 3,
    maxCount: 4,
    color: '#3b82f6',
    desc: 'Deretan panel surya energi bersih untuk mempercepat seluruh mesin pengolahan.',
    effectText: 'Mesin olahan +15% & +Rp 120/hari',
    processSpeedBonus: 0.15,
    dailyCoins: 120,
  },
  kopdes_office: {
    id: 'kopdes_office',
    name: 'Gedung Koperasi Desa',
    emoji: '🏛️',
    w: 5,
    h: 4,
    cost: 3_200,
    minLevel: 3,
    maxCount: 2,
    color: '#ef4444',
    desc: 'Kantor Kopdes Merah Putih yang memperbesar kapasitas logistik & omzet desa.',
    effectText: '+80 Kapasitas Gudang & +6% harga jual',
    storageBonus: 80,
    sellBonus: 0.06,
    dailyCoins: 180,
  },
  mbg_kitchen: {
    id: 'mbg_kitchen',
    name: 'Dapur SPPG MBG (BGN)',
    emoji: '🍱',
    w: 5,
    h: 4,
    cost: 48_000,
    minLevel: 5,
    maxCount: 2,
    color: '#1e3a8a',
    desc: 'Dapur Satuan Pelayanan Pemenuhan Gizi (Badan Gizi Nasional) bermodal besar! Dilengkapi cold-storage, ruang steril ompreng & dermaga muat Mobil Box MBG.',
    effectText: '+Rp 1.450/hari, +6% harga jual, +120 Gudang & buka rekrut Tim MBG!',
    dailyCoins: 1_450,
    sellBonus: 0.06,
    storageBonus: 120,
    dailyItems: [
      { itemId: 'uht_milk', qty: 2 },
      { itemId: 'packaged_meat', qty: 1 },
      { itemId: 'fish_nugget', qty: 1 },
    ],
  },
  truck_garage: {
    id: 'truck_garage',
    name: 'Garasi Truk Logistik',
    emoji: '🚛',
    w: 5,
    h: 3,
    cost: 5_500,
    minLevel: 4,
    maxCount: 3,
    color: '#eab308',
    desc: 'Armada truk pengangkut hasil panen & TBS sawit langsung ke pasar kota.',
    effectText: '+150 Gudang, +10% harga jual & +Rp 350/hari',
    storageBonus: 150,
    sellBonus: 0.1,
    dailyCoins: 350,
  },
  extra_chicken_coop: {
    id: 'extra_chicken_coop',
    name: 'Kandang Ayam Tambahan',
    emoji: '🐔',
    w: 4,
    h: 3,
    cost: 1_200,
    minLevel: 2,
    maxCount: 6,
    color: '#f97316',
    desc: 'Bangun kandang ayam ekstra di mana saja! Bisa punya banyak kandang & tambah kapasitas ayam!',
    effectText: '+4/+7/+10 Kapasitas Ayam & +2 Telur/hari',
    extraPenSpecies: 'chicken',
    extraPenCap: 4,
    dailyItems: [{ itemId: 'egg', qty: 2 }],
  },
  extra_goat_pen: {
    id: 'extra_goat_pen',
    name: 'Kandang Kambing & Domba Wol',
    emoji: '🐑',
    w: 4,
    h: 3,
    cost: 1_650,
    minLevel: 2,
    maxCount: 6,
    color: '#a3e635',
    desc: 'Kandang tambahan kambing & domba penghasil Bulu Wol rutin tiap hari!',
    effectText: '+3/+5/+8 Kapasitas Kambing & +2 Bulu Wol/hari',
    extraPenSpecies: 'goat',
    extraPenCap: 3,
    dailyItems: [{ itemId: 'wool', qty: 2 }],
  },
  extra_cow_barn: {
    id: 'extra_cow_barn',
    name: 'Kandang Sapi Perah Tambahan',
    emoji: '🐄',
    w: 4,
    h: 4,
    cost: 2_400,
    minLevel: 3,
    maxCount: 6,
    color: '#38bdf8',
    desc: 'Lumbung sapi perah ekstra lengkap dengan silo pakan untuk memperbanyak populasi sapi!',
    effectText: '+3/+5/+7 Kapasitas Sapi & +2 Susu Sapi/hari',
    extraPenSpecies: 'cow',
    extraPenCap: 3,
    dailyItems: [{ itemId: 'milk_cow', qty: 2 }],
  },
  wool_factory: {
    id: 'wool_factory',
    name: 'Pabrik Wol & Tekstil',
    emoji: '🧶',
    w: 4,
    h: 3,
    cost: 4_200,
    minLevel: 3,
    maxCount: 4,
    color: '#f59e0b',
    desc: 'Pabrik pemintalan wol modern — memproduksi Kain Wol Nusantara setiap hari & menaikkan omzet!',
    effectText: '+2 Kain Wol/hari, +Rp 360/hari & +6% harga jual',
    dailyCoins: 360,
    sellBonus: 0.06,
    dailyItems: [{ itemId: 'wool_fabric', qty: 2 }],
  },
  milk_factory: {
    id: 'milk_factory',
    name: 'Pabrik Susu UHT & Keju',
    emoji: '🥛',
    w: 4,
    h: 3,
    cost: 5_800,
    minLevel: 4,
    maxCount: 4,
    color: '#0ea5e9',
    desc: 'Pabrik susu pasteurisasi skala industri dengan tangki stainless — produksi Susu UHT & Keju otomatis!',
    effectText: '+2 Susu UHT & +1 Keju/hari + +Rp 420/hari',
    dailyCoins: 420,
    processSpeedBonus: 0.12,
    dailyItems: [
      { itemId: 'uht_milk', qty: 2 },
      { itemId: 'cheese', qty: 1 },
    ],
  },
  meat_factory: {
    id: 'meat_factory',
    name: 'Pabrik Daging Kemasan',
    emoji: '🥩',
    w: 4,
    h: 3,
    cost: 6_800,
    minLevel: 4,
    maxCount: 4,
    color: '#ef4444',
    desc: 'Pabrik pengolahan daging rantai dingin modern — produksi Daging Kemasan Vakum & Sosis otomatis!',
    effectText: '+2 Daging Kemasan & +1 Sosis/hari + +Rp 480/hari',
    dailyCoins: 480,
    sellBonus: 0.08,
    dailyItems: [
      { itemId: 'packaged_meat', qty: 2 },
      { itemId: 'sausage', qty: 1 },
    ],
  },
  palm_block: {
    id: 'palm_block',
    name: 'Blok Kebun Sawit Mandiri',
    emoji: '🌴',
    w: 5,
    h: 5,
    cost: 32_000,
    minLevel: 6,
    maxCount: 24,
    color: '#65a30d',
    desc: 'Hamparan 4 pohon sawit produktif — bangun berderet di wilayah perluasanmu!',
    effectText: '+5 Ha Sawit & +Rp 550/hari',
    palmHectaresBonus: 5,
    dailyCoins: 550,
  },
  boss_hq: {
    id: 'boss_hq',
    name: 'Kantor Pusat Bos Sawit',
    emoji: '🏢',
    w: 5,
    h: 4,
    cost: 250_000,
    minLevel: 8,
    maxCount: 2,
    color: '#f59e0b',
    desc: 'Menara kantor mewah kaca-emas lengkap dengan helipad khas konglomerat sawit!',
    effectText: '+Rp 4.500/hari, +8% harga jual & +250 Gudang',
    dailyCoins: 4_500,
    sellBonus: 0.08,
    storageBonus: 250,
  },
};

export const CUSTOM_BUILDING_ORDER: CustomBuildingKind[] = [
  'warung',
  'water_tower',
  'gazebo',
  'mushola',
  'greenhouse',
  'solar_park',
  'extra_chicken_coop',
  'extra_goat_pen',
  'extra_cow_barn',
  'wool_factory',
  'milk_factory',
  'meat_factory',
  'kopdes_office',
  'mbg_kitchen',
  'truck_garage',
  'palm_block',
  'boss_hq',
];

export function getCustomBuildingFootprint(
  kind: CustomBuildingKind,
  rot: 0 | 1 | 2 | 3 = 0
): { w: number; h: number } {
  const def = CUSTOM_BUILDINGS[kind];
  if (rot === 1 || rot === 3) {
    return { w: def.h, h: def.w };
  }
  return { w: def.w, h: def.h };
}

export function customBuildingWorldCenter(
  kind: CustomBuildingKind,
  gx: number,
  gz: number,
  rot: 0 | 1 | 2 | 3 = 0
): [number, number] {
  const { w, h } = getCustomBuildingFootprint(kind, rot);
  return [GRID_ORIGIN_X + gx + w / 2, GRID_ORIGIN_Z + gz + h / 2];
}

export function isCellUnlocked(
  gx: number,
  gz: number,
  outerParcels?: Record<OuterParcelId, OuterParcel>
): boolean {
  const b = getGridBounds(outerParcels);
  return gx >= b.minX && gx < b.maxX && gz >= b.minZ && gz < b.maxZ;
}

export function getGridBounds(outerParcels?: Record<OuterParcelId, OuterParcel>): {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  width: number;
  height: number;
} {
  const minX = outerParcels?.west_2?.unlocked
    ? -12
    : outerParcels?.west?.unlocked
      ? -6
      : 0;
  const maxX = outerParcels?.east_2?.unlocked
    ? 36
    : outerParcels?.east?.unlocked
      ? 30
      : GRID_SIZE;
  const minZ = outerParcels?.north_2?.unlocked
    ? -12
    : outerParcels?.north?.unlocked
      ? -6
      : 0;
  const maxZ = outerParcels?.south_2?.unlocked
    ? 36
    : outerParcels?.south?.unlocked
      ? 30
      : GRID_SIZE;
  return {
    minX,
    maxX,
    minZ,
    maxZ,
    width: maxX - minX,
    height: maxZ - minZ,
  };
}

export const FACILITY_UPGRADE_TIERS: Record<
  BuildingLevel,
  { name: string; speedMult: number; bonusYieldChance: number; desc: string }
> = {
  1: {
    name: 'Tradisional Desa',
    speedMult: 1.0,
    bonusYieldChance: 0,
    desc: 'Fasilitas pengolahan dasar khas desa Nusantara.',
  },
  2: {
    name: 'Semi-Modern Bata & Baja',
    speedMult: 1.45,
    bonusYieldChance: 0.25,
    desc: 'Desain lebih modern! Proses +45% lebih cepat & 25% peluang hasil ganda.',
  },
  3: {
    name: 'Pabrik Modern Otomatis',
    speedMult: 2.0,
    bonusYieldChance: 0.55,
    desc: 'Desain modern stainless-kaca! Proses 2x lebih cepat & 55% peluang hasil ganda!',
  },
};

export const CUSTOM_BUILDING_LEVEL_INFO: Record<
  BuildingLevel,
  { name: string; effectMult: number; costMult: number; durationSec: number }
> = {
  1: { name: 'Lv.1 Desa', effectMult: 1.0, costMult: 1.0, durationSec: 0 },
  2: { name: 'Lv.2 Modern', effectMult: 1.75, costMult: 1.6, durationSec: 120 },
  3: { name: 'Lv.3 Mewah Modern', effectMult: 2.8, costMult: 3.4, durationSec: 210 },
};

export function getFacilityUpgradeCost(fid: FacilityId, toLevel: 2 | 3): number {
  const base = Math.max(250, FACILITIES[fid].unlockCost || 300);
  return Math.round(base * (toLevel === 2 ? 1.8 : 4.2));
}

export function getCustomBuildingUpgradeCost(kind: CustomBuildingKind, toLevel: 2 | 3): number {
  const def = CUSTOM_BUILDINGS[kind];
  return Math.round(def.cost * CUSTOM_BUILDING_LEVEL_INFO[toLevel].costMult);
}

export function getUpgradeDurationSeconds(target: UpgradeTarget, toLevel: number): number {
  if (target.kind === 'house') return toLevel === 2 ? 120 : 240;
  if (target.kind === 'storage') return 60 + toLevel * 45;
  if (target.kind === 'pen') return toLevel === 2 ? 90 : 180;
  if (target.kind === 'facility') return toLevel === 2 ? 120 : 210;
  if (target.kind === 'pks') return Math.min(360, 120 + toLevel * 45);
  return toLevel === 2 ? 120 : 210;
}

export function getUpgradeBoostCost(
  task: BuildingUpgradeTask,
  mode: 'half' | 'instant'
): number {
  const ratio = Math.max(0.08, task.remainingSeconds / Math.max(1, task.durationSeconds));
  const instant = Math.max(40, Math.round(task.baseCost * 0.35 * ratio));
  if (mode === 'instant') return instant;
  return Math.max(20, Math.round(instant * 0.45));
}

export function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`;
}

export function sameUpgradeTarget(a: UpgradeTarget, b: UpgradeTarget): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'pen' && b.kind === 'pen') return a.species === b.species;
  if (a.kind === 'facility' && b.kind === 'facility') return a.id === b.id;
  if (a.kind === 'custom_building' && b.kind === 'custom_building') return a.uid === b.uid;
  return true;
}

export function findActiveUpgrade(
  activeUpgrades: BuildingUpgradeTask[] | undefined,
  target: UpgradeTarget
): BuildingUpgradeTask | undefined {
  return (activeUpgrades ?? []).find((t) => sameUpgradeTarget(t.target, target));
}

export function computeCustomBuildingBonuses(
  placed: PlacedBuilding[] = [],
  activeUpgrades: BuildingUpgradeTask[] = []
) {
  let dailyCoins = 0;
  let cropSpeedBonus = 0;
  let processSpeedBonus = 0;
  let storageBonus = 0;
  let xpBonus = 0;
  let farmerSpeedBonus = 0;
  let sellBonus = 0;
  let greenhouseCount = 0;
  const extraPenCap: Record<AnimalSpecies, number> = { chicken: 0, goat: 0, cow: 0 };
  const dailyItems: Partial<Record<ItemId, number>> = {};

  for (const pb of placed) {
    // Under construction = temporarily inactive!
    if (findActiveUpgrade(activeUpgrades, { kind: 'custom_building', uid: pb.uid })) {
      continue;
    }
    const def = CUSTOM_BUILDINGS[pb.kind];
    if (!def) continue;
    const lvl = (pb.level ?? 1) as BuildingLevel;
    const mult = CUSTOM_BUILDING_LEVEL_INFO[lvl]?.effectMult ?? 1.0;
    dailyCoins += Math.round((def.dailyCoins ?? 0) * mult);
    cropSpeedBonus += (def.cropSpeedBonus ?? 0) * mult;
    processSpeedBonus += (def.processSpeedBonus ?? 0) * mult;
    storageBonus += Math.round((def.storageBonus ?? 0) * mult);
    xpBonus += (def.xpBonus ?? 0) * mult;
    farmerSpeedBonus += (def.farmerSpeedBonus ?? 0) * mult;
    sellBonus += (def.sellBonus ?? 0) * mult;
    if (def.greenhouseYield) greenhouseCount += lvl;
    if (def.extraPenSpecies && def.extraPenCap) {
      extraPenCap[def.extraPenSpecies] += Math.round(def.extraPenCap * (lvl === 1 ? 1 : lvl === 2 ? 1.75 : 2.5));
    }
    if (def.dailyItems) {
      for (const di of def.dailyItems) {
        const addQty = Math.max(1, Math.round(di.qty * (lvl === 1 ? 1 : lvl === 2 ? 1.5 : 2.2)));
        dailyItems[di.itemId] = (dailyItems[di.itemId] ?? 0) + addQty;
      }
    }
  }
  return {
    dailyCoins,
    cropSpeedBonus: Math.min(1.0, cropSpeedBonus),
    processSpeedBonus: Math.min(1.2, processSpeedBonus),
    storageBonus,
    xpBonus: Math.min(0.6, xpBonus),
    farmerSpeedBonus: Math.min(1.2, farmerSpeedBonus),
    sellBonus: Math.min(0.65, sellBonus),
    greenhouseCount,
    extraPenCap,
    dailyItems,
  };
}

export const GRID_BUILDINGS: Record<GridBuildingId, GridBuildingDef> = {
  house: {
    id: 'house',
    name: 'Rumah Petani',
    emoji: '🏡',
    w: 5,
    h: 4,
    color: '#f59e0b',
    canRotate: true,
  },
  storage: {
    id: 'storage',
    name: 'Gudang Panen',
    emoji: '📦',
    w: 4,
    h: 3,
    color: '#fb923c',
    canRotate: true,
  },
  palm: {
    id: 'palm',
    name: 'Kebun Sawit & PKS',
    emoji: '🌴',
    w: 7,
    h: 4,
    color: '#84cc16',
    canRotate: false,
  },
  farm: {
    id: 'farm',
    name: 'Perkebunan (12 Petak)',
    emoji: '🌱',
    w: 10,
    h: 7,
    color: '#22c55e',
    canRotate: false,
  },
  livestock: {
    id: 'livestock',
    name: 'Zona Peternakan',
    emoji: '🐄',
    w: 9,
    h: 7,
    color: '#eab308',
    canRotate: false,
  },
  fishery: {
    id: 'fishery',
    name: 'Empang & Longyam',
    emoji: '🐟',
    w: 8,
    h: 7,
    color: '#38bdf8',
    canRotate: false,
  },
  processing: {
    id: 'processing',
    name: 'Kompleks Olahan',
    emoji: '🏭',
    w: 9,
    h: 7,
    color: '#a855f7',
    canRotate: false,
  },
};

export const GRID_BUILDING_ORDER: GridBuildingId[] = [
  'house',
  'storage',
  'palm',
  'farm',
  'livestock',
  'fishery',
  'processing',
];

export const DEFAULT_GRID_LAYOUT: Record<GridBuildingId, GridPlacement> = {
  palm: { gx: 1, gz: 1, rot: 0 },
  house: { gx: 13, gz: 1, rot: 0 },
  storage: { gx: 19, gz: 2, rot: 0 },
  farm: { gx: 1, gz: 6, rot: 0 },
  livestock: { gx: 13, gz: 6, rot: 0 },
  fishery: { gx: 2, gz: 15, rot: 0 },
  processing: { gx: 13, gz: 15, rot: 0 },
};

export const ROAD_STYLES: Record<
  RoadStyle,
  { id: RoadStyle; name: string; emoji: string; fillHex: string; curbHex: string; stripeHex?: string }
> = {
  stone: {
    id: 'stone',
    name: 'Batu Desa',
    emoji: '🪨',
    fillHex: '#b89b72',
    curbHex: '#7d6647',
  },
  paving: {
    id: 'paving',
    name: 'Paving Blok',
    emoji: '🧱',
    fillHex: '#94a3b8',
    curbHex: '#64748b',
  },
  asphalt: {
    id: 'asphalt',
    name: 'Aspal Sawit',
    emoji: '🛣️',
    fillHex: '#3f3f46',
    curbHex: '#27272a',
    stripeHex: '#facc15',
  },
};

export function roadTileKey(gx: number, gz: number): string {
  return `${gx},${gz}`;
}

export function parseRoadTileKey(key: string): [number, number] | null {
  const parts = key.split(',');
  if (parts.length !== 2) return null;
  const gx = Number(parts[0]);
  const gz = Number(parts[1]);
  if (!Number.isInteger(gx) || !Number.isInteger(gz)) return null;
  if (gx < GRID_MIN || gz < GRID_MIN || gx >= GRID_MAX || gz >= GRID_MAX) return null;
  return [gx, gz];
}

export function isCellOccupiedByBuilding(
  layout: Record<GridBuildingId, GridPlacement>,
  gx: number,
  gz: number,
  placedBuildings: PlacedBuilding[] = []
): string | null {
  for (const bid of GRID_BUILDING_ORDER) {
    const p = layout[bid] ?? DEFAULT_GRID_LAYOUT[bid];
    const fp = getEffectiveFootprint(bid, p.rot ?? 0);
    if (gx >= p.gx && gx < p.gx + fp.w && gz >= p.gz && gz < p.gz + fp.h) {
      return bid;
    }
  }
  for (const pb of placedBuildings) {
    const fp = getCustomBuildingFootprint(pb.kind, pb.rot);
    if (gx >= pb.gx && gx < pb.gx + fp.w && gz >= pb.gz && gz < pb.gz + fp.h) {
      return pb.uid;
    }
  }
  return null;
}

export function checkRectPlacement(
  layout: Record<GridBuildingId, GridPlacement>,
  placedBuildings: PlacedBuilding[],
  outerParcels: Record<OuterParcelId, OuterParcel> | undefined,
  gx: number,
  gz: number,
  w: number,
  h: number,
  ignoreCoreId?: GridBuildingId,
  ignoreCustomUid?: string
): { valid: boolean; outOfBounds: boolean; collidedLabel: string | null } {
  for (let dz = 0; dz < h; dz++) {
    for (let dx = 0; dx < w; dx++) {
      if (!isCellUnlocked(gx + dx, gz + dz, outerParcels)) {
        return { valid: false, outOfBounds: true, collidedLabel: null };
      }
    }
  }
  for (const otherId of GRID_BUILDING_ORDER) {
    if (otherId === ignoreCoreId) continue;
    const other = layout[otherId];
    if (!other) continue;
    const { w: ow, h: oh } = getEffectiveFootprint(otherId, other.rot ?? 0);
    const overlaps =
      gx < other.gx + ow &&
      gx + w > other.gx &&
      gz < other.gz + oh &&
      gz + h > other.gz;
    if (overlaps) {
      return { valid: false, outOfBounds: false, collidedLabel: GRID_BUILDINGS[otherId].name };
    }
  }
  for (const pb of placedBuildings) {
    if (pb.uid === ignoreCustomUid) continue;
    const { w: ow, h: oh } = getCustomBuildingFootprint(pb.kind, pb.rot);
    const overlaps =
      gx < pb.gx + ow &&
      gx + w > pb.gx &&
      gz < pb.gz + oh &&
      gz + h > pb.gz;
    if (overlaps) {
      return {
        valid: false,
        outOfBounds: false,
        collidedLabel: CUSTOM_BUILDINGS[pb.kind]?.name ?? 'Bangunan',
      };
    }
  }
  return { valid: true, outOfBounds: false, collidedLabel: null };
}

export function createDefaultRoadTiles(
  layout: Record<GridBuildingId, GridPlacement> = DEFAULT_GRID_LAYOUT
): string[] {
  const set = new Set<string>();
  const add = (gx: number, gz: number) => {
    if (gx < 0 || gz < 0 || gx >= GRID_SIZE || gz >= GRID_SIZE) return;
    if (isCellOccupiedByBuilding(layout, gx, gz)) return;
    set.add(roadTileKey(gx, gz));
  };
  // Central North-South avenue (cols 11 & 12)
  for (let gz = 1; gz <= 22; gz++) {
    add(11, gz);
    add(12, gz);
  }
  // Main East-West avenue (rows 13 & 14) + upper connector (row 5)
  for (let gx = 1; gx <= 22; gx++) {
    add(gx, 13);
    add(gx, 14);
    add(gx, 5);
  }
  return Array.from(set);
}

/**
 * Snaps any world coordinate `(wx, wz)` to the nearest guaranteed-walkable cell center
 * outside ALL buildings, zones (farm/livestock/fishery/processing/house/storage/palm),
 * and custom placed buildings — preventing any NPC, Farmer, or vehicle from ever clipping
 * into ponds, pens, plots, or structures!
 */
export function findNearestWalkablePoint(
  wx: number,
  wz: number,
  roadTiles: string[],
  layout: Record<GridBuildingId, GridPlacement>,
  placedBuildings: PlacedBuilding[] = [],
  preferRoad = false
): [number, number] {
  const clampGrid = (g: number) => Math.max(GRID_MIN, Math.min(GRID_MAX - 1, g));
  const baseGx = clampGrid(Math.floor(wx - GRID_ORIGIN_X));
  const baseGz = clampGrid(Math.floor(wz - GRID_ORIGIN_Z));
  const roadSet = new Set(roadTiles);

  const cellWorld = (gx: number, gz: number): [number, number] => [
    GRID_ORIGIN_X + gx + 0.5,
    GRID_ORIGIN_Z + gz + 0.5,
  ];

  const baseOccupied = isCellOccupiedByBuilding(layout, baseGx, baseGz, placedBuildings);
  if (!baseOccupied && (!preferRoad || roadSet.has(`${baseGx},${baseGz}`))) {
    return cellWorld(baseGx, baseGz);
  }

  let bestAny: [number, number] | null = baseOccupied ? null : cellWorld(baseGx, baseGz);
  let bestAnyDist = bestAny ? Math.hypot(bestAny[0] - wx, bestAny[1] - wz) : Infinity;
  let bestRoad: [number, number] | null =
    !baseOccupied && roadSet.has(`${baseGx},${baseGz}`) ? cellWorld(baseGx, baseGz) : null;
  let bestRoadDist = bestRoad ? Math.hypot(bestRoad[0] - wx, bestRoad[1] - wz) : Infinity;

  for (let r = 1; r <= 12; r++) {
    for (let dz = -r; dz <= r; dz++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dz) !== r) continue;
        const gx = baseGx + dx;
        const gz = baseGz + dz;
        if (gx < GRID_MIN || gx >= GRID_MAX || gz < GRID_MIN || gz >= GRID_MAX) continue;
        if (isCellOccupiedByBuilding(layout, gx, gz, placedBuildings)) continue;
        const pt = cellWorld(gx, gz);
        const d = Math.hypot(pt[0] - wx, pt[1] - wz);
        if (d < bestAnyDist) {
          bestAnyDist = d;
          bestAny = pt;
        }
        if (roadSet.has(`${gx},${gz}`) && d < bestRoadDist) {
          bestRoadDist = d;
          bestRoad = pt;
        }
      }
    }
    if (preferRoad && bestRoad) return bestRoad;
    if (!preferRoad && bestAny && (bestRoad || r >= 3)) {
      if (bestRoad && bestRoadDist <= bestAnyDist + 1.6) return bestRoad;
      return bestAny;
    }
  }

  if (bestRoad) return bestRoad;
  if (bestAny) return bestAny;
  return [wx, wz];
}

/**
 * Lightweight Dijkstra pathfinder on the expandable 48x48 grid (-12..35) so the
 * Farmer AI, NPCs, and Delivery Vehicles strictly route around ALL buildings/ponds/pens
 * and strongly prefer player-designed roads!
 */
export function computeSmartRoadWaypoints(
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number,
  roadTiles: string[],
  layout: Record<GridBuildingId, GridPlacement>,
  placedBuildings: PlacedBuilding[] = []
): [number, number][] {
  const span = GRID_MAX - GRID_MIN; // 48
  const toLocal = (g: number) => Math.max(0, Math.min(span - 1, g - GRID_MIN));
  const startGx = toLocal(Math.floor(fromX - GRID_ORIGIN_X));
  const startGz = toLocal(Math.floor(fromZ - GRID_ORIGIN_Z));
  const endGx = toLocal(Math.floor(toX - GRID_ORIGIN_X));
  const endGz = toLocal(Math.floor(toZ - GRID_ORIGIN_Z));

  if (startGx === endGx && startGz === endGz) {
    return [[toX, toZ]];
  }

  const total = span * span;
  const roadSet = new Set(roadTiles);
  const costGrid = new Float32Array(total);
  for (let lz = 0; lz < span; lz++) {
    const gz = lz + GRID_MIN;
    for (let lx = 0; lx < span; lx++) {
      const gx = lx + GRID_MIN;
      const idx = lz * span + lx;
      if (isCellOccupiedByBuilding(layout, gx, gz, placedBuildings)) {
        costGrid[idx] = 65.0; // Strictly avoid walking through ANY building, pond, pen, or crop plot!
      } else if (roadSet.has(`${gx},${gz}`)) {
        costGrid[idx] = 1.0;
      } else {
        costGrid[idx] = 2.6;
      }
    }
  }

  const dist = new Float32Array(total).fill(Infinity);
  const prev = new Int16Array(total).fill(-1);
  const visited = new Uint8Array(total);
  const startIdx = startGz * span + startGx;
  const endIdx = endGz * span + endGx;
  dist[startIdx] = 0;

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  for (let iter = 0; iter < total; iter++) {
    let u = -1;
    let best = Infinity;
    for (let i = 0; i < total; i++) {
      if (!visited[i] && dist[i] < best) {
        best = dist[i];
        u = i;
      }
    }
    if (u === -1 || u === endIdx) break;
    visited[u] = 1;
    const ux = u % span;
    const uz = Math.floor(u / span);

    for (let d = 0; d < 4; d++) {
      const nx = ux + dirs[d][0];
      const nz = uz + dirs[d][1];
      if (nx < 0 || nz < 0 || nx >= span || nz >= span) continue;
      const v = nz * span + nx;
      if (visited[v]) continue;
      const alt = dist[u] + costGrid[v];
      if (alt < dist[v]) {
        dist[v] = alt;
        prev[v] = u;
      }
    }
  }

  if (prev[endIdx] === -1) return [[toX, toZ]];

  const cellPath: [number, number][] = [];
  let cur = endIdx;
  while (cur !== -1 && cur !== startIdx) {
    cellPath.push([(cur % span) + GRID_MIN, Math.floor(cur / span) + GRID_MIN]);
    cur = prev[cur];
  }
  cellPath.reverse();

  // Keep only turning points (collinear simplification) for silky-smooth walking!
  const pts: [number, number][] = [];
  for (let i = 0; i < cellPath.length; i++) {
    const [cx, cz] = cellPath[i];
    if (i > 0 && i < cellPath.length - 1) {
      const [px, pz] = cellPath[i - 1];
      const [nx, nz] = cellPath[i + 1];
      if (cx - px === nx - cx && cz - pz === nz - cz) continue;
    }
    pts.push([GRID_ORIGIN_X + cx + 0.5, GRID_ORIGIN_Z + cz + 0.5]);
  }
  if (pts.length > 0) {
    pts[pts.length - 1] = [toX, toZ];
  } else {
    pts.push([toX, toZ]);
  }
  return pts;
}

/**
 * Strict road-ONLY BFS pathfinder for delivery vehicles:
 * ONLY traverses paved road tiles (`roadSet`) that are NOT occupied by any building.
 * Returns `null` if no continuous paved road connects `(fromGx, fromGz)` to `(toGx, toGz)` —
 * guaranteeing vehicles NEVER force off-road through grass, plots, ponds, or yards!
 */
export function computeStrictRoadOnlyPath(
  fromGx: number,
  fromGz: number,
  toGx: number,
  toGz: number,
  roadSet: Set<string>,
  layout: Record<GridBuildingId, GridPlacement>,
  placedBuildings: PlacedBuilding[] = []
): [number, number][] | null {
  const startKey = `${fromGx},${fromGz}`;
  const endKey = `${toGx},${toGz}`;
  if (!roadSet.has(startKey) || !roadSet.has(endKey)) return null;
  if (
    isCellOccupiedByBuilding(layout, fromGx, fromGz, placedBuildings) ||
    isCellOccupiedByBuilding(layout, toGx, toGz, placedBuildings)
  ) {
    return null;
  }
  if (startKey === endKey) {
    return [[GRID_ORIGIN_X + toGx + 0.5, GRID_ORIGIN_Z + toGz + 0.5]];
  }

  const queue: [number, number][] = [[fromGx, fromGz]];
  const visited = new Set<string>([startKey]);
  const parent = new Map<string, string>();
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  let head = 0;
  let found = false;
  while (head < queue.length) {
    const [cx, cz] = queue[head++];
    const cKey = `${cx},${cz}`;
    if (cKey === endKey) {
      found = true;
      break;
    }
    for (let d = 0; d < 4; d++) {
      const nx = cx + dirs[d][0];
      const nz = cz + dirs[d][1];
      const nKey = `${nx},${nz}`;
      if (visited.has(nKey)) continue;
      if (!roadSet.has(nKey)) continue;
      if (isCellOccupiedByBuilding(layout, nx, nz, placedBuildings)) continue;
      visited.add(nKey);
      parent.set(nKey, cKey);
      queue.push([nx, nz]);
    }
  }

  if (!found) return null;

  const cellPath: [number, number][] = [];
  let cur: string | undefined = endKey;
  while (cur) {
    const [xs, zs] = cur.split(',');
    cellPath.push([Number(xs), Number(zs)]);
    cur = parent.get(cur);
  }
  cellPath.reverse();

  // Keep turning points + start/end for silky smooth driving along roads
  const pts: [number, number][] = [];
  for (let i = 0; i < cellPath.length; i++) {
    const [cx, cz] = cellPath[i];
    if (i > 0 && i < cellPath.length - 1) {
      const [px, pz] = cellPath[i - 1];
      const [nx, nz] = cellPath[i + 1];
      if (cx - px === nx - cx && cz - pz === nz - cz) continue;
    }
    pts.push([GRID_ORIGIN_X + cx + 0.5, GRID_ORIGIN_Z + cz + 0.5]);
  }
  return pts;
}

export function getEffectiveFootprint(
  id: GridBuildingId,
  rot: 0 | 1 | 2 | 3 = 0
): { w: number; h: number } {
  const def = GRID_BUILDINGS[id];
  if (def.canRotate && (rot === 1 || rot === 3)) {
    return { w: def.h, h: def.w };
  }
  return { w: def.w, h: def.h };
}

export function gridToWorldCenter(
  id: GridBuildingId,
  placement: GridPlacement
): [number, number] {
  const { w, h } = getEffectiveFootprint(id, placement.rot ?? 0);
  return [
    GRID_ORIGIN_X + placement.gx + w / 2,
    GRID_ORIGIN_Z + placement.gz + h / 2,
  ];
}

export function worldToGridOrigin(
  id: GridBuildingId,
  worldX: number,
  worldZ: number,
  rot: 0 | 1 | 2 | 3 = 0,
  outerParcels?: Record<OuterParcelId, OuterParcel>
): { gx: number; gz: number } {
  const { w, h } = getEffectiveFootprint(id, rot);
  const b = getGridBounds(outerParcels);
  const rawGx = Math.round(worldX - GRID_ORIGIN_X - w / 2);
  const rawGz = Math.round(worldZ - GRID_ORIGIN_Z - h / 2);
  return {
    gx: Math.max(b.minX, Math.min(b.maxX - w, rawGx)),
    gz: Math.max(b.minZ, Math.min(b.maxZ - h, rawGz)),
  };
}

export function worldToRectGridOrigin(
  w: number,
  h: number,
  worldX: number,
  worldZ: number,
  outerParcels?: Record<OuterParcelId, OuterParcel>
): { gx: number; gz: number } {
  const b = getGridBounds(outerParcels);
  const rawGx = Math.round(worldX - GRID_ORIGIN_X - w / 2);
  const rawGz = Math.round(worldZ - GRID_ORIGIN_Z - h / 2);
  return {
    gx: Math.max(b.minX, Math.min(b.maxX - w, rawGx)),
    gz: Math.max(b.minZ, Math.min(b.maxZ - h, rawGz)),
  };
}

export function checkGridPlacement(
  layout: Record<GridBuildingId, GridPlacement>,
  id: GridBuildingId,
  gx: number,
  gz: number,
  rot: 0 | 1 | 2 | 3 = 0,
  placedBuildings: PlacedBuilding[] = [],
  outerParcels?: Record<OuterParcelId, OuterParcel>
): { valid: boolean; outOfBounds: boolean; collidedWith: string | null } {
  const { w, h } = getEffectiveFootprint(id, rot);
  const res = checkRectPlacement(
    layout,
    placedBuildings,
    outerParcels,
    gx,
    gz,
    w,
    h,
    id,
    undefined
  );
  return {
    valid: res.valid,
    outOfBounds: res.outOfBounds,
    collidedWith: res.collidedLabel,
  };
}

export function buildGridLayoutFromLegacy(
  zoneLayout: Record<ZoneKey, ZoneSlotId>,
  houseSlot: HouseSlotId = 'north_east'
): Record<GridBuildingId, GridPlacement> {
  const slotCoords: Record<ZoneSlotId, { gx: number; gz: number }> = {
    nw: { gx: 1, gz: 6 },
    ne: { gx: 13, gz: 6 },
    sw: { gx: 2, gz: 15 },
    se: { gx: 13, gz: 15 },
  };
  const houseMap: Record<HouseSlotId, { gx: number; gz: number }> = {
    north_east: { gx: 13, gz: 1 },
    north_west: { gx: 8, gz: 1 },
    south_east: { gx: 18, gz: 20 },
    south_west: { gx: 1, gz: 20 },
  };
  return {
    palm: { ...DEFAULT_GRID_LAYOUT.palm },
    storage: { ...DEFAULT_GRID_LAYOUT.storage },
    house: { ...(houseMap[houseSlot] ?? DEFAULT_GRID_LAYOUT.house), rot: 0 },
    farm: { ...slotCoords[zoneLayout.farm], rot: 0 },
    livestock: { ...slotCoords[zoneLayout.livestock], rot: 0 },
    fishery: { ...slotCoords[zoneLayout.fishery], rot: 0 },
    processing: { ...slotCoords[zoneLayout.processing], rot: 0 },
  };
}

export function computeZoneWorldCoords(
  layout: Record<ZoneKey, ZoneSlotId>,
  houseSlot: HouseSlotId = 'north_east',
  gridLayout?: Record<GridBuildingId, GridPlacement>
) {
  const gl = gridLayout ?? buildGridLayoutFromLegacy(layout, houseSlot);
  const [fx, fz] = gridToWorldCenter('farm', gl.farm ?? DEFAULT_GRID_LAYOUT.farm);
  const [lx, lz] = gridToWorldCenter('livestock', gl.livestock ?? DEFAULT_GRID_LAYOUT.livestock);
  const [px, pz] = gridToWorldCenter('fishery', gl.fishery ?? DEFAULT_GRID_LAYOUT.fishery);
  const [ox, oz] = gridToWorldCenter('processing', gl.processing ?? DEFAULT_GRID_LAYOUT.processing);
  const houseP = gl.house ?? DEFAULT_GRID_LAYOUT.house;
  const [hx, hz] = gridToWorldCenter('house', houseP);
  const [sx, sz] = gridToWorldCenter('storage', gl.storage ?? DEFAULT_GRID_LAYOUT.storage);
  const [palmx, palmz] = gridToWorldCenter('palm', gl.palm ?? DEFAULT_GRID_LAYOUT.palm);

  const rotAngle = ((houseP.rot ?? 0) * Math.PI) / 2;
  const porchDx = Math.sin(rotAngle) * 2.2;
  const porchDz = Math.cos(rotAngle) * 2.2;
  const housePorch: [number, number] = [
    Math.max(-11.2, Math.min(11.2, hx + porchDx)),
    Math.max(-13.2, Math.min(9.2, hz + porchDz)),
  ];

  return {
    housePos: [hx, hz] as [number, number],
    housePorch,
    houseRot: rotAngle,
    storagePos: [sx, sz] as [number, number],
    storageRot: (((gl.storage ?? DEFAULT_GRID_LAYOUT.storage).rot ?? 0) * Math.PI) / 2,
    palmPos: [palmx, palmz] as [number, number],
    farmCenter: [fx, fz] as [number, number],
    livestockCenter: [lx, lz] as [number, number],
    fisheryCenter: [px, pz] as [number, number],
    processingCenter: [ox, oz] as [number, number],
    plots: Array.from({ length: 12 }, (_, idx): [number, number] => {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      return [fx - 3.3 + col * 2.2, fz - 2.2 + row * 2.2];
    }),
    pens: {
      chicken: { x: lx - 2.2, z: lz - 1.9, w: 3.8, d: 3.0 },
      goat: { x: lx + 2.2, z: lz - 1.9, w: 3.8, d: 3.0 },
      cow: { x: lx, z: lz + 1.8, w: 8.2, d: 3.1 },
    } as Record<AnimalSpecies, { x: number; z: number; w: number; d: number }>,
    ponds: [
      [px - 2.1, pz - 1.7],
      [px + 2.1, pz - 1.7],
      [px - 2.1, pz + 1.8],
      [px + 2.1, pz + 1.8],
    ] as [number, number][],
    facilities: {
      mill: [ox - 3.0, oz - 1.8],
      composter: [ox, oz - 1.8],
      kitchen: [ox + 3.0, oz - 1.8],
      dairy: [ox - 2.6, oz + 1.7],
      smokehouse: [ox + 0.3, oz + 1.7],
      biogas: [ox + 3.1, oz + 1.7],
      pks: [palmx + 3.4, palmz + 0.2],
    } as Record<FacilityId, [number, number]>,
  };
}

export function getLevelRank(level: number): LevelRankDef {
  const idx = Math.min(LEVEL_RANKS.length - 1, Math.max(0, level - 1));
  return LEVEL_RANKS[idx];
}

export const STORY_QUESTS: QuestDef[] = [
  {
    id: 'q_panen_perdana',
    chapter: 1,
    title: 'Panen Perdana Nusantara',
    subtitle: 'Panen minimal 4 hasil perkebunan dari petak sawah.',
    emoji: '🌾',
    rewardCoins: 250,
    rewardXp: 40,
    rewardItems: { fert_compost: 2, seed_rice: 2 },
  },
  {
    id: 'q_kokok_pagi',
    chapter: 2,
    title: 'Suara Kokok Pagi Desa',
    subtitle: 'Punya minimal 3 ekor Ayam dan kumpulkan 3 hasil ternak.',
    emoji: '🐔',
    rewardCoins: 320,
    rewardXp: 50,
    rewardItems: { feed_poultry: 3, feed_livestock: 2 },
  },
  {
    id: 'q_empang_makmur',
    chapter: 3,
    title: 'Empang Desa Makmur',
    subtitle: 'Panen minimal 4 ekor ikan dari empang perikanan.',
    emoji: '🐟',
    rewardCoins: 380,
    rewardXp: 60,
    rewardItems: { fry_tilapia: 2, feed_fish: 3 },
  },
  {
    id: 'q_lumbung_olah',
    chapter: 4,
    title: 'Kemandirian Lumbung & Kompos',
    subtitle: 'Olah minimal 3 produk (tepung, pakan, pupuk kompos, atau masakan).',
    emoji: '⚙️',
    rewardCoins: 450,
    rewardXp: 70,
    rewardItems: { fert_npk: 2 },
  },
  {
    id: 'q_pawon_nusantara',
    chapter: 5,
    title: 'Aroma Pawon Nusantara',
    subtitle: 'Bangun minimal 1 fasilitas olahan baru (Dapur, Rumah Susu, atau Rumah Asap).',
    emoji: '🍳',
    rewardCoins: 560,
    rewardXp: 85,
    rewardItems: { seed_tomato: 3, fert_npk: 1 },
  },
  {
    id: 'q_kandang_juragan',
    chapter: 6,
    title: 'Kandang Sapi Juragan',
    subtitle: 'Miliki minimal 1 ekor Sapi & perluas minimal 6 petak perkebunan.',
    emoji: '🐄',
    rewardCoins: 800,
    rewardXp: 120,
    rewardItems: { fry_gourami: 2, feed_livestock: 4 },
  },
  {
    id: 'q_joglo_impian',
    chapter: 7,
    title: 'Bangun Rumah Joglo & Longyam',
    subtitle: 'Upgrade Rumah ke Joglo Jawa (Lv.2) & pasang 1 Kolam Longyam (Ayam di atas Empang).',
    emoji: '🏡',
    rewardCoins: 1200,
    rewardXp: 180,
    rewardItems: { fert_npk: 3, seed_strawberry: 2 },
  },
  {
    id: 'q_biogas_mandiri',
    chapter: 8,
    title: 'Energi Bio-Gas Kotoran Sapi',
    subtitle: 'Capai Lv.4, bangun Reaktor Bio-Gas, dan produksi 1 Tabung Bio-Gas dari kotoran sapi.',
    emoji: '⛽',
    rewardCoins: 2500,
    rewardXp: 240,
    rewardItems: { fert_npk: 4 },
  },
  {
    id: 'q_bos_sawit_awal',
    chapter: 9,
    title: 'Ekspansi Hektaran Kelapa Sawit',
    subtitle: 'Buka Perkebunan Sawit (Lv.5) & perluas hingga minimal 100 Hektar sawit!',
    emoji: '🌴',
    rewardCoins: 1_500_000,
    rewardXp: 450,
  },
  {
    id: 'q_triliyuner_sawit',
    chapter: 10,
    title: 'BOS SAWIT TRILIYUNER NUSANTARA',
    subtitle: 'Punya minimal 10.000 Hektar sawit & capai kekayaan Rp 1 Triliun!',
    emoji: '👑',
    rewardCoins: 100_000_000_000,
    rewardXp: 1000,
  },
];

export const DAILY_QUESTS: QuestDef[] = [
  {
    id: 'dq_kebun',
    title: 'Gotong Royong Pagi',
    subtitle: 'Panen 3 hasil kebun pada hari ini.',
    emoji: '🌱',
    isDaily: true,
    rewardCoins: 160,
    rewardXp: 28,
    rewardItems: { fert_compost: 1 },
  },
  {
    id: 'dq_olah',
    title: 'Pawon Desa Produktif',
    subtitle: 'Olah 2 produk di fasilitas pengolahan hari ini.',
    emoji: '🔥',
    isDaily: true,
    rewardCoins: 210,
    rewardXp: 35,
  },
  {
    id: 'dq_order',
    title: 'Pasokan Pasar Nusantara',
    subtitle: 'Kirim 1 Pesanan Pelanggan hari ini.',
    emoji: '📋',
    isDaily: true,
    rewardCoins: 270,
    rewardXp: 45,
    rewardItems: { fert_npk: 1 },
  },
];

export const HOUSE_ROOF_COLORS = [
  { id: 'terracotta', name: 'Merah Bata', hex: '#c2410c' },
  { id: 'sage', name: 'Hijau Sage', hex: '#3f6212' },
  { id: 'ocean', name: 'Biru Laut', hex: '#1d4ed8' },
  { id: 'honey', name: 'Kuning Madu', hex: '#d97706' },
  { id: 'slate', name: 'Abu Modern', hex: '#334155' },
  { id: 'plum', name: 'Ungu Elegan', hex: '#6d28d9' },
];

export const HOUSE_WALL_COLORS = [
  { id: 'cream', name: 'Krem Hangat', hex: '#f5ebe0' },
  { id: 'white', name: 'Putih Bersih', hex: '#f8fafc' },
  { id: 'cedar', name: 'Kayu Cedar', hex: '#b07d4f' },
  { id: 'mint', name: 'Pastel Mint', hex: '#d1fae5' },
  { id: 'stone', name: 'Batu Hangat', hex: '#d6d3d1' },
  { id: 'peach', name: 'Terakota Muda', hex: '#fed7aa' },
];

export const FARMER_SHIRT_COLORS = [
  { id: 'amber', name: 'Oranye', hex: '#d97706' },
  { id: 'denim', name: 'Biru', hex: '#2563eb' },
  { id: 'emerald', name: 'Hijau', hex: '#16a34a' },
  { id: 'crimson', name: 'Merah', hex: '#dc2626' },
  { id: 'violet', name: 'Ungu', hex: '#7c3aed' },
];

export const HOUSE_DECORS: Record<
  HouseDecorId,
  { name: string; emoji: string; cost: number; desc: string }
> = {
  flowers: {
    name: 'Taman Bunga Depan',
    emoji: '🌷',
    cost: 0,
    desc: 'Hamparan bunga warna-warni di halaman rumah (Gratis!).',
  },
  fence: {
    name: 'Pagar Putih & Kotak Surat',
    emoji: '📮',
    cost: 100,
    desc: 'Pagar halaman estetik lengkap dengan kotak surat merah.',
  },
  lanterns: {
    name: 'Lampu Taman Hangat',
    emoji: '🏮',
    cost: 140,
    desc: 'Lampu taman yang menyala hangat saat sore, malam, dan hujan.',
  },
  sakura_bench: {
    name: 'Pohon Sakura & Bangku',
    emoji: '🌸',
    cost: 240,
    desc: 'Sudut santai petani dengan pohon sakura mekar.',
  },
  solar: {
    name: 'Panel Surya Atap',
    emoji: '☀️',
    cost: 340,
    desc: 'Energi hijau — mempercepat seluruh mesin olahan +20%!',
  },
};

export const DEFAULT_ZONE_LAYOUT: Record<ZoneKey, ZoneSlotId> = {
  farm: 'nw',
  livestock: 'ne',
  fishery: 'sw',
  processing: 'se',
};

export const WORLD_COORDS = computeZoneWorldCoords(DEFAULT_ZONE_LAYOUT);

// ============================================================
// SISTEM SDM / REKRUT PEGAWAI & KAMPUNG RUMAH PEGAWAI
// ============================================================
export interface StaffRoleDef {
  role: StaffRoleId;
  title: string;
  defaultName: string;
  emoji: string;
  hireCost: number;
  monthlySalary: number;
  minLevel: number;
  dutySummary: string;
  accentHex: string;
  requiresBuilding?: CustomBuildingKind;
  dailyCoins?: number;
  sellBonus?: number;
  processSpeedBonus?: number;
}

export const STAFF_ROLES: Record<StaffRoleId, StaffRoleDef> = {
  kebun: {
    role: 'kebun',
    title: 'Mandor Perkebunan',
    defaultName: 'Kang Budi Santoso',
    emoji: '🧑‍🌾',
    hireCost: 350,
    monthlySalary: 420,
    minLevel: 1,
    dutySummary: 'Otomatis menyiram petak kering & memanen tanaman kebun siap panen.',
    accentHex: '#16a34a',
  },
  ternak: {
    role: 'ternak',
    title: 'Perawat Peternakan',
    defaultName: 'Kang Asep Gunawan',
    emoji: '🐄',
    hireCost: 480,
    monthlySalary: 540,
    minLevel: 2,
    dutySummary: 'Otomatis memberi pakan ternak lapar & mengambil telur, susu, dan pupuk kandang.',
    accentHex: '#d97706',
  },
  empang: {
    role: 'empang',
    title: 'Teknisi Empang & Longyam',
    defaultName: 'Mas Hendro Wijaya',
    emoji: '🐟',
    hireCost: 520,
    monthlySalary: 580,
    minLevel: 2,
    dutySummary: 'Otomatis menebar pelet ikan & memanen ikan serta ayam/telur Longyam.',
    accentHex: '#0284c7',
  },
  olahan: {
    role: 'olahan',
    title: 'Operator Pabrik & Bio-Gas',
    defaultName: 'Pak Slamet Raharjo',
    emoji: '👷',
    hireCost: 750,
    monthlySalary: 720,
    minLevel: 3,
    dutySummary: 'Otomatis mengambil hasil olahan selesai & mempercepat semua mesin +15%.',
    accentHex: '#2563eb',
  },
  logistik: {
    role: 'logistik',
    title: 'Koordinator Pasar & Kavling',
    defaultName: 'Ibu Rina Kartika',
    emoji: '💼',
    hireCost: 1100,
    monthlySalary: 950,
    minLevel: 4,
    dutySummary: 'Otomatis panen kavling luar & menaikkan semua harga jual produk +8%.',
    accentHex: '#ca8a04',
  },
  sawit: {
    role: 'sawit',
    title: 'Manajer Perkebunan Sawit',
    defaultName: 'Kang Dedi Kurniawan',
    emoji: '🌴',
    hireCost: 2200,
    monthlySalary: 1650,
    minLevel: 5,
    dutySummary: 'Otomatis merawat/memupuk kebun sawit agar bebas musim trek & panen TBS.',
    accentHex: '#65a30d',
  },
  mbg_chef: {
    role: 'mbg_chef',
    title: 'Kepala Juru Masak Dapur MBG',
    defaultName: 'Chef Wahyu Pratama',
    emoji: '👨‍🍳',
    hireCost: 3_600,
    monthlySalary: 2_200,
    minLevel: 5,
    requiresBuilding: 'mbg_kitchen',
    dailyCoins: 450,
    processSpeedBonus: 0.1,
    dutySummary: 'Memasak porsi makan bergizi harian di Dapur SPPG (+Rp 450/hari & +10% kecepatan olah dapur).',
    accentHex: '#1d4ed8',
  },
  mbg_driver: {
    role: 'mbg_driver',
    title: 'Supir & Kurir Mobil Box MBG',
    defaultName: 'Mas Dani Saputra',
    emoji: '🚐',
    hireCost: 3_000,
    monthlySalary: 1_900,
    minLevel: 5,
    requiresBuilding: 'mbg_kitchen',
    sellBonus: 0.05,
    dailyCoins: 350,
    dutySummary: 'Mengantar paket MBG dengan Mobil Box BGN ke sekolah, otomatis kirim Pesanan MBG siap & +5% harga jual!',
    accentHex: '#0369a1',
  },
  mbg_washer: {
    role: 'mbg_washer',
    title: 'Petugas Cuci & Steril Ompreng MBG',
    defaultName: 'Mbak Siti Nurhaliza',
    emoji: '🫧',
    hireCost: 2_400,
    monthlySalary: 1_500,
    minLevel: 5,
    requiresBuilding: 'mbg_kitchen',
    dailyCoins: 300,
    dutySummary: 'Mencuci, mensterilkan & menata ulang ompreng stainless MBG setiap hari (+Rp 300/hari insentif higienitas & jaga morale).',
    accentHex: '#0891b2',
  },
  mbg_nutritionist: {
    role: 'mbg_nutritionist',
    title: 'Ahli Gizi & QC Pangan MBG',
    defaultName: 'dr. Nisa Rahmawati',
    emoji: '🥗',
    hireCost: 4_800,
    monthlySalary: 2_800,
    minLevel: 6,
    requiresBuilding: 'mbg_kitchen',
    dailyCoins: 650,
    sellBonus: 0.06,
    dutySummary: 'Menyusun standar gizi BGN & audit mutu Dapur SPPG (+Rp 650/hari subsidi mutu & +6% harga jual semua produk!).',
    accentHex: '#15803d',
  },
};

export const NPC_HOUSING_BONUS_COST = 450;

// 10 Kavling Perkampungan Pegawai di sepanjang sisi Selatan luar batas penuh 48x48 (z = +25.4, zero collision!)
export const NPC_HOUSE_VILLAGE_SLOTS: [number, number][] = [
  [-15.75, 25.4],
  [-12.25, 25.4],
  [-8.75, 25.4],
  [-5.25, 25.4],
  [-1.75, 25.4],
  [1.75, 25.4],
  [5.25, 25.4],
  [8.75, 25.4],
  [12.25, 25.4],
  [15.75, 25.4],
];

// ============================================================
// TEKNOLOGI SMART FARMING & IOT NUSANTARA
// ============================================================
export interface IotTechDef {
  id: IotTechId;
  name: string;
  emoji: string;
  minLevel: number;
  cost: number;
  shortTag: string;
  desc: string;
  visual3d: string;
}

export const IOT_TECHS: Record<IotTechId, IotTechDef> = {
  smart_irrigation: {
    id: 'smart_irrigation',
    name: 'Smart Irigasi & Sensor Tanah IoT',
    emoji: '📡',
    minLevel: 2,
    cost: 1200,
    shortTag: 'Auto-Siram + Kebal Kemarau',
    desc: 'Sensor kelembapan IoT menyiram seluruh kebun otomatis & menghilangkan penalti kekeringan saat Kemarau/El Nino.',
    visual3d: 'Tiang sensor kelembapan LED cyan otomatis muncul di setiap blok perkebunan.',
  },
  agri_drone: {
    id: 'agri_drone',
    name: 'Drone Pertanian & Pemantau Sawit',
    emoji: '🛸',
    minLevel: 3,
    cost: 2800,
    shortTag: 'Panen Kebun & Sawit +25%',
    desc: 'Drone otonom memindai hama, menyemprot pupuk presisi, dan mempercepat tumbuh tanaman & sawit +25%.',
    visual3d: 'Drone Quadcopter 3D terbang berpatroli dengan sinar pemindai laser hijau di atas kebun!',
  },
  auto_feeder_iot: {
    id: 'auto_feeder_iot',
    name: 'Smart Feeder & Sensor Ternak/Empang',
    emoji: '🤖',
    minLevel: 3,
    cost: 2400,
    shortTag: 'Ternak & Ikan +20% Cepat',
    desc: 'Pakan otomatis & sensor kualitas air IoT menjaga ternak dan empang selalu optimal (+20% kecepatan produksi).',
    visual3d: 'Beacon telemetri pintar LED hijau dipasang di kandang ternak & empang Longyam.',
  },
  smart_grid_iot: {
    id: 'smart_grid_iot',
    name: 'AI Smart Grid Energi & Bio-Gas',
    emoji: '⚡',
    minLevel: 4,
    cost: 4200,
    shortTag: 'Mesin Pengolahan +30%',
    desc: 'Jaringan energi pintar menghubungkan Panel Surya & Bio-Gas untuk mempercepat semua pabrik pengolahan +30%.',
    visual3d: 'Menara relay Smart Grid berdenyut cyan di kompleks pengolahan.',
  },
  ai_market_bot: {
    id: 'ai_market_bot',
    name: 'AI Market Radar & Anti-Mafia',
    emoji: '🧠',
    minLevel: 5,
    cost: 6500,
    shortTag: 'Harga Jual +12% & Tangkal Mafia',
    desc: 'Algoritma AI memprediksi fluktuasi komoditas, menaikkan harga jual +12%, dan meredam anjlok harga mafia hingga 50%.',
    visual3d: 'Antena satelit radar AI aktif memantau pasar komoditas Nusantara.',
  },
};

export const DEFAULT_IOT_UNLOCKED: Record<IotTechId, boolean> = {
  smart_irrigation: false,
  agri_drone: false,
  auto_feeder_iot: false,
  smart_grid_iot: false,
  ai_market_bot: false,
};

// ============================================================
// OTOMASI LEVEL TINGGI & TTD KONTRAK PERUSAHAAN NUSANTARA
// ============================================================
export const AUTO_PLANT_MIN_LEVEL = 5;
export const AUTO_SELL_MIN_LEVEL = 6;

export const DEFAULT_AUTOMATION_CONFIG: AutomationConfig = {
  autoPlantEnabled: false,
  autoPlantCrop: 'corn',
  autoPlantUseFert: true,
  autoRestockFishEnabled: false,
  autoRestockFishSpecies: 'catfish',
  autoSellEnabled: false,
  autoSellKeepBuffer: 5,
  signedContracts: [],
  contractProgress: {},
  contractRevenueTotal: 0,
  contractPenaltyTotal: 0,
  contractShipmentsCount: 0,
};

export const CORPORATE_CONTRACT_ORDER: CorporateContractId[] = [
  'pt_bulog_pangan',
  'pt_indolakto_ternak',
  'pt_bahari_ikan',
  'pt_indofood_olahan',
  'pt_wilmar_sawit',
];

export const CORPORATE_CONTRACTS: Record<CorporateContractId, CorporateContractDef> = {
  pt_bulog_pangan: {
    id: 'pt_bulog_pangan',
    companyName: 'PT Bulog & Pangan Nusantara',
    sectorLabel: 'Hasil Bumi & Perkebunan',
    emoji: '🌾',
    category: 'crop',
    minLevel: 6,
    signFee: 12_000,
    priceBonus: 0.12,
    cycleDays: 7,
    cycleTargetQty: 15,
    slaBonus: 2_500,
    penaltyFee: 4_500,
    accentHex: '#22c55e',
    desc: 'Menyerap otomatis seluruh surplus hasil panen ladang (Jagung, Padi, Tomat, Stroberi, Rumput) dengan bonus +12%. Target 15 item/7 hari!',
  },
  pt_indolakto_ternak: {
    id: 'pt_indolakto_ternak',
    companyName: 'PT Indolakto & Agro Ternak Raya',
    sectorLabel: 'Hasil Peternakan & Wol',
    emoji: '🐄',
    category: 'livestock_product',
    minLevel: 6,
    signFee: 20_000,
    priceBonus: 0.14,
    cycleDays: 7,
    cycleTargetQty: 12,
    slaBonus: 4_000,
    penaltyFee: 7_500,
    accentHex: '#f59e0b',
    desc: 'Suplai rutin Telur, Susu Sapi/Kambing, Daging & Bulu Wol (+14% bonus; kotoran kompos aman!). Target 12 item/7 hari!',
  },
  pt_bahari_ikan: {
    id: 'pt_bahari_ikan',
    companyName: 'PT Perikanan Bahari Nusantara',
    sectorLabel: 'Hasil Empang & Perikanan',
    emoji: '🐟',
    category: 'fish',
    minLevel: 6,
    signFee: 18_000,
    priceBonus: 0.13,
    cycleDays: 7,
    cycleTargetQty: 10,
    slaBonus: 3_500,
    penaltyFee: 6_500,
    accentHex: '#0ea5e9',
    desc: 'Pengiriman otomatis ikan segar (Lele, Nila, Gurame, Patin, Bandeng, Udang, Arwana) ke pasar ekspor dingin (+13%). Target 10 item/7 hari!',
  },
  pt_indofood_olahan: {
    id: 'pt_indofood_olahan',
    companyName: 'PT Indofood & Distribusi Nasional',
    sectorLabel: 'Produk Olahan Pabrik',
    emoji: '🏭',
    category: 'processed',
    minLevel: 7,
    signFee: 38_000,
    priceBonus: 0.16,
    cycleDays: 7,
    cycleTargetQty: 8,
    slaBonus: 7_500,
    penaltyFee: 14_000,
    accentHex: '#a855f7',
    desc: 'Kontrak offtake pabrik untuk Tepung, Keju, Susu UHT, Sosis, Daging Kemasan, Kain Wol, Abon & Presto (+16%). Target 8 item/7 hari!',
  },
  pt_wilmar_sawit: {
    id: 'pt_wilmar_sawit',
    companyName: 'PT Wilmar & Sinarmas Ekspor CPO',
    sectorLabel: 'Sawit, CPO & Biodiesel',
    emoji: '🌴',
    category: 'palm',
    minLevel: 8,
    signFee: 85_000,
    priceBonus: 0.18,
    cycleDays: 7,
    cycleTargetQty: 6,
    slaBonus: 18_000,
    penaltyFee: 32_000,
    accentHex: '#84cc16',
    desc: 'Kontrak ekspor pelabuhan utama untuk TBS Sawit, Minyak CPO & Biodiesel dengan premi +18%. Target 6 item/7 hari!',
  },
};

export const NON_AUTOSELL_ITEMS = new Set<string>([
  'manure',
  'goat_manure',
  'cow_manure',
]);

export const DEFAULT_FINANCE_STATS = {
  totalSalesRevenue: 0,
  totalOrderRevenue: 0,
  totalPassiveRevenue: 0,
  totalPurchaseExpense: 0,
  totalBuildExpense: 0,
  totalSalaryExpense: 0,
  salesCount: 0,
  salaryPaymentsCount: 0,
  todayIncome: 0,
  todayExpense: 0,
  curMonthIncome: 0,
  curMonthExpense: 0,
  curMonthSalary: 0,
  curYearIncome: 0,
  curYearExpense: 0,
  curYearSalary: 0,
  history: [] as { day: number; label: string; income: number; expense: number; net: number }[],
  monthlyHistory: [] as {
    key: string;
    label: string;
    income: number;
    expense: number;
    salaryExpense: number;
    net: number;
  }[],
  annualReports: [] as {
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
  }[],
};

/** Returns all facilities, buildings, staff, IoT techs & major systems newly unlocked at exact target level! */
export function getLevelUnlocks(level: number): LevelUpUnlockItem[] {
  const list: LevelUpUnlockItem[] = [];
  if (level === LONGYAM_UNLOCK_LEVEL) {
    list.push({
      emoji: '🐔',
      name: 'Sistem Terpadu Longyam (Ayam di atas Empang)',
      category: 'Perikanan',
    });
  }
  if (level === PALM_UNLOCK_LEVEL) {
    list.push({
      emoji: '🌴',
      name: 'Imperium Perkebunan Kelapa Sawit & Pabrik CPO',
      category: 'Ekspansi Sawit',
    });
  }
  (Object.keys(FACILITIES) as FacilityId[]).forEach((fid) => {
    const f = FACILITIES[fid];
    if (f.minLevel === level && fid !== 'pks') {
      list.push({ emoji: f.emoji, name: f.name, category: 'Fasilitas Olahan' });
    }
  });
  (Object.keys(CUSTOM_BUILDINGS) as CustomBuildingKind[]).forEach((kind) => {
    const b = CUSTOM_BUILDINGS[kind];
    if (b.minLevel === level) {
      list.push({ emoji: b.emoji, name: b.name, category: 'Bangunan Desa' });
    }
  });
  (Object.keys(STAFF_ROLES) as StaffRoleId[]).forEach((role) => {
    const st = STAFF_ROLES[role];
    if (st.minLevel === level) {
      list.push({ emoji: st.emoji, name: st.title, category: 'Rekrut Pegawai' });
    }
  });
  (Object.keys(IOT_TECHS) as IotTechId[]).forEach((tid) => {
    const t = IOT_TECHS[tid];
    if (t.minLevel === level) {
      list.push({ emoji: t.emoji, name: t.name, category: 'Teknologi IoT' });
    }
  });
  return list;
}

