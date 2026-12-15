import {
  CORPORATE_CONTRACTS,
  DEFAULT_AUTOMATION_CONFIG,
  getIndonesianCalendar,
  ITEMS,
  MARKET_EVENTS,
} from './catalog';
import { formatHectares, formatRupiah } from './format';
import { CorporateContractId, GameSnapshot, ItemId, NegotiationStance, NpcProfile } from './types';

export interface WorkerHappinessSummary {
  score: number;
  emoji: string;
  label: string;
  tone: 'great' | 'good' | 'warn' | 'critical';
  effectText: string;
  avgMorale: number;
  builtHouses: number;
  socialFacilities: number;
  factors: {
    moralePts: number;
    housingPts: number;
    facilityPts: number;
    techEnvPts: number;
    unrestPenalty: number;
  };
}

/**
 * Computes the live Worker Happiness Index (0-100%) from staff salary morale,
 * Kampung Pegawai housing progress, social facilities (Mushola/Gazebo/Warung/MBG/Kopdes),
 * modern estate/IoT environment, and village unrest.
 */
export function computeWorkerHappiness(
  snap: Pick<GameSnapshot, 'staff' | 'placedBuildings' | 'farmhouse' | 'iotUnlocked' | 'unrest'>
): WorkerHappinessSummary {
  const staffList = snap.staff ?? [];
  const placed = snap.placedBuildings ?? [];
  const unrestLevel = Math.round(snap.unrest?.level ?? 0);
  const unrestPhase = snap.unrest?.phase ?? 'calm';

  const avgMorale =
    staffList.length > 0
      ? Math.round(staffList.reduce((acc, st) => acc + (st.morale ?? 80), 0) / staffList.length)
      : 88;
  const moralePts = Math.round(avgMorale * 0.68); // max 68

  const builtHouses = staffList.filter((st) => st.houseLevel > 0).length;
  const totalHouseLevels = staffList.reduce((acc, st) => acc + (st.houseLevel ?? 0), 0);
  const housingPts = Math.min(16, Math.round(builtHouses * 3 + totalHouseLevels * 1.5));

  const musholaCount = placed.filter((b) => b.kind === 'mushola').length;
  const gazeboCount = placed.filter((b) => b.kind === 'gazebo').length;
  const warungCount = placed.filter((b) => b.kind === 'warung').length;
  const mbgCount = placed.filter((b) => b.kind === 'mbg_kitchen').length;
  const kopdesCount = placed.filter((b) => b.kind === 'kopdes_office').length;
  const socialFacilities = musholaCount + gazeboCount + warungCount + mbgCount + kopdesCount;
  const facilityPts = Math.min(
    14,
    musholaCount * 6 + gazeboCount * 4 + warungCount * 3 + mbgCount * 3 + kopdesCount * 2
  );

  const iotCount = Object.values(snap.iotUnlocked ?? {}).filter(Boolean).length;
  const techEnvPts = Math.min(
    6,
    Math.max(0, ((snap.farmhouse?.tier ?? 1) - 1) * 2) + (iotCount >= 2 ? 2 : 0)
  );

  const unrestPenalty =
    unrestPhase === 'riot' || unrestPhase === 'bankrupt'
      ? -85
      : unrestPhase === 'protest'
        ? -55
        : -Math.round(unrestLevel * 0.65);

  const score = Math.max(
    0,
    Math.min(100, moralePts + housingPts + facilityPts + techEnvPts + unrestPenalty)
  );

  if (score >= 80) {
    return {
      score,
      emoji: '😄',
      label: 'Sangat Bahagia',
      tone: 'great',
      effectText: 'Bonus semangat aktif: tabungan rumah pegawai +25% lebih cepat & desa makin adem!',
      avgMorale,
      builtHouses,
      socialFacilities,
      factors: { moralePts, housingPts, facilityPts, techEnvPts, unrestPenalty },
    };
  }
  if (score >= 60) {
    return {
      score,
      emoji: '😊',
      label: 'Stabil & Cukup Senang',
      tone: 'good',
      effectText: 'Pekerja nyaman. Bangun Mushola/Gazebo, rumah pegawai, atau gelar Syukuran untuk tembus 80%+!',
      avgMorale,
      builtHouses,
      socialFacilities,
      factors: { moralePts, housingPts, facilityPts, techEnvPts, unrestPenalty },
    };
  }
  if (score >= 40) {
    return {
      score,
      emoji: '😐',
      label: 'Kurang Semangat',
      tone: 'warn',
      effectText: 'Pekerja mulai mengeluh. Pastikan gaji lancar, tambah fasilitas sosial, atau beri Syukuran Tim!',
      avgMorale,
      builtHouses,
      socialFacilities,
      factors: { moralePts, housingPts, facilityPts, techEnvPts, unrestPenalty },
    };
  }
  return {
    score,
    emoji: '😞',
    label: 'Kritis / Murung',
    tone: 'critical',
    effectText: 'Pekerja sangat tidak bahagia & rawan memicu keresahan! Segera gelar Syukuran & redam keresahan.',
    avgMorale,
    builtHouses,
    socialFacilities,
    factors: { moralePts, housingPts, facilityPts, techEnvPts, unrestPenalty },
  };
}

export interface ContractNegotiationPreview {
  chancePct: number;
  proposalFee: number;
  signFee: number;
  effectivePriceBonus: number;
  effectiveTargetQty: number;
  cooldownDaysLeft: number;
  factors: { label: string; delta: number }[];
}

export function computeContractNegotiationPreview(
  contractId: CorporateContractId,
  stance: NegotiationStance,
  snap: Pick<
    GameSnapshot,
    'level' | 'day' | 'inventory' | 'placedBuildings' | 'staff' | 'farmhouse' | 'iotUnlocked' | 'unrest' | 'automation'
  >
): ContractNegotiationPreview {
  const def = CORPORATE_CONTRACTS[contractId];
  const baseChance = Math.max(44, 72 - (def.minLevel - 5) * 7);
  const factors: { label: string; delta: number }[] = [
    { label: `Peluang Dasar ${def.companyName.split(' ').slice(0, 2).join(' ')}`, delta: baseChance },
  ];

  const extraLvl = Math.max(0, snap.level - def.minLevel);
  if (extraLvl > 0) {
    factors.push({ label: `Reputasi Level (+${extraLvl} Lv)`, delta: Math.min(12, extraLvl * 3) });
  }

  const placed = snap.placedBuildings ?? [];
  if (placed.some((b) => b.kind === 'boss_hq')) {
    factors.push({ label: '🏢 Kantor Pusat Bos', delta: 8 });
  }
  if (placed.some((b) => b.kind === 'kopdes_office')) {
    factors.push({ label: '🏛️ Gedung Koperasi Merah Putih', delta: 5 });
  }

  const happy = computeWorkerHappiness(snap);
  if (happy.score >= 80) {
    factors.push({ label: `😄 Pekerja Bahagia (${happy.score}%)`, delta: 5 });
  } else if (happy.score < 45) {
    factors.push({ label: `😞 Pekerja Murung (${happy.score}%)`, delta: -10 });
  }

  // Check if player already has ready stock matching this contract's category!
  let matchingStock = 0;
  for (const [k, qty] of Object.entries(snap.inventory ?? {})) {
    const it = ITEMS[k as ItemId];
    if (it && it.category === def.category) {
      matchingStock += qty ?? 0;
    }
  }
  if (matchingStock >= def.cycleTargetQty) {
    factors.push({ label: `📦 Stok Siap Suplai (${matchingStock} item)`, delta: 7 });
  }

  const unrestLvl = Math.round(snap.unrest?.level ?? 0);
  const unrestPhase = snap.unrest?.phase ?? 'calm';
  if (unrestPhase !== 'calm') {
    factors.push({ label: '🔥 Demo/Kerusuhan Aktif', delta: -35 });
  } else if (unrestLvl >= 35) {
    factors.push({ label: `⚠️ Keresahan Warga (${unrestLvl}%)`, delta: -14 });
  }

  if (stance === 'safe') {
    factors.push({ label: '🤝 Sikap Kompromi Aman', delta: 16 });
  } else if (stance === 'aggressive') {
    factors.push({ label: '🔥 Nego Keras (Harga Tinggi & Target Ringan)', delta: -22 });
  } else {
    factors.push({ label: '📊 Penawaran Profesional (+3% Harga)', delta: 0 });
  }

  const rawChance = factors.reduce((acc, f) => acc + f.delta, 0);
  const chancePct = Math.max(12, Math.min(92, Math.round(rawChance)));

  const effectivePriceBonus =
    stance === 'aggressive'
      ? Number((def.priceBonus + 0.08).toFixed(2))
      : stance === 'standard'
        ? Number((def.priceBonus + 0.03).toFixed(2))
        : def.priceBonus;
  const effectiveTargetQty =
    stance === 'aggressive'
      ? Math.max(6, Math.round(def.cycleTargetQty * 0.8))
      : def.cycleTargetQty;

  const proposalFee = Math.max(500, Math.round(def.signFee * 0.2));
  const cooldownUntil = snap.automation?.contractCooldownUntil?.[contractId] ?? 0;
  const cooldownDaysLeft = Math.max(0, cooldownUntil - snap.day);

  return {
    chancePct,
    proposalFee,
    signFee: def.signFee,
    effectivePriceBonus,
    effectiveTargetQty,
    cooldownDaysLeft,
    factors,
  };
}

export interface DynamicNpcDialogue {
  greetingTag: string;
  quote: string;
  status: string;
  contextTag: string;
  moodTone: 'riot' | 'protest' | 'tense' | 'warn' | 'good' | 'normal';
  moodBadge: { label: string; cls: string } | null;
}

function getTimeGreeting(timeOfDay: number): { salutation: string; partOfDay: string } {
  if (timeOfDay >= 5 && timeOfDay < 11) {
    return { salutation: 'Pagi Bos', partOfDay: 'pagi' };
  }
  if (timeOfDay >= 11 && timeOfDay < 15) {
    return { salutation: 'Siang Bos', partOfDay: 'siang' };
  }
  if (timeOfDay >= 15 && timeOfDay < 18.5) {
    return { salutation: 'Sore Bos', partOfDay: 'sore' };
  }
  return { salutation: 'Malam Bos', partOfDay: 'malam' };
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Generates genuinely dynamic, context-aware NPC dialogue based on LIVE farm state:
 * unrest/riot, corporate contract SLA/SP1, hungry animals, full warehouse, ready harvests,
 * active upgrades, El Nino/La Nina/weather, market Mafia/booming hot items, time of day,
 * palm estate progress, and Boss wealth!
 */
export function buildDynamicNpcDialogue(
  npc: NpcProfile,
  snap: GameSnapshot,
  storageUsed: number,
  storageCap: number,
  isVisiting: boolean,
  chatTurn = 0
): DynamicNpcDialogue {
  const phase = !isVisiting ? (snap.unrest?.phase ?? 'calm') : 'calm';
  const unrestLevel = !isVisiting ? Math.round(snap.unrest?.level ?? 0) : 0;
  const isRiot = phase === 'riot' || phase === 'bankrupt';
  const isProtest = phase === 'protest';
  const isTense = phase === 'calm' && unrestLevel >= 35;
  const isKomplek = npc.id.startsWith('komplek_');
  const { salutation, partOfDay } = getTimeGreeting(snap.timeOfDay);
  const cal = getIndonesianCalendar(snap.day);
  const seed = hashSeed(`${npc.id}_${snap.day}_${Math.floor(snap.timeOfDay)}_${chatTurn}`);
  const pick = <T,>(arr: T[]): T => arr[seed % arr.length];

  // =========================================================================
  // 1. RIOT / BANKRUPT (TOP PRIORITY — FULL CHAOS REACTIONS)
  // =========================================================================
  if (isRiot) {
    const burned = snap.unrest?.riotReport?.buildingsBurned ?? 0;
    const looted = snap.unrest?.riotReport?.itemsLooted ?? 0;
    const riotByRole: Record<string, { quotes: string[]; status: string }> = {
      peternak: {
        quotes: [
          'Kandang kami urus tiap hari tapi Bos malah bikin gaduh! Turunkan Bos sekarang juga!! 🔥',
          `Semua hewan ketakutan dengar keributan! Sudah ${burned > 0 ? `${burned} bangunan hangus` : 'api di mana-mana'}, warga gak bisa dibendung!!`,
          'Gaji & nasib perawat ternak diabaikan! Massa udah mengepung kandang sambil bawa obor!! 🔥',
        ],
        status: '🔥 Ikut mengepung & mengamuk di area kandang!',
      },
      pekerja_pabrik: {
        quotes: [
          'Mesin pabrik dimatikan total! Buruh udah muak, bakar gudang & pabrik sekarang!! 🔥',
          `Gudang dijarah ${looted > 0 ? `(${looted} barang raib!)` : 'habis-habisan'}! Asap hitam nutupin seluruh komplek pabrik!!`,
          'Kami banting tulang di mesin olahan tapi diperlakukan gak adil! Revolusi kebun!! 🔥',
        ],
        status: '🔥 Memimpin barisan buruh membakar aset pabrik!',
      },
      penjaga_warung: {
        quotes: isKomplek
          ? [
              'Warga komplek udah gak tahan lagi! Semua turun ke jalan, tutup gerbang komplek!! 🔥',
              'Suasana komplek mencekam banget! Api menjalar dari kebun sampai ke jalan utama!!',
            ]
          : [
              'Warung terpaksa tutup total! Ekonomi desa hancur gara-gara keributan Bos! Warga udah murka!!',
              'Pembeli kabur semua, massa malah ngumpul bawa spanduk & obor di depan warung!! 🔥',
            ],
        status: '🔥 Menutup warung & ikut berteriak di barisan massa!',
      },
      supir_truk: {
        quotes: [
          'Truk logistik dihadang massa dan dibakar di tengah jalan! Gak ada pengiriman lagi hari ini!! 🚛🔥',
          'Mobil Box MBG sama Truk KOPDES digoyang massa sampai miring terus disulut api!! Kacau total!!',
          'Jalan raya diblokade massa perusuh! Semua armada ekspedisi lumpuh terbakar!! 🚨',
        ],
        status: '🔥 Armada truk dihadang & dibakar massa!',
      },
      satpam: {
        quotes: isKomplek
          ? [
              'Pos Ronda komplek jebol Bos! Gelombang warga terlalu banyak, saya gak sanggup menahan!! 🚨',
              'Semua lampu komplek merah kena pantulan api! Warga komplek ikut menyerbu ke jalan raya!!',
            ]
          : [
              'Maaf Bos, jumlah massa terlalu banyak! Gerbang jebol, keamanan lumpuh total!! 🚨',
              `Sudah ${burned > 0 ? `${burned} bangunan terbakar` : 'banyak titik api menyala'}! Saya kewalahan hadapi massa bawa obor!!`,
            ],
        status: '🚨 Kewalahan menghadapi gelombang massa!',
      },
      eksekutif: {
        quotes: [
          `Bencana total Bos! ${burned > 0 ? `${burned} aset bangunan hangus` : 'Seluruh kebun terbakar'}, mitra perusahaan & investor langsung kabur!! 😱`,
          'Semua kontrak bisnis terancam batal & kita bisa bangkrut total kalau kerusuhan ini tidak berhenti!!',
        ],
        status: '😱 Panik menyelamatkan dokumen perusahaan!',
      },
      petugas_kopdes: {
        quotes: [
          'Gedung Koperasi Merah Putih & Dapur MBG ikut dikepung massa! Suasana di luar benar-benar kacau!! 🔥',
          'Distribusi ompreng MBG berhenti total! Mobil box aja ikut dihadang & dibakar di jalan!!',
        ],
        status: '🔥 Terjebak kepungan massa di sekitar dermaga!',
      },
      pemanen_sawit: {
        quotes: [
          'Kami sudah bawa obor dari blok sawit! Jangan harap panen CPO sebelum Bos tanggung jawab!! 🔥',
          'Hamparan sawit ikut membara! Gak ada yang mau panen selama Bos bikin resah satu desa!!',
        ],
        status: '🔥 Mengayunkan obor di barisan depan massa!',
      },
      warga: {
        quotes: isKomplek
          ? [
              'Warga komplek udah gak tahan! Bakar truknya, kepung rumah Bos sampai turun!! 🔥📢',
              'Dari Gapura Komplek sampai Bundaran Utama penuh massa marah! Bos harus tanggung jawab!!',
            ]
          : [
              'Bakar! Bakar! Bos serakah bikin resah satu desa! Saatnya warga bertindak!! 🔥📢',
              'Semua jalan ditutup massa! Mobil lewat pun ikut dibakar karena warga udah kelewat emosi!!',
            ],
        status: isKomplek
          ? '🔥 Menyerbu dari komplek ikut aksi kerusuhan!'
          : '🔥 Mengepung & membakar aset di jalan utama!',
      },
    };
    const hit = riotByRole[npc.role] ?? riotByRole.warga;
    return {
      greetingTag: `🔥 Teriakan ${npc.name}`,
      quote: pick(hit.quotes),
      status: hit.status,
      contextTag: `Kerusuhan Aktif • Keresahan ${unrestLevel}%`,
      moodTone: 'riot',
      moodBadge: {
        label: phase === 'bankrupt' ? '💀 KEBUN HANGUS' : '🔥 KERUSUHAN',
        cls: 'bg-rose-500/30 border-rose-400/60 text-rose-200 animate-pulse',
      },
    };
  }

  // =========================================================================
  // 2. PROTEST (UNJUK RASA — CAN STILL CALM DOWN!)
  // =========================================================================
  if (isProtest) {
    const protestQuotes = [
      `${salutation}, keresahan warga udah tembus ${unrestLevel}%! Kami mogok kerja dulu sampai Bos mau dengerin aspirasi pegawai!`,
      'Warga desa & pegawai udah ngumpul di jalan bawa tuntutan! Segera tenangkan massa Bos sebelum api kerusuhan pecah!',
      npc.role === 'satpam'
        ? `Siaga 1 ${salutation}! Massa di depan gerbang makin ramai (${unrestLevel}%), tolong segera bagikan kompensasi!`
        : npc.role === 'eksekutif'
          ? `Situasi darurat Bos! Demo warga bisa bikin pengiriman kontrak macet & aset kita dijarah. Redam sekarang!`
          : 'Kami cuma minta keadilan & suasana kerja tenang Bos! Jangan tunggu sampai warga ngamuk!',
    ];
    return {
      greetingTag: `📢 Tuntutan ${npc.name}`,
      quote: pick(protestQuotes),
      status: '📢 Ikut aksi demo & mogok kerja sementara',
      contextTag: `Aksi Demo • Keresahan ${unrestLevel}%`,
      moodTone: 'protest',
      moodBadge: {
        label: '📢 DEMO WARGA',
        cls: 'bg-orange-500/30 border-orange-400/60 text-orange-200',
      },
    };
  }

  // =========================================================================
  // 3. TENSE / RISING UNREST (35% - 69%)
  // =========================================================================
  if (isTense) {
    const tenseQuotes = [
      `${salutation}, jujur suasana desa lagi agak panas nih (keresahan ${unrestLevel}%). Banyak pegawai bisik-bisik soal gaji & keadilan.`,
      `Hati-hati Bos, obrolan di warung sama komplek mulai kurang enak didengar (${unrestLevel}%). Mending cepat diredam biar gak jadi demo.`,
      npc.role === 'satpam'
        ? `Lapor ${salutation}, indikator keresahan sudah di ${unrestLevel}%. Saya perketat patroli, tapi sebaiknya Bos tenangkan warga.`
        : `Teman-teman kerja lagi pada gelisah Bos (${unrestLevel}%). Bangun Mushola/Gazebo atau kasih bonus bisa bikin suasana adem lagi!`,
    ];
    return {
      greetingTag: `⚠️ Bisikan ${npc.name}`,
      quote: pick(tenseQuotes),
      status: '⚠️ Gelisah memantau suasana desa yang mulai panas',
      contextTag: `Suasana Tegang • Keresahan ${unrestLevel}%`,
      moodTone: 'tense',
      moodBadge: {
        label: `⚠️ RESAH ${unrestLevel}%`,
        cls: 'bg-amber-500/25 border-amber-400/50 text-amber-200',
      },
    };
  }

  // =========================================================================
  // 4. DYNAMIC LIVE FARM CONDITIONS (CALM MODE — NEVER GENERIC TEMPLATE!)
  // =========================================================================
  const contextualPool: { quote: string; status: string; contextTag: string; tone: DynamicNpcDialogue['moodTone'] }[] = [];

  const autoCfg = snap.automation ?? DEFAULT_AUTOMATION_CONFIG;
  const readyPlots = snap.plots.filter((p) => p.unlocked && p.cropId && p.progress >= 100).length;
  const emptyPlots = snap.plots.filter((p) => p.unlocked && !p.cropId).length;
  const hungryAnimals = snap.animals.filter((a) => a.hunger < 35).length;
  const readyAnimals = snap.animals.filter((a) => a.produceProgress >= 100).length;
  const readyPonds = snap.ponds.filter((p) => p.unlocked && p.fishSpecies && p.progress >= 100).length;
  const storageRatio = storageCap > 0 ? storageUsed / storageCap : 0;
  const hotItem = snap.hotItems[0] ? ITEMS[snap.hotItems[0]] : null;
  const marketDef = MARKET_EVENTS[snap.marketEvent];
  const happiness = computeWorkerHappiness(snap);

  // 0. Worker Happiness Index live reactions!
  if (!isVisiting) {
    if (happiness.score < 50) {
      contextualPool.push({
        quote: `${salutation}, terus terang Indeks Kebahagiaan pekerja lagi drop ke ${happiness.score}% (${happiness.label}) nih. Kalau Bos sempat gelar Syukuran Tim atau bangun Mushola/Gazebo, pasti semangat kami langsung naik lagi!`,
        status: `😞 Merasa kurang semangat (Kebahagiaan ${happiness.score}%)`,
        contextTag: `Kebahagiaan Pekerja ${happiness.score}%`,
        tone: 'warn',
      });
    } else if (happiness.score >= 82) {
      contextualPool.push({
        quote: `Alhamdulillah ${salutation}, kerja di sini bikin betah banget! Indeks Kebahagiaan tim tembus ${happiness.score}% (${happiness.emoji} ${happiness.label})${happiness.builtHouses > 0 ? `, apalagi sudah ada ${happiness.builtHouses} rumah pegawai di komplek` : ''}!`,
        status: `😄 Kerja penuh semangat (Kebahagiaan ${happiness.score}%)`,
        contextTag: `Tim Bahagia ${happiness.score}%`,
        tone: 'good',
      });
    }
  }

  // A. Urgent Corporate Contract SLA / SP1 warnings!
  for (const cid of autoCfg.signedContracts ?? []) {
    const def = CORPORATE_CONTRACTS[cid];
    const prog = autoCfg.contractProgress?.[cid];
    if (!def || !prog) continue;
    const daysLeft = Math.max(0, prog.dueDay - snap.day);
    const shortQty = Math.max(0, def.cycleTargetQty - prog.deliveredQty);
    if (prog.missedStreak >= 1) {
      contextualPool.push({
        quote: `${salutation}! Kontrak ${def.companyName} lagi kena SP1! Kurang ${shortQty} item lagi dalam ${daysLeft} hari — kalau gagal lagi bakal kena denda ${formatRupiah(def.penaltyFee)} & putus kontrak!`,
        status: `⚠️ Memantau target kontrak ${def.companyName}`,
        contextTag: `SP1 Kontrak • Sisa ${daysLeft}h`,
        tone: 'warn',
      });
    } else if (shortQty > 0 && daysLeft <= 3) {
      contextualPool.push({
        quote: `Ingat ya ${salutation}, tenggat kontrak ${def.companyName} tinggal ${daysLeft} hari lagi! Baru terkirim ${prog.deliveredQty}/${def.cycleTargetQty} item, yuk kebut biar dapat bonus SLA ${formatRupiah(def.slaBonus)}!`,
        status: `📑 Mengejar target kontrak ${def.companyName}`,
        contextTag: `Deadline Kontrak • ${prog.deliveredQty}/${def.cycleTargetQty}`,
        tone: 'warn',
      });
    }
  }

  // B. Warehouse nearly full
  if (storageRatio >= 0.82) {
    contextualPool.push({
      quote: `${salutation}, Gudang Panen sudah hampir penuh nih (${storageUsed}/${storageCap} item)! Mending jual sebagian, kirim kontrak perusahaan, atau upgrade gudang biar panen gak macet.`,
      status: '📦 Mengatur tumpukan barang di Gudang Panen',
      contextTag: `Gudang ${Math.round(storageRatio * 100)}% Penuh`,
      tone: 'warn',
    });
  }

  // C. Hungry animals alert (especially for peternak / warga / komplek)
  if (hungryAnimals > 0) {
    contextualPool.push({
      quote: `${salutation}, ada ${hungryAnimals} ekor ternak yang lagi kelaparan di kandang! Kasih pakan dulu ya Bos, kasihan nanti produksinya melambat.`,
      status: `🥣 Mengingatkan pakan untuk ${hungryAnimals} ternak lapar`,
      contextTag: `${hungryAnimals} Ternak Lapar`,
      tone: 'warn',
    });
  }

  // D. Ready harvests (plots, ponds, animals, palm!)
  if (readyPlots > 0) {
    contextualPool.push({
      quote: `${salutation}! Di ladang sudah ada ${readyPlots} petak tanaman matang siap dipanen tuh! Wangi hasil panennya sampai sini.`,
      status: `🌾 Memantau ${readyPlots} petak ladang siap panen`,
      contextTag: `${readyPlots} Petak Siap Panen`,
      tone: 'good',
    });
  }
  if (readyPonds > 0 || readyAnimals > 0) {
    contextualPool.push({
      quote: `${salutation}, hasil ${readyPonds > 0 ? `${readyPonds} empang ikan` : ''}${readyPonds > 0 && readyAnimals > 0 ? ' dan ' : ''}${readyAnimals > 0 ? `${readyAnimals} ternak` : ''} sudah siap diambil tuh! Lumayan banget buat tambah kas.`,
      status: '✨ Memantau hasil ternak & empang siap panen',
      contextTag: 'Siap Panen Ternak/Empang',
      tone: 'good',
    });
  }
  if (snap.palmEstate.unlocked && snap.palmEstate.harvestProgress >= 100) {
    contextualPool.push({
      quote: `${salutation}! Tandan Buah Segar (TBS) di Kebun Sawit ${formatHectares(snap.palmEstate.hectares)} udah matang penuh! Truk tangki CPO udah siap angkut!`,
      status: '🌴 Menunggu panen raya TBS Sawit & PKS',
      contextTag: 'Sawit Siap Panen!',
      tone: 'good',
    });
  }

  // E. Active building upgrade construction
  const activeUpg = (snap.activeUpgrades ?? [])[0];
  if (activeUpg) {
    contextualPool.push({
      quote: `Rame banget tukang lagi lembur upgrade ${activeUpg.label} ke Lv.${activeUpg.toLevel} ya ${salutation}! Gak sabar lihat desain barunya nanti.`,
      status: `🔨 Mengawasi proyek upgrade ${activeUpg.label}`,
      contextTag: `Proyek Upgrade Lv.${activeUpg.toLevel}`,
      tone: 'normal',
    });
  }

  // F. Dynamic Market Event & Hot Commodity
  if (snap.marketEvent === 'mafia_pupuk') {
    contextualPool.push({
      quote: `Duh ${salutation}, Mafia Pupuk lagi mainin harga pupuk & pakan di pasar! Untung kita bisa olah pupuk kompos sendiri & aktifin Bio-Gas biar kebal mafia.`,
      status: '🕶️ Waspada lonjakan harga Mafia Pupuk',
      contextTag: 'Pasar: Mafia Pupuk',
      tone: 'warn',
    });
  } else if (marketDef.tone === 'good' && hotItem) {
    contextualPool.push({
      quote: `Kabar bagus ${salutation}! ${marketDef.title} lagi jalan, dan harga ${hotItem.emoji} ${hotItem.name} lagi naik +35% hari ini! Cocok banget buat jual stok gudang!`,
      status: `📈 Memantau lonjakan harga ${hotItem.name}`,
      contextTag: `Harga Naik: ${hotItem.name}`,
      tone: 'good',
    });
  } else if (hotItem) {
    contextualPool.push({
      quote: `${salutation}, info dari pasar desa hari ini: ${hotItem.emoji} ${hotItem.name} lagi banyak dicari pembeli (+35%)! Kalau punya stok di gudang, cuan banget tuh.`,
      status: `💹 Memantau harga pasar (${cal.formattedDate})`,
      contextTag: `Hot Item: ${hotItem.name}`,
      tone: 'normal',
    });
  }

  // G. Weather & Indonesian Climate Anomaly (El Nino / La Nina / Storm / Dry Season)
  if (snap.weather === 'stormy') {
    contextualPool.push({
      quote: `Waduh ${salutation}, hujan badai petir gede banget ${partOfDay} ini! Untung Drone IoT langsung mendarat aman. Hati-hati di luar ya Bos!`,
      status: '⛈️ Waspada badai petir & cek saluran air',
      contextTag: `Cuaca: Badai (${cal.seasonLabel})`,
      tone: 'warn',
    });
  } else if (snap.weather === 'rainy') {
    contextualPool.push({
      quote: `Enaknya hujan deras ${partOfDay} ini di ${cal.monthName}, tanaman ladang jadi tersiram otomatis tanpa capek nyiram ya ${salutation}!`,
      status: '🌧️ Menikmati hujan & mengecek drainase',
      contextTag: `Cuaca: Hujan (${cal.monthName})`,
      tone: 'normal',
    });
  } else if (snap.climateAnomaly === 'el_nino') {
    contextualPool.push({
      quote: `Panas El Niño nyengat banget ${partOfDay} ini ${salutation}! ${snap.hasIrrigationPump || snap.iotUnlocked?.smart_irrigation ? 'Syukur irigasi kebun kita udah jalan jadi tanaman tetap segar!' : 'Tanah cepet kering, kalau bisa pasang Pompa Irigasi biar panen gak seret!'}`,
      status: '🔥 Menghadapi terik musim El Niño',
      contextTag: 'Iklim: Anomali El Niño',
      tone: 'warn',
    });
  } else if (snap.climateAnomaly === 'la_nina') {
    contextualPool.push({
      quote: `Lagi musim La Niña nih ${salutation}, curah hujan tinggi banget di ${cal.monthName}! Empang ikan jadi melimpah airnya.`,
      status: '🌊 Memantau cuaca lembap La Niña',
      contextTag: 'Iklim: Anomali La Niña',
      tone: 'normal',
    });
  }

  // H. Empty plots & Auto-Plant hint / Boss Wealth / Komplek / General Role Flavor
  if (emptyPlots >= 4 && !autoCfg.autoPlantEnabled) {
    contextualPool.push({
      quote: `${salutation}, ada ${emptyPlots} petak ladang masih kosong tuh! ${snap.level >= 5 ? 'Kalau mau santai, aktifin aja Tanam Otomatis di menu Pasar bareng Mandor Kebun!' : 'Yuk ditanami lagi biar uang terus muter!'}`,
      status: `🌱 Melihat ${emptyPlots} petak ladang kosong`,
      contextTag: `${emptyPlots} Petak Kosong`,
      tone: 'normal',
    });
  }

  if (snap.coins >= 1_000_000_000) {
    contextualPool.push({
      quote: `Hormat ${salutation}! Saldo kebun udah tembus ${formatRupiah(snap.coins)}, benar-benar jadi Triliuner Bos Sawit kebanggaan Nusantara! 👑`,
      status: `👑 Bangga bekerja di kerajaan bisnis ${snap.farmName}`,
      contextTag: 'Era Triliuner Bos Sawit',
      tone: 'good',
    });
  } else if (snap.coins < 250) {
    contextualPool.push({
      quote: `${salutation}, kas kebun lagi agak tipis (${formatRupiah(snap.coins)}) nih. Ayo kita panen & jual hasil olahan biar perputaran modal lancar lagi!`,
      status: '💪 Semangat membantu memutar kas kebun',
      contextTag: 'Kas Menipis',
      tone: 'warn',
    });
  }

  // Always include a fresh time-aware personal line tailored to this NPC & Komplek/Estate!
  const placedCount = (snap.placedBuildings ?? []).length;
  contextualPool.push({
    quote: isKomplek
      ? `${salutation}! Suasana komplek ${partOfDay} ini adem banget di tanggal ${cal.formattedDate}. ${npc.quote}`
      : `${salutation}! ${placedCount >= 12 ? `Wah kebun ${snap.farmName} makin megah dengan ${placedCount} bangunan!` : `Kerja ${partOfDay} ini di ${npc.workplace} lancar jaya!`} ${npc.quote}`,
    status: `${partOfDay === 'malam' ? '🌙' : '☀️'} ${npc.status}`,
    contextTag: `${cal.formattedDate} • ${cal.seasonLabel}`,
    tone: 'normal',
  });

  // Prioritize urgent warnings on first click (chatTurn === 0), then cycle smoothly across ALL live observations!
  const urgent = contextualPool.filter((c) => c.tone === 'warn');
  const chosen =
    chatTurn === 0 && urgent.length > 0
      ? urgent[seed % urgent.length]
      : contextualPool[(seed + chatTurn) % contextualPool.length];

  return {
    greetingTag: `💬 Obrolan ${partOfDay} dengan ${npc.name}`,
    quote: chosen.quote,
    status: chosen.status,
    contextTag: chosen.contextTag,
    moodTone: chosen.tone,
    moodBadge:
      chosen.tone === 'warn'
        ? { label: `⚡ ${chosen.contextTag}`, cls: 'bg-amber-500/20 border-amber-400/40 text-amber-200' }
        : chosen.tone === 'good'
          ? { label: `✨ ${chosen.contextTag}`, cls: 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200' }
          : null,
  };
}
