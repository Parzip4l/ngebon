import { DAILY_QUESTS, STORY_QUESTS } from './catalog';
import { formatHectares, formatRupiah } from './format';
import { GameSnapshot, QuestDef } from './types';

export interface QuestProgressView {
  def: QuestDef;
  current: number;
  target: number;
  done: boolean;
  claimed: boolean;
  progressText: string;
}

export function evaluateStoryQuest(
  snap: Pick<
    GameSnapshot,
    | 'coins'
    | 'level'
    | 'stats'
    | 'animals'
    | 'plots'
    | 'ponds'
    | 'unlockedFacilities'
    | 'farmhouse'
    | 'palmEstate'
    | 'inventory'
    | 'claimedQuests'
  >,
  q: QuestDef
): QuestProgressView {
  const claimed = snap.claimedQuests.includes(q.id);
  let current = 0;
  let target = 1;
  let done = false;
  let progressText = '';

  switch (q.id) {
    case 'q_panen_perdana':
      current = snap.stats.cropsHarvested;
      target = 4;
      done = current >= target;
      progressText = `Panen kebun ${Math.min(current, target)}/${target}`;
      break;
    case 'q_kokok_pagi': {
      const chickens = snap.animals.filter((a) => a.species === 'chicken').length;
      const prods = snap.stats.productsCollected;
      current = Math.min(chickens, 3) + Math.min(prods, 3);
      target = 6;
      done = chickens >= 3 && prods >= 3;
      progressText = `Ayam ${Math.min(chickens, 3)}/3 • Hasil ternak ${Math.min(prods, 3)}/3`;
      break;
    }
    case 'q_empang_makmur':
      current = snap.stats.fishHarvested;
      target = 4;
      done = current >= target;
      progressText = `Panen ikan ${Math.min(current, target)}/${target}`;
      break;
    case 'q_lumbung_olah':
      current = snap.stats.itemsProcessed;
      target = 3;
      done = current >= target;
      progressText = `Produk diolah ${Math.min(current, target)}/${target}`;
      break;
    case 'q_pawon_nusantara': {
      const built =
        (snap.unlockedFacilities.kitchen ? 1 : 0) +
        (snap.unlockedFacilities.dairy ? 1 : 0) +
        (snap.unlockedFacilities.smokehouse ? 1 : 0);
      current = built;
      target = 1;
      done = built >= 1;
      progressText = `Fasilitas olahan baru ${Math.min(built, 1)}/1`;
      break;
    }
    case 'q_kandang_juragan': {
      const cows = snap.animals.filter((a) => a.species === 'cow').length;
      const unlockedPlots = snap.plots.filter((p) => p.unlocked).length;
      current = Math.min(cows, 1) + Math.min(unlockedPlots, 6);
      target = 7;
      done = cows >= 1 && unlockedPlots >= 6;
      progressText = `Sapi ${Math.min(cows, 1)}/1 • Petak kebun ${Math.min(unlockedPlots, 6)}/6`;
      break;
    }
    case 'q_joglo_impian': {
      const longyams = snap.ponds.filter((p) => p.hasLongyam).length;
      current = (snap.farmhouse.tier >= 2 ? 1 : 0) + Math.min(longyams, 1);
      target = 2;
      done = snap.farmhouse.tier >= 2 && longyams >= 1;
      progressText = `Joglo Lv.${snap.farmhouse.tier}/2 • Kolam Longyam ${Math.min(longyams, 1)}/1`;
      break;
    }
    case 'q_biogas_mandiri': {
      const hasReactor = snap.unlockedFacilities.biogas ? 1 : 0;
      const hasGas = (snap.inventory.biogas_cylinder ?? 0) > 0 ? 1 : 0;
      current = hasReactor + hasGas;
      target = 2;
      done = hasReactor === 1 && hasGas === 1;
      progressText = `Reaktor Bio-Gas ${hasReactor}/1 • Tabung Gas ${hasGas}/1`;
      break;
    }
    case 'q_bos_sawit_awal': {
      const ha = snap.palmEstate.hectares;
      current = Math.min(ha, 100);
      target = 100;
      done = snap.palmEstate.unlocked && ha >= 100;
      progressText = `Lahan Sawit ${formatHectares(ha)} / 100 Ha`;
      break;
    }
    case 'q_triliyuner_sawit': {
      const ha = snap.palmEstate.hectares;
      const wealth = Math.max(snap.coins, snap.stats.totalEarned);
      current = (ha >= 10_000 ? 50 : Math.floor((ha / 10_000) * 50)) +
        (wealth >= 1_000_000_000_000 ? 50 : Math.floor((wealth / 1_000_000_000_000) * 50));
      target = 100;
      done = ha >= 10_000 && wealth >= 1_000_000_000_000;
      progressText = `${formatHectares(ha)} / 10 Rb Ha • ${formatRupiah(wealth)} / Rp 1 T`;
      break;
    }
  }

  return { def: q, current, target, done, claimed, progressText };
}

export function evaluateDailyQuest(
  snap: Pick<GameSnapshot, 'dailyStats' | 'claimedDailyQuests'>,
  q: QuestDef
): QuestProgressView {
  const claimed = snap.claimedDailyQuests.includes(q.id);
  let current = 0;
  let target = 1;
  switch (q.id) {
    case 'dq_kebun':
      current = snap.dailyStats.cropsHarvested;
      target = 3;
      break;
    case 'dq_olah':
      current = snap.dailyStats.itemsProcessed;
      target = 2;
      break;
    case 'dq_order':
      current = snap.dailyStats.ordersFulfilled;
      target = 1;
      break;
  }
  const done = current >= target;
  return {
    def: q,
    current,
    target,
    done,
    claimed,
    progressText: `Progres hari ini: ${Math.min(current, target)}/${target}`,
  };
}

export function getAllQuestViews(snap: GameSnapshot) {
  const story = STORY_QUESTS.map((q) => evaluateStoryQuest(snap, q));
  const daily = DAILY_QUESTS.map((q) => evaluateDailyQuest(snap, q));
  const claimableCount =
    story.filter((v) => v.done && !v.claimed).length +
    daily.filter((v) => v.done && !v.claimed).length;
  const nextActiveStory =
    story.find((v) => !v.claimed) ?? story[story.length - 1];
  return { story, daily, claimableCount, nextActiveStory };
}
