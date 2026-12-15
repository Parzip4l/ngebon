import React, { useState } from 'react';
import { Flame, Search, X } from 'lucide-react';
import { GridBlueprint2D } from './GridBlueprint2D';
import { UpgradeProgressCard } from './UpgradeProgressCard';
import {
  ANIMALS,
  AUTO_PLANT_MIN_LEVEL,
  AUTO_SELL_MIN_LEVEL,
  CORPORATE_CONTRACT_ORDER,
  CORPORATE_CONTRACTS,
  CROPS,
  CUSTOM_BUILDINGS,
  DEFAULT_AUTOMATION_CONFIG,
  DEFAULT_FINANCE_STATS,
  DEFAULT_IOT_UNLOCKED,
  FACILITIES,
  findActiveUpgrade,
  FISH,
  formatCountdown,
  getIndonesianCalendar,
  getLevelRank,
  getUpgradeDurationSeconds,
  IOT_TECHS,
  IRRIGATION_PUMP_COST,
  ITEMS,
  LEVEL_RANKS,
  MARKET_EVENTS,
  NPC_HOUSE_VILLAGE_SLOTS,
  NPC_HOUSING_BONUS_COST,
  OUTER_PARCEL_DEFS,
  OUTER_PARCEL_ORDER,
  PALM_INITIAL_COST,
  PALM_UNLOCK_LEVEL,
  PEN_TIERS,
  RECIPES,
  STAFF_ROLES,
  STORAGE_LEVELS,
  xpForLevel,
} from '../game/catalog';
import { formatHectares, formatRupiah } from '../game/format';
import { computeContractNegotiationPreview, computeWorkerHappiness } from '../game/npcDialogue';
import { getAllQuestViews } from '../game/quests';
import { useGameStore } from '../game/store';
import {
  AnimalSpecies,
  ContractNegotiationResult,
  CorporateContractId,
  CropId,
  FacilityId,
  FishSpecies,
  IotTechId,
  ItemCategory,
  ItemId,
  MarketEventId,
  NegotiationStance,
  PenTier,
  StaffRoleId,
} from '../game/types';

export const ManagementModal: React.FC = () => {
  const [invSearch, setInvSearch] = useState('');
  const [invCategory, setInvCategory] = useState<'all' | ItemCategory>('all');
  const [bulkSelected, setBulkSelected] = useState<Partial<Record<ItemId, boolean>>>({});
  const [sellQtyMap, setSellQtyMap] = useState<Partial<Record<ItemId, number>>>({});
  const [statsPeriod, setStatsPeriod] = useState<'daily' | 'monthly' | 'annual'>('daily');
  const [negotiatingId, setNegotiatingId] = useState<CorporateContractId | null>(null);
  const [negoStance, setNegoStance] = useState<NegotiationStance>('standard');
  const [lastNegoResult, setLastNegoResult] = useState<ContractNegotiationResult | null>(null);
  const snap = useGameStore();
  const activePanel = snap.activePanel;
  const setActivePanel = snap.setActivePanel;
  const coins = snap.coins;
  const inventory = snap.inventory;
  const plots = snap.plots;
  const pens = snap.pens;
  const animals = snap.animals;
  const ponds = snap.ponds;
  const unlockedFacilities = snap.unlockedFacilities;
  const processingJobs = snap.processingJobs;
  const hotItems = snap.hotItems;
  const orders = snap.orders;
  const marketEvent = snap.marketEvent;
  const marketDef = MARKET_EVENTS[marketEvent];

  const buyItem = snap.buyItem;
  const buyAnimal = snap.buyAnimal;
  const sellItem = snap.sellItem;
  const fulfillOrder = snap.fulfillOrder;
  const claimQuestReward = snap.claimQuestReward;
  const getEffectiveBuyPrice = snap.getEffectiveBuyPrice;
  const getEffectiveSellPrice = snap.getEffectiveSellPrice;
  const unlockPlot = snap.unlockPlot;
  const expandPen = snap.expandPen;
  const unlockPond = snap.unlockPond;
  const unlockFacility = snap.unlockFacility;
  const startProcessing = snap.startProcessing;
  const collectProcessing = snap.collectProcessing;
  const buyIrrigationPump = snap.buyIrrigationPump;
  const setMarketEvent = snap.setMarketEvent;
  const unlockPalmEstate = snap.unlockPalmEstate;
  const buyPalmHectares = snap.buyPalmHectares;
  const getPalmHectareCost = snap.getPalmHectareCost;
  const harvestPalmEstate = snap.harvestPalmEstate;
  const upgradePks = snap.upgradePks;
  const togglePalmAutoExport = snap.togglePalmAutoExport;

  if (!activePanel || activePanel === 'account' || activePanel === 'coop') return null;

  const titles: Record<string, string> = {
    shop: '🛒 Toko Bibit, Ternak, Pupuk & Pakan',
    inventory: '📦 Gudang Inventaris',
    processing: '🏭 Semua Fasilitas Pengolahan & Bio-Gas',
    market: '💰 Pasar Dinamis, Mafia Harga & Pesanan',
    expand: '🗺️ Ekspansi Lahan, Kandang Tier, Irigasi & Bangunan',
    quests: '📜 Misi, Gelar & Hadiah Perkebunan Nusantara',
    layout: '🏗️ Atur Layout Perkebunan Sesuai Kreasimu',
    palm: '🌴 Imperium Kelapa Sawit — Menuju Bos Sawit Triliyuner!',
    staff: '👷 SDM, Rekrut Pegawai, Gaji Bulanan & Kampung Rumah Pegawai',
    iot: '🤖 Era Smart Farming & Teknologi IoT Nusantara',
    stats: '📊 Statistik Produksi, Penjualan & Laporan Laba Rugi (P&L)',
  };

  const shopItems = (Object.keys(ITEMS) as ItemId[]).filter(
    (id) => ITEMS[id].buyPrice !== undefined
  );
  const ownedItems = (Object.keys(inventory) as ItemId[]).filter(
    (id) => (inventory[id] ?? 0) > 0
  );

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 backdrop-blur-sm p-2 sm:p-3">
      <div className="w-full max-w-3xl max-h-[88dvh] [@media(max-height:520px)]:max-h-[92dvh] flex flex-col bg-stone-950/95 border border-white/15 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2.5 sm:px-5 sm:py-3 border-b border-white/10">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-extrabold text-stone-100 truncate">
              {titles[activePanel]}
            </h2>
            <p className="text-[11px] sm:text-xs text-amber-300 font-semibold">
              Saldo: {formatRupiah(coins)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActivePanel(null)}
            className="p-1.5 rounded-xl hover:bg-white/10 text-stone-400 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3.5 sm:p-5 overflow-y-auto flex-1 space-y-4 sm:space-y-5">
          {/* SHOP */}
          {activePanel === 'shop' && (
            <>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-2">
                  Beli Hewan Ternak
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(['chicken', 'goat', 'cow'] as AnimalSpecies[]).map((sp) => {
                    const def = ANIMALS[sp];
                    const count = animals.filter((a) => a.species === sp).length;
                    const cap = snap.getEffectivePenCapacity(sp);
                    return (
                      <div
                        key={sp}
                        className="p-3 rounded-xl bg-white/5 border border-white/10 flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-xl">{def.emoji}</span>
                            <span className="text-[11px] text-stone-400">
                              Kandang: {count}/{cap}
                            </span>
                          </div>
                          <div className="text-sm font-bold text-stone-100 mt-1">
                            {def.name}
                          </div>
                          <div className="text-[11px] text-stone-400">
                            Hasil: {ITEMS[def.routineProductId].name} & {ITEMS[def.meatProductId].name}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => buyAnimal(sp)}
                          className="w-full py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs"
                        >
                          Beli Rp {def.buyPrice}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300 mb-2">
                  Bibit Tanaman, Pupuk, Pakan & Benih Ikan
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {shopItems.map((id) => {
                    const item = ITEMS[id];
                    const have = inventory[id] ?? 0;
                    const effBuy = getEffectiveBuyPrice(id);
                    const inflated = item.buyPrice ? effBuy > item.buyPrice * 1.15 : false;
                    return (
                      <div
                        key={id}
                        onClick={() => snap.setInspectedItem(id)}
                        title="Klik untuk lihat informasi lengkap item ini"
                        className="p-3 rounded-xl bg-white/5 hover:bg-white/10 hover:border-amber-400/40 border border-white/10 flex items-center justify-between gap-3 cursor-pointer transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-stone-100 flex items-center gap-1.5 flex-wrap">
                            <span className="underline decoration-dotted decoration-white/25 underline-offset-2">
                              {item.emoji} {item.name}
                            </span>
                            <span className="text-stone-400 font-normal">
                              (Stok: {have})
                            </span>
                            {inflated && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-200 font-bold">
                                🕶️ Mafia!
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-stone-400 truncate">
                            {item.description}
                          </div>
                        </div>
                        <div
                          className="flex items-center gap-1 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => buyItem(id, 1)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-extrabold text-[11px]"
                          >
                            {formatRupiah(effBuy)}
                          </button>
                          <button
                            type="button"
                            onClick={() => buyItem(id, 5)}
                            className="px-2 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-stone-100 font-bold text-[11px]"
                          >
                            x5
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* INVENTORY: Storage Capacity + Search + Category Filter + Bulk Select + Partial/Full Sell */}
          {activePanel === 'inventory' && (() => {
            const { used, capacity } = snap.getStorageUsage();
            const curStorage = STORAGE_LEVELS[snap.storageLevel] ?? STORAGE_LEVELS[1];
            const nextStorage = snap.storageLevel < 5 ? STORAGE_LEVELS[snap.storageLevel + 1] : null;
            const searchLower = invSearch.trim().toLowerCase();

            const filteredOwned = ownedItems.filter((id) => {
              const item = ITEMS[id];
              if (invCategory !== 'all' && item.category !== invCategory) return false;
              if (searchLower && !item.name.toLowerCase().includes(searchLower)) return false;
              return true;
            });

            const getDesiredQty = (id: ItemId) => {
              const have = inventory[id] ?? 0;
              const custom = sellQtyMap[id];
              if (custom === undefined) return have;
              return Math.max(1, Math.min(have, custom));
            };

            const selectedEntries = filteredOwned
              .filter((id) => bulkSelected[id] && (inventory[id] ?? 0) > 0)
              .map((id) => ({ itemId: id, qty: getDesiredQty(id) }));

            const bulkTotalCoins = selectedEntries.reduce(
              (sum, e) => sum + getEffectiveSellPrice(e.itemId) * e.qty,
              0
            );
            const bulkTotalItems = selectedEntries.reduce((sum, e) => sum + e.qty, 0);
            const allFilteredSelected =
              filteredOwned.length > 0 && filteredOwned.every((id) => bulkSelected[id]);

            const catTabs: { id: 'all' | ItemCategory; label: string }[] = [
              { id: 'all', label: 'Semua' },
              { id: 'crop', label: 'Kebun' },
              { id: 'livestock_product', label: 'Ternak' },
              { id: 'fish', label: 'Ikan' },
              { id: 'processed', label: 'Olahan' },
              { id: 'palm', label: 'Sawit' },
              { id: 'seed', label: 'Bibit' },
              { id: 'supply', label: 'Pupuk & Pakan' },
            ];

            const storageUpg = findActiveUpgrade(snap.activeUpgrades, { kind: 'storage' });
            return (
              <div className="space-y-3.5">
                {storageUpg && <UpgradeProgressCard task={storageUpg} />}
                {/* Storage Capacity Bar + Upgrade */}
                <div className="p-3.5 rounded-2xl bg-emerald-950/40 border border-emerald-500/25 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex-1 min-w-[200px]">
                    <div className="flex items-center justify-between text-xs font-extrabold text-emerald-200">
                      <span>
                        📦 {curStorage.name} (Lv.{snap.storageLevel}/5)
                      </span>
                      <span>
                        {used.toLocaleString('id-ID')} / {capacity.toLocaleString('id-ID')} item
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 rounded-full bg-stone-800 overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          used >= capacity * 0.9 ? 'bg-rose-400' : 'bg-emerald-400'
                        }`}
                        style={{ width: `${Math.min(100, (used / capacity) * 100)}%` }}
                      />
                    </div>
                  </div>
                  {nextStorage && !storageUpg && (
                    <button
                      type="button"
                      onClick={() => snap.upgradeStorage()}
                      className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs shrink-0"
                    >
                      🔨 Upgrade Lv.{snap.storageLevel + 1} ({nextStorage.capacity} slot) •{' '}
                      {formatRupiah(nextStorage.upgradeCost)} • ⏱{' '}
                      {formatCountdown(getUpgradeDurationSeconds({ kind: 'storage' }, snap.storageLevel + 1))}
                    </button>
                  )}
                </div>

                {/* Compact Corporate Auto-Sell Warehouse Status Strip */}
                {(() => {
                  const autoCfg = snap.automation ?? DEFAULT_AUTOMATION_CONFIG;
                  const hasLogistik = (snap.staff ?? []).some((st) => st.role === 'logistik');
                  const unlockedAutoSell = snap.level >= AUTO_SELL_MIN_LEVEL && hasLogistik;
                  return (
                    <div className="p-3 rounded-2xl bg-indigo-950/35 border border-indigo-400/30 flex flex-wrap items-center justify-between gap-2.5 text-xs">
                      <div className="min-w-0 flex-1">
                        <div className="font-extrabold text-indigo-200 flex items-center gap-1.5 flex-wrap">
                          <span>📑 Jual Otomatis Kontrak Perusahaan</span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded font-extrabold ${
                              autoCfg.autoSellEnabled && autoCfg.signedContracts.length > 0 && unlockedAutoSell
                                ? 'bg-emerald-500/25 text-emerald-300'
                                : 'bg-stone-800 text-stone-400'
                            }`}
                          >
                            {autoCfg.autoSellEnabled && autoCfg.signedContracts.length > 0 && unlockedAutoSell
                              ? `AKTIF (${autoCfg.signedContracts.length}/5 Mitra)`
                              : unlockedAutoSell
                                ? 'NONAKTIF'
                                : `Syarat: Lv.${AUTO_SELL_MIN_LEVEL} + Koordinator Pasar`}
                          </span>
                        </div>
                        <div className="text-[11px] text-stone-300 mt-0.5">
                          Cadangan stok aman: <span className="font-bold text-amber-300">{autoCfg.autoSellKeepBuffer} item/jenis</span> • Omzet kontrak:{' '}
                          <span className="font-bold text-emerald-300">{formatRupiah(autoCfg.contractRevenueTotal ?? 0)}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                        {unlockedAutoSell && autoCfg.signedContracts.length > 0 && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                snap.updateAutomation({ autoSellEnabled: !autoCfg.autoSellEnabled })
                              }
                              className={`px-2.5 py-1.5 rounded-xl font-extrabold text-[11px] ${
                                autoCfg.autoSellEnabled
                                  ? 'bg-emerald-500 text-stone-950'
                                  : 'bg-white/10 text-stone-200 hover:bg-white/20'
                              }`}
                            >
                              {autoCfg.autoSellEnabled ? '✅ Auto ON' : 'Auto OFF'}
                            </button>
                            <button
                              type="button"
                              onClick={() => snap.runAutoSellContracts(false)}
                              className="px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-[11px]"
                            >
                              🚚 Kirim Sekarang
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => setActivePanel('market')}
                          className="px-2.5 py-1.5 rounded-xl bg-indigo-500/30 hover:bg-indigo-500/45 border border-indigo-400/40 text-indigo-100 font-bold text-[11px]"
                        >
                          ✍️ Kelola Kontrak →
                        </button>
                      </div>
                    </div>
                  );
                })()}

                {/* Search Bar + Category Chips */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={invSearch}
                        onChange={(e) => setInvSearch(e.target.value)}
                        placeholder="Cari barang di gudang (contoh: telur, keju, sawit, padi)..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-stone-900 border border-white/15 text-xs text-stone-100 focus:outline-none focus:border-amber-400"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const next: Partial<Record<ItemId, boolean>> = { ...bulkSelected };
                        filteredOwned.forEach((id) => {
                          next[id] = !allFilteredSelected;
                        });
                        setBulkSelected(next);
                      }}
                      className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-stone-100"
                    >
                      {allFilteredSelected ? 'Batal Pilih Semua' : 'Pilih Semua'}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {catTabs.map((ct) => (
                      <button
                        key={ct.id}
                        type="button"
                        onClick={() => setInvCategory(ct.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                          invCategory === ct.id
                            ? 'bg-amber-400 text-stone-950'
                            : 'bg-white/5 hover:bg-white/15 text-stone-300'
                        }`}
                      >
                        {ct.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Bulk Sell Action Bar */}
                {selectedEntries.length > 0 && (
                  <div className="p-3 rounded-xl bg-amber-400/15 border border-amber-400/50 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-amber-200">
                      ✅ {selectedEntries.length} jenis barang terpilih ({bulkTotalItems} pcs) • Estimasi:{' '}
                      <span className="text-amber-300 font-extrabold">
                        {formatRupiah(bulkTotalCoins)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        snap.sellBulkItems(selectedEntries);
                        setBulkSelected({});
                      }}
                      className="px-4 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs"
                    >
                      Jual Terpilih ({formatRupiah(bulkTotalCoins)})
                    </button>
                  </div>
                )}

                {/* Item Grid with Partial/Full Quantity Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {filteredOwned.length === 0 ? (
                    <p className="col-span-2 text-center text-sm text-stone-400 py-8">
                      {ownedItems.length === 0
                        ? 'Gudang masih kosong. Panen tanaman, ternak, atau empang dulu!'
                        : 'Tidak ada barang yang cocok dengan pencarian / filter ini.'}
                    </p>
                  ) : (
                    filteredOwned.map((id) => {
                      const item = ITEMS[id];
                      const have = inventory[id] ?? 0;
                      const price = getEffectiveSellPrice(id);
                      const isHot = hotItems.includes(id);
                      const checked = Boolean(bulkSelected[id]);
                      const sellQty = getDesiredQty(id);

                      return (
                        <div
                          key={id}
                          className={`p-3 rounded-xl border space-y-2 transition ${
                            checked
                              ? 'bg-amber-950/35 border-amber-400/60'
                              : 'bg-white/5 border-white/10'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <label className="flex items-start gap-2 cursor-pointer min-w-0">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) =>
                                  setBulkSelected((prev) => ({
                                    ...prev,
                                    [id]: e.target.checked,
                                  }))
                                }
                                className="mt-0.5 accent-amber-400 w-4 h-4 rounded"
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-stone-100 flex items-center gap-1.5 flex-wrap">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      snap.setInspectedItem(id);
                                    }}
                                    title="Klik untuk info lengkap item"
                                    className="text-left hover:text-amber-300 underline decoration-dotted decoration-white/30 underline-offset-2"
                                  >
                                    {item.emoji} {item.name}
                                  </button>
                                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-[10px]">
                                    Stok: {have}
                                  </span>
                                  {isHot && (
                                    <span className="text-[10px] text-amber-300 font-bold">
                                      🔥 +35%
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-stone-400 flex items-center gap-1.5 flex-wrap">
                                  <span>{formatRupiah(price)} / pcs</span>
                                  {price < item.sellPrice * 0.85 && (
                                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-200 font-extrabold">
                                      📉 RUGI! Tahan/Olah dulu
                                    </span>
                                  )}
                                  {price > item.sellPrice * 1.15 && (
                                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-200 font-extrabold">
                                      📈 UNTUNG!
                                    </span>
                                  )}
                                </div>
                              </div>
                            </label>
                          </div>

                          {/* Custom Partial / Full Sell Controls */}
                          <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-white/10">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  setSellQtyMap((prev) => ({
                                    ...prev,
                                    [id]: Math.max(1, sellQty - 1),
                                  }))
                                }
                                className="w-6 h-6 rounded bg-white/10 hover:bg-white/20 text-xs font-bold"
                              >
                                -
                              </button>
                              <input
                                type="number"
                                min={1}
                                max={have}
                                value={sellQty}
                                onChange={(e) => {
                                  const n = Math.max(
                                    1,
                                    Math.min(have, Number(e.target.value) || 1)
                                  );
                                  setSellQtyMap((prev) => ({ ...prev, [id]: n }));
                                }}
                                className="w-12 text-center py-0.5 rounded bg-stone-900 border border-white/15 text-xs font-bold text-stone-100"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setSellQtyMap((prev) => ({
                                    ...prev,
                                    [id]: Math.min(have, sellQty + 1),
                                  }))
                                }
                                className="w-6 h-6 rounded bg-white/10 hover:bg-white/20 text-xs font-bold"
                              >
                                +
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setSellQtyMap((prev) => ({
                                    ...prev,
                                    [id]: Math.max(1, Math.floor(have / 2)),
                                  }))
                                }
                                className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10px] font-bold text-stone-200"
                              >
                                ½
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setSellQtyMap((prev) => ({ ...prev, [id]: have }))
                                }
                                className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10px] font-bold text-stone-200"
                              >
                                Maks
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                sellItem(id, sellQty);
                                setSellQtyMap((prev) => {
                                  const copy = { ...prev };
                                  delete copy[id];
                                  return copy;
                                });
                              }}
                              className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-[11px] shrink-0"
                            >
                              Jual {sellQty} ({formatRupiah(price * sellQty)})
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })()}

          {/* PROCESSING */}
          {activePanel === 'processing' && (
            <div className="space-y-4">
              {(Object.keys(FACILITIES) as FacilityId[]).map((fid) => {
                const fac = FACILITIES[fid];
                const unlocked = unlockedFacilities[fid];
                const recipes = RECIPES.filter((r) => r.facilityId === fid);
                const jobs = processingJobs.filter((j) => j.facilityId === fid);
                return (
                  <div
                    key={fid}
                    className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-extrabold text-stone-100">
                          {fac.emoji} {fac.name}
                        </div>
                        <div className="text-[11px] text-stone-400">
                          {fac.description}
                        </div>
                      </div>
                      {!unlocked && (
                        <button
                          type="button"
                          onClick={() => unlockFacility(fid)}
                          className="px-3 py-1.5 rounded-lg bg-amber-400 text-stone-950 font-extrabold text-xs shrink-0"
                        >
                          Bangun Rp {fac.unlockCost}
                        </button>
                      )}
                    </div>

                    {unlocked && jobs.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {jobs.map((job) => {
                          const rec = RECIPES.find((r) => r.id === job.recipeId);
                          const done = job.progress >= 100;
                          return (
                            <div
                              key={job.id}
                              className="px-2.5 py-1.5 rounded-lg bg-violet-950/70 border border-violet-400/30 flex items-center gap-2 text-xs"
                            >
                              <span>
                                {rec?.name} ({Math.floor(job.progress)}%)
                              </span>
                              {done && (
                                <button
                                  type="button"
                                  onClick={() => collectProcessing(job.id)}
                                  className="px-2 py-0.5 rounded bg-emerald-500 text-stone-950 font-bold text-[11px]"
                                >
                                  Ambil
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {unlocked && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {recipes.map((rec) => {
                          const out = ITEMS[rec.outputItemId];
                          const can = (
                            Object.entries(rec.inputs) as [ItemId, number][]
                          ).every(([id, need]) => (inventory[id] ?? 0) >= need);
                          return (
                            <div
                              key={rec.id}
                              onClick={() => snap.setInspectedItem(rec.outputItemId)}
                              title="Klik untuk info hasil olahan"
                              className="p-2.5 rounded-lg bg-black/30 hover:bg-black/45 hover:border-amber-400/40 border border-white/10 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-stone-100 underline decoration-dotted decoration-white/25 underline-offset-2">
                                  {out.emoji} {rec.name}
                                </div>
                                <div className="text-[10px] text-stone-400">
                                  {(
                                    Object.entries(rec.inputs) as [ItemId, number][]
                                  )
                                    .map(
                                      ([id, n]) =>
                                        `${ITEMS[id].name} (${inventory[id] ?? 0}/${n})`
                                    )
                                    .join(' + ')}
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={!can}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  startProcessing(rec.id);
                                }}
                                className="px-3 py-1.5 rounded-lg bg-violet-500 hover:bg-violet-400 text-white font-bold text-[11px] disabled:opacity-35 shrink-0"
                              >
                                Olah
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* MARKET & ORDERS */}
          {activePanel === 'market' && (
            <>
              {/* Dynamic Market News Feed (updates daily with regions & actors!) */}
              <div
                className={`p-3.5 rounded-2xl border space-y-2.5 ${
                  marketDef.tone === 'warn'
                    ? 'bg-rose-950/50 border-rose-400/35'
                    : marketDef.tone === 'good'
                      ? 'bg-emerald-950/50 border-emerald-400/35'
                      : 'bg-white/5 border-white/15'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-extrabold text-stone-100">
                    📰 {snap.newsFeed[0]?.emoji ?? marketDef.emoji}{' '}
                    {snap.newsFeed[0]?.headline ?? marketDef.title}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(Object.keys(MARKET_EVENTS) as MarketEventId[]).map((evId) => (
                      <button
                        key={evId}
                        type="button"
                        onClick={() => setMarketEvent(evId)}
                        title={`Simulasi: ${MARKET_EVENTS[evId].title}`}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          marketEvent === evId
                            ? 'bg-amber-400 text-stone-950'
                            : 'bg-black/30 hover:bg-white/15 text-stone-300'
                        }`}
                      >
                        {MARKET_EVENTS[evId].emoji}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-stone-200">
                  {snap.newsFeed[0]?.detail ?? marketDef.headline}
                </p>
                {snap.newsFeed.length > 1 && (
                  <div className="pt-2 border-t border-white/10 space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                      Kilas Berita Sebelumnya:
                    </div>
                    {snap.newsFeed.slice(1, 4).map((n) => (
                      <div key={n.id} className="text-[10px] text-stone-300 truncate">
                        <span className="text-stone-400">[{n.dateLabel}]</span> {n.emoji}{' '}
                        {n.headline}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-2">
                  Pesanan Dapur MBG, Kopdes & Pembeli Nusantara (Bonus hingga +50%)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {orders.map((ord) => {
                    const ready = ord.items.every(
                      (req) => (inventory[req.itemId] ?? 0) >= req.qty
                    );
                    const badgeCls =
                      ord.badge === 'MBG'
                        ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200'
                        : ord.badge === 'KOPDES'
                          ? 'bg-amber-500/25 border-amber-400/50 text-amber-200'
                          : 'bg-white/10 border-white/15 text-stone-300';
                    return (
                      <div
                        key={ord.id}
                        className="p-3 rounded-xl bg-white/5 border border-white/10 flex flex-col justify-between gap-2.5"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <span
                              className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded border ${badgeCls}`}
                            >
                              {ord.badge === 'MBG'
                                ? '🍱 DAPUR MBG'
                                : ord.badge === 'KOPDES'
                                  ? '🏪 KOPDES'
                                  : '📋 LOKAL'}
                            </span>
                          </div>
                          <div className="text-xs font-extrabold text-stone-100">
                            {ord.customerName}
                          </div>
                          <div className="mt-2 space-y-1">
                            {ord.items.map((req) => {
                              const have = inventory[req.itemId] ?? 0;
                              const ok = have >= req.qty;
                              return (
                                <button
                                  type="button"
                                  key={req.itemId}
                                  onClick={() => snap.setInspectedItem(req.itemId)}
                                  title="Klik untuk melihat info & cara mendapatkan item ini"
                                  className={`w-full text-[11px] flex justify-between hover:text-amber-300 transition-colors ${
                                    ok ? 'text-emerald-300' : 'text-stone-300'
                                  }`}
                                >
                                  <span className="underline decoration-dotted decoration-white/25 underline-offset-2">
                                    {ITEMS[req.itemId].emoji} {ITEMS[req.itemId].name}
                                  </span>
                                  <span className="font-bold">
                                    {have}/{req.qty}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        <div className="pt-2 border-t border-white/10">
                          <div className="text-[11px] text-amber-300 font-bold mb-1.5">
                            Hadiah: Rp {ord.rewardCoins} • +{ord.rewardXp} XP
                          </div>
                          <button
                            type="button"
                            disabled={!ready}
                            onClick={() => fulfillOrder(ord.id)}
                            className="w-full py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-extrabold text-xs disabled:opacity-35"
                          >
                            Kirim Pesanan
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* === OTOMASI LEVEL TINGGI: TTD KONTRAK PERUSAHAAN (JUAL OTOMATIS) & TANAM OTOMATIS === */}
              {(() => {
                const autoCfg = snap.automation ?? DEFAULT_AUTOMATION_CONFIG;
                const staffList = snap.staff ?? [];
                const hasKebun = staffList.some((st) => st.role === 'kebun');
                const hasEmpang = staffList.some((st) => st.role === 'empang');
                const hasLogistik = staffList.some((st) => st.role === 'logistik');
                const canAutoPlant = snap.level >= AUTO_PLANT_MIN_LEVEL && hasKebun;
                const canAutoFish = snap.level >= AUTO_PLANT_MIN_LEVEL && hasEmpang;
                const canAutoSell = snap.level >= AUTO_SELL_MIN_LEVEL && hasLogistik;

                return (
                  <div className="space-y-3.5 pt-2 border-t border-white/10">
                    {/* 1. KONTRAK SUPLAI PERUSAHAAN (JUAL OTOMATIS GUDANG) */}
                    <div className="p-3.5 rounded-2xl bg-indigo-950/35 border border-indigo-400/35 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-extrabold text-indigo-200 flex items-center gap-1.5">
                            ✍️ TTD Kontrak Perusahaan &amp; Jual Otomatis Gudang
                          </h3>
                          <p className="text-[11px] text-stone-300 mt-0.5">
                            Tekan kontrak resmi dengan perusahaan besar agar surplus stok gudang langsung terserap otomatis dengan bonus harga jual hingga +18%!
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                              snap.level >= AUTO_SELL_MIN_LEVEL
                                ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                                : 'bg-rose-500/20 border-rose-400/40 text-rose-200'
                            }`}
                          >
                            {snap.level >= AUTO_SELL_MIN_LEVEL ? '✅' : '🔒'} Lv.{AUTO_SELL_MIN_LEVEL}+
                          </span>
                          <button
                            type="button"
                            onClick={() => !hasLogistik && setActivePanel('staff')}
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                              hasLogistik
                                ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                                : 'bg-amber-500/20 border-amber-400/40 text-amber-200 hover:bg-amber-500/30'
                            }`}
                          >
                            {hasLogistik ? '✅ Koordinator Pasar' : '💼 Rekrut Koordinator Pasar'}
                          </button>
                        </div>
                      </div>

                      {/* Controls Bar: Toggle + Keep Buffer + Manual Dispatch */}
                      <div className="p-2.5 rounded-xl bg-black/30 border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            disabled={!canAutoSell || autoCfg.signedContracts.length === 0}
                            onClick={() =>
                              snap.updateAutomation({ autoSellEnabled: !autoCfg.autoSellEnabled })
                            }
                            className={`px-3 py-1.5 rounded-lg font-extrabold text-[11px] transition disabled:opacity-40 ${
                              autoCfg.autoSellEnabled && autoCfg.signedContracts.length > 0 && canAutoSell
                                ? 'bg-emerald-500 text-stone-950 shadow'
                                : 'bg-white/10 hover:bg-white/20 text-stone-200'
                            }`}
                          >
                            {autoCfg.autoSellEnabled && autoCfg.signedContracts.length > 0 && canAutoSell
                              ? '✅ Jual Otomatis: ON'
                              : '⏸️ Jual Otomatis: OFF'}
                          </button>
                          <div className="flex items-center gap-1 text-[11px] text-stone-300">
                            <span>Cadangan stok:</span>
                            {[0, 5, 10, 20].map((buf) => (
                              <button
                                key={buf}
                                type="button"
                                onClick={() => snap.updateAutomation({ autoSellKeepBuffer: buf })}
                                className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                                  autoCfg.autoSellKeepBuffer === buf
                                    ? 'bg-amber-400 text-stone-950'
                                    : 'bg-white/10 text-stone-300 hover:bg-white/20'
                                }`}
                              >
                                {buf}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] text-emerald-300 font-bold">
                            Omzet: {formatRupiah(autoCfg.contractRevenueTotal ?? 0)} ({autoCfg.contractShipmentsCount ?? 0}×)
                          </span>
                          {(autoCfg.contractPenaltyTotal ?? 0) > 0 && (
                            <span className="text-[10px] text-rose-300 font-bold">
                              • Denda: -{formatRupiah(autoCfg.contractPenaltyTotal ?? 0)}
                            </span>
                          )}
                          <button
                            type="button"
                            disabled={!canAutoSell || autoCfg.signedContracts.length === 0}
                            onClick={() => snap.runAutoSellContracts(false)}
                            className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-[11px] disabled:opacity-35"
                          >
                            🚚 Kirim Sekarang
                          </button>
                        </div>
                      </div>

                      {/* Result Banner from Latest Negotiation Attempt */}
                      {lastNegoResult && (
                        <div
                          className={`p-3 rounded-xl border flex items-start justify-between gap-2 text-xs ${
                            lastNegoResult.success
                              ? 'bg-emerald-950/60 border-emerald-400/50 text-emerald-100'
                              : 'bg-rose-950/60 border-rose-400/55 text-rose-100'
                          }`}
                        >
                          <div>
                            <div className="font-extrabold">
                              {lastNegoResult.success
                                ? `✅ NEGOSIASI BERHASIL (${lastNegoResult.chancePct}% peluang)`
                                : `❌ GAGAL NEGO (${lastNegoResult.chancePct}% peluang)`}
                            </div>
                            <p className="text-[11px] opacity-90 mt-0.5 leading-snug">
                              {lastNegoResult.message}
                              {!lastNegoResult.success && lastNegoResult.costPaid > 0
                                ? ` Biaya proposal -${formatRupiah(lastNegoResult.costPaid)} hangus.`
                                : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setLastNegoResult(null)}
                            className="text-[10px] px-2 py-0.5 rounded bg-black/30 hover:bg-black/50 font-bold shrink-0"
                          >
                            Tutup
                          </button>
                        </div>
                      )}

                      {/* Interactive Ruang Negosiasi Kontrak */}
                      {negotiatingId && !autoCfg.signedContracts.includes(negotiatingId) && (() => {
                        const nDef = CORPORATE_CONTRACTS[negotiatingId];
                        const prev = computeContractNegotiationPreview(negotiatingId, negoStance, snap);
                        const canStart =
                          snap.level >= nDef.minLevel &&
                          hasLogistik &&
                          coins >= nDef.signFee &&
                          prev.cooldownDaysLeft <= 0;
                        const chanceColor =
                          prev.chancePct >= 70
                            ? 'text-emerald-300'
                            : prev.chancePct >= 45
                              ? 'text-amber-300'
                              : 'text-rose-300';
                        const barColor =
                          prev.chancePct >= 70
                            ? 'from-emerald-400 to-lime-400'
                            : prev.chancePct >= 45
                              ? 'from-amber-400 to-orange-400'
                              : 'from-rose-500 to-red-400';
                        const stances: {
                          id: NegotiationStance;
                          title: string;
                          sub: string;
                          perk: string;
                        }[] = [
                          {
                            id: 'safe',
                            title: '🤝 Kompromi Aman',
                            sub: '+16% Peluang Deal',
                            perk: `Harga +${Math.round(nDef.priceBonus * 100)}% • Target ${nDef.cycleTargetQty}`,
                          },
                          {
                            id: 'standard',
                            title: '📊 Profesional',
                            sub: 'Peluang Seimbang',
                            perk: `Harga +${Math.round((nDef.priceBonus + 0.03) * 100)}% • Target ${nDef.cycleTargetQty}`,
                          },
                          {
                            id: 'aggressive',
                            title: '🔥 Nego Keras',
                            sub: '-22% Peluang (Rawan Gagal!)',
                            perk: `Harga +${Math.round((nDef.priceBonus + 0.08) * 100)}% • Target ${Math.max(6, Math.round(nDef.cycleTargetQty * 0.8))}`,
                          },
                        ];
                        return (
                          <div className="p-3.5 rounded-2xl bg-stone-950/90 border border-amber-400/50 shadow-xl space-y-3">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                                  💼 Ruang Negosiasi Kontrak
                                </div>
                                <div className="text-sm font-black text-stone-100">
                                  {nDef.emoji} {nDef.companyName}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => setNegotiatingId(null)}
                                className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-bold text-stone-300"
                              >
                                Batal
                              </button>
                            </div>

                            {/* Live Peluang Deal Meter */}
                            <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-1.5">
                              <div className="flex items-center justify-between text-xs font-extrabold">
                                <span className="text-stone-300">Peluang Deal Disetujui</span>
                                <span className={`tabular-nums ${chanceColor}`}>{prev.chancePct}%</span>
                              </div>
                              <div className="h-2 rounded-full bg-stone-800 overflow-hidden">
                                <div
                                  className={`h-full bg-gradient-to-r ${barColor} transition-all`}
                                  style={{ width: `${prev.chancePct}%` }}
                                />
                              </div>
                              <div className="flex flex-wrap gap-1 pt-1">
                                {prev.factors.map((f, idx) => (
                                  <span
                                    key={idx}
                                    className={`text-[9.5px] px-1.5 py-0.5 rounded font-bold border ${
                                      f.delta > 0
                                        ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-200'
                                        : f.delta < 0
                                          ? 'bg-rose-500/15 border-rose-400/35 text-rose-200'
                                          : 'bg-white/5 border-white/10 text-stone-300'
                                    }`}
                                  >
                                    {f.label}: {f.delta >= 0 ? `+${f.delta}%` : `${f.delta}%`}
                                  </span>
                                ))}
                              </div>
                            </div>

                            {/* Pilih Gaya Negosiasi */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              {stances.map((st) => {
                                const active = negoStance === st.id;
                                return (
                                  <button
                                    key={st.id}
                                    type="button"
                                    onClick={() => setNegoStance(st.id)}
                                    className={`p-2.5 rounded-xl border text-left transition ${
                                      active
                                        ? 'bg-amber-400/20 border-amber-400 text-stone-100 shadow'
                                        : 'bg-white/5 border-white/10 text-stone-300 hover:bg-white/10'
                                    }`}
                                  >
                                    <div className="text-xs font-extrabold">{st.title}</div>
                                    <div className="text-[10px] font-bold text-amber-300 mt-0.5">{st.sub}</div>
                                    <div className="text-[10px] text-stone-300 mt-1">{st.perk}</div>
                                  </button>
                                );
                              })}
                            </div>

                            <div className="text-[10.5px] text-stone-300 bg-rose-950/35 border border-rose-400/30 rounded-lg px-2.5 py-2 leading-relaxed">
                              ⚠️ <b>Risiko Gagal Nego:</b> Jika direktur menolak, biaya proposal{' '}
                              <b className="text-rose-300">{formatRupiah(prev.proposalFee)}</b> (20%) hangus &amp; perusahaan menunggu <b>2 hari</b> sebelum bisa dinego ulang. Jika deal, biaya penuh{' '}
                              <b className="text-amber-300">{formatRupiah(nDef.signFee)}</b> dibayarkan.
                            </div>

                            <button
                              type="button"
                              disabled={!canStart}
                              onClick={() => {
                                const res = snap.negotiateCorporateContract(negotiatingId, negoStance);
                                setLastNegoResult(res);
                                if (res.success || (res.cooldownDays ?? 0) > 0) {
                                  setNegotiatingId(null);
                                }
                              }}
                              className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs shadow disabled:opacity-40"
                            >
                              {prev.cooldownDaysLeft > 0
                                ? `⏳ Tunggu ${prev.cooldownDaysLeft} Hari Sebelum Nego Ulang`
                                : coins < nDef.signFee
                                  ? `Saldo Kurang (Butuh ${formatRupiah(nDef.signFee)})`
                                  : `🤝 Ajukan Penawaran Sekarang (Peluang ${prev.chancePct}%)`}
                            </button>
                          </div>
                        );
                      })()}

                      {/* 5 Corporate Partner Cards (with Negotiation, 7-Day SLA Target, Bonus & Breach Penalty!) */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {CORPORATE_CONTRACT_ORDER.map((cid) => {
                          const cDef = CORPORATE_CONTRACTS[cid];
                          const signed = autoCfg.signedContracts.includes(cid);
                          const lvlOk = snap.level >= cDef.minLevel;
                          const prog = autoCfg.contractProgress?.[cid];
                          const effBonus = prog?.negotiatedPriceBonus ?? cDef.priceBonus;
                          const effTarget = prog?.negotiatedTargetQty ?? cDef.cycleTargetQty;
                          const cooldownUntil = autoCfg.contractCooldownUntil?.[cid] ?? 0;
                          const cooldownLeft = Math.max(0, cooldownUntil - snap.day);
                          const canNegotiate = lvlOk && hasLogistik && cooldownLeft <= 0;
                          const delivered = prog?.deliveredQty ?? 0;
                          const daysLeft = prog ? Math.max(0, prog.dueDay - snap.day) : cDef.cycleDays;
                          const targetMet = delivered >= effTarget;
                          const pct = Math.min(100, Math.round((delivered / Math.max(1, effTarget)) * 100));
                          return (
                            <div
                              key={cid}
                              className={`p-3 rounded-xl border flex flex-col justify-between gap-2 ${
                                signed
                                  ? prog?.missedStreak
                                    ? 'bg-rose-950/40 border-rose-400/55'
                                    : 'bg-emerald-950/45 border-emerald-400/50'
                                  : negotiatingId === cid
                                    ? 'bg-amber-950/35 border-amber-400/60'
                                    : 'bg-white/5 border-white/10'
                              }`}
                            >
                              <div>
                                <div className="flex items-start justify-between gap-1.5">
                                  <div className="font-extrabold text-xs text-stone-100 leading-tight">
                                    {cDef.emoji} {cDef.companyName}
                                  </div>
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 font-extrabold shrink-0">
                                    +{Math.round(effBonus * 100)}%
                                  </span>
                                </div>
                                <div className="text-[10px] font-bold text-indigo-300 mt-0.5">
                                  Sektor: {cDef.sectorLabel} • Min Lv.{cDef.minLevel}
                                </div>
                                <p className="text-[11px] text-stone-300 leading-snug mt-1">
                                  {cDef.desc}
                                </p>
                                {/* SLA Terms Box: Target / Bonus / Penalty */}
                                <div className="mt-2 grid grid-cols-3 gap-1 text-[10px] bg-black/30 rounded-lg p-1.5 border border-white/10">
                                  <div>
                                    <div className="text-stone-400">Target/{cDef.cycleDays}h</div>
                                    <div className="font-extrabold text-stone-100">{effTarget} item</div>
                                  </div>
                                  <div>
                                    <div className="text-stone-400">Bonus SLA</div>
                                    <div className="font-extrabold text-emerald-300">+{formatRupiah(cDef.slaBonus)}</div>
                                  </div>
                                  <div>
                                    <div className="text-stone-400">Denda Gagal</div>
                                    <div className="font-extrabold text-rose-300">-{formatRupiah(cDef.penaltyFee)}</div>
                                  </div>
                                </div>

                                {signed && (
                                  <div className="mt-2 space-y-1">
                                    <div className="flex items-center justify-between text-[10px] font-bold">
                                      <span className={targetMet ? 'text-emerald-300' : 'text-amber-300'}>
                                        {targetMet ? '✅ Target Tercapai:' : '📦 Terkirim:'} {delivered}/{effTarget}
                                      </span>
                                      <span className="text-stone-300">⏱ Sisa {daysLeft} hari</span>
                                    </div>
                                    <div className="h-1.5 rounded-full bg-stone-800 overflow-hidden">
                                      <div
                                        className={`h-full transition-all ${
                                          targetMet ? 'bg-emerald-400' : daysLeft <= 2 ? 'bg-rose-400' : 'bg-amber-400'
                                        }`}
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                    {(prog?.missedStreak ?? 0) >= 1 && (
                                      <div className="text-[10px] font-extrabold text-rose-300 bg-rose-500/20 border border-rose-400/40 rounded px-1.5 py-0.5 animate-pulse">
                                        ⚠️ SP1! Gagal 1× lagi kontrak diputus sepihak + denda!
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                              {signed ? (
                                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/10">
                                  <span className="text-[10px] font-extrabold text-emerald-300">
                                    ✅ Aktif {(prog?.fulfilledCount ?? 0) > 0 ? `• ${prog?.fulfilledCount}× Lulus` : ''}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => snap.cancelCorporateContract(cid)}
                                    className="px-2 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 text-[10px] font-bold"
                                  >
                                    Putus Kontrak
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={!canNegotiate}
                                  onClick={() => {
                                    setLastNegoResult(null);
                                    setNegotiatingId(negotiatingId === cid ? null : cid);
                                  }}
                                  className={`w-full py-1.5 rounded-lg font-extrabold text-[11px] disabled:opacity-40 transition ${
                                    cooldownLeft > 0
                                      ? 'bg-rose-950/60 border border-rose-400/40 text-rose-200'
                                      : negotiatingId === cid
                                        ? 'bg-amber-300 text-stone-950'
                                        : 'bg-amber-400 hover:bg-amber-300 text-stone-950'
                                  }`}
                                >
                                  {!lvlOk
                                    ? `🔒 Terbuka Lv.${cDef.minLevel}`
                                    : !hasLogistik
                                      ? '💼 Rekrut Koordinator Pasar Dulu'
                                      : cooldownLeft > 0
                                        ? `⏳ Gagal Nego • Tunggu ${cooldownLeft} Hari`
                                        : `🤝 Ajukan Negosiasi (${formatRupiah(cDef.signFee)})`}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* 2. TANAM OTOMATIS & TEBAR IKAN OTOMATIS (GULUNG DUIT) */}
                    <div className="p-3.5 rounded-2xl bg-emerald-950/35 border border-emerald-500/35 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-extrabold text-emerald-200">
                            🌱 Tanam &amp; Tebar Ikan Otomatis (Gulung Modal)
                          </h3>
                          <p className="text-[11px] text-stone-300 mt-0.5">
                            Mandor Perkebunan &amp; Teknisi Empang otomatis menanam ulang petak/empang kosong dan membeli bibit otomatis saat stok habis agar perputaran uang mengalir terus!
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                              snap.level >= AUTO_PLANT_MIN_LEVEL
                                ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                                : 'bg-rose-500/20 border-rose-400/40 text-rose-200'
                            }`}
                          >
                            {snap.level >= AUTO_PLANT_MIN_LEVEL ? '✅' : '🔒'} Lv.{AUTO_PLANT_MIN_LEVEL}+
                          </span>
                          <button
                            type="button"
                            onClick={() => !hasKebun && setActivePanel('staff')}
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                              hasKebun
                                ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                                : 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                            }`}
                          >
                            {hasKebun ? '✅ Mandor Kebun' : '🧑‍🌾 Rekrut Mandor Kebun'}
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {/* Auto-Plant Crops */}
                        <div className="p-3 rounded-xl bg-black/30 border border-white/10 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-stone-100">
                              🌾 Tanam Ladang Otomatis
                            </span>
                            <button
                              type="button"
                              disabled={!canAutoPlant}
                              onClick={() =>
                                snap.updateAutomation({ autoPlantEnabled: !autoCfg.autoPlantEnabled })
                              }
                              className={`px-2.5 py-1 rounded-lg font-extrabold text-[11px] disabled:opacity-35 ${
                                autoCfg.autoPlantEnabled && canAutoPlant
                                  ? 'bg-emerald-500 text-stone-950'
                                  : 'bg-white/10 text-stone-300'
                              }`}
                            >
                              {autoCfg.autoPlantEnabled && canAutoPlant ? 'ON' : 'OFF'}
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {(Object.keys(CROPS) as CropId[]).map((cid) => (
                              <button
                                key={cid}
                                type="button"
                                onClick={() => snap.updateAutomation({ autoPlantCrop: cid })}
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${
                                  autoCfg.autoPlantCrop === cid
                                    ? 'bg-amber-400 border-amber-300 text-stone-950'
                                    : 'bg-white/5 border-white/10 text-stone-300 hover:bg-white/10'
                                }`}
                              >
                                {ITEMS[CROPS[cid].seedId].emoji} {CROPS[cid].name}
                              </button>
                            ))}
                          </div>
                          <label className="flex items-center gap-2 text-[11px] text-stone-300 cursor-pointer pt-1">
                            <input
                              type="checkbox"
                              checked={autoCfg.autoPlantUseFert}
                              onChange={(e) =>
                                snap.updateAutomation({ autoPlantUseFert: e.target.checked })
                              }
                              className="accent-emerald-400"
                            />
                            <span>Otomatis tabur Pupuk Kompos / NPK jika tersedia di gudang</span>
                          </label>
                        </div>

                        {/* Auto-Restock Fish */}
                        <div className="p-3 rounded-xl bg-black/30 border border-white/10 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-stone-100">
                              🐟 Tebar Ikan Empang Otomatis
                            </span>
                            <button
                              type="button"
                              disabled={!canAutoFish}
                              onClick={() =>
                                snap.updateAutomation({
                                  autoRestockFishEnabled: !autoCfg.autoRestockFishEnabled,
                                })
                              }
                              className={`px-2.5 py-1 rounded-lg font-extrabold text-[11px] disabled:opacity-35 ${
                                autoCfg.autoRestockFishEnabled && canAutoFish
                                  ? 'bg-sky-400 text-stone-950'
                                  : 'bg-white/10 text-stone-300'
                              }`}
                            >
                              {autoCfg.autoRestockFishEnabled && canAutoFish ? 'ON' : 'OFF'}
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {(Object.keys(FISH) as FishSpecies[]).map((fsp) => (
                              <button
                                key={fsp}
                                type="button"
                                onClick={() =>
                                  snap.updateAutomation({ autoRestockFishSpecies: fsp })
                                }
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${
                                  autoCfg.autoRestockFishSpecies === fsp
                                    ? 'bg-sky-400 border-sky-300 text-stone-950'
                                    : 'bg-white/5 border-white/10 text-stone-300 hover:bg-white/10'
                                }`}
                              >
                                {ITEMS[FISH[fsp].fryId].emoji} {FISH[fsp].name}
                              </button>
                            ))}
                          </div>
                          {!hasEmpang && (
                            <button
                              type="button"
                              onClick={() => setActivePanel('staff')}
                              className="text-[10px] text-amber-300 underline font-bold"
                            >
                              🐟 Rekrut Teknisi Empang &amp; Longyam dulu untuk mengaktifkan
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-2 flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5" /> Komoditas Harga Naik +35% Hari Ini
                </h3>
                <div className="flex flex-wrap gap-2 mb-3">
                  {hotItems.map((id) => (
                    <button
                      type="button"
                      key={id}
                      onClick={() => snap.setInspectedItem(id)}
                      title="Klik untuk info lengkap komoditas"
                      className="px-2.5 py-1 rounded-full bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/40 text-amber-200 text-xs font-bold transition-colors"
                    >
                      {ITEMS[id].emoji} {ITEMS[id].name} • Rp {getEffectiveSellPrice(id)}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ownedItems
                    .filter((id) =>
                      ['crop', 'livestock_product', 'fish', 'processed', 'palm'].includes(
                        ITEMS[id].category
                      )
                    )
                    .map((id) => {
                      const item = ITEMS[id];
                      const qty = inventory[id] ?? 0;
                      const price = getEffectiveSellPrice(id);
                      return (
                        <div
                          key={id}
                          onClick={() => snap.setInspectedItem(id)}
                          title="Klik untuk lihat informasi item"
                          className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 hover:border-amber-400/40 border border-white/10 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                        >
                          <div>
                            <div className="text-xs font-bold text-stone-100 underline decoration-dotted decoration-white/25 underline-offset-2">
                              {item.emoji} {item.name} (x{qty})
                            </div>
                            <div className="text-[11px] text-amber-300">
                              {formatRupiah(price)} / pcs
                            </div>
                          </div>
                          <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => sellItem(id, 1)}
                              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold"
                            >
                              Jual 1
                            </button>
                            <button
                              type="button"
                              onClick={() => sellItem(id, qty)}
                              className="px-2.5 py-1 rounded-lg bg-amber-400 text-stone-950 text-xs font-extrabold"
                            >
                              Jual Semua
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            </>
          )}

          {/* EXPAND */}
          {activePanel === 'expand' && (
            <div className="space-y-4">
              {/* Mitigasi Musim Kemarau */}
              <div className="p-3.5 rounded-xl bg-sky-950/40 border border-sky-400/30 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-extrabold text-sky-200">
                    💧 Pompa Irigasi & Embung Desa (Anti-Kemarau)
                  </div>
                  <div className="text-[11px] text-stone-300">
                    Menyiram otomatis seluruh kebun & menjaga air empang saat 6 bulan Musim Kemarau!
                  </div>
                </div>
                <button
                  type="button"
                  disabled={snap.hasIrrigationPump}
                  onClick={buyIrrigationPump}
                  className="px-3.5 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 text-stone-950 font-extrabold text-xs disabled:opacity-45 shrink-0"
                >
                  {snap.hasIrrigationPump
                    ? '✓ Terpasang'
                    : formatRupiah(IRRIGATION_PUMP_COST)}
                </button>
              </div>

              {/* Bangun Bangunan Baru Pakai Koin */}
              <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-400/35 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-extrabold text-amber-200">
                    🏬 Beli & Bangun 10 Bangunan Nusantara (Warung, Menara Air, Mushola, Kopdes, Sawit, dll.)
                  </div>
                  <div className="text-[11px] text-stone-300">
                    Beli pakai koin & letakkan bebas di lahan utama maupun kavling perluasan ({(snap.placedBuildings ?? []).length} terbangun)!
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActivePanel(null);
                    snap.setViewMode('3d');
                    snap.setLayoutTool('build');
                    snap.setLayoutEditMode(true);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs shrink-0"
                >
                  🏗️ Buka Katalog Bangunan
                </button>
              </div>

              {/* Perluasan Lahan Grid Menyatu (24x24 -> 36x36 -> hingga 48x48 = 2.304 Kotak!) */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-orange-300 mb-2">
                  🗺️ Perluas Wilayah Grid Menyatu (24×24 → 36×36 → 48×48 = 2.304 Kotak!)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {OUTER_PARCEL_ORDER.map((pid) => {
                    const op = snap.outerParcels[pid];
                    if (!op) return null;
                    const pDef = OUTER_PARCEL_DEFS[pid];
                    const reqId = pDef.requires;
                    const reqMet = !reqId || Boolean(snap.outerParcels[reqId]?.unlocked);
                    const isRing2 = pid.endsWith('_2');
                    return (
                      <div
                        key={op.id}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                          isRing2
                            ? 'bg-sky-950/30 border-sky-400/25'
                            : 'bg-white/5 border-white/15'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-stone-100">
                            {isRing2 ? '🌐' : '🗺️'} {op.name}
                          </div>
                          <div className="text-[10px] text-stone-400">
                            {op.unlocked
                              ? '✓ Menyatu dengan wilayah utama! Bebas bangun pabrik, kandang & jalan.'
                              : !reqMet && reqId
                                ? `🔒 Buka ${OUTER_PARCEL_DEFS[reqId].name.split(' (')[0]} dulu.`
                                : pDef.desc}
                          </div>
                        </div>
                        {!op.unlocked ? (
                          <button
                            type="button"
                            disabled={!reqMet}
                            onClick={() => snap.unlockOuterParcel(op.id)}
                            className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-[11px] shrink-0 disabled:opacity-40"
                          >
                            {formatRupiah(op.unlockCost)}
                          </button>
                        ) : (
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 font-bold text-[10px] shrink-0">
                            ✓ Terbuka
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300 mb-2">
                  Perluas Petak Perkebunan ({plots.filter((p) => p.unlocked).length}/12)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {plots
                    .filter((p) => !p.unlocked)
                    .map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => unlockPlot(p.id)}
                        className="p-2.5 rounded-xl bg-white/5 hover:bg-emerald-500/20 border border-white/15 text-left"
                      >
                        <div className="text-xs font-bold text-stone-100">
                          🌱 Petak #{p.id + 1}
                        </div>
                        <div className="text-[11px] text-amber-300 font-bold">
                          {formatRupiah(p.unlockCost)}
                        </div>
                      </button>
                    ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-2">
                  Upgrade Tier Kandang Ternak (Visual 3D Berubah!)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(['chicken', 'goat', 'cow'] as AnimalSpecies[]).map((sp) => {
                    const pen = pens[sp];
                    const def = ANIMALS[sp];
                    const nextTier =
                      pen.tier < 3 ? PEN_TIERS[sp][(pen.tier + 1) as PenTier] : null;
                    return (
                      <div
                        key={sp}
                        className="p-3 rounded-xl bg-white/5 border border-white/10 flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-bold text-stone-100">
                            {def.emoji} {PEN_TIERS[sp][pen.tier].name} (T{pen.tier})
                          </div>
                          <div className="text-[11px] text-stone-400">
                            Kapasitas: {pen.capacity} / {pen.maxCapacity} ekor
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!nextTier}
                          onClick={() => expandPen(sp)}
                          className="w-full py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs disabled:opacity-40"
                        >
                          {!nextTier
                            ? 'Tier Maks (T3)'
                            : `Upgrade T${pen.tier + 1} (${nextTier.capacity} ekor) • ${formatRupiah(nextTier.upgradeCost)}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-2">
                  Gali Empang Ikan Baru ({ponds.filter((p) => p.unlocked).length}/4)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {ponds
                    .filter((p) => !p.unlocked)
                    .map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => unlockPond(p.id)}
                        className="p-3 rounded-xl bg-white/5 hover:bg-sky-500/20 border border-white/15 text-left"
                      >
                        <div className="text-xs font-bold text-stone-100">
                          🐟 Empang Ikan #{p.id + 1}
                        </div>
                        <div className="text-[11px] text-amber-300 font-bold">
                          Gali • {formatRupiah(p.unlockCost)}
                        </div>
                      </button>
                    ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-violet-300 mb-2">
                  Bangun Fasilitas Pengolahan (Terbuka Bertahap per Level)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(Object.keys(FACILITIES) as FacilityId[])
                    .filter((fid) => !unlockedFacilities[fid])
                    .map((fid) => {
                      const fac = FACILITIES[fid];
                      const lockedByLvl = snap.level < fac.minLevel;
                      return (
                        <button
                          key={fid}
                          type="button"
                          onClick={() => unlockFacility(fid)}
                          className="p-3 rounded-xl bg-white/5 hover:bg-violet-500/20 border border-white/15 text-left"
                        >
                          <div className="text-xs font-bold text-stone-100">
                            {fac.emoji} {fac.name}
                          </div>
                          <div className="text-[10px] text-stone-400 my-1">
                            {fac.description}
                          </div>
                          <div className="text-[11px] text-amber-300 font-bold">
                            {lockedByLvl
                              ? `🔒 Terbuka Lv.${fac.minLevel}`
                              : `Bangun • ${formatRupiah(fac.unlockCost)}`}
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>
            </div>
          )}

          {/* QUESTS & LEVEL RANKS NUSANTARA */}
          {activePanel === 'quests' && (() => {
            const { story, daily } = getAllQuestViews(snap);
            const curRank = getLevelRank(snap.level);
            const xpNeed = xpForLevel(snap.level);
            return (
              <div className="space-y-5">
                {/* Level Rank Banner */}
                <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/80 via-stone-900/90 to-amber-950/70 border border-amber-400/30 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] uppercase tracking-wider font-bold text-amber-300">
                        Gelar Agraria Nusantara Saat Ini
                      </div>
                      <div className="text-lg font-extrabold text-stone-100 mt-0.5">
                        {curRank.badge} Level {snap.level} — {curRank.title}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-bold text-emerald-300">
                        {snap.xp} / {xpNeed} XP
                      </div>
                      <div className="w-36 h-2 rounded-full bg-stone-800 overflow-hidden mt-1">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-400 to-amber-400"
                          style={{ width: `${Math.min(100, (snap.xp / xpNeed) * 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1">
                    {LEVEL_RANKS.slice(1, 5).map((r) => {
                      const reached = snap.level >= r.level;
                      return (
                        <div
                          key={r.level}
                          className={`p-2 rounded-xl border text-[10px] ${
                            reached
                              ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                              : 'bg-black/30 border-white/10 text-stone-300'
                          }`}
                        >
                          <div className="font-bold">
                            {r.badge} Lv.{r.level} {r.title.split(' ')[0]}
                          </div>
                          <div className="text-amber-300 mt-0.5">
                            +Rp {r.bonusCoins}
                            {r.bonusItem
                              ? ` + ${r.bonusItem.qty} ${ITEMS[r.bonusItem.itemId].emoji}`
                              : ''}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Daily Village Quests */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-2">
                    Misi Harian Desa (Hari ke-{snap.day} — Reset Tiap Hari)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {daily.map((q) => {
                      const pct = Math.min(100, Math.round((q.current / q.target) * 100));
                      return (
                        <div
                          key={q.def.id}
                          className={`p-3 rounded-xl border flex flex-col justify-between gap-2 ${
                            q.claimed
                              ? 'bg-stone-900/40 border-white/5 opacity-60'
                              : q.done
                                ? 'bg-emerald-950/60 border-emerald-400/60'
                                : 'bg-white/5 border-white/10'
                          }`}
                        >
                          <div>
                            <div className="text-xs font-extrabold text-stone-100">
                              {q.def.emoji} {q.def.title}
                            </div>
                            <p className="text-[11px] text-stone-400 mt-0.5">
                              {q.def.subtitle}
                            </p>
                            <div className="mt-2 h-1.5 rounded-full bg-stone-800 overflow-hidden">
                              <div
                                className={`h-full ${q.done ? 'bg-emerald-400' : 'bg-sky-400'}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <div className="text-[10px] text-stone-300 mt-1">
                              {q.progressText}
                            </div>
                          </div>
                          <div className="pt-2 border-t border-white/10 space-y-1.5">
                            <div className="text-[10px] text-amber-300 font-bold">
                              🎁 Rp {q.def.rewardCoins} • +{q.def.rewardXp} XP
                              {q.def.rewardItems &&
                                Object.entries(q.def.rewardItems).map(([id, qty]) => (
                                  <span key={id}>
                                    {' '}
                                    • +{qty} {ITEMS[id as ItemId].emoji}
                                  </span>
                                ))}
                            </div>
                            <button
                              type="button"
                              disabled={!q.done || q.claimed}
                              onClick={() => claimQuestReward(q.def.id, true)}
                              className="w-full py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-extrabold text-[11px] disabled:opacity-35"
                            >
                              {q.claimed
                                ? '✓ Sudah Diklaim'
                                : q.done
                                  ? 'Klaim Hadiah!'
                                  : 'Belum Selesai'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Story Milestone Quests */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-2">
                    Misi Utama Berjenjang Nusantara (Babak 1 – 8)
                  </h3>
                  <div className="space-y-2">
                    {story.map((q) => {
                      const pct = Math.min(100, Math.round((q.current / q.target) * 100));
                      return (
                        <div
                          key={q.def.id}
                          className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                            q.claimed
                              ? 'bg-stone-900/40 border-white/5 opacity-60'
                              : q.done
                                ? 'bg-emerald-950/60 border-emerald-400/60'
                                : 'bg-white/5 border-white/10'
                          }`}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300">
                                Babak {q.def.chapter}
                              </span>
                              <span className="text-xs font-extrabold text-stone-100">
                                {q.def.emoji} {q.def.title}
                              </span>
                            </div>
                            <p className="text-[11px] text-stone-400 mt-0.5">
                              {q.def.subtitle}
                            </p>
                            <div className="mt-1.5 flex items-center gap-2">
                              <div className="flex-1 h-1.5 rounded-full bg-stone-800 overflow-hidden">
                                <div
                                  className={`h-full ${q.done ? 'bg-emerald-400' : 'bg-amber-400'}`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="text-[10px] text-stone-300 whitespace-nowrap">
                                {q.progressText}
                              </span>
                            </div>
                          </div>

                          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5 shrink-0">
                            <div className="text-[11px] font-bold text-amber-300 text-right">
                              Rp {q.def.rewardCoins} • +{q.def.rewardXp} XP
                              {q.def.rewardItems && (
                                <div className="text-[10px] text-emerald-300 font-semibold">
                                  {(
                                    Object.entries(q.def.rewardItems) as [
                                      ItemId,
                                      number,
                                    ][]
                                  )
                                    .map(([id, qty]) => `+${qty} ${ITEMS[id].name}`)
                                    .join(', ')}
                                </div>
                              )}
                            </div>
                            <button
                              type="button"
                              disabled={!q.done || q.claimed}
                              onClick={() => claimQuestReward(q.def.id, false)}
                              className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-extrabold text-[11px] disabled:opacity-35"
                            >
                              {q.claimed
                                ? '✓ Selesai'
                                : q.done
                                  ? 'Klaim Hadiah!'
                                  : 'Proses'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* LAYOUT EDITOR (CITIES: SKYLINES 24x24 GRID DRAG & DROP) */}
          {activePanel === 'layout' && <GridBlueprint2D />}

          {/* ENDGAME: BOS SAWIT TRILIYUNER (Agronomi Realistis 10–15x/tahun!) */}
          {activePanel === 'palm' && (() => {
            const pe = snap.palmEstate;
            const wealth = Math.max(snap.coins, snap.stats.totalEarned);
            const triliyunPct = Math.min(100, (wealth / 1_000_000_000_000) * 100);
            const pksUpgradeCost = Math.round(50_000 * Math.pow(18, Math.max(0, pe.pksLevel - 1)));
            const ageYears = (pe.treeAgeMonths / 12).toFixed(1).replace('.', ',');
            const isTbm = pe.treeAgeMonths < 30;
            const isTrek = pe.maintenance < 35;
            const isOld = pe.treeAgeMonths > 300;
            const estRotationsPerYear = isTbm
              ? 0
              : pe.maintenance >= 70 && pe.fertilized
                ? 15
                : isTrek
                  ? 10
                  : 12;

            return (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-gradient-to-r from-orange-950/75 via-stone-900 to-amber-950/70 border border-amber-400/35 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                        Target Akhir Game • Level 10
                      </div>
                      <div className="text-lg font-extrabold text-stone-100">
                        👑 BOS SAWIT TRILIYUNER NUSANTARA
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-extrabold text-amber-300">
                        {formatRupiah(wealth)} / Rp 1,00 T
                      </div>
                      <div className="text-[11px] text-emerald-300 font-bold">
                        Lahan Sawit: {formatHectares(pe.hectares)}
                      </div>
                    </div>
                  </div>
                  <div className="h-2.5 rounded-full bg-stone-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-orange-400 via-amber-400 to-emerald-400"
                      style={{ width: `${Math.max(1, triliyunPct)}%` }}
                    />
                  </div>
                </div>

                {!pe.unlocked ? (
                  <div className="p-6 rounded-2xl bg-white/5 border border-white/10 text-center space-y-3">
                    <div className="text-4xl">🌴🏭</div>
                    <div className="text-sm font-extrabold text-stone-100">
                      Buka Konsesi Perkebunan Kelapa Sawit & Pabrik PKS
                    </div>
                    <p className="text-xs text-stone-300 max-w-md mx-auto">
                      Mulai berbuah di usia 2,5–3 tahun (produktif 3–25 tahun) dengan rotasi panen realistis <b>10–15x per tahun</b>! Perluas hingga ribuan hektar & bangun di Kavling Lahan Luar!
                    </p>
                    <button
                      type="button"
                      onClick={unlockPalmEstate}
                      className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs"
                    >
                      {snap.level < PALM_UNLOCK_LEVEL
                        ? `🔒 Terbuka Mulai Level ${PALM_UNLOCK_LEVEL} (Kamu Lv.${snap.level})`
                        : `Buka 1 Ha Sawit & PKS • ${formatRupiah(PALM_INITIAL_COST)}`}
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Agronomy Stats Banner */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                      <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                        <div className="text-[10px] text-stone-400">Usia Tanaman Sawit</div>
                        <div className="font-extrabold text-stone-100 mt-0.5">
                          {ageYears} Tahun
                        </div>
                        <div className="text-[10px] text-emerald-300">
                          {isTbm
                            ? '🌱 Masa TBM (< 2,5 thn)'
                            : isOld
                              ? '⚠️ Tua (> 25 thn) — Replanting!'
                              : '✅ Masa Produktif (3–25 thn)'}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                        <div className="text-[10px] text-stone-400">Perawatan & Pemupukan</div>
                        <div className="font-extrabold text-stone-100 mt-0.5">
                          {Math.floor(pe.maintenance)}% • {pe.fertilized ? 'Terpupuk' : 'Butuh Pupuk'}
                        </div>
                        <div className={`text-[10px] ${isTrek ? 'text-rose-300 font-bold' : 'text-amber-300'}`}>
                          {isTrek ? '⚠️ Musim Trek (-45% hasil!)' : 'Bebas Musim Trek'}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                        <div className="text-[10px] text-stone-400">Rotasi Panen Tahun Ini</div>
                        <div className="font-extrabold text-amber-300 mt-0.5">
                          {pe.harvestsThisYear}x (Est. {estRotationsPerYear}x/thn)
                        </div>
                        <div className="text-[10px] text-stone-300">
                          Standar: 10–15 rotasi / tahun
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2.5">
                        <div className="flex justify-between text-xs font-bold">
                          <span>
                            {isTbm
                              ? '🌱 Menunggu Usia 2,5 Tahun (TBM)'
                              : pe.harvestProgress >= 100
                                ? '🌴 TBS Matang & Brondolan Jatuh!'
                                : '🌴 Pematangan TBS Blok'}
                          </span>
                          <span className="text-amber-300">
                            {isTbm ? `${ageYears}/2,5 thn` : `${Math.floor(pe.harvestProgress)}%`}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-stone-800 overflow-hidden">
                          <div
                            className="h-full bg-emerald-400"
                            style={{
                              width: `${
                                isTbm
                                  ? Math.min(100, (pe.treeAgeMonths / 30) * 100)
                                  : Math.min(100, pe.harvestProgress)
                              }%`,
                            }}
                          />
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={isTbm || pe.harvestProgress < 100}
                            onClick={harvestPalmEstate}
                            className="flex-1 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-extrabold text-xs disabled:opacity-35"
                          >
                            Panen TBS & Ekspor
                          </button>
                          <button
                            type="button"
                            onClick={() => snap.carePalmEstate()}
                            className="px-3 py-2 rounded-lg bg-lime-500/20 hover:bg-lime-500/35 border border-lime-400/40 text-lime-200 font-extrabold text-xs"
                          >
                            🌿 Rawat & Pupuk
                          </button>
                          <button
                            type="button"
                            onClick={togglePalmAutoExport}
                            className={`px-2.5 py-2 rounded-lg text-xs font-bold border ${
                              pe.autoExport
                                ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                                : 'bg-white/5 border-white/15 text-stone-300'
                            }`}
                          >
                            {pe.autoExport ? 'Auto: ON' : 'Auto: OFF'}
                          </button>
                        </div>
                        {isOld && (
                          <button
                            type="button"
                            onClick={() => snap.replantPalmEstate()}
                            className="w-full py-1.5 rounded-lg bg-rose-500/25 border border-rose-400/40 text-rose-200 text-xs font-bold"
                          >
                            🌱 Peremajaan (Replanting Sawit Tua)
                          </button>
                        )}
                      </div>

                      <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex flex-col justify-between gap-2">
                        <div>
                          <div className="text-xs font-extrabold text-stone-100">
                            🏭 Pabrik Kelapa Sawit (PKS) — Skala Lv.{pe.pksLevel}/6
                          </div>
                          <div className="text-[11px] text-stone-400 mt-0.5">
                            Loading Ramp, Sterilizer, Boiler & Tangki CPO! Setiap upgrade melipatgandakan profit CPO 3.4x!
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={pe.pksLevel >= 6}
                          onClick={upgradePks}
                          className="w-full py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs disabled:opacity-40"
                        >
                          {pe.pksLevel >= 6
                            ? 'Skala Maksimal!'
                            : `Upgrade PKS Lv.${pe.pksLevel + 1} • ${formatRupiah(pksUpgradeCost)}`}
                        </button>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-orange-300 mb-2">
                        Ekspansi Konsesi Lahan Sawit Berhektar-Hektar
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {[1, 10, 100, 1000, 10000].map((ha) => (
                          <button
                            key={ha}
                            type="button"
                            onClick={() => buyPalmHectares(ha)}
                            className="p-3 rounded-xl bg-white/5 hover:bg-amber-400/20 border border-white/15 text-left"
                          >
                            <div className="text-sm font-extrabold text-amber-300">
                              +{formatHectares(ha)}
                            </div>
                            <div className="text-[11px] text-stone-300 mt-0.5">
                              {formatRupiah(getPalmHectareCost(ha))}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            );
          })()}

          {/* STAFF / PEGAWAI & GAJI BULANAN + KAMPUNG RUMAH PEGAWAI */}
          {activePanel === 'staff' && (() => {
            const hiredList = snap.staff ?? [];
            const totalPayroll = hiredList.reduce((acc, st) => acc + st.monthlySalary, 0);
            const builtHouses = hiredList.filter((st) => st.houseLevel > 0).length;
            const totalRoles = Object.keys(STAFF_ROLES).length;
            const cal = getIndonesianCalendar(snap.day);
            const daysToPayday = Math.max(1, 31 - cal.dateOfMonth);
            const happiness = computeWorkerHappiness(snap);
            const feastCost = Math.max(1500, hiredList.length * 500);
            const happyCardCls =
              happiness.tone === 'great'
                ? 'bg-emerald-950/45 border-emerald-400/40'
                : happiness.tone === 'good'
                  ? 'bg-sky-950/40 border-sky-400/35'
                  : happiness.tone === 'warn'
                    ? 'bg-amber-950/45 border-amber-400/45'
                    : 'bg-rose-950/55 border-rose-400/55';
            const happyBarCls =
              happiness.tone === 'great'
                ? 'from-emerald-400 to-lime-400'
                : happiness.tone === 'good'
                  ? 'from-sky-400 to-emerald-400'
                  : happiness.tone === 'warn'
                    ? 'from-amber-400 to-orange-400'
                    : 'from-rose-500 to-red-400';
            return (
              <div className="space-y-4">
                {/* Indeks Kebahagiaan Pekerja */}
                <div className={`p-3.5 rounded-2xl border space-y-2.5 ${happyCardCls}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-black/30 border border-white/10 flex items-center justify-center text-2xl shrink-0">
                        {happiness.emoji}
                      </div>
                      <div>
                        <div className="text-[10px] font-extrabold uppercase tracking-wider text-stone-300">
                          Indeks Kebahagiaan Pekerja
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xl font-black text-stone-100 tabular-nums">
                            {happiness.score}%
                          </span>
                          <span className="text-xs font-extrabold text-amber-300">
                            • {happiness.label}
                          </span>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => snap.throwStaffFeast()}
                      className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-[11px] shadow transition shrink-0"
                    >
                      🎉 Syukuran &amp; Bonus Tim ({formatRupiah(feastCost)})
                    </button>
                  </div>

                  <div className="h-2.5 rounded-full bg-stone-900/90 overflow-hidden border border-white/10">
                    <div
                      className={`h-full bg-gradient-to-r ${happyBarCls} transition-all duration-300`}
                      style={{ width: `${happiness.score}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[10px]">
                    <div className="px-2 py-1.5 rounded-lg bg-black/25 border border-white/10 flex justify-between">
                      <span className="text-stone-400">💰 Moral Gaji</span>
                      <span className="font-extrabold text-emerald-300">+{happiness.factors.moralePts}</span>
                    </div>
                    <div className="px-2 py-1.5 rounded-lg bg-black/25 border border-white/10 flex justify-between">
                      <span className="text-stone-400">🏡 Rumah ({happiness.builtHouses})</span>
                      <span className="font-extrabold text-sky-300">+{happiness.factors.housingPts}</span>
                    </div>
                    <div className="px-2 py-1.5 rounded-lg bg-black/25 border border-white/10 flex justify-between">
                      <span className="text-stone-400">🕌 Fasilitas ({happiness.socialFacilities})</span>
                      <span className="font-extrabold text-amber-300">+{happiness.factors.facilityPts}</span>
                    </div>
                    <div className="px-2 py-1.5 rounded-lg bg-black/25 border border-white/10 flex justify-between">
                      <span className="text-stone-400">🔥 Keresahan</span>
                      <span
                        className={`font-extrabold ${
                          happiness.factors.unrestPenalty < 0 ? 'text-rose-300' : 'text-emerald-300'
                        }`}
                      >
                        {happiness.factors.unrestPenalty < 0
                          ? happiness.factors.unrestPenalty
                          : 'Aman'}
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-stone-200 leading-relaxed">
                    ✨ {happiness.effectText}
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-3 rounded-xl bg-teal-500/15 border border-teal-400/30">
                    <div className="text-[10px] text-teal-200 font-bold uppercase">Pegawai Aktif</div>
                    <div className="text-lg font-black text-stone-100 mt-0.5">
                      {hiredList.length} / {totalRoles}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/30">
                    <div className="text-[10px] text-amber-200 font-bold uppercase">Gaji Bulanan</div>
                    <div className="text-lg font-black text-amber-300 mt-0.5">
                      {formatRupiah(totalPayroll)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-sky-500/15 border border-sky-400/30">
                    <div className="text-[10px] text-sky-200 font-bold uppercase">Gajian Berikutnya</div>
                    <div className="text-sm font-black text-sky-200 mt-1">
                      {daysToPayday} hari lagi
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/30">
                    <div className="text-[10px] text-emerald-200 font-bold uppercase">Rumah Pegawai</div>
                    <div className="text-lg font-black text-emerald-300 mt-0.5">
                      🏡 {builtHouses} Unit
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-stone-300 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex-1 min-w-[220px]">
                    💡 <b>Lokasi Kampung Rumah Pegawai:</b> Rumah pegawai dibangun otomatis di <b>sisi Selatan luar pagar kebun (Jalan Kampung Pegawai)</b> begitu tabungan mencapai 100% atau diberi bonus bangun.
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      snap.focusCameraOn(0, 24.4, 0.95);
                      setActivePanel(null);
                    }}
                    className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-extrabold text-[11px] shrink-0 shadow"
                  >
                    📍 Lihat Kampung Pegawai (3D)
                  </button>
                </div>

                {(() => {
                  const hasMbgKitchen = (snap.placedBuildings ?? []).some(
                    (b) => b.kind === 'mbg_kitchen'
                  );
                  const farmRoles: StaffRoleId[] = [
                    'kebun',
                    'ternak',
                    'empang',
                    'olahan',
                    'logistik',
                    'sawit',
                  ];
                  const mbgRoles: StaffRoleId[] = [
                    'mbg_chef',
                    'mbg_driver',
                    'mbg_washer',
                    'mbg_nutritionist',
                  ];

                  const renderStaffCard = (role: StaffRoleId) => {
                    const def = STAFF_ROLES[role];
                    const hired = hiredList.find((st) => st.role === role);
                    const lockedLevel = snap.level < def.minLevel;
                    const missingBuilding =
                      Boolean(def.requiresBuilding) &&
                      !(snap.placedBuildings ?? []).some((b) => b.kind === def.requiresBuilding);
                    const locked = lockedLevel || missingBuilding;
                    const houseBonusCost = hired ? NPC_HOUSING_BONUS_COST * (hired.houseLevel + 1) : 0;
                    const houseLabel = !hired || hired.houseLevel === 0
                      ? 'Belum punya rumah (menabung)'
                      : hired.houseLevel === 1
                        ? '🏡 Lv.1 Rumah Panggung Kayu'
                        : hired.houseLevel === 2
                          ? '🏠 Lv.2 Rumah Tembok Genteng'
                          : '✨ Lv.3 Rumah Minimalis Modern';
                    return (
                      <div
                        key={role}
                        className={`p-3.5 rounded-2xl border flex flex-col justify-between gap-3 ${
                          hired
                            ? 'bg-emerald-950/35 border-emerald-400/35'
                            : def.requiresBuilding === 'mbg_kitchen'
                              ? 'bg-blue-950/30 border-blue-400/25'
                              : 'bg-white/5 border-white/10'
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <span className="text-2xl">{def.emoji}</span>
                              <div>
                                <div className="text-xs font-extrabold text-stone-100">
                                  {hired ? hired.name : def.defaultName}
                                </div>
                                <div className="text-[11px] font-bold text-amber-300">
                                  {def.title}
                                </div>
                              </div>
                            </div>
                            {hired ? (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-300 text-[10px] font-extrabold">
                                AKTIF
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-white/10 text-stone-300 text-[10px] font-bold">
                                Lv.{def.minLevel}+
                              </span>
                            )}
                          </div>

                          <p className="text-[11px] text-stone-300 leading-relaxed">
                            {def.dutySummary}
                          </p>

                          <div className="flex items-center justify-between text-[11px] text-stone-300 bg-black/25 rounded-lg px-2.5 py-1.5">
                            <span>💸 Gaji Bulanan:</span>
                            <span className="font-extrabold text-amber-300">
                              {formatRupiah(def.monthlySalary)} / bln
                            </span>
                          </div>

                          {hired && (
                            <div className="p-2.5 rounded-xl bg-black/30 border border-white/10 space-y-1.5">
                              <div className="flex items-center justify-between text-[10px]">
                                <span className="text-stone-300 font-semibold">{houseLabel}</span>
                                <span className="text-emerald-300 font-bold">
                                  Kerja: {hired.totalWorkDone}x • Gajian: {hired.monthsPaid} bln
                                </span>
                              </div>
                              {hired.houseLevel < 3 && (
                                <>
                                  <div className="flex justify-between text-[10px] text-stone-400">
                                    <span>Tabungan Rumah Sendiri</span>
                                    <span className="text-amber-300 font-bold">
                                      {Math.floor(hired.houseSavings)}%
                                    </span>
                                  </div>
                                  <div className="h-1.5 rounded-full bg-stone-800 overflow-hidden">
                                    <div
                                      className="h-full bg-emerald-400 transition-all"
                                      style={{ width: `${Math.min(100, hired.houseSavings)}%` }}
                                    />
                                  </div>
                                </>
                              )}
                            </div>
                          )}
                        </div>

                        {hired ? (
                          <div className="flex flex-wrap gap-1.5">
                            {hired.houseLevel > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const [hx, hz] =
                                    NPC_HOUSE_VILLAGE_SLOTS[
                                      hired.houseSlotIdx % NPC_HOUSE_VILLAGE_SLOTS.length
                                    ];
                                  snap.focusCameraOn(hx, hz - 0.6, 1.25);
                                  setActivePanel(null);
                                }}
                                className="px-2.5 py-2 rounded-xl bg-sky-500/25 hover:bg-sky-500/40 border border-sky-400/40 text-sky-200 font-bold text-[11px]"
                              >
                                📍 Lihat Rumah
                              </button>
                            )}
                            {hired.houseLevel < 3 && (
                              <button
                                type="button"
                                onClick={() => snap.giveHousingBonus(hired.id)}
                                className="flex-1 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-extrabold text-[11px]"
                              >
                                🏡 {hired.houseLevel === 0 ? 'Bantu Bangun' : `Upgrade Lv.${hired.houseLevel + 1}`} • {formatRupiah(houseBonusCost)}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => snap.fireStaff(hired.id)}
                              className="px-3 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/35 text-rose-200 font-bold text-[11px]"
                            >
                              Berhentikan
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={locked}
                            onClick={() => snap.hireStaff(role)}
                            className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs disabled:opacity-40"
                          >
                            {lockedLevel
                              ? `Terbuka di Level ${def.minLevel}`
                              : missingBuilding
                                ? '🏗️ Bangun Dapur SPPG MBG Dulu'
                                : `🤝 Rekrut Pegawai • ${formatRupiah(def.hireCost)}`}
                          </button>
                        )}
                      </div>
                    );
                  };

                  return (
                    <div className="space-y-4">
                      <div>
                        <div className="text-[11px] font-extrabold text-emerald-300 uppercase tracking-wider mb-2">
                          🌾 Tim Operasional Kebun, Ternak, Empang & Sawit
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {farmRoles.map(renderStaffCard)}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-white/10 space-y-3">
                        <div className="p-3 rounded-2xl bg-blue-950/50 border border-blue-400/35 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-xs font-extrabold text-blue-200">
                              🍱 Divisi Dapur SPPG MBG — Badan Gizi Nasional
                            </div>
                            <p className="text-[11px] text-stone-300 mt-0.5">
                              {hasMbgKitchen
                                ? '✅ Dapur SPPG MBG aktif! Rekrut Juru Masak, Kurir Mobil MBG, Pencuci Ompreng & Ahli Gizi untuk omzet catering gizi harian.'
                                : `Bangun Dapur SPPG MBG (5×4 • Modal ${formatRupiah(CUSTOM_BUILDINGS.mbg_kitchen.cost)}) terlebih dahulu untuk membuka rekrutmen karyawan khusus MBG!`}
                            </p>
                          </div>
                          {!hasMbgKitchen && (
                            <button
                              type="button"
                              onClick={() => {
                                snap.setBuildPaletteKind('mbg_kitchen');
                                snap.setLayoutTool('build');
                                snap.setLayoutEditMode(true);
                                setActivePanel(null);
                              }}
                              className="px-3 py-2 rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-extrabold text-[11px] shrink-0 shadow"
                            >
                              🏗️ Bangun Dapur MBG ({formatRupiah(CUSTOM_BUILDINGS.mbg_kitchen.cost)})
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {mbgRoles.map(renderStaffCard)}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            );
          })()}

          {/* SMART FARMING IOT TECH TREE */}
          {activePanel === 'iot' && (() => {
            const curIot = snap.iotUnlocked ?? DEFAULT_IOT_UNLOCKED;
            const unlockedCount = (Object.keys(IOT_TECHS) as IotTechId[]).filter(
              (id) => curIot[id]
            ).length;
            return (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-gradient-to-r from-cyan-950/80 via-sky-950/70 to-emerald-950/70 border border-cyan-400/35 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-black text-cyan-200">
                      🤖 Transformasi Agribisnis 4.0 & Smart Farming IoT
                    </div>
                    <p className="text-xs text-stone-300 mt-0.5">
                      Pasang sensor tanah, Drone 3D pemindai kebun, Smart Feeder, AI Smart Grid & Radar Anti-Mafia untuk otomatisasi penuh!
                    </p>
                  </div>
                  <div className="px-3 py-1.5 rounded-xl bg-cyan-400/20 border border-cyan-300/40 text-xs font-extrabold text-cyan-200">
                    {unlockedCount} / 5 Teknologi Aktif
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(Object.keys(IOT_TECHS) as IotTechId[]).map((tid) => {
                    const def = IOT_TECHS[tid];
                    const active = Boolean(curIot[tid]);
                    const locked = snap.level < def.minLevel;
                    return (
                      <div
                        key={tid}
                        className={`p-4 rounded-2xl border flex flex-col justify-between gap-3 ${
                          active
                            ? 'bg-cyan-950/40 border-cyan-400/45 shadow-lg shadow-cyan-500/10'
                            : 'bg-white/5 border-white/10'
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <span className="text-2xl">{def.emoji}</span>
                              <div>
                                <div className="text-xs font-extrabold text-stone-100">
                                  {def.name}
                                </div>
                                <div className="text-[10px] font-bold text-cyan-300">
                                  {def.shortTag}
                                </div>
                              </div>
                            </div>
                            {active ? (
                              <span className="px-2 py-0.5 rounded-full bg-cyan-400 text-stone-950 text-[10px] font-black">
                                ONLINE
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-white/10 text-stone-300 text-[10px] font-bold">
                                Lv.{def.minLevel}+
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-stone-300 leading-relaxed">{def.desc}</p>
                          <div className="text-[10px] text-emerald-300/90 bg-black/30 rounded-lg px-2.5 py-1.5">
                            ✨ <b>Visual 3D:</b> {def.visual3d}
                          </div>
                        </div>

                        {active ? (
                          <div className="w-full py-2 rounded-xl bg-cyan-400/15 border border-cyan-400/35 text-center text-xs font-extrabold text-cyan-200">
                            ✅ Terpasang & Beroperasi Otomatis
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={locked}
                            onClick={() => snap.unlockIotTech(tid)}
                            className="w-full py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-stone-950 font-extrabold text-xs disabled:opacity-40"
                          >
                            {locked
                              ? `Terbuka di Level ${def.minLevel}`
                              : `⚡ Pasang IoT • ${formatRupiah(def.cost)}`}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* STATISTIK LENGKAP & LAPORAN LABA RUGI (P&L) */}
          {activePanel === 'stats' && (() => {
            const fin = snap.finance ?? DEFAULT_FINANCE_STATS;
            const totalRev =
              fin.totalSalesRevenue + fin.totalOrderRevenue + fin.totalPassiveRevenue;
            const totalExp =
              fin.totalPurchaseExpense + fin.totalBuildExpense + fin.totalSalaryExpense;
            const netProfit = totalRev - totalExp;
            const profitMargin = totalRev > 0 ? Math.round((netProfit / totalRev) * 100) : 0;
            const todayNet = fin.todayIncome - fin.todayExpense;

            const chartRows = [
              ...fin.history,
              {
                day: snap.day,
                label: 'Hari Ini',
                income: fin.todayIncome,
                expense: fin.todayExpense,
                net: todayNet,
              },
            ].slice(-10);
            const maxBar = Math.max(
              100,
              ...chartRows.map((r) => Math.max(r.income, r.expense))
            );

            return (
              <div className="space-y-4">
                {/* Headline Laba / Rugi Bersih */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/30">
                    <div className="text-[10px] font-bold uppercase text-emerald-200">
                      Total Pemasukan
                    </div>
                    <div className="text-lg font-black text-emerald-300 mt-0.5">
                      +{formatRupiah(totalRev)}
                    </div>
                    <div className="text-[10px] text-stone-300 mt-1">
                      Hari ini: +{formatRupiah(fin.todayIncome)}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-400/30">
                    <div className="text-[10px] font-bold uppercase text-rose-200">
                      Total Pengeluaran
                    </div>
                    <div className="text-lg font-black text-rose-300 mt-0.5">
                      -{formatRupiah(totalExp)}
                    </div>
                    <div className="text-[10px] text-stone-300 mt-1">
                      Hari ini: -{formatRupiah(fin.todayExpense)}
                    </div>
                  </div>
                  <div
                    className={`p-3.5 rounded-2xl border ${
                      netProfit >= 0
                        ? 'bg-amber-500/15 border-amber-400/40'
                        : 'bg-rose-950/60 border-rose-500/45'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase text-stone-200">
                        Laba / Rugi Bersih
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-black ${
                          netProfit >= 0
                            ? 'bg-emerald-400 text-stone-950'
                            : 'bg-rose-500 text-white'
                        }`}
                      >
                        {netProfit >= 0 ? `UNTUNG ${profitMargin}%` : 'RUGI'}
                      </span>
                    </div>
                    <div
                      className={`text-lg font-black mt-0.5 ${
                        netProfit >= 0 ? 'text-amber-300' : 'text-rose-300'
                      }`}
                    >
                      {netProfit >= 0 ? '+' : '-'}
                      {formatRupiah(Math.abs(netProfit))}
                    </div>
                    <div className="text-[10px] text-stone-300 mt-1">
                      Hari ini: {todayNet >= 0 ? '+' : '-'}
                      {formatRupiah(Math.abs(todayNet))}
                    </div>
                  </div>
                </div>

                {/* Rincian Laba Rugi (Pemasukan vs Pengeluaran) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                    <div className="text-xs font-extrabold text-emerald-300">
                      📈 Rincian Pendapatan
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-stone-300">Penjualan Pasar & Gudang ({fin.salesCount}x)</span>
                      <span className="font-bold text-stone-100">{formatRupiah(fin.totalSalesRevenue)}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-stone-300">Pesanan MBG, Kopdes & Lokal</span>
                      <span className="font-bold text-stone-100">{formatRupiah(fin.totalOrderRevenue)}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-stone-300">Panen Sawit CPO & Pasif Bangunan</span>
                      <span className="font-bold text-stone-100">{formatRupiah(fin.totalPassiveRevenue)}</span>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                    <div className="text-xs font-extrabold text-rose-300">
                      📉 Rincian Pengeluaran
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-stone-300">Belanja Bibit, Pakan & Pupuk</span>
                      <span className="font-bold text-stone-100">{formatRupiah(fin.totalPurchaseExpense)}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-stone-300">Rekrutmen, Rumah NPC & IoT</span>
                      <span className="font-bold text-stone-100">{formatRupiah(fin.totalBuildExpense)}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-stone-300">Gaji Bulanan Pegawai ({fin.salaryPaymentsCount}x)</span>
                      <span className="font-bold text-stone-100">{formatRupiah(fin.totalSalaryExpense)}</span>
                    </div>
                  </div>
                </div>

                {/* Pemilih Periode Laporan PnL: Harian / Bulanan / Tahunan */}
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="text-xs font-extrabold text-amber-300">
                    📑 Periode Laporan Laba Rugi (P&amp;L)
                  </div>
                  <div className="flex items-center gap-1 bg-white/5 border border-white/10 rounded-xl p-1">
                    {[
                      { id: 'daily' as const, label: '📅 Harian' },
                      { id: 'monthly' as const, label: '🗓️ Bulanan' },
                      { id: 'annual' as const, label: '🏆 Tahunan' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setStatsPeriod(tab.id)}
                        className={`px-3 py-1 rounded-lg text-[11px] font-extrabold transition-colors ${
                          statsPeriod === tab.id
                            ? 'bg-amber-400 text-stone-950 shadow'
                            : 'text-stone-300 hover:bg-white/10'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Grafik & Tabel Sesuai Periode Terpilih */}
                {statsPeriod === 'daily' && (
                  <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-extrabold text-amber-300">
                        📊 Grafik Arus Kas Harian (10 Hari Terakhir)
                      </div>
                      <div className="flex items-center gap-3 text-[10px] text-stone-300">
                        <span className="flex items-center gap-1">
                          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400 inline-block" /> Masuk
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="w-2.5 h-2.5 rounded-sm bg-rose-400 inline-block" /> Keluar
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 items-end h-28 pt-2">
                      {chartRows.map((row, i) => (
                        <div key={i} className="flex flex-col items-center gap-1 h-full justify-end">
                          <div className="w-full flex items-end justify-center gap-0.5 flex-1">
                            <div
                              title={`Masuk: ${formatRupiah(row.income)}`}
                              className="w-2.5 rounded-t bg-emerald-400/90 transition-all"
                              style={{ height: `${Math.max(4, Math.round((row.income / maxBar) * 100))}%` }}
                            />
                            <div
                              title={`Keluar: ${formatRupiah(row.expense)}`}
                              className="w-2.5 rounded-t bg-rose-400/90 transition-all"
                              style={{ height: `${Math.max(4, Math.round((row.expense / maxBar) * 100))}%` }}
                            />
                          </div>
                          <span className="text-[9px] text-stone-400 truncate max-w-full">
                            {row.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {statsPeriod === 'monthly' && (() => {
                  const calNow = getIndonesianCalendar(snap.day);
                  const curMInc = fin.curMonthIncome ?? 0;
                  const curMExp = fin.curMonthExpense ?? 0;
                  const curMSal = fin.curMonthSalary ?? 0;
                  const months = [
                    ...(fin.monthlyHistory ?? []),
                    {
                      key: 'current',
                      label: `${calNow.monthShort} ${calNow.year} (Berjalan)`,
                      income: curMInc,
                      expense: curMExp,
                      salaryExpense: curMSal,
                      net: curMInc - curMExp,
                    },
                  ].slice(-12);
                  const maxM = Math.max(100, ...months.map((m) => Math.max(m.income, m.expense)));
                  return (
                    <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-3">
                      <div className="text-xs font-extrabold text-sky-300">
                        🗓️ Laporan Laba Rugi Bulanan (Per Bulan Kalender)
                      </div>
                      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 items-end h-28 pt-2">
                        {months.slice(-6).map((m) => (
                          <div key={m.key} className="flex flex-col items-center gap-1 h-full justify-end">
                            <div className="w-full flex items-end justify-center gap-1 flex-1">
                              <div
                                title={`Masuk: ${formatRupiah(m.income)}`}
                                className="w-3 rounded-t bg-emerald-400/90"
                                style={{ height: `${Math.max(6, Math.round((m.income / maxM) * 100))}%` }}
                              />
                              <div
                                title={`Keluar: ${formatRupiah(m.expense)}`}
                                className="w-3 rounded-t bg-rose-400/90"
                                style={{ height: `${Math.max(6, Math.round((m.expense / maxM) * 100))}%` }}
                              />
                            </div>
                            <span className="text-[9px] text-stone-300 truncate max-w-full">
                              {m.label.replace(' (Berjalan)', '*')}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="space-y-1.5 max-h-40 overflow-y-auto">
                        {[...months].reverse().map((m) => (
                          <div
                            key={m.key}
                            className="flex items-center justify-between text-[11px] px-2.5 py-1.5 rounded-lg bg-black/30 border border-white/5"
                          >
                            <span className="font-bold text-stone-200">{m.label}</span>
                            <div className="flex items-center gap-3">
                              <span className="text-emerald-300">+{formatRupiah(m.income)}</span>
                              <span className="text-rose-300">-{formatRupiah(m.expense)}</span>
                              <span
                                className={`font-extrabold ${
                                  m.net >= 0 ? 'text-amber-300' : 'text-rose-400'
                                }`}
                              >
                                {m.net >= 0 ? '+' : '-'}
                                {formatRupiah(Math.abs(m.net))}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {statsPeriod === 'annual' && (() => {
                  const calNow = getIndonesianCalendar(snap.day);
                  const curYInc = fin.curYearIncome ?? 0;
                  const curYExp = fin.curYearExpense ?? 0;
                  const curYSal = fin.curYearSalary ?? 0;
                  const curYNet = curYInc - curYExp;
                  const curYMargin = curYInc > 0 ? Math.round((curYNet / curYInc) * 100) : 0;
                  const reports = fin.annualReports ?? [];
                  return (
                    <div className="space-y-2.5">
                      {/* Tahun Berjalan (Live Preview) */}
                      <div className="p-3.5 rounded-2xl bg-sky-950/40 border border-sky-400/35 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="text-xs font-extrabold text-sky-200">
                            📅 Tahun Berjalan: {calNow.year} (Laporan otomatis terbit akhir Des {calNow.year})
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-sky-400/20 text-sky-200 text-[10px] font-bold">
                            Margin {curYMargin}%
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-xs">
                          <div className="p-2 rounded-xl bg-black/30">
                            <div className="text-[10px] text-stone-400">Masuk {calNow.year}</div>
                            <div className="font-bold text-emerald-300">+{formatRupiah(curYInc)}</div>
                          </div>
                          <div className="p-2 rounded-xl bg-black/30">
                            <div className="text-[10px] text-stone-400">Keluar (Gaji: {formatRupiah(curYSal)})</div>
                            <div className="font-bold text-rose-300">-{formatRupiah(curYExp)}</div>
                          </div>
                          <div className="p-2 rounded-xl bg-black/30">
                            <div className="text-[10px] text-stone-400">Laba/Rugi {calNow.year}</div>
                            <div className={`font-extrabold ${curYNet >= 0 ? 'text-amber-300' : 'text-rose-400'}`}>
                              {curYNet >= 0 ? '+' : '-'}
                              {formatRupiah(Math.abs(curYNet))}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Arsip Laporan Tahunan Selesai */}
                      {reports.length === 0 ? (
                        <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 text-xs text-stone-400 text-center">
                          📑 Belum ada arsip tahun selesai. Setiap akhir tahun (30 Desember → 1 Januari), modal <b>Laporan Keuangan Tahunan (Annual Report)</b> akan terbit otomatis & tersimpan di sini!
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {[...reports].reverse().map((rep) => (
                            <div
                              key={rep.year}
                              className="p-3 rounded-xl bg-white/5 border border-amber-400/25 flex flex-wrap items-center justify-between gap-2 text-xs"
                            >
                              <div className="flex items-center gap-2.5">
                                <span className="w-8 h-8 rounded-lg bg-amber-400 text-stone-950 font-black flex items-center justify-center">
                                  {rep.grade}
                                </span>
                                <div>
                                  <div className="font-extrabold text-stone-100">
                                    Annual Report {rep.year}
                                  </div>
                                  <div className="text-[10px] text-stone-400">
                                    Gaji: {formatRupiah(rep.salaryExpense)} • Sawit: {formatHectares(rep.palmHectares)} • {rep.staffCount} SDM
                                  </div>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className={`font-black ${rep.net >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                                  {rep.net >= 0 ? '+' : '-'}
                                  {formatRupiah(Math.abs(rep.net))}
                                </div>
                                <div className="text-[10px] text-amber-300">
                                  Margin {rep.profitMargin}%
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Statistik Produksi & Panen Lengkap */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-stone-300 mb-2">
                    🌾 Statistik Panen & Operasional Kebun
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {[
                      { emoji: '🌾', label: 'Panen Tanaman', val: `${snap.stats.cropsHarvested.toLocaleString('id-ID')} unit` },
                      { emoji: '🥚', label: 'Hasil Ternak & Longyam', val: `${snap.stats.productsCollected.toLocaleString('id-ID')} unit` },
                      { emoji: '🐟', label: 'Panen Ikan Empang', val: `${snap.stats.fishHarvested.toLocaleString('id-ID')} ekor` },
                      { emoji: '🏭', label: 'Produk Olahan', val: `${snap.stats.itemsProcessed.toLocaleString('id-ID')} item` },
                      { emoji: '🌴', label: 'Sawit Dipanen', val: formatHectares(snap.stats.palmHarvested ?? 0) },
                      { emoji: '📋', label: 'Pesanan Terkirim', val: `${snap.stats.ordersFulfilled} order` },
                      { emoji: '👷', label: 'Pegawai & Rumah', val: `${(snap.staff ?? []).length} orang • ${(snap.staff ?? []).filter((s) => s.houseLevel > 0).length} rumah` },
                      { emoji: '🤖', label: 'Teknologi IoT', val: `${Object.values(snap.iotUnlocked ?? DEFAULT_IOT_UNLOCKED).filter(Boolean).length} / 5 aktif` },
                    ].map((st) => (
                      <div key={st.label} className="p-3 rounded-xl bg-white/5 border border-white/10">
                        <div className="text-base">{st.emoji}</div>
                        <div className="text-[10px] text-stone-400 mt-1">{st.label}</div>
                        <div className="text-xs font-extrabold text-stone-100 mt-0.5">{st.val}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
};
