import React from 'react';
import { Flame, Info, Package, ShoppingCart, Sparkles, TrendingDown, TrendingUp, X } from 'lucide-react';
import {
  ANIMALS,
  CROPS,
  CUSTOM_BUILDINGS,
  FACILITIES,
  FISH,
  ITEMS,
  RECIPES,
} from '../game/catalog';
import { formatRupiah } from '../game/format';
import { useGameStore } from '../game/store';
import { AnimalSpecies, CropId, CustomBuildingKind, FishSpecies, ItemCategory } from '../game/types';

const CATEGORY_LABELS: Record<ItemCategory, { label: string; badge: string }> = {
  seed: { label: 'Bibit Tanaman', badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35' },
  supply: { label: 'Pupuk & Pakan', badge: 'bg-sky-500/20 text-sky-300 border-sky-400/35' },
  fry: { label: 'Benih Ikan', badge: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/35' },
  crop: { label: 'Hasil Perkebunan', badge: 'bg-lime-500/20 text-lime-300 border-lime-400/35' },
  livestock_product: { label: 'Hasil Peternakan', badge: 'bg-amber-500/20 text-amber-300 border-amber-400/35' },
  fish: { label: 'Hasil Perikanan', badge: 'bg-blue-500/20 text-blue-300 border-blue-400/35' },
  processed: { label: 'Produk Olahan', badge: 'bg-violet-500/20 text-violet-300 border-violet-400/35' },
  palm: { label: 'Komoditas Sawit', badge: 'bg-orange-500/20 text-orange-300 border-orange-400/35' },
};

export const ItemInfoModal: React.FC = () => {
  const itemId = useGameStore((s) => s.inspectedItemId);
  const setInspectedItem = useGameStore((s) => s.setInspectedItem);
  const inventory = useGameStore((s) => s.inventory);
  const hotItems = useGameStore((s) => s.hotItems);
  const getEffectiveBuyPrice = useGameStore((s) => s.getEffectiveBuyPrice);
  const getEffectiveSellPrice = useGameStore((s) => s.getEffectiveSellPrice);
  const buyItem = useGameStore((s) => s.buyItem);
  const sellItem = useGameStore((s) => s.sellItem);

  if (!itemId) return null;
  const item = ITEMS[itemId];
  if (!item) return null;

  const catInfo = CATEGORY_LABELS[item.category];
  const ownedQty = inventory[itemId] ?? 0;
  const isHot = hotItems.includes(itemId);
  const sellPrice = getEffectiveSellPrice(itemId);
  const buyPrice = item.buyPrice !== undefined ? getEffectiveBuyPrice(itemId) : null;
  const priceDeltaPct =
    item.sellPrice > 0 ? Math.round(((sellPrice - item.sellPrice) / item.sellPrice) * 100) : 0;

  // Discover where this item comes from!
  const sources: { emoji: string; text: string; targetItemId?: typeof itemId }[] = [];
  if (buyPrice !== null) {
    sources.push({ emoji: '🛒', text: `Bisa dibeli di Toko seharga ${formatRupiah(buyPrice)}` });
  }
  (Object.keys(CROPS) as CropId[]).forEach((cid) => {
    const c = CROPS[cid];
    if (c.harvestItemId === itemId) {
      sources.push({
        emoji: c.emoji,
        text: `Panen dari Petak Kebun (${c.name}, tumbuh ${c.growSeconds} dtk, +${c.baseYield} hasil)`,
        targetItemId: c.seedId,
      });
    }
    if (c.seedId === itemId) {
      sources.push({
        emoji: '🌱',
        text: `Ditanam di Petak Perkebunan → Panen ${ITEMS[c.harvestItemId].name} (${c.growSeconds} dtk)`,
        targetItemId: c.harvestItemId,
      });
    }
  });
  (Object.keys(ANIMALS) as AnimalSpecies[]).forEach((sp) => {
    const a = ANIMALS[sp];
    if (a.routineProductId === itemId) {
      sources.push({ emoji: a.emoji, text: `Hasil rutin dari ${a.name} (tiap ${a.produceSeconds} dtk)` });
    }
    if (a.meatProductId === itemId) {
      sources.push({ emoji: a.emoji, text: `Panen daging dari ${a.name} dewasa` });
    }
    if (a.manureItemId === itemId) {
      sources.push({ emoji: a.emoji, text: `Hasil sampingan dari kandang ${a.name}` });
    }
    if (a.feedItemId === itemId) {
      sources.push({ emoji: a.emoji, text: `Digunakan sebagai pakan utama ${a.name}` });
    }
  });
  (Object.keys(FISH) as FishSpecies[]).forEach((fsp) => {
    const f = FISH[fsp];
    if (f.harvestItemId === itemId) {
      sources.push({
        emoji: f.emoji,
        text: `Panen dari Empang (${f.name}, tumbuh ${f.growSeconds} dtk, +${f.baseYield} ekor)`,
        targetItemId: f.fryId,
      });
    }
    if (f.fryId === itemId) {
      sources.push({
        emoji: '💧',
        text: `Ditebar di Empang → Panen ${ITEMS[f.harvestItemId].name} (${f.growSeconds} dtk)`,
        targetItemId: f.harvestItemId,
      });
    }
  });
  RECIPES.filter((r) => r.outputItemId === itemId).forEach((r) => {
    const fac = FACILITIES[r.facilityId];
    sources.push({
      emoji: fac.emoji,
      text: `Diolah di ${fac.name} (${r.durationSeconds} dtk → +${r.outputQty}x)`,
    });
  });
  (Object.keys(CUSTOM_BUILDINGS) as CustomBuildingKind[]).forEach((bk) => {
    const b = CUSTOM_BUILDINGS[bk];
    if (b.dailyItems?.some((di) => di.itemId === itemId)) {
      sources.push({
        emoji: b.emoji,
        text: `Diproduksi otomatis setiap hari oleh ${b.name}!`,
      });
    }
  });
  if (itemId === 'palm_tbs') {
    sources.push({ emoji: '🌴', text: 'Panen rotasi dari Perkebunan Kelapa Sawit (10–15x/tahun).' });
  }

  // Discover what recipes use this item as an ingredient!
  const usedInRecipes = RECIPES.filter((r) => (r.inputs[itemId] ?? 0) > 0);

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/70 backdrop-blur-sm p-2 sm:p-4"
      onClick={() => setInspectedItem(null)}
    >
      <div
        className="w-full max-w-md [@media(max-height:520px)]:max-w-lg max-h-[94dvh] flex flex-col rounded-2xl sm:rounded-3xl bg-stone-950/98 border border-white/15 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="relative shrink-0 px-4 py-2.5 sm:px-5 sm:py-4 border-b border-white/10 flex items-center justify-between gap-3"
          style={{
            background: `linear-gradient(135deg, ${item.color}33 0%, rgba(28,25,23,0.95) 100%)`,
          }}
        >
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div
              className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center text-2xl sm:text-3xl shrink-0 border border-white/20 shadow-lg"
              style={{ backgroundColor: `${item.color}33` }}
            >
              {item.emoji}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold border ${catInfo.badge}`}>
                  {catInfo.label}
                </span>
                {isHot && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-400 text-stone-950 text-[9px] font-black">
                    <Flame className="w-2.5 h-2.5" /> HOT +35%
                  </span>
                )}
              </div>
              <h3 className="text-sm sm:text-base font-black text-stone-100 truncate mt-0.5">
                {item.name}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setInspectedItem(null)}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-stone-200 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-3.5 sm:p-5 space-y-3 flex-1 min-h-0 overflow-y-auto">
          <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-stone-200 leading-relaxed flex gap-2">
            <Info className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <span>{item.description}</span>
          </div>

          {/* Harga Pasar & Stok */}
          <div className="grid grid-cols-3 gap-2">
            <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-stone-400 font-semibold">📦 Stok Gudang</div>
              <div className="text-sm font-black text-stone-100 mt-0.5">{ownedQty} unit</div>
            </div>
            <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-stone-400 font-semibold">💰 Harga Jual</div>
              <div className="text-sm font-black text-amber-300 mt-0.5">
                {formatRupiah(sellPrice)}
              </div>
              {priceDeltaPct !== 0 && (
                <div
                  className={`text-[9px] font-bold flex items-center gap-0.5 mt-0.5 ${
                    priceDeltaPct > 0 ? 'text-emerald-300' : 'text-rose-400'
                  }`}
                >
                  {priceDeltaPct > 0 ? (
                    <TrendingUp className="w-2.5 h-2.5" />
                  ) : (
                    <TrendingDown className="w-2.5 h-2.5" />
                  )}
                  {priceDeltaPct > 0 ? `+${priceDeltaPct}%` : `${priceDeltaPct}%`} vs normal
                </div>
              )}
            </div>
            <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-stone-400 font-semibold">
                {buyPrice !== null ? '🛒 Harga Beli' : '📊 Nilai Stok'}
              </div>
              <div className="text-sm font-black text-emerald-300 mt-0.5">
                {buyPrice !== null
                  ? formatRupiah(buyPrice)
                  : formatRupiah(sellPrice * ownedQty)}
              </div>
            </div>
          </div>

          {/* Sumber & Cara Mendapatkan */}
          {sources.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300 flex items-center gap-1">
                <Package className="w-3.5 h-3.5" /> Sumber & Informasi Produksi
              </div>
              <div className="space-y-1.5">
                {sources.map((src, idx) => (
                  <div
                    key={idx}
                    onClick={src.targetItemId ? () => setInspectedItem(src.targetItemId!) : undefined}
                    className={`p-2 rounded-xl bg-white/5 border border-white/10 text-[11px] text-stone-200 flex items-center gap-2 ${
                      src.targetItemId ? 'cursor-pointer hover:bg-white/10 hover:border-amber-400/40' : ''
                    }`}
                  >
                    <span className="text-base shrink-0">{src.emoji}</span>
                    <span className="flex-1">{src.text}</span>
                    {src.targetItemId && (
                      <span className="text-[10px] text-amber-300 font-bold shrink-0">Lihat →</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bisa Diolah Menjadi (Clickable Recipe Chain!) */}
          {usedInRecipes.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-violet-300 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> Bisa Diolah Menjadi (Klik untuk detail):
              </div>
              <div className="flex flex-wrap gap-1.5">
                {usedInRecipes.map((rec) => {
                  const outItem = ITEMS[rec.outputItemId];
                  const fac = FACILITIES[rec.facilityId];
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => setInspectedItem(rec.outputItemId)}
                      className="px-2.5 py-1.5 rounded-xl bg-violet-500/15 hover:bg-violet-500/30 border border-violet-400/35 text-left transition-colors"
                    >
                      <div className="text-[11px] font-extrabold text-stone-100">
                        {outItem.emoji} {outItem.name}
                      </div>
                      <div className="text-[9px] text-violet-200">
                        {fac.emoji} {fac.name} • Jual {formatRupiah(getEffectiveSellPrice(rec.outputItemId))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quick Actions */}
          <div className="flex flex-wrap gap-2 pt-1">
            {buyPrice !== null && (
              <>
                <button
                  type="button"
                  onClick={() => buyItem(itemId, 1)}
                  className="flex-1 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs flex items-center justify-center gap-1"
                >
                  <ShoppingCart className="w-3.5 h-3.5" /> Beli 1x ({formatRupiah(buyPrice)})
                </button>
                <button
                  type="button"
                  onClick={() => buyItem(itemId, 5)}
                  className="px-3.5 py-2 rounded-xl bg-amber-400/20 hover:bg-amber-400/35 border border-amber-400/40 text-amber-200 font-extrabold text-xs"
                >
                  +5x
                </button>
              </>
            )}
            {ownedQty > 0 && item.sellPrice > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => sellItem(itemId, 1)}
                  className="flex-1 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-extrabold text-xs"
                >
                  💰 Jual 1x ({formatRupiah(sellPrice)})
                </button>
                {ownedQty > 1 && (
                  <button
                    type="button"
                    onClick={() => sellItem(itemId, ownedQty)}
                    className="px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-emerald-200 font-extrabold text-xs"
                  >
                    Jual Semua ({ownedQty})
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
