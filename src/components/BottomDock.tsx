import React, { useState } from 'react';
import {
  BarChart3,
  Briefcase,
  Cpu,
  Factory,
  Home,
  LayoutGrid,
  Maximize2,
  MoreHorizontal,
  Package,
  ScrollText,
  ShoppingBag,
  Store,
  Trees,
  Users,
  X,
} from 'lucide-react';
import { getAllQuestViews } from '../game/quests';
import { ActivePanel, useGameStore } from '../game/store';

interface DockTabItem {
  id: Exclude<ActivePanel, null | 'account'>;
  label: string;
  icon: React.ReactNode;
  accent: string;
}

export const BottomDock: React.FC = () => {
  const [moreOpen, setMoreOpen] = useState(false);
  const snap = useGameStore();
  const activePanel = snap.activePanel;
  const selected = snap.selected;
  const viewMode = snap.viewMode;
  const layoutEditMode = snap.layoutEditMode;
  const setActivePanel = snap.setActivePanel;
  const setSelected = snap.setSelected;
  const setLayoutEditMode = snap.setLayoutEditMode;
  const { claimableCount } = getAllQuestViews(snap);

  // Hide BottomDock during 3D Layout Edit Mode so players get maximum open screen space for building & roads!
  if (layoutEditMode && viewMode === '3d') return null;

  // Ultra-slim 6 primary tabs always visible on the dock
  const primaryTabs: DockTabItem[] = [
    {
      id: 'shop',
      label: 'Toko',
      icon: <ShoppingBag className="w-4 h-4" />,
      accent: 'text-amber-300',
    },
    {
      id: 'inventory',
      label: 'Gudang',
      icon: <Package className="w-4 h-4" />,
      accent: 'text-emerald-300',
    },
    {
      id: 'processing',
      label: 'Olah',
      icon: <Factory className="w-4 h-4" />,
      accent: 'text-violet-300',
    },
    {
      id: 'market',
      label: 'Pasar',
      icon: <Store className="w-4 h-4" />,
      accent: 'text-sky-300',
    },
    {
      id: 'layout',
      label: 'Layout',
      icon: <LayoutGrid className="w-4 h-4" />,
      accent: 'text-cyan-300',
    },
    {
      id: 'quests',
      label: 'Misi',
      icon: <ScrollText className="w-4 h-4" />,
      accent: 'text-amber-300',
    },
  ];

  // Clean secondary systems grouped inside the compact "Lainnya" popup drawer!
  const moreTabs: DockTabItem[] = [
    {
      id: 'expand',
      label: 'Ekspansi',
      icon: <Maximize2 className="w-4 h-4" />,
      accent: 'text-lime-300',
    },
    {
      id: 'palm',
      label: 'Sawit',
      icon: <Trees className="w-4 h-4" />,
      accent: 'text-orange-300',
    },
    {
      id: 'staff',
      label: 'Pegawai',
      icon: <Briefcase className="w-4 h-4" />,
      accent: 'text-teal-300',
    },
    {
      id: 'iot',
      label: 'IoT',
      icon: <Cpu className="w-4 h-4" />,
      accent: 'text-cyan-300',
    },
    {
      id: 'stats',
      label: 'Statistik',
      icon: <BarChart3 className="w-4 h-4" />,
      accent: 'text-fuchsia-300',
    },
    {
      id: 'coop',
      label: 'Teman',
      icon: <Users className="w-4 h-4" />,
      accent: 'text-sky-300',
    },
  ];

  const isMorePanelActive =
    moreTabs.some((t) => t.id === activePanel) || selected?.kind === 'house';

  const openTab = (id: Exclude<ActivePanel, null | 'account'>) => {
    setMoreOpen(false);
    if (id === 'layout' && viewMode === '3d') {
      setActivePanel(null);
      setLayoutEditMode(!layoutEditMode);
    } else {
      if (layoutEditMode) setLayoutEditMode(false);
      setActivePanel(activePanel === id ? null : id);
    }
  };

  return (
    <nav
      style={{ bottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
      className="fixed left-1/2 -translate-x-1/2 z-30 max-w-[96vw]"
    >
      {/* Compact Floating Drawer for Secondary Menus (Ekspansi, Sawit, Pegawai, IoT, Statistik, Teman, Rumah) */}
      {moreOpen && (
        <div className="mb-2 p-2.5 rounded-2xl bg-stone-950/95 backdrop-blur-xl border border-white/15 shadow-2xl w-[300px] sm:w-[340px] mx-auto">
          <div className="flex items-center justify-between px-1 pb-2 mb-2 border-b border-white/10">
            <span className="text-[11px] font-extrabold text-amber-300 uppercase tracking-wider">
              Menu Kebun & Ekspansi
            </span>
            <button
              type="button"
              onClick={() => setMoreOpen(false)}
              className="p-0.5 rounded-lg hover:bg-white/10 text-stone-400"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {moreTabs.map((tab) => {
              const active = activePanel === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => openTab(tab.id)}
                  className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl text-[10px] font-bold transition-all ${
                    active
                      ? 'bg-amber-400 text-stone-950 shadow'
                      : 'bg-white/5 text-stone-200 hover:bg-white/15'
                  }`}
                >
                  <span className={active ? 'text-stone-950' : tab.accent}>{tab.icon}</span>
                  <span className="truncate max-w-full">{tab.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                setActivePanel(null);
                setSelected(selected?.kind === 'house' ? null : { kind: 'house' });
              }}
              className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl text-[10px] font-bold transition-all ${
                selected?.kind === 'house'
                  ? 'bg-amber-400 text-stone-950 shadow'
                  : 'bg-white/5 text-stone-200 hover:bg-white/15'
              }`}
            >
              <span className={selected?.kind === 'house' ? 'text-stone-950' : 'text-rose-300'}>
                <Home className="w-4 h-4" />
              </span>
              <span>Rumah</span>
            </button>
          </div>
        </div>
      )}

      {/* Ultra-Slim Single Primary Dock (6 Core Icons + Lainnya) */}
      <div className="flex items-center gap-1 bg-stone-950/90 backdrop-blur-xl border border-white/15 rounded-2xl p-1.5 [@media(max-height:520px)]:p-1 shadow-2xl overflow-x-auto no-scrollbar">
        {primaryTabs.map((tab) => {
          const active =
            tab.id === 'layout'
              ? layoutEditMode || activePanel === 'layout'
              : activePanel === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => openTab(tab.id)}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-1.5 rounded-xl text-xs [@media(max-height:520px)]:text-[10px] font-bold transition-all whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-amber-400 text-stone-950 shadow-lg'
                  : 'text-stone-200 hover:bg-white/10'
              }`}
            >
              <span className={active ? 'text-stone-950' : tab.accent}>{tab.icon}</span>
              <span>{tab.label}</span>
              {tab.id === 'quests' && claimableCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-emerald-400 text-stone-950 text-[9px] font-extrabold leading-none">
                  {claimableCount}
                </span>
              )}
            </button>
          );
        })}

        <div className="w-px h-5 bg-white/15 mx-0.5 shrink-0" />

        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          className={`flex items-center gap-1 px-2.5 sm:px-3 py-1.5 [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-1.5 rounded-xl text-xs [@media(max-height:520px)]:text-[10px] font-bold transition-all whitespace-nowrap shrink-0 ${
            moreOpen || isMorePanelActive
              ? 'bg-amber-400 text-stone-950 shadow-lg'
              : 'text-stone-200 hover:bg-white/10'
          }`}
        >
          <MoreHorizontal className="w-4 h-4" />
          <span>Lainnya</span>
        </button>
      </div>
    </nav>
  );
};
