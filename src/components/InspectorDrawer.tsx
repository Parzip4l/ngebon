import React from 'react';
import { Droplets, Sparkles, Utensils, X } from 'lucide-react';
import { UpgradeProgressCard } from './UpgradeProgressCard';
import {
  ANIMALS,
  CROPS,
  CUSTOM_BUILDING_LEVEL_INFO,
  CUSTOM_BUILDINGS,
  FACILITIES,
  FACILITY_UPGRADE_TIERS,
  FARMER_SHIRT_COLORS,
  findActiveUpgrade,
  FISH,
  formatCountdown,
  getCustomBuildingFootprint,
  getCustomBuildingUpgradeCost,
  getFacilityUpgradeCost,
  getFarmerOutfitTier,
  getUpgradeDurationSeconds,
  HOUSE_DECORS,
  HOUSE_ROOF_COLORS,
  HOUSE_TIERS,
  HOUSE_WALL_COLORS,
  ITEMS,
  LONGYAM_COST,
  LONGYAM_UNLOCK_LEVEL,
  NPC_HOUSING_BONUS_COST,
  OUTER_PARCEL_DEFS,
  PALM_INITIAL_COST,
  PALM_UNLOCK_LEVEL,
  PEN_TIERS,
  RECIPES,
  STAFF_ROLES,
} from '../game/catalog';
import { formatHectares, formatRupiah } from '../game/format';
import { useGameStore } from '../game/store';
import {
  BuildingLevel,
  CropId,
  FishSpecies,
  HouseDecorId,
  HouseTier,
  ItemId,
  PenTier,
} from '../game/types';

export const InspectorDrawer: React.FC = () => {
  const selected = useGameStore((s) => s.selected);
  const setSelected = useGameStore((s) => s.setSelected);
  const inventory = useGameStore((s) => s.inventory);
  const plots = useGameStore((s) => s.plots);
  const pens = useGameStore((s) => s.pens);
  const animals = useGameStore((s) => s.animals);
  const ponds = useGameStore((s) => s.ponds);
  const level = useGameStore((s) => s.level);
  const coins = useGameStore((s) => s.coins);
  const unlockedFacilities = useGameStore((s) => s.unlockedFacilities);
  const processingJobs = useGameStore((s) => s.processingJobs);
  const farmhouse = useGameStore((s) => s.farmhouse);
  const farmer = useGameStore((s) => s.farmer);
  const farmerAutoAssist = useGameStore((s) => s.farmerAutoAssist);
  const palmEstate = useGameStore((s) => s.palmEstate);
  const outerParcels = useGameStore((s) => s.outerParcels);
  const placedBuildings = useGameStore((s) => s.placedBuildings ?? []);
  const facilityLevels = useGameStore((s) => s.facilityLevels ?? {});
  const activeUpgrades = useGameStore((s) => s.activeUpgrades ?? []);
  const setLayoutEditMode = useGameStore((s) => s.setLayoutEditMode);
  const setLayoutTool = useGameStore((s) => s.setLayoutTool);
  const setBuildPaletteKind = useGameStore((s) => s.setBuildPaletteKind);
  const getEffectivePenCapacity = useGameStore((s) => s.getEffectivePenCapacity);
  const setSelectedCustomUid = useGameStore((s) => s.setSelectedCustomUid);
  const rotatePlacedBuilding = useGameStore((s) => s.rotatePlacedBuilding);
  const demolishPlacedBuilding = useGameStore((s) => s.demolishPlacedBuilding);
  const upgradePlacedBuilding = useGameStore((s) => s.upgradePlacedBuilding);
  const upgradeFacility = useGameStore((s) => s.upgradeFacility);

  const upgradeHouse = useGameStore((s) => s.upgradeHouse);
  const setHouseColors = useGameStore((s) => s.setHouseColors);
  const buyOrToggleHouseDecor = useGameStore((s) => s.buyOrToggleHouseDecor);
  const toggleFarmerAutoAssist = useGameStore((s) => s.toggleFarmerAutoAssist);
  const upgradePondLongyam = useGameStore((s) => s.upgradePondLongyam);
  const harvestLongyamChickens = useGameStore((s) => s.harvestLongyamChickens);
  const greetNpc = useGameStore((s) => s.greetNpc);
  const staff = useGameStore((s) => s.staff ?? []);
  const iotUnlocked = useGameStore((s) => s.iotUnlocked);
  const weather = useGameStore((s) => s.weather);
  const unrest = useGameStore((s) => s.unrest);
  const calmCitizens = useGameStore((s) => s.calmCitizens);
  const visiting = useGameStore((s) => s.visiting);
  const hasIrrigationPump = useGameStore((s) => s.hasIrrigationPump);
  const setActivePanel = useGameStore((s) => s.setActivePanel);
  const setInspectedItem = useGameStore((s) => s.setInspectedItem);
  const giveHousingBonus = useGameStore((s) => s.giveHousingBonus);
  const activateBiogasBoost = useGameStore((s) => s.activateBiogasBoost);
  const unlockPalmEstate = useGameStore((s) => s.unlockPalmEstate);
  const buyPalmHectares = useGameStore((s) => s.buyPalmHectares);
  const getPalmHectareCost = useGameStore((s) => s.getPalmHectareCost);
  const harvestPalmEstate = useGameStore((s) => s.harvestPalmEstate);
  const carePalmEstate = useGameStore((s) => s.carePalmEstate);
  const upgradePks = useGameStore((s) => s.upgradePks);
  const togglePalmAutoExport = useGameStore((s) => s.togglePalmAutoExport);
  const unlockOuterParcel = useGameStore((s) => s.unlockOuterParcel);

  const plantCrop = useGameStore((s) => s.plantCrop);
  const waterPlot = useGameStore((s) => s.waterPlot);
  const fertilizePlot = useGameStore((s) => s.fertilizePlot);
  const harvestPlot = useGameStore((s) => s.harvestPlot);
  const unlockPlot = useGameStore((s) => s.unlockPlot);

  const buyAnimal = useGameStore((s) => s.buyAnimal);
  const feedAnimal = useGameStore((s) => s.feedAnimal);
  const feedPen = useGameStore((s) => s.feedPen);
  const collectAnimalProduct = useGameStore((s) => s.collectAnimalProduct);
  const collectPenProducts = useGameStore((s) => s.collectPenProducts);
  const harvestAnimalMeat = useGameStore((s) => s.harvestAnimalMeat);
  const expandPen = useGameStore((s) => s.expandPen);

  const stockPond = useGameStore((s) => s.stockPond);
  const feedPond = useGameStore((s) => s.feedPond);
  const harvestPond = useGameStore((s) => s.harvestPond);
  const unlockPond = useGameStore((s) => s.unlockPond);

  const unlockFacility = useGameStore((s) => s.unlockFacility);
  const startProcessing = useGameStore((s) => s.startProcessing);
  const collectProcessing = useGameStore((s) => s.collectProcessing);
  const buyItem = useGameStore((s) => s.buyItem);

  if (!selected) return null;

  return (
    <aside className="fixed right-3 top-28 xl:top-20 bottom-24 w-[310px] sm:w-[340px] [@media(max-height:520px)]:right-1.5 [@media(max-height:520px)]:top-1.5 [@media(max-height:520px)]:bottom-1.5 [@media(max-height:520px)]:w-[320px] [@media(max-height:520px)]:max-w-[84vw] z-30 [@media(max-height:520px)]:z-40 flex flex-col bg-stone-950/95 backdrop-blur-xl border border-white/15 rounded-2xl shadow-2xl overflow-hidden">
      {/* PLOT INSPECTOR */}
      {selected.kind === 'plot' && (() => {
        const plot = plots.find((p) => p.id === selected.id);
        if (!plot) return null;
        const crop = plot.cropId ? CROPS[plot.cropId] : null;
        const ready = Boolean(crop && plot.progress >= 100);
        return (
          <>
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <div>
                <h3 className="text-sm font-extrabold text-emerald-300">
                  🌱 Petak Kebun #{plot.id + 1}
                </h3>
                <p className="text-[11px] text-stone-400">
                  {!plot.unlocked
                    ? 'Lahan terkunci — perluas untuk menanam'
                    : crop
                      ? `${crop.emoji} ${crop.name}`
                      : 'Siap ditanami bibit'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1 rounded-lg hover:bg-white/10 text-stone-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-3 flex-1">
              {!plot.unlocked ? (
                <div className="text-center py-4 space-y-3">
                  <div className="text-3xl">🔒</div>
                  <p className="text-xs text-stone-300">
                    Buka petak kebun baru ini untuk memperbanyak hasil panen!
                  </p>
                  <button
                    type="button"
                    onClick={() => unlockPlot(plot.id)}
                    className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs transition"
                  >
                    Buka Lahan • Rp {plot.unlockCost}
                  </button>
                </div>
              ) : crop ? (
                <div className="space-y-3">
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                    <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                      <span>
                        {crop.emoji} {crop.name}
                      </span>
                      <span className={ready ? 'text-emerald-400' : 'text-amber-300'}>
                        {ready ? 'SIAP PANEN!' : `${Math.floor(plot.progress)}%`}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-stone-800 overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          ready ? 'bg-emerald-400' : 'bg-amber-400'
                        }`}
                        style={{ width: `${Math.min(100, plot.progress)}%` }}
                      />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
                      <span
                        className={`px-2 py-0.5 rounded-full ${
                          plot.watered
                            ? 'bg-sky-500/20 text-sky-300'
                            : 'bg-stone-800 text-stone-400'
                        }`}
                      >
                        {plot.watered ? '💧 Sudah Disiram' : 'Belum Disiram'}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full ${
                          plot.fertilizer
                            ? 'bg-lime-500/20 text-lime-300'
                            : 'bg-stone-800 text-stone-400'
                        }`}
                      >
                        {plot.fertilizer
                          ? `${ITEMS[plot.fertilizer].emoji} ${ITEMS[plot.fertilizer].name}`
                          : 'Tanpa Pupuk'}
                      </span>
                    </div>
                  </div>

                  {ready ? (
                    <button
                      type="button"
                      onClick={() => harvestPlot(plot.id)}
                      className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-extrabold text-xs flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="w-4 h-4" /> Panen Sekarang
                    </button>
                  ) : (
                    <div className="space-y-2">
                      <button
                        type="button"
                        disabled={plot.watered}
                        onClick={() => waterPlot(plot.id)}
                        className="w-full py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/30 text-sky-200 font-bold text-xs flex items-center justify-center gap-1.5 disabled:opacity-40"
                      >
                        <Droplets className="w-4 h-4" />
                        {plot.watered ? 'Sudah Disiram' : 'Siram Air (+30% Cepat)'}
                      </button>

                      {!plot.fertilizer && (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => fertilizePlot(plot.id, 'fert_compost')}
                            className="p-2 rounded-xl bg-lime-500/15 hover:bg-lime-500/25 border border-lime-500/30 text-left"
                          >
                            <div className="text-[11px] font-bold text-lime-300">
                              🌿 Kompos ({inventory.fert_compost ?? 0})
                            </div>
                            <div className="text-[10px] text-stone-400">+35% cepat, +1 hasil</div>
                          </button>
                          <button
                            type="button"
                            onClick={() => fertilizePlot(plot.id, 'fert_npk')}
                            className="p-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-left"
                          >
                            <div className="text-[11px] font-bold text-sky-300">
                              ✨ NPK ({inventory.fert_npk ?? 0})
                            </div>
                            <div className="text-[10px] text-stone-400">+60% cepat, +2 hasil</div>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-stone-300">Pilih Bibit:</div>
                  {(Object.keys(CROPS) as CropId[]).map((cid) => {
                    const c = CROPS[cid];
                    const qty = inventory[c.seedId] ?? 0;
                    const seedItem = ITEMS[c.seedId];
                    return (
                      <div
                        key={cid}
                        onClick={() => setInspectedItem(c.harvestItemId)}
                        title="Klik untuk info lengkap tanaman ini"
                        className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white/5 hover:bg-white/10 hover:border-emerald-400/40 border border-white/10 cursor-pointer transition-colors"
                      >
                        <div>
                          <div className="text-xs font-bold text-stone-100 underline decoration-dotted decoration-white/25 underline-offset-2">
                            {c.emoji} {c.name}
                          </div>
                          <div className="text-[10px] text-stone-400">
                            {c.growSeconds}dtk • Stok bibit: {qty}
                          </div>
                        </div>
                        {qty > 0 ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              plantCrop(plot.id, cid);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-[11px]"
                          >
                            Tanam
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              buyItem(c.seedId, 1);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/40 text-amber-200 font-bold text-[11px]"
                          >
                            Beli Rp {seedItem.buyPrice}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        );
      })()}

      {/* PEN (LIVESTOCK) INSPECTOR */}
      {selected.kind === 'pen' && (() => {
        const sp = selected.species;
        const def = ANIMALS[sp];
        const pen = pens[sp];
        const list = animals.filter((a) => a.species === sp);
        const feedQty = inventory[def.feedItemId] ?? 0;
        const feedDef = ITEMS[def.feedItemId];
        const tierInfo = PEN_TIERS[sp][pen.tier];
        const nextTier = pen.tier < 3 ? PEN_TIERS[sp][(pen.tier + 1) as PenTier] : null;
        const penUpg = findActiveUpgrade(activeUpgrades, { kind: 'pen', species: sp });
        return (
          <>
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <div>
                <h3 className="text-sm font-extrabold text-amber-300">
                  {def.emoji} Kandang {def.name} T{pen.tier} ({list.length}/{pen.capacity})
                </h3>
                <p className="text-[11px] text-stone-400">
                  {tierInfo.name} • Limbah: {ITEMS[def.manureItemId].name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1 rounded-lg hover:bg-white/10 text-stone-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-3 flex-1">
              {penUpg && <UpgradeProgressCard task={penUpg} />}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={Boolean(penUpg)}
                  onClick={() => feedPen(sp)}
                  className="py-2 px-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/30 text-amber-200 font-bold text-[11px] flex items-center justify-center gap-1 disabled:opacity-40"
                >
                  <Utensils className="w-3.5 h-3.5" /> Beri Makan ({feedQty})
                </button>
                <button
                  type="button"
                  disabled={Boolean(penUpg)}
                  onClick={() => collectPenProducts(sp)}
                  className="py-2 px-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 text-emerald-200 font-bold text-[11px] flex items-center justify-center gap-1 disabled:opacity-40"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Ambil Hasil
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={Boolean(penUpg)}
                  onClick={() => buyAnimal(sp)}
                  className="py-2 px-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-[11px] disabled:opacity-40"
                >
                  + Beli {def.name} ({list.length}/{getEffectivePenCapacity(sp)}) • {formatRupiah(def.buyPrice)}
                </button>
                <button
                  type="button"
                  disabled={!nextTier || Boolean(penUpg)}
                  onClick={() => expandPen(sp)}
                  className="py-2 px-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-stone-100 font-bold text-[11px] disabled:opacity-40"
                >
                  {penUpg
                    ? '🚧 Sedang Upgrade'
                    : !nextTier
                      ? 'Tier Maks (T3)'
                      : `Upgrade T${pen.tier + 1} (${formatRupiah(nextTier.upgradeCost)})`}
                </button>
              </div>

              {/* Shortcut bangun Kandang Tambahan & Pabrik Produksi Peternakan! */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const extraKind =
                      sp === 'chicken'
                        ? 'extra_chicken_coop'
                        : sp === 'goat'
                          ? 'extra_goat_pen'
                          : 'extra_cow_barn';
                    setSelected(null);
                    setBuildPaletteKind(extraKind);
                    setLayoutTool('build');
                    setLayoutEditMode(true);
                  }}
                  className="py-1.5 px-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/35 text-emerald-200 font-bold text-[10px]"
                >
                  🏗️ + Kandang Tambahan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const facKind =
                      sp === 'cow'
                        ? 'milk_factory'
                        : sp === 'goat'
                          ? 'wool_factory'
                          : 'meat_factory';
                    setSelected(null);
                    setBuildPaletteKind(facKind);
                    setLayoutTool('build');
                    setLayoutEditMode(true);
                  }}
                  className="py-1.5 px-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/35 text-sky-200 font-bold text-[10px]"
                >
                  🏭 Bangun Pabrik {sp === 'cow' ? 'Susu' : sp === 'goat' ? 'Wol' : 'Daging'}
                </button>
              </div>

              {feedQty === 0 && (
                <button
                  type="button"
                  onClick={() => buyItem(def.feedItemId, 3)}
                  className="w-full py-1.5 rounded-lg bg-sky-500/20 border border-sky-400/30 text-sky-200 text-[11px] font-bold"
                >
                  Beli Cepat 3x {feedDef.name} (Rp {(feedDef.buyPrice ?? 0) * 3})
                </button>
              )}

              <div className="space-y-2 pt-1">
                {list.length === 0 ? (
                  <p className="text-xs text-stone-400 text-center py-4">
                    Belum ada {def.name.toLowerCase()} di kandang ini. Beli sekarang!
                  </p>
                ) : (
                  list.map((a) => {
                    const readyProd = a.produceProgress >= 100;
                    const adult = a.growth >= 100;
                    return (
                      <div
                        key={a.id}
                        className="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-stone-100">
                            {def.emoji} {a.name}
                          </span>
                          <span className="text-[10px] text-stone-400">
                            {adult ? '⭐ Dewasa' : `Tumbuh ${Math.floor(a.growth)}%`}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[10px]">
                          <div>
                            <div className="flex justify-between text-stone-400">
                              <span>Kenyang</span>
                              <span>{Math.floor(a.hunger)}%</span>
                            </div>
                            <div className="h-1.5 bg-stone-800 rounded-full overflow-hidden mt-0.5">
                              <div
                                className={`h-full ${
                                  a.hunger < 30 ? 'bg-rose-400' : 'bg-amber-400'
                                }`}
                                style={{ width: `${a.hunger}%` }}
                              />
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between text-stone-400">
                              <span>{ITEMS[def.routineProductId].name}</span>
                              <span>{Math.floor(a.produceProgress)}%</span>
                            </div>
                            <div className="h-1.5 bg-stone-800 rounded-full overflow-hidden mt-0.5">
                              <div
                                className="h-full bg-emerald-400"
                                style={{ width: `${a.produceProgress}%` }}
                              />
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => feedAnimal(a.id)}
                            className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-bold text-stone-200"
                          >
                            Beri Pakan
                          </button>
                          {readyProd && (
                            <button
                              type="button"
                              onClick={() => collectAnimalProduct(a.id)}
                              className="px-2 py-1 rounded-lg bg-emerald-500 text-stone-950 text-[10px] font-extrabold"
                            >
                              Ambil {ITEMS[def.routineProductId].emoji}
                            </button>
                          )}
                          {adult && (
                            <button
                              type="button"
                              onClick={() => harvestAnimalMeat(a.id)}
                              className="px-2 py-1 rounded-lg bg-rose-500/25 hover:bg-rose-500/40 border border-rose-400/40 text-rose-200 text-[10px] font-bold"
                            >
                              Panen Daging (+2)
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </>
        );
      })()}

      {/* POND INSPECTOR */}
      {selected.kind === 'pond' && (() => {
        const pond = ponds.find((p) => p.id === selected.id);
        if (!pond) return null;
        const fish = pond.fishSpecies ? FISH[pond.fishSpecies] : null;
        const ready = Boolean(fish && pond.progress >= 100);
        return (
          <>
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <div>
                <h3 className="text-sm font-extrabold text-sky-300">
                  🐟 Kolam Ikan #{pond.id + 1}
                </h3>
                <p className="text-[11px] text-stone-400">
                  {!pond.unlocked
                    ? 'Kolam belum digali'
                    : fish
                      ? `${fish.emoji} ${fish.name}`
                      : 'Siap tebar benih ikan'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1 rounded-lg hover:bg-white/10 text-stone-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-3 flex-1">
              {!pond.unlocked ? (
                <div className="text-center py-4 space-y-3">
                  <div className="text-3xl">⛏️</div>
                  <p className="text-xs text-stone-300">
                    Gali kolam ikan baru untuk budidaya Lele, Nila, dan Gurame lebih banyak!
                  </p>
                  <button
                    type="button"
                    onClick={() => unlockPond(pond.id)}
                    className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs"
                  >
                    Gali Kolam • Rp {pond.unlockCost}
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Sinergi Longyam: Kandang Ayam di atas Kolam Ikan — SELALU tampil & bisa dipanen ayamnya! */}
                  <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-400/30 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-extrabold text-amber-300">
                        🐔🐟 Kandang Ayam Longyam
                      </div>
                      {pond.hasLongyam && (
                        <span
                          className={`text-[10px] font-extrabold ${
                            (pond.longyamChickenProgress ?? 0) >= 100
                              ? 'text-emerald-300'
                              : 'text-amber-200'
                          }`}
                        >
                          {(pond.longyamChickenProgress ?? 0) >= 100
                            ? 'SIAP PANEN!'
                            : `${Math.floor(pond.longyamChickenProgress ?? 0)}%`}
                        </span>
                      )}
                    </div>
                    {pond.hasLongyam ? (
                      <>
                        <div className="h-2 rounded-full bg-stone-800 overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              (pond.longyamChickenProgress ?? 0) >= 100
                                ? 'bg-emerald-400'
                                : 'bg-amber-400'
                            }`}
                            style={{
                              width: `${Math.min(100, pond.longyamChickenProgress ?? 0)}%`,
                            }}
                          />
                        </div>
                        <div className="text-[10px] text-amber-100/80">
                          Sinergi aktif: ikan otomatis kenyang & tahan kemarau. Ayam Longyam menghasilkan{' '}
                          <b>+3 Telur & +1 Daging Ayam</b> secara rutin!
                        </div>
                        {(pond.longyamChickenProgress ?? 0) >= 100 ? (
                          <button
                            type="button"
                            onClick={() => harvestLongyamChickens(pond.id)}
                            className="w-full py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs shadow"
                          >
                            🐔 Panen Ayam & Telur (+3 Telur, +1 Daging)
                          </button>
                        ) : (
                          <div className="text-[10px] text-stone-400 italic">
                            ⏳ Ayam sedang bertelur & tumbuh (+20% lebih cepat saat ada ikan di bawahnya)...
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        <p className="text-[10px] text-stone-300">
                          Bangun kandang ayam panggung di atas kolam! Ikan otomatis kenyang, tahan kemarau, dan ayamnya bisa dipanen rutin (+3 Telur & +1 Daging).
                        </p>
                        <button
                          type="button"
                          onClick={() => upgradePondLongyam(pond.id)}
                          className="w-full py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-[11px]"
                        >
                          {level < LONGYAM_UNLOCK_LEVEL
                            ? `Terbuka di Lv.${LONGYAM_UNLOCK_LEVEL}`
                            : `Bangun Longyam • ${formatRupiah(LONGYAM_COST)}`}
                        </button>
                      </>
                    )}
                  </div>

                  {fish ? (
                    <div className="space-y-3">
                      <div className="p-3 rounded-xl bg-sky-950/50 border border-sky-500/30">
                        <div className="flex justify-between text-xs font-bold mb-1.5">
                          <span>
                            {fish.emoji} {fish.name}
                          </span>
                          <span className={ready ? 'text-emerald-400' : 'text-sky-300'}>
                            {ready ? 'SIAP PANEN!' : `${Math.floor(pond.progress)}%`}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-stone-800 overflow-hidden">
                          <div
                            className={`h-full ${ready ? 'bg-emerald-400' : 'bg-sky-400'}`}
                            style={{ width: `${Math.min(100, pond.progress)}%` }}
                          />
                        </div>
                        <div className="mt-2 text-[10px] text-sky-200/80">
                          {pond.fed
                            ? '🫧 Sudah diberi pelet (tumbuh 2x & panen +1 ikan)'
                            : 'Beri pelet ikan agar tumbuh lebih cepat & hasil lebih banyak!'}
                        </div>
                      </div>
                      {ready ? (
                        <button
                          type="button"
                          onClick={() => harvestPond(pond.id)}
                          className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-extrabold text-xs"
                        >
                          Panen Ikan Sekarang
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={pond.fed}
                          onClick={() => feedPond(pond.id)}
                          className="w-full py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/30 text-sky-200 font-bold text-xs disabled:opacity-40"
                        >
                          {pond.fed
                            ? 'Pelet Sudah Diberikan'
                            : `🫧 Beri Pelet Ikan (Stok: ${inventory.feed_fish ?? 0})`}
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="text-xs font-bold text-stone-300">Tebar Benih Ikan:</div>
                      {(Object.keys(FISH) as FishSpecies[]).map((fsp) => {
                        const f = FISH[fsp];
                        const qty = inventory[f.fryId] ?? 0;
                        const fryItem = ITEMS[f.fryId];
                        return (
                          <div
                            key={fsp}
                            onClick={() => setInspectedItem(f.harvestItemId)}
                            title="Klik untuk info lengkap ikan ini"
                            className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white/5 hover:bg-white/10 hover:border-sky-400/40 border border-white/10 cursor-pointer transition-colors"
                          >
                            <div>
                              <div className="text-xs font-bold text-stone-100 underline decoration-dotted decoration-white/25 underline-offset-2">
                                {f.emoji} {f.name}
                              </div>
                              <div className="text-[10px] text-stone-400">
                                {f.growSeconds}dtk • Stok benih: {qty}
                              </div>
                            </div>
                            {qty > 0 ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  stockPond(pond.id, fsp);
                                }}
                                className="px-3 py-1.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-stone-950 font-bold text-[11px]"
                              >
                                Tebar
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  buyItem(f.fryId, 1);
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/40 text-amber-200 font-bold text-[11px]"
                              >
                                Beli Rp {fryItem.buyPrice}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        );
      })()}

      {/* FACILITY (PROCESSING) INSPECTOR */}
      {selected.kind === 'facility' && (() => {
        const fac = FACILITIES[selected.id];
        const unlocked = unlockedFacilities[selected.id];
        const facLvl = (facilityLevels[selected.id] ?? 1) as BuildingLevel;
        const facTierInfo = FACILITY_UPGRADE_TIERS[facLvl];
        const nextFacLvl = facLvl < 3 ? ((facLvl + 1) as 2 | 3) : null;
        const facUpg = findActiveUpgrade(activeUpgrades, { kind: 'facility', id: selected.id });
        const recipes = RECIPES.filter((r) => r.facilityId === selected.id);
        const jobs = processingJobs.filter((j) => j.facilityId === selected.id);

        return (
          <>
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <div>
                <h3 className="text-sm font-extrabold text-violet-300">
                  {fac.emoji} {fac.name} {unlocked ? `(Lv.${facLvl}/3)` : ''}
                </h3>
                <p className="text-[11px] text-stone-400">
                  {unlocked ? `${facTierInfo.name} • Kecepatan ${facTierInfo.speedMult}x` : fac.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1 rounded-lg hover:bg-white/10 text-stone-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-3 flex-1">
              {!unlocked ? (
                <div className="text-center py-4 space-y-3">
                  <div className="text-3xl">{fac.emoji}</div>
                  <p className="text-xs text-stone-300">
                    Bangun {fac.name} untuk mengolah bahan mentah menjadi produk bernilai jual tinggi!
                  </p>
                  <button
                    type="button"
                    onClick={() => unlockFacility(fac.id)}
                    className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs"
                  >
                    {level < fac.minLevel
                      ? `Terbuka di Level ${fac.minLevel}`
                      : `Bangun • ${formatRupiah(fac.unlockCost)}`}
                  </button>
                </div>
              ) : (
                <>
                  {facUpg ? (
                    <UpgradeProgressCard task={facUpg} />
                  ) : (
                    <div className="p-3 rounded-xl bg-violet-950/40 border border-violet-400/30 space-y-2">
                      <div className="flex items-center justify-between text-xs font-extrabold text-violet-200">
                        <span>⚙️ Level Fasilitas: Lv.{facLvl}/3</span>
                        <span className="text-emerald-300">
                          {facTierInfo.speedMult}x • +{Math.round(facTierInfo.bonusYieldChance * 100)}% Ganda
                        </span>
                      </div>
                      <p className="text-[10px] text-stone-300">{facTierInfo.desc}</p>
                      {nextFacLvl ? (
                        <button
                          type="button"
                          onClick={() => upgradeFacility(fac.id)}
                          className="w-full py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-[11px]"
                        >
                          🔨 Upgrade ke Lv.{nextFacLvl} ({FACILITY_UPGRADE_TIERS[nextFacLvl].name}) •{' '}
                          {formatRupiah(getFacilityUpgradeCost(fac.id, nextFacLvl))} • ⏱{' '}
                          {formatCountdown(getUpgradeDurationSeconds({ kind: 'facility', id: fac.id }, nextFacLvl))}
                        </button>
                      ) : (
                        <div className="text-center text-[10px] font-bold text-emerald-300">
                          ✨ Fasilitas Modern Maksimal (Lv.3)
                        </div>
                      )}
                    </div>
                  )}

                  {fac.id === 'biogas' && (
                    <div className="p-3 rounded-xl bg-cyan-950/50 border border-cyan-400/30 space-y-2">
                      <div className="text-xs font-extrabold text-cyan-200">
                        ⛽ Energi Bio-Gas Mandiri (Stok: {inventory.biogas_cylinder ?? 0})
                      </div>
                      <p className="text-[10px] text-stone-300">
                        Nyalakan 1 Tabung Bio-Gas untuk mempercepat semua mesin olahan 2x lipat & kebal dari Mafia Pupuk!
                      </p>
                      <button
                        type="button"
                        onClick={activateBiogasBoost}
                        className="w-full py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-stone-950 font-extrabold text-xs"
                      >
                        Nyalakan Energi Bio-Gas (2 Menit)
                      </button>
                    </div>
                  )}
                  {jobs.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-stone-300">
                        Antrean Produksi ({jobs.length}/3):
                      </div>
                      {jobs.map((job) => {
                        const rec = RECIPES.find((r) => r.id === job.recipeId);
                        const done = job.progress >= 100;
                        return (
                          <div
                            key={job.id}
                            className="p-2.5 rounded-xl bg-violet-950/50 border border-violet-400/30 flex items-center justify-between gap-2"
                          >
                            <div className="flex-1 min-w-0">
                              <div className="text-xs font-bold text-stone-100 truncate">
                                {rec?.name}
                              </div>
                              <div className="mt-1 h-1.5 bg-stone-800 rounded-full overflow-hidden">
                                <div
                                  className={`h-full ${
                                    done ? 'bg-emerald-400' : 'bg-violet-400'
                                  }`}
                                  style={{ width: `${Math.min(100, job.progress)}%` }}
                                />
                              </div>
                            </div>
                            {done ? (
                              <button
                                type="button"
                                onClick={() => collectProcessing(job.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-500 text-stone-950 font-extrabold text-[11px]"
                              >
                                Ambil
                              </button>
                            ) : (
                              <span className="text-[11px] text-violet-200 tabular-nums">
                                {Math.floor(job.progress)}%
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="text-[11px] font-bold text-stone-300">Resep Tersedia:</div>
                    {recipes.map((rec) => {
                      const outItem = ITEMS[rec.outputItemId];
                      const canCraft = (
                        Object.entries(rec.inputs) as [ItemId, number][]
                      ).every(([id, need]) => (inventory[id] ?? 0) >= need);
                      return (
                        <div
                          key={rec.id}
                          className="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => setInspectedItem(rec.outputItemId)}
                              title="Klik untuk info lengkap hasil olahan"
                              className="text-xs font-bold text-stone-100 hover:text-amber-300 underline decoration-dotted decoration-white/25 underline-offset-2 text-left"
                            >
                              {outItem.emoji} {rec.name}
                            </button>
                            <span className="text-[10px] text-amber-300 font-semibold">
                              Jual Rp {outItem.sellPrice}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {(
                              Object.entries(rec.inputs) as [ItemId, number][]
                            ).map(([id, need]) => {
                              const have = inventory[id] ?? 0;
                              return (
                                <button
                                  type="button"
                                  key={id}
                                  onClick={() => setInspectedItem(id)}
                                  title="Klik untuk lihat info bahan ini"
                                  className={`text-[10px] px-1.5 py-0.5 rounded ${
                                    have >= need
                                      ? 'bg-emerald-500/20 text-emerald-200'
                                      : 'bg-rose-500/20 text-rose-200'
                                  }`}
                                >
                                  {ITEMS[id].emoji} {ITEMS[id].name} {have}/{need}
                                </button>
                              );
                            })}
                          </div>
                          <button
                            type="button"
                            disabled={!canCraft || Boolean(facUpg)}
                            onClick={() => startProcessing(rec.id)}
                            className="w-full py-1.5 rounded-lg bg-violet-500 hover:bg-violet-400 text-white font-bold text-[11px] disabled:opacity-35"
                          >
                            {facUpg
                              ? '🚧 Terkunci (Sedang Upgrade)'
                              : `Olah (${Math.round(rec.durationSeconds / facTierInfo.speedMult)}dtk)`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </>
        );
      })()}
      {/* FARMHOUSE & FARMER CUSTOMIZER */}
      {selected.kind === 'house' && (() => {
        const tierDef = HOUSE_TIERS[farmhouse.tier];
        const nextTier = farmhouse.tier < 3 ? ((farmhouse.tier + 1) as HouseTier) : null;
        const houseUpg = findActiveUpgrade(activeUpgrades, { kind: 'house' });
        const coins = useGameStore.getState().coins;
        const outfitInfo = getFarmerOutfitTier(level, palmEstate.hectares, coins);
        return (
          <>
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <div>
                <h3 className="text-sm font-extrabold text-amber-300">
                  🏡 Rumah & Petani (Lv.{farmhouse.tier})
                </h3>
                <p className="text-[11px] text-stone-400">{tierDef.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1 rounded-lg hover:bg-white/10 text-stone-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-4 flex-1">
              {/* Outfit Progression Card */}
              <div className="p-3 rounded-xl bg-gradient-to-r from-amber-950/60 to-stone-900 border border-amber-400/35 space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Outfit Petani Otomatis ({outfitInfo.badge})
                </div>
                <div className="text-xs font-extrabold text-stone-100">
                  {outfitInfo.label}
                </div>
                <p className="text-[10px] text-stone-300">{outfitInfo.desc}</p>
              </div>
              {/* Farmer Live Status & Auto-Assist Toggle */}
              <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-400/25 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-stone-100">Aktivitas Petani</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200 text-[10px] font-bold">
                    {farmer.statusLabel}
                  </span>
                </div>
                <p className="text-[10px] text-stone-300">
                  Petani otomatis menyiram kebun, memanen, memberi pakan ternak, dan berteduh ke rumah saat badai/malam.
                </p>
                <button
                  type="button"
                  onClick={toggleFarmerAutoAssist}
                  className={`w-full py-1.5 rounded-lg text-[11px] font-bold border transition ${
                    farmerAutoAssist
                      ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                      : 'bg-white/5 border-white/15 text-stone-300'
                  }`}
                >
                  {farmerAutoAssist
                    ? '✅ Petani Bantu Otomatis: AKTIF'
                    : '⏸️ Petani Bantu Otomatis: NONAKTIF'}
                </button>
              </div>

              {/* Upgrade Tier */}
              {houseUpg ? (
                <UpgradeProgressCard task={houseUpg} />
              ) : (
                <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-stone-100">Bangunan Rumah</span>
                    <span className="text-[10px] text-emerald-300 font-semibold">
                      Kerja {Math.round(tierDef.farmerSpeedMult * 100)}%
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-400">{tierDef.desc}</p>
                  {nextTier ? (
                    <button
                      type="button"
                      onClick={upgradeHouse}
                      className="w-full py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs"
                    >
                      🔨 Upgrade ke {HOUSE_TIERS[nextTier].name} •{' '}
                      {formatRupiah(HOUSE_TIERS[nextTier].upgradeCost)} • ⏱{' '}
                      {formatCountdown(getUpgradeDurationSeconds({ kind: 'house' }, nextTier))}
                    </button>
                  ) : (
                    <div className="text-center text-[11px] font-bold text-emerald-300 py-1">
                      ⭐ Rumah Sudah Level Maksimal!
                    </div>
                  )}
                </div>
              )}

              {/* Colors */}
              <div className="space-y-2.5">
                <div>
                  <div className="text-[11px] font-bold text-stone-300 mb-1.5">
                    Warna Atap (Gratis)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {HOUSE_ROOF_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        title={c.name}
                        onClick={() => setHouseColors({ roofColor: c.hex })}
                        className={`w-7 h-7 rounded-full border-2 transition-transform hover:scale-110 ${
                          farmhouse.roofColor === c.hex
                            ? 'border-amber-300 scale-110 ring-2 ring-amber-400/50'
                            : 'border-white/25'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold text-stone-300 mb-1.5">
                    Warna Dinding (Gratis)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {HOUSE_WALL_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        title={c.name}
                        onClick={() => setHouseColors({ wallColor: c.hex })}
                        className={`w-7 h-7 rounded-full border-2 transition-transform hover:scale-110 ${
                          farmhouse.wallColor === c.hex
                            ? 'border-amber-300 scale-110 ring-2 ring-amber-400/50'
                            : 'border-white/25'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold text-stone-300 mb-1.5">
                    Warna Baju Petani
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {FARMER_SHIRT_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        title={c.name}
                        onClick={() => setHouseColors({ shirtColor: c.hex })}
                        className={`w-7 h-7 rounded-full border-2 transition-transform hover:scale-110 ${
                          farmhouse.shirtColor === c.hex
                            ? 'border-amber-300 scale-110 ring-2 ring-amber-400/50'
                            : 'border-white/25'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Yard & Roof Decorations */}
              <div className="space-y-2">
                <div className="text-[11px] font-bold text-stone-300">
                  Dekorasi Halaman & Atap
                </div>
                {(Object.keys(HOUSE_DECORS) as HouseDecorId[]).map((did) => {
                  const d = HOUSE_DECORS[did];
                  const owned = farmhouse.unlockedDecor[did];
                  const active = farmhouse.enabledDecor[did];
                  return (
                    <div
                      key={did}
                      className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-stone-100">
                          {d.emoji} {d.name}
                        </div>
                        <div className="text-[10px] text-stone-400">{d.desc}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => buyOrToggleHouseDecor(did)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold shrink-0 ${
                          !owned
                            ? 'bg-amber-400 hover:bg-amber-300 text-stone-950'
                            : active
                              ? 'bg-emerald-500/25 border border-emerald-400/40 text-emerald-200'
                              : 'bg-white/10 text-stone-300'
                        }`}
                      >
                        {!owned ? `Rp ${d.cost}` : active ? 'Terpasang' : 'Pasang'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        );
      })()}
      {/* PALM OIL ESTATE (BOS SAWIT TRILIYUNER) INSPECTOR */}
      {selected.kind === 'palm' && (() => {
        const pe = palmEstate;
        const pksUpgradeCost = Math.round(50_000 * Math.pow(18, Math.max(0, pe.pksLevel - 1)));
        const pksUpg = findActiveUpgrade(activeUpgrades, { kind: 'pks' });
        return (
          <>
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <div>
                <h3 className="text-sm font-extrabold text-orange-300">
                  🌴 Perkebunan Sawit Nusantara
                </h3>
                <p className="text-[11px] text-stone-400">
                  {pe.unlocked
                    ? `${formatHectares(pe.hectares)} • PKS Lv.${pe.pksLevel}`
                    : 'Jalur Akhir Menuju Bos Sawit Triliyuner!'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1 rounded-lg hover:bg-white/10 text-stone-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-3 flex-1">
              {!pe.unlocked ? (
                <div className="text-center py-4 space-y-3">
                  <div className="text-4xl">🌴👑</div>
                  <p className="text-xs text-stone-300">
                    Buka konsesi Perkebunan Kelapa Sawit & Pabrik CPO (PKS) untuk memperluas lahan berhektar-hektar hingga menjadi <b>Bos Sawit Triliyuner</b>!
                  </p>
                  <button
                    type="button"
                    onClick={unlockPalmEstate}
                    className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs"
                  >
                    {level < PALM_UNLOCK_LEVEL
                      ? `Terbuka di Level ${PALM_UNLOCK_LEVEL}`
                      : `Buka 1 Ha Sawit & PKS • ${formatRupiah(PALM_INITIAL_COST)}`}
                  </button>
                </div>
              ) : (
                <>
                  {pksUpg && <UpgradeProgressCard task={pksUpg} />}
                  <div className="p-3 rounded-xl bg-orange-950/45 border border-orange-400/30 space-y-2">
                    <div className="flex justify-between text-xs font-bold">
                      <span>
                        {pe.treeAgeMonths < 30
                          ? `🌱 TBM (${(pe.treeAgeMonths / 12).toFixed(1)}/2.5 thn)`
                          : pe.harvestProgress >= 100
                            ? '🌴 TBS Matang & Brondolan!'
                            : '🌴 Rotasi Panen (10–15x/thn)'}
                      </span>
                      <span className="text-amber-300">{Math.floor(pe.harvestProgress)}%</span>
                    </div>
                    <div className="text-[10px] text-stone-300 flex justify-between">
                      <span>Perawatan: {Math.floor(pe.maintenance)}%</span>
                      <span>Tahun ini: {pe.harvestsThisYear}x panen</span>
                    </div>
                    <div className="h-2 rounded-full bg-stone-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-orange-400 to-amber-300"
                        style={{ width: `${Math.min(100, pe.harvestProgress)}%` }}
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 pt-1">
                      <button
                        type="button"
                        disabled={pe.treeAgeMonths < 30 || pe.harvestProgress < 100}
                        onClick={harvestPalmEstate}
                        className="py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-extrabold text-[10px] disabled:opacity-35"
                      >
                        Panen TBS
                      </button>
                      <button
                        type="button"
                        onClick={carePalmEstate}
                        className="py-2 rounded-lg bg-lime-500/20 hover:bg-lime-500/35 border border-lime-400/40 text-lime-200 font-bold text-[10px]"
                      >
                        🌿 Pupuk
                      </button>
                      <button
                        type="button"
                        onClick={togglePalmAutoExport}
                        className={`py-2 rounded-lg text-[10px] font-bold border ${
                          pe.autoExport
                            ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                            : 'bg-white/5 border-white/15 text-stone-300'
                        }`}
                      >
                        {pe.autoExport ? 'Auto: ON' : 'Auto: OFF'}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-stone-300">
                      Beli & Perluas Hektaran Lahan Sawit:
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[1, 10, 100, 1000, 10000].map((ha) => (
                        <button
                          key={ha}
                          type="button"
                          onClick={() => buyPalmHectares(ha)}
                          className="p-2 rounded-xl bg-white/5 hover:bg-amber-400/20 border border-white/10 text-left"
                        >
                          <div className="text-xs font-extrabold text-amber-300">
                            +{formatHectares(ha)}
                          </div>
                          <div className="text-[10px] text-stone-300">
                            {formatRupiah(getPalmHectareCost(ha))}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={pe.pksLevel >= 6}
                    onClick={upgradePks}
                    className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs disabled:opacity-40"
                  >
                    {pe.pksLevel >= 6
                      ? '🏭 PKS Maksimal (Skala Ekspor Dunia!)'
                      : `Upgrade Pabrik PKS Lv.${pe.pksLevel + 1} (Profit 3.4x) • ${formatRupiah(pksUpgradeCost)}`}
                  </button>
                </>
              )}
            </div>
          </>
        );
      })()}
      {/* OUTER EXPANSION PARCEL INSPECTOR (Sawit / Sawah / Tambak di Lahan Luar!) */}
      {selected.kind === 'outer_parcel' && (() => {
        const parcel = outerParcels[selected.id];
        const def = OUTER_PARCEL_DEFS[selected.id];
        return (
          <>
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <div>
                <h3 className="text-sm font-extrabold text-lime-300">
                  🗺️ {parcel.name}
                </h3>
                <p className="text-[11px] text-stone-400">
                  {!parcel.unlocked
                    ? 'Perluas Lahan Utama (+144 Kotak Menyatu)'
                    : 'Lahan Sudah Menyatu dengan Kebun Utama!'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1 rounded-lg hover:bg-white/10 text-stone-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-3 flex-1">
              {!parcel.unlocked ? (
                <div className="text-center py-4 space-y-3">
                  <div className="text-4xl">🗺️🏗️</div>
                  <p className="text-xs text-stone-300">{def.desc}</p>
                  <div className="p-2.5 rounded-xl bg-emerald-950/50 border border-emerald-500/30 text-[11px] text-emerald-200">
                    Begitu dibebaskan, tanah ini langsung <b>menyatu rata</b> dengan lahan utamamu — bebas bangun bangunan baru, geser rumah/zona, atau gambar jalan!
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      unlockOuterParcel(parcel.id);
                      setSelected(null);
                    }}
                    className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs"
                  >
                    Beli Perluasan Lahan • {formatRupiah(parcel.unlockCost)}
                  </button>
                </div>
              ) : (
                <div className="text-center py-4 space-y-3">
                  <div className="text-4xl">✅🏡</div>
                  <p className="text-xs text-stone-300">
                    Kavling ini sudah menyatu dengan lahan grid utamamu! Buka mode Tata Letak untuk membangun bangunan baru atau menggambar jalan di sini.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelected(null);
                      setLayoutTool('build');
                      setLayoutEditMode(true);
                    }}
                    className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs"
                  >
                    🏬 Bangun Bangunan Baru di Sini
                  </button>
                </div>
              )}
            </div>
          </>
        );
      })()}

      {/* CUSTOM PURCHASED BUILDING INSPECTOR (with Modern Lv.1 -> Lv.2 -> Lv.3 Timed Upgrades!) */}
      {selected.kind === 'custom_building' && (() => {
        const pb = placedBuildings.find((b) => b.uid === selected.uid);
        if (!pb) return null;
        const def = CUSTOM_BUILDINGS[pb.kind];
        const curLvl = (pb.level ?? 1) as BuildingLevel;
        const lvlInfo = CUSTOM_BUILDING_LEVEL_INFO[curLvl];
        const nextLvl = curLvl < 3 ? ((curLvl + 1) as 2 | 3) : null;
        const custUpg = findActiveUpgrade(activeUpgrades, { kind: 'custom_building', uid: pb.uid });
        const fp = getCustomBuildingFootprint(pb.kind, pb.rot);
        const refund = Math.round(def.cost * 0.5);
        return (
          <>
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <div>
                <h3 className="text-sm font-extrabold text-amber-300">
                  {def.emoji} {def.name} (Lv.{curLvl}/3)
                </h3>
                <p className="text-[11px] text-stone-400">
                  {lvlInfo.name} • {fp.w}×{fp.h} kotak • Grid ({pb.gx}, {pb.gz})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1 rounded-lg hover:bg-white/10 text-stone-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-3 flex-1">
              <p className="text-xs text-stone-300">{def.desc}</p>

              {custUpg ? (
                <UpgradeProgressCard task={custUpg} />
              ) : (
                <>
                  <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-400/35 space-y-1">
                    <div className="text-[10px] uppercase font-bold text-emerald-300">
                      Efek Aktif ({lvlInfo.name} • {lvlInfo.effectMult}x)
                    </div>
                    <div className="text-xs font-extrabold text-emerald-100">
                      ✨ {def.effectText}
                    </div>
                    {curLvl > 1 && (
                      <div className="text-[10px] text-amber-300 font-semibold">
                        Bonus level modern aktif: seluruh manfaat dikali {lvlInfo.effectMult}x lipat!
                      </div>
                    )}
                  </div>

                  {nextLvl ? (
                    <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-400/35 space-y-2">
                      <div className="text-xs font-extrabold text-amber-200">
                        🏗️ Upgrade ke {CUSTOM_BUILDING_LEVEL_INFO[nextLvl].name}
                      </div>
                      <p className="text-[10px] text-stone-300">
                        Desain 3D berubah jauh lebih modern & seluruh efek meningkat menjadi{' '}
                        <b className="text-emerald-300">
                          {CUSTOM_BUILDING_LEVEL_INFO[nextLvl].effectMult}x lipat
                        </b>
                        !
                      </p>
                      <button
                        type="button"
                        onClick={() => upgradePlacedBuilding(pb.uid)}
                        className="w-full py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs"
                      >
                        🔨 Upgrade Lv.{nextLvl} • {formatRupiah(getCustomBuildingUpgradeCost(pb.kind, nextLvl))} • ⏱{' '}
                        {formatCountdown(getUpgradeDurationSeconds({ kind: 'custom_building', uid: pb.uid }, nextLvl))}
                      </button>
                    </div>
                  ) : (
                    <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-center text-[11px] font-extrabold text-emerald-200">
                      👑 Bangunan Modern Maksimal (Lv.3)
                    </div>
                  )}
                </>
              )}

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  disabled={Boolean(custUpg)}
                  onClick={() => {
                    setSelected(null);
                    setSelectedCustomUid(pb.uid);
                    setLayoutTool('move');
                    setLayoutEditMode(true);
                  }}
                  className="w-full py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-stone-950 font-extrabold text-xs disabled:opacity-40"
                >
                  🏗️ Pindahkan (Drag di Grid 3D)
                </button>
                <button
                  type="button"
                  disabled={Boolean(custUpg)}
                  onClick={() => rotatePlacedBuilding(pb.uid)}
                  className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/20 text-stone-100 font-bold text-xs disabled:opacity-40"
                >
                  🔄 Putar Bangunan 90°
                </button>
                <button
                  type="button"
                  disabled={Boolean(custUpg)}
                  onClick={() => demolishPlacedBuilding(pb.uid)}
                  className="w-full py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 text-rose-200 font-bold text-xs disabled:opacity-40"
                >
                  🗑️ Bongkar Bangunan (+{formatRupiah(refund)})
                </button>
              </div>
            </div>
          </>
        );
      })()}

      {/* 10. KARTU INFORMASI NPC NUSANTARA (dinamis sesuai suasana: Tenang / Resah / Demo / Kerusuhan / Cuaca!) */}
      {selected.kind === 'npc' && (() => {
        const npc = selected.npc;
        const phase = !visiting ? (unrest?.phase ?? 'calm') : 'calm';
        const isRiot = phase === 'riot' || phase === 'bankrupt';
        const isProtest = phase === 'protest';
        const isTense = phase === 'calm' && (unrest?.level ?? 0) >= 35;
        const isKomplek = npc.id.startsWith('komplek_');

        const riotByRole: Record<string, { quote: string; status: string }> = {
          peternak: {
            quote: 'Kami peras keringat urus kandang tiap hari tapi Bos malah bikin gaduh! Turunkan Bos!! 🔥',
            status: '🔥 Ikut mengepung & merusak area kandang!',
          },
          pekerja_pabrik: {
            quote: 'Mesin pabrik dimatikan! Gaji gak adil, bakar pabrik & gudang sekarang juga!! 🔥',
            status: '🔥 Memimpin barisan buruh membakar aset pabrik!',
          },
          penjaga_warung: {
            quote: isKomplek
              ? 'Warga komplek udah gak tahan lagi! Semua ikut turun ke jalan, tutup gerbang!! 🔥'
              : 'Warung tutup total! Ekonomi desa hancur gara-gara keributan Bos! Warga sudah murka!!',
            status: '🔥 Menutup warung & ikut berteriak di barisan massa!',
          },
          supir_truk: {
            quote: 'Truk logistik dihadang massa dan dibakar di jalan! Gak ada pengiriman lagi hari ini!! 🚛🔥',
            status: '🔥 Armada truk dihadang & dibakar massa!',
          },
          satpam: {
            quote: isKomplek
              ? 'Pos Ronda jebol Bos! Warga komplek semuanya mengamuk, saya gak sanggup menahan!! 🚨'
              : 'Maaf Bos, jumlah massa terlalu banyak! Gerbang jebol, saya gak sanggup menahan mereka!! 🚨',
            status: '🚨 Kewalahan menghadapi gelombang massa!',
          },
          eksekutif: {
            quote: 'Bencana total Bos! Aset kebun & truk dibakar, investor kabur, kita bangkrut kalau dibiarkan!! 😱',
            status: '😱 Panik menyelamatkan dokumen kantor!',
          },
          petugas_kopdes: {
            quote: 'Koperasi & Dapur MBG ikut dikepung massa! Suasana di luar benar-benar kacau balau!! 🔥',
            status: '🔥 Terjebak kepungan massa di sekitar dermaga!',
          },
          pemanen_sawit: {
            quote: 'Kami sudah bawa obor dari blok sawit! Jangan harap panen CPO sebelum Bos tanggung jawab!! 🔥',
            status: '🔥 Mengayunkan obor di barisan depan massa!',
          },
          warga: {
            quote: isKomplek
              ? 'Warga komplek udah gak tahan! Bakar truknya, kepung rumah Bos sampai turun!! 🔥📢'
              : 'Bakar! Bakar! Bos serakah bikin resah satu desa! Saatnya warga bertindak!! 🔥📢',
            status: isKomplek
              ? '🔥 Menyerbu dari komplek ikut aksi kerusuhan!'
              : '🔥 Mengepung & membakar aset di jalan utama!',
          },
        };

        const protestByRole: Record<string, { quote: string; status: string }> = {
          peternak: {
            quote: 'Anak kandang kompak mogok kerja dulu Bos! Tolong dengerin aspirasi kami sebelum makin panas!',
            status: '📢 Mogok kerja & ikut aksi protes warga',
          },
          pekerja_pabrik: {
            quote: 'Pekerja pabrik udah ngumpul di luar! Jangan tunggu kerusuhan pecah baru bertindak, Bos!',
            status: '📢 Berorasi menuntut keadilan gaji',
          },
          satpam: {
            quote: 'Situasi siaga 1 Bos! Massa makin ramai di depan gerbang, tolong segera tenangkan warga!',
            status: '⚠️ Berjaga ketat menghadapi aksi demo',
          },
          eksekutif: {
            quote: 'Rumor buruk menyebar cepat Bos! Segera beri kompensasi atau aset kita terancam dijarah!',
            status: '⚠️ Rapat darurat menangani aksi protes',
          },
          warga: {
            quote: 'Warga desa & komplek turun protes! Kami minta penjelasan & kompensasi dari Bos sekarang!',
            status: '📢 Turun ke jalan menyampaikan protes',
          },
        };

        const tenseByRole: Record<string, { quote: string; status: string }> = {
          satpam: {
            quote: 'Lapor Bos, suasana desa mulai agak panas. Beberapa warga kasak-kusuk di pinggir jalan.',
            status: '⚠️ Patroli ekstra memantau situasi desa',
          },
          eksekutif: {
            quote: 'Hati-hati Bos, isu tidak sedap mulai beredar di kalangan pegawai. Sebaiknya segera diredam.',
            status: '⚠️ Memantau sentimen & keresahan pegawai',
          },
          warga: {
            quote: 'Katanya suasana kebun lagi kurang enak ya? Banyak pegawai bisik-bisik soal gaji nih…',
            status: '💬 Kasak-kusuk membahas isu hangat desa',
          },
        };

        let activeQuote = npc.quote;
        let activeStatus = npc.status;
        let moodBadge: { label: string; cls: string } | null = null;

        if (isRiot) {
          const hit = riotByRole[npc.role] ?? riotByRole.warga;
          activeQuote = hit.quote;
          activeStatus = hit.status;
          moodBadge = {
            label: phase === 'bankrupt' ? '💀 KEBUN HANGUS' : '🔥 KERUSUHAN',
            cls: 'bg-rose-500/30 border-rose-400/60 text-rose-200 animate-pulse',
          };
        } else if (isProtest) {
          const hit = protestByRole[npc.role] ?? {
            quote: 'Kami ikut aksi protes bersama warga! Tolong cepat tenangkan suasana Bos sebelum pecah rusuh!',
            status: '📢 Ikut berunjuk rasa bersama warga',
          };
          activeQuote = hit.quote;
          activeStatus = hit.status;
          moodBadge = {
            label: '📢 DEMO WARGA',
            cls: 'bg-orange-500/30 border-orange-400/60 text-orange-200',
          };
        } else if (isTense) {
          const hit = tenseByRole[npc.role] ?? {
            quote: 'Suasana kerja lagi agak tegang Bos… banyak yang bisik-bisik soal gaji & kebijakan baru.',
            status: '⚠️ Gelisah mendengar isu di lingkungan kebun',
          };
          activeQuote = hit.quote;
          activeStatus = hit.status;
          moodBadge = {
            label: '⚠️ MULAI RESAH',
            cls: 'bg-amber-500/25 border-amber-400/50 text-amber-200',
          };
        } else if (weather === 'stormy') {
          activeQuote = `${npc.quote} Hujan badai gede banget hari ini Bos, hati-hati petir!`;
          activeStatus = `⛈️ Berteduh & waspada badai petir`;
        } else if (weather === 'rainy') {
          activeStatus = `🌧️ ${npc.status} (hujan deras)`;
        }

        const headerBg = isRiot
          ? 'linear-gradient(135deg, rgba(185,28,28,0.65) 0%, rgba(28,25,23,0.95) 100%)'
          : isProtest
            ? 'linear-gradient(135deg, rgba(194,65,12,0.55) 0%, rgba(28,25,23,0.95) 100%)'
            : `linear-gradient(135deg, ${npc.accentHex}33 0%, rgba(28,25,23,0.92) 100%)`;

        const quoteBoxCls = isRiot
          ? 'bg-rose-950/65 border-rose-400/50'
          : isProtest
            ? 'bg-orange-950/55 border-orange-400/45'
            : isTense
              ? 'bg-amber-950/50 border-amber-400/40'
              : 'bg-amber-500/10 border-amber-400/25';

        return (
          <>
            <div
              className="flex items-center justify-between px-4 py-3.5 [@media(max-height:520px)]:px-3 [@media(max-height:520px)]:py-2 border-b border-white/10 shrink-0"
              style={{ background: headerBg }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-10 h-10 [@media(max-height:520px)]:w-8 [@media(max-height:520px)]:h-8 rounded-xl flex items-center justify-center text-xl [@media(max-height:520px)]:text-base shrink-0 border border-white/20 shadow"
                  style={{ backgroundColor: isRiot ? 'rgba(220,38,38,0.45)' : `${npc.accentHex}44` }}
                >
                  {isRiot ? '😠' : npc.emoji}
                </div>
                <div className="min-w-0">
                  <div className="text-sm [@media(max-height:520px)]:text-xs font-extrabold text-stone-100 flex items-center gap-1.5 flex-wrap">
                    <span className="truncate">{npc.name}</span>
                    {moodBadge && (
                      <span className={`text-[9px] px-1.5 py-0.5 rounded border font-extrabold shrink-0 ${moodBadge.cls}`}>
                        {moodBadge.label}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] font-bold text-amber-300 truncate">
                    {npc.title}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-stone-200 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 [@media(max-height:520px)]:p-3 overflow-y-auto space-y-3 [@media(max-height:520px)]:space-y-2 flex-1 min-h-0">
              {/* Dialog Kutipan Nusantara (berubah sesuai situasi kerusuhan/demo/tenang!) */}
              <div className={`p-3 rounded-xl border relative ${quoteBoxCls}`}>
                <div
                  className={`text-[10px] font-extrabold uppercase tracking-wider mb-1 ${
                    isRiot ? 'text-rose-300' : isProtest ? 'text-orange-300' : 'text-amber-300'
                  }`}
                >
                  {isRiot
                    ? `🔥 Teriakan ${npc.name}`
                    : isProtest
                      ? `📢 Tuntutan ${npc.name}`
                      : `💬 Pesan dari ${npc.name}`}
                </div>
                <p className="text-xs text-stone-100 italic leading-relaxed">
                  &ldquo;{activeQuote}&rdquo;
                </p>
              </div>

              {/* Detail Penugasan & Aktivitas */}
              <div className="space-y-2">
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[10px] text-stone-400 font-semibold">📍 Lokasi Penugasan</div>
                  <div className="text-xs font-bold text-stone-100 mt-0.5">{npc.workplace}</div>
                </div>

                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[10px] text-stone-400 font-semibold">⚡ Status Aktivitas</div>
                  <div
                    className={`text-xs font-bold mt-0.5 flex items-center gap-1.5 ${
                      isRiot ? 'text-rose-300' : isProtest ? 'text-orange-300' : isTense ? 'text-amber-300' : 'text-emerald-300'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full animate-pulse inline-block ${
                        isRiot ? 'bg-rose-500' : isProtest ? 'bg-orange-400' : isTense ? 'bg-amber-400' : 'bg-emerald-400'
                      }`}
                    />
                    {activeStatus}
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[10px] text-stone-400 font-semibold">🛠️ Peran & Keahlian</div>
                  <div className="text-[11px] text-stone-200 mt-0.5 leading-relaxed">
                    {npc.specialty}
                  </div>
                </div>
              </div>

              {isRiot ? (
                <div className="w-full py-2.5 px-3 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-200 font-extrabold text-xs text-center">
                  🔥 Massa Sedang Mengamuk — Tidak Bisa Disapa!
                </div>
              ) : isProtest || isTense ? (
                <button
                  type="button"
                  onClick={() => {
                    calmCitizens();
                    setSelected(null);
                  }}
                  className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-extrabold text-xs shadow transition-colors"
                >
                  🕊️ Tenangkan Massa &amp; Redam Keresahan
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => greetNpc(npc)}
                  className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs shadow transition-colors"
                >
                  👋 Sapa & Semangati {npc.name} (+5 XP)
                </button>
              )}
            </div>
          </>
        );
      })()}

      {/* 11. KARTU RUMAH PEGAWAI DI KAMPUNG PEGAWAI */}
      {selected.kind === 'npc_house' && (() => {
        const st = staff.find((item) => item.id === selected.staffId);
        if (!st) return null;
        const def = STAFF_ROLES[st.role];
        const nextBonusCost = NPC_HOUSING_BONUS_COST * (st.houseLevel + 1);
        const houseTitle =
          st.houseLevel === 1
            ? 'Rumah Panggung Kayu (Lv.1)'
            : st.houseLevel === 2
              ? 'Rumah Tembok Genteng (Lv.2)'
              : 'Rumah Minimalis Modern (Lv.3)';
        return (
          <>
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/10 bg-emerald-950/40">
              <div>
                <div className="text-sm font-extrabold text-emerald-200">
                  🏡 Rumah {st.name}
                </div>
                <div className="text-[10px] text-amber-300 font-bold">
                  {def.emoji} {def.title} • {houseTitle}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-stone-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-3 flex-1">
              <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-stone-400">Gaji Bulanan</span>
                  <span className="font-bold text-amber-300">{formatRupiah(st.monthlySalary)}/bln</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-400">Total Tugas Selesai</span>
                  <span className="font-bold text-emerald-300">{st.totalWorkDone}x tugas</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-400">Lama Bekerja</span>
                  <span className="font-bold text-stone-100">{st.monthsPaid} bulan gajian</span>
                </div>
              </div>

              {st.houseLevel < 3 ? (
                <div className="space-y-2">
                  <div className="flex justify-between text-[11px] text-stone-300">
                    <span>Tabungan Upgrade ke Lv.{st.houseLevel + 1}</span>
                    <span className="font-bold text-amber-300">{Math.floor(st.houseSavings)}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-stone-800 overflow-hidden">
                    <div
                      className="h-full bg-emerald-400"
                      style={{ width: `${Math.min(100, st.houseSavings)}%` }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => giveHousingBonus(st.id)}
                    className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-extrabold text-xs"
                  >
                    🏡 Bonus Upgrade Rumah Lv.{st.houseLevel + 1} • {formatRupiah(nextBonusCost)}
                  </button>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-center text-xs font-extrabold text-emerald-200">
                  ✨ Rumah Pegawai Sudah Maksimal (Lv.3 Modern)!
                </div>
              )}
            </div>
          </>
        );
      })()}

      {/* 12. KARTU INFORMASI OBJEK DUNIA 3D (Petani, Irigasi, Drone IoT, Sensor, Orang-orangan Sawah, Kampung Pegawai) */}
      {selected.kind === 'world_info' && (() => {
        const id = selected.infoId;
        const outfit = getFarmerOutfitTier(level, palmEstate.hectares, coins);
        const isRainy = weather === 'rainy' || weather === 'stormy';
        const activeIotCount = Object.values(iotUnlocked ?? {}).filter(Boolean).length;
        const builtHouseCount = staff.filter((s) => s.houseLevel > 0).length;

        const meta: Record<
          typeof id,
          { emoji: string; title: string; subtitle: string; desc: string; rows: { k: string; v: string }[]; btnLabel?: string; onBtn?: () => void }
        > = {
          farmer: {
            emoji:
              !visiting && (unrest?.phase === 'riot' || unrest?.phase === 'bankrupt')
                ? '😱'
                : outfit.tier === 'bos_sawit'
                  ? '👑'
                  : outfit.tier === 'juragan'
                    ? '🎩'
                    : '🧑‍🌾',
            title:
              !visiting && (unrest?.phase === 'riot' || unrest?.phase === 'bankrupt')
                ? 'Petani Utama — PANIK KERUSUHAN!'
                : 'Petani Utama Nusantara',
            subtitle:
              !visiting && (unrest?.phase === 'riot' || unrest?.phase === 'bankrupt')
                ? '🔥 Kebun & rumah sedang dibakar massa!'
                : `Outfit Aktif: ${outfit.label}`,
            desc:
              !visiting && (unrest?.phase === 'riot' || unrest?.phase === 'bankrupt')
                ? '"Ya ampun, semua kebun, rumah, dan truk dibakar massa!! Aku gak sempat menyelamatkan asetnya!"'
                : 'Pemilik & pengelola utama kebun! Otomatis menyiram, memberi pakan, dan memanen saat Auto-Bantu aktif, serta berganti kostum seiring level & kekayaan sawit.',
            rows: [
              {
                k: 'Aktivitas Saat Ini',
                v:
                  !visiting && (unrest?.phase === 'riot' || unrest?.phase === 'bankrupt')
                    ? '🔥 Panik melihat kerusuhan & pembakaran!'
                    : farmer.statusLabel,
              },
              { k: 'Auto-Bantu Petani', v: farmerAutoAssist ? '✅ Aktif' : '⏸️ Nonaktif' },
              { k: 'Level & Peringkat', v: `Lv.${level} • ${HOUSE_TIERS[farmhouse.tier].name}` },
            ],
            btnLabel: '🏡 Kustomisasi Rumah & Baju Petani',
            onBtn: () => setSelected({ kind: 'house' }),
          },
          irrigation: {
            emoji: '💧',
            title: 'Sistem Irigasi & Sprinkler 3D',
            subtitle: iotUnlocked?.smart_irrigation
              ? 'Smart Irigasi IoT + Pompa Sumur Bor'
              : 'Pompa Irigasi Sumur Bor Aktif',
            desc: 'Jaringan pipa PVC dan 4 sprinkler putar otomatis menyiram seluruh 12 petak perkebunan agar tanaman tumbuh +30% lebih cepat dan kebal kekeringan saat Kemarau / El Niño!',
            rows: [
              { k: 'Status Operasional', v: '✅ Menyiram Otomatis (24 Jam)' },
              { k: 'Cakupan Lahan', v: 'Seluruh 12 Petak Perkebunan' },
              { k: 'Proteksi Kemarau', v: hasIrrigationPump || iotUnlocked?.smart_irrigation ? '🛡️ Kebal Kekeringan' : 'Normal' },
            ],
            btnLabel: '🤖 Buka Panel Smart Farming IoT',
            onBtn: () => {
              setSelected(null);
              setActivePanel('iot');
            },
          },
          agri_drone: {
            emoji: '🛸',
            title: 'Drone Pertanian & Pemantau Sawit IoT',
            subtitle: isRainy ? 'Status: Mendarat di Dock (Hujan)' : 'Status: Terbang Memindai (+25%)',
            desc: 'Quadcopter otonom pemindai kebun dan sawit. Otomatis pulang dan mendarat aman di Docking Pad setiap kali hujan atau badai petir, lalu terbang lagi saat cuaca cerah!',
            rows: [
              { k: 'Kondisi Cuaca', v: isRainy ? '🌧️ Hujan/Badai — Berlindung di Dock' : '☀️ Cerah/Berawan — Patroli Aktif' },
              { k: 'Efek Pertumbuhan', v: isRainy ? 'Standby (Hujan menyiram alami)' : '⚡ +25% Kecepatan Tanaman & Sawit' },
              { k: 'Sensor Laser', v: isRainy ? 'Nonaktif' : '🟢 Pemindaian Multispektral Aktif' },
            ],
            btnLabel: '🤖 Kelola Teknologi IoT',
            onBtn: () => {
              setSelected(null);
              setActivePanel('iot');
            },
          },
          iot_sensor: {
            emoji: '📡',
            title: 'Tiang Sensor Telemetri IoT',
            subtitle: `${activeIotCount} / 5 Sistem Smart Farming Aktif`,
            desc: 'Sensor bertenaga mikro-surya yang memantau kelembapan tanah, kualitas air empang, pakan ternak, dan beban listrik Smart Grid secara real-time.',
            rows: [
              { k: 'Smart Irigasi', v: iotUnlocked?.smart_irrigation ? '🟢 ONLINE' : '⚪ Belum Pasang' },
              { k: 'Smart Feeder', v: iotUnlocked?.auto_feeder_iot ? '🟢 ONLINE (+20%)' : '⚪ Belum Pasang' },
              { k: 'AI Smart Grid', v: iotUnlocked?.smart_grid_iot ? '🟢 ONLINE (+30%)' : '⚪ Belum Pasang' },
            ],
            btnLabel: '🤖 Upgrade Teknologi IoT',
            onBtn: () => {
              setSelected(null);
              setActivePanel('iot');
            },
          },
          scarecrow: {
            emoji: '👒',
            title: 'Orang-orangan Sawah Nusantara',
            subtitle: 'Penjaga Tradisional Petak Kebun',
            desc: 'Boneka jerami bertopi caping khas sawah Nusantara yang menjaga tanaman Padi, Jagung, Tomat, dan Stroberi dari gangguan burung pipit.',
            rows: [
              { k: 'Lokasi', v: 'Sudut Barat Laut Perkebunan' },
              { k: 'Fungsi', v: 'Dekorasi & Penjaga Hama Burung' },
            ],
          },
          village_avenue: {
            emoji: '🏘️',
            title: 'Jalan & Kampung Rumah Pegawai',
            subtitle: `${builtHouseCount} Rumah Terbangun • ${staff.length} Pegawai`,
            desc: 'Kawasan perumahan khusus para pegawai kebun! Setiap pegawai yang kamu rekrut akan menabung dari gaji bulanan dan kerja kerasnya untuk membangun rumah sendiri (Lv.1–3) di sini.',
            rows: [
              { k: 'Pegawai Aktif', v: `${staff.length} / 6 divisi` },
              { k: 'Rumah Terbangun', v: `🏡 ${builtHouseCount} / 6 kavling` },
              { k: 'Fasilitas Jalan', v: 'Jalan Paving & Lampu Jalan Hangat' },
            ],
            btnLabel: '👷 Buka Panel Rekrut & Rumah Pegawai',
            onBtn: () => {
              setSelected(null);
              setActivePanel('staff');
            },
          },
          delivery_truck: {
            emoji:
              !visiting && (unrest?.phase === 'riot' || unrest?.phase === 'bankrupt') ? '🔥' : '🚚',
            title:
              !visiting && (unrest?.phase === 'riot' || unrest?.phase === 'bankrupt')
                ? 'Armada Logistik — DIHADANG & DIBAKAR MASSA!'
                : 'Armada Logistik MBG, KOPDES & Pabrik',
            subtitle:
              !visiting && (unrest?.phase === 'riot' || unrest?.phase === 'bankrupt')
                ? '🚨 Distribusi lumpuh total akibat kerusuhan!'
                : 'Rute Khusus Sesuai Bangunan Tujuan',
            desc:
              !visiting && (unrest?.phase === 'riot' || unrest?.phase === 'bankrupt')
                ? 'Kendaraan ekspedisi yang melintas dihadang kerumunan massa, digoyang hingga miring, dan dibakar di tengah jalan! Seluruh pengiriman komoditas terhenti total.'
                : 'Setiap armada memiliki tujuan khusus & hanya beroperasi jika bangunan tujuan sudah dibangun dan tersambung jalan: Mobil Box MBG khusus ke Dapur SPPG MBG, Truk KOPDES khusus ke Gedung Koperasi Desa Merah Putih, Pick-Up ke Pabrik/Gudang, dan Tangki ke Susu/Sawit!',
            rows: [
              {
                k: 'Status Armada',
                v:
                  !visiting && (unrest?.phase === 'riot' || unrest?.phase === 'bankrupt')
                    ? '🔥 Terbakar & terblokir massa!'
                    : '✅ Beroperasi normal',
              },
              { k: '🚐 Mobil Box MBG', v: 'Khusus → 🍱 Dapur SPPG MBG (BGN)' },
              { k: '🚛 Truk KOPDES', v: 'Khusus → 🏛️ Gedung Koperasi Desa Merah Putih' },
              { k: '🚙 Pick-Up & Tangki', v: 'Kompleks Pengolahan, Gudang, Susu & Sawit' },
            ],
            btnLabel: '💰 Buka Pasar & Pesanan Pembeli',
            onBtn: () => {
              setSelected(null);
              setActivePanel('market');
            },
          },
        };
        const info = meta[id];
        return (
          <>
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/10 bg-sky-950/40">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-2xl shrink-0">{info.emoji}</span>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-stone-100 truncate">{info.title}</div>
                  <div className="text-[10px] font-bold text-amber-300 truncate">{info.subtitle}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-stone-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-3 flex-1">
              <p className="text-xs text-stone-200 leading-relaxed bg-white/5 border border-white/10 rounded-xl p-3">
                {info.desc}
              </p>
              <div className="space-y-1.5">
                {info.rows.map((r) => (
                  <div
                    key={r.k}
                    className="flex items-center justify-between gap-2 text-xs p-2.5 rounded-xl bg-white/5 border border-white/10"
                  >
                    <span className="text-stone-400">{r.k}</span>
                    <span className="font-bold text-stone-100 text-right">{r.v}</span>
                  </div>
                ))}
              </div>
              {id === 'farmer' && (
                <button
                  type="button"
                  onClick={toggleFarmerAutoAssist}
                  className="w-full py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/35 text-emerald-200 font-bold text-xs"
                >
                  {farmerAutoAssist ? '⏸️ Matikan Auto-Bantu Petani' : '▶️ Aktifkan Auto-Bantu Petani'}
                </button>
              )}
              {info.btnLabel && info.onBtn && (
                <button
                  type="button"
                  onClick={info.onBtn}
                  className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs"
                >
                  {info.btnLabel}
                </button>
              )}
            </div>
          </>
        );
      })()}
    </aside>
  );
};
