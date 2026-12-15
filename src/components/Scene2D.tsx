import React from 'react';
import {
  ANIMALS,
  CLIMATE_ANOMALIES,
  CROPS,
  FACILITIES,
  FISH,
  getIndonesianCalendar,
  HOUSE_TIERS,
  ITEMS,
  MARKET_EVENTS,
  PEN_TIERS,
  RECIPES,
  WEATHERS,
} from '../game/catalog';
import { formatHectares, formatRupiah } from '../game/format';
import { useGameStore } from '../game/store';
import { AnimalSpecies, FacilityId, ZoneKey, ZoneSlotId } from '../game/types';

export const Scene2D: React.FC = () => {
  const plots = useGameStore((s) => s.plots);
  const pens = useGameStore((s) => s.pens);
  const animals = useGameStore((s) => s.animals);
  const ponds = useGameStore((s) => s.ponds);
  const unlockedFacilities = useGameStore((s) => s.unlockedFacilities);
  const processingJobs = useGameStore((s) => s.processingJobs);
  const day = useGameStore((s) => s.day);
  const farmhouse = useGameStore((s) => s.farmhouse);
  const farmer = useGameStore((s) => s.farmer);
  const weather = useGameStore((s) => s.weather);
  const climateAnomaly = useGameStore((s) => s.climateAnomaly);
  const marketEvent = useGameStore((s) => s.marketEvent);
  const zoneLayout = useGameStore((s) => s.zoneLayout);
  const palmEstate = useGameStore((s) => s.palmEstate);
  const selected = useGameStore((s) => s.selected);
  const setSelected = useGameStore((s) => s.setSelected);
  const harvestPlot = useGameStore((s) => s.harvestPlot);
  const harvestPond = useGameStore((s) => s.harvestPond);
  const collectPenProducts = useGameStore((s) => s.collectPenProducts);

  const wDef = WEATHERS[weather];
  const hDef = HOUSE_TIERS[farmhouse.tier];
  const cal = getIndonesianCalendar(day);
  const mDef = MARKET_EVENTS[marketEvent];

  const slotOrder: ZoneSlotId[] = ['nw', 'ne', 'sw', 'se'];
  const orderedZones: ZoneKey[] = slotOrder.map(
    (sl) =>
      (Object.keys(zoneLayout) as ZoneKey[]).find((z) => zoneLayout[z] === sl) ??
      'farm'
  );

  return (
    <div className="w-full h-full overflow-y-auto bg-gradient-to-br from-[#233220] via-[#1d2a1b] to-[#162015] pt-28 xl:pt-20 pb-28 px-3 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-4">
        {/* BANNER RUMAH PETANI, CUACA/MUSIM & BOS SAWIT */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setSelected({ kind: 'house' })}
            className={`rounded-2xl bg-stone-950/65 border p-3.5 text-left flex items-center justify-between gap-3 shadow-xl transition hover:border-amber-400/60 ${
              selected?.kind === 'house'
                ? 'border-amber-400 ring-2 ring-amber-400/40'
                : 'border-amber-500/20'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl flex flex-col overflow-hidden border border-white/20 shrink-0 shadow">
                <div className="h-4 w-full" style={{ backgroundColor: farmhouse.roofColor }} />
                <div
                  className="flex-1 w-full flex items-center justify-center text-sm"
                  style={{ backgroundColor: farmhouse.wallColor }}
                >
                  🏡
                </div>
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-amber-300 truncate">
                  Lv.{farmhouse.tier} • {hDef.name}
                </div>
                <div className="text-[11px] text-stone-300 mt-0.5 truncate">
                  Petani: <span className="text-amber-200 font-semibold">{farmer.statusLabel}</span>
                </div>
              </div>
            </div>
          </button>

          <div className="rounded-2xl bg-stone-950/65 border border-sky-500/20 p-3.5 flex items-center gap-3 shadow-xl">
            <div className="text-2xl">{wDef.emoji}</div>
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-sky-200 truncate">
                📅 {cal.formattedDate} • {cal.seasonLabel} ({CLIMATE_ANOMALIES[climateAnomaly].emoji}{' '}
                {climateAnomaly === 'normal' ? 'Normal' : climateAnomaly === 'el_nino' ? 'El Niño' : 'La Niña'})
              </div>
              <div className="text-[11px] text-amber-200 truncate">
                {mDef.emoji} {mDef.title}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSelected({ kind: 'palm' })}
            className={`rounded-2xl bg-stone-950/65 border p-3.5 text-left flex items-center justify-between gap-3 shadow-xl transition hover:border-orange-400/60 ${
              selected?.kind === 'palm'
                ? 'border-orange-400 ring-2 ring-orange-400/40'
                : 'border-orange-500/25'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="text-2xl">🌴</div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-orange-300 truncate">
                  {palmEstate.unlocked
                    ? `Kebun Sawit (${formatHectares(palmEstate.hectares)})`
                    : 'Lahan Kelapa Sawit (Lv.5)'}
                </div>
                <div className="text-[11px] text-stone-300 truncate">
                  {palmEstate.unlocked
                    ? `PKS Lv.${palmEstate.pksLevel} • Panen ${Math.floor(palmEstate.harvestProgress)}%`
                    : 'Jalur Menuju Bos Sawit Triliyuner!'}
                </div>
              </div>
            </div>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {orderedZones.map((zoneKey) => {
            if (zoneKey === 'farm') {
              return (
        <section key="farm" className="rounded-2xl bg-stone-950/65 border border-emerald-500/20 p-4 shadow-xl backdrop-blur-sm">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-bold text-emerald-300 flex items-center gap-1.5">
                🌱 Zona Perkebunan
              </h2>
              <p className="text-[11px] text-stone-400">
                Klik petak untuk tanam, siram, beri pupuk, atau panen.
              </p>
            </div>
            <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-500/30">
              {plots.filter((p) => p.unlocked).length}/12 Petak
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {plots.map((plot) => {
              const isSelected =
                selected?.kind === 'plot' && selected.id === plot.id;
              const crop = plot.cropId ? CROPS[plot.cropId] : null;
              const ready = Boolean(crop && plot.progress >= 100);
              return (
                <button
                  key={plot.id}
                  type="button"
                  onClick={() => {
                    if (ready) {
                      harvestPlot(plot.id);
                    }
                    setSelected({ kind: 'plot', id: plot.id });
                  }}
                  className={`relative rounded-xl p-2 text-left border transition-all min-h-[78px] flex flex-col justify-between ${
                    !plot.unlocked
                      ? 'bg-stone-900/50 border-dashed border-stone-600/60 text-stone-400 hover:border-amber-400/60'
                      : ready
                        ? 'bg-emerald-900/60 border-emerald-400 text-emerald-50 shadow-md shadow-emerald-500/20'
                        : plot.watered
                          ? 'bg-[#46301d] border-amber-700/60 text-stone-100'
                          : 'bg-[#5c4028] border-amber-800/50 text-stone-100'
                  } ${isSelected ? 'ring-2 ring-amber-400' : ''}`}
                >
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="opacity-70">#{plot.id + 1}</span>
                    {plot.fertilizer && (
                      <span title={ITEMS[plot.fertilizer].name}>
                        {ITEMS[plot.fertilizer].emoji}
                      </span>
                    )}
                  </div>
                  {!plot.unlocked ? (
                    <div className="text-center text-[11px] font-semibold">
                      🔒 Rp {plot.unlockCost}
                    </div>
                  ) : crop ? (
                    <div>
                      <div className="flex items-center gap-1 text-xs font-bold">
                        <span>{crop.emoji}</span>
                        <span className="truncate">{crop.name}</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full rounded-full bg-black/40 overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            ready ? 'bg-emerald-400' : 'bg-amber-400'
                          }`}
                          style={{ width: `${Math.min(100, plot.progress)}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="text-[11px] text-stone-300/75 text-center">
                      Tanah Kosong
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>
              );
            }
            if (zoneKey === 'livestock') {
              return (
        <section key="livestock" className="rounded-2xl bg-stone-950/65 border border-amber-500/20 p-4 shadow-xl backdrop-blur-sm">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-bold text-amber-300 flex items-center gap-1.5">
                🐄 Zona Peternakan (Ayam, Kambing & Sapi)
              </h2>
              <p className="text-[11px] text-stone-400">
                Klik kandang untuk beli ternak, beri pakan, ambil telur/susu, atau panen daging.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {(['chicken', 'goat', 'cow'] as AnimalSpecies[]).map((sp) => {
              const def = ANIMALS[sp];
              const pen = pens[sp];
              const list = animals.filter((a) => a.species === sp);
              const readyCount = list.filter((a) => a.produceProgress >= 100).length;
              const isSelected =
                selected?.kind === 'pen' && selected.species === sp;

              return (
                <button
                  key={sp}
                  type="button"
                  onClick={() => {
                    if (readyCount > 0) collectPenProducts(sp);
                    setSelected({ kind: 'pen', species: sp });
                  }}
                  className={`rounded-xl p-3 text-left border transition-all flex flex-col justify-between min-h-[145px] ${
                    readyCount > 0
                      ? 'bg-emerald-950/70 border-emerald-400/80'
                      : 'bg-stone-900/70 border-amber-500/25 hover:border-amber-400/60'
                  } ${isSelected ? 'ring-2 ring-amber-400' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xl">{def.emoji}</span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-black/40 text-stone-200">
                      {list.length}/{pen.capacity} ekor
                    </span>
                  </div>
                  <div className="my-2">
                    <div className="text-xs font-bold text-stone-100">
                      {PEN_TIERS[sp][pen.tier].name} (T{pen.tier})
                    </div>
                    <div className="text-[10px] text-stone-400">
                      Limbah: {ITEMS[def.manureItemId].name}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {list.length === 0 ? (
                      <span className="text-[10px] text-stone-400">
                        Kosong — Beli Rp {def.buyPrice}
                      </span>
                    ) : (
                      list.slice(0, 5).map((a) => (
                        <span
                          key={a.id}
                          className={`text-[10px] px-1.5 py-0.5 rounded ${
                            a.produceProgress >= 100
                              ? 'bg-emerald-500/30 text-emerald-200'
                              : a.hunger < 30
                                ? 'bg-amber-500/30 text-amber-200'
                                : 'bg-white/10 text-stone-200'
                          }`}
                        >
                          {a.name} {Math.floor(a.produceProgress)}%
                        </span>
                      ))
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
              );
            }
            if (zoneKey === 'fishery') {
              return (
        <section key="fishery" className="rounded-2xl bg-stone-950/65 border border-sky-500/20 p-4 shadow-xl backdrop-blur-sm">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-bold text-sky-300 flex items-center gap-1.5">
                🐟 Zona Perikanan (Kolam Ikan)
              </h2>
              <p className="text-[11px] text-stone-400">
                Tebar benih Lele, Nila, atau Gurame, beri pelet, lalu panen!
              </p>
            </div>
            <span className="text-xs px-2 py-0.5 rounded-full bg-sky-950 text-sky-300 border border-sky-500/30">
              {ponds.filter((p) => p.unlocked).length}/4 Kolam
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {ponds.map((pond) => {
              const isSelected =
                selected?.kind === 'pond' && selected.id === pond.id;
              const fish = pond.fishSpecies ? FISH[pond.fishSpecies] : null;
              const ready = Boolean(fish && pond.progress >= 100);
              return (
                <button
                  key={pond.id}
                  type="button"
                  onClick={() => {
                    if (ready) harvestPond(pond.id);
                    setSelected({ kind: 'pond', id: pond.id });
                  }}
                  className={`rounded-xl p-3 text-left border transition-all min-h-[96px] flex flex-col justify-between ${
                    !pond.unlocked
                      ? 'bg-stone-900/50 border-dashed border-stone-600 text-stone-400'
                      : ready
                        ? 'bg-emerald-900/60 border-emerald-400 text-emerald-50'
                        : 'bg-sky-950/60 border-sky-500/35 text-sky-50 hover:border-sky-400'
                  } ${isSelected ? 'ring-2 ring-amber-400' : ''}`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold">
                      {pond.hasLongyam ? '🐔💧 Longyam' : 'Empang'} #{pond.id + 1}
                    </span>
                    {pond.fed && <span className="text-sky-300 text-[10px]">🫧 Berpelet</span>}
                  </div>
                  {!pond.unlocked ? (
                    <div className="text-xs font-semibold text-amber-300">
                      🔒 Gali Kolam • Rp {pond.unlockCost}
                    </div>
                  ) : fish ? (
                    <div>
                      <div className="text-xs font-bold">
                        {fish.emoji} {fish.name} ({Math.floor(pond.progress)}%)
                      </div>
                      <div className="mt-1.5 h-1.5 w-full rounded-full bg-black/40 overflow-hidden">
                        <div
                          className={`h-full ${ready ? 'bg-emerald-400' : 'bg-sky-400'}`}
                          style={{ width: `${Math.min(100, pond.progress)}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-sky-200/75">Air Jernih — Siap Tebar Benih</div>
                  )}
                </button>
              );
            })}
          </div>
        </section>
              );
            }
            return (
        <section key="processing" className="rounded-2xl bg-stone-950/65 border border-violet-500/20 p-4 shadow-xl backdrop-blur-sm">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-bold text-violet-300 flex items-center gap-1.5">
                🏭 Kompleks Pengolahan
              </h2>
              <p className="text-[11px] text-stone-400">
                Olah hasil kebun, ternak, dan ikan agar harga jual naik hingga 3x lipat!
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {(Object.keys(FACILITIES) as FacilityId[]).map((fid) => {
              const fac = FACILITIES[fid];
              const unlocked = unlockedFacilities[fid];
              const jobs = processingJobs.filter((j) => j.facilityId === fid);
              const isSelected =
                selected?.kind === 'facility' && selected.id === fid;

              return (
                <button
                  key={fid}
                  type="button"
                  onClick={() => setSelected({ kind: 'facility', id: fid })}
                  className={`rounded-xl p-2.5 text-left border transition-all ${
                    !unlocked
                      ? 'bg-stone-900/50 border-dashed border-stone-600 text-stone-400'
                      : jobs.some((j) => j.progress >= 100)
                        ? 'bg-emerald-950/70 border-emerald-400'
                        : 'bg-stone-900/80 border-violet-500/25 hover:border-violet-400/60'
                  } ${isSelected ? 'ring-2 ring-amber-400' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-stone-100">
                      {fac.emoji} {fac.name}
                    </span>
                    {!unlocked && (
                      <span className="text-[10px] text-amber-300 font-semibold">
                        🔒 Lv.{fac.minLevel} • {formatRupiah(fac.unlockCost)}
                      </span>
                    )}
                  </div>
                  {unlocked && jobs.length > 0 ? (
                    <div className="mt-1.5 space-y-1">
                      {jobs.slice(0, 2).map((j) => {
                        const rec = RECIPES.find((r) => r.id === j.recipeId);
                        return (
                          <div key={j.id} className="text-[10px]">
                            <div className="flex justify-between text-stone-300">
                              <span>{rec?.name}</span>
                              <span>{Math.floor(j.progress)}%</span>
                            </div>
                            <div className="h-1 bg-black/50 rounded-full overflow-hidden mt-0.5">
                              <div
                                className={`h-full ${
                                  j.progress >= 100 ? 'bg-emerald-400' : 'bg-violet-400'
                                }`}
                                style={{ width: `${Math.min(100, j.progress)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-[10px] text-stone-400 mt-1 line-clamp-2">
                      {fac.description}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>
            );
          })}
      </div>
      </div>
    </div>
  );
};
