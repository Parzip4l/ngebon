import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { BottomDock } from './components/BottomDock';
import { CelebrationModals } from './components/CelebrationModals';
import { CoopModal } from './components/CoopModal';
import { InspectorDrawer } from './components/InspectorDrawer';
import { ItemInfoModal } from './components/ItemInfoModal';
import { LandscapeGuard } from './components/LandscapeGuard';
import { LayoutToolbar } from './components/LayoutToolbar';
import { ManagementModal } from './components/ManagementModal';
import { QuestTracker } from './components/QuestTracker';
import { Scene2D } from './components/Scene2D';
import { Scene3D } from './components/Scene3D';
import { SuperadminPage } from './components/SuperadminPage';
import { TopHud } from './components/TopHud';
import { VisitBanner } from './components/VisitBanner';
import { useGameStore } from './game/store';
import { AuthUser } from './game/types';
import {
  apiHealthCheck,
  apiMe,
  apiSaveGame,
  saveLocalBackup,
} from './services/api';
import { apiCoopPoll } from './services/coopApi';
import { apiClaimFriendHelps } from './services/friendsApi';

function checkIsAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  if (params.has('superadmin') || params.has('admin')) return true;
  const hash = window.location.hash.toLowerCase();
  if (hash === '#superadmin' || hash === '#/superadmin' || hash === '#admin') return true;
  return false;
}

export const App: React.FC = () => {
  const viewMode = useGameStore((s) => s.viewMode);
  const toasts = useGameStore((s) => s.toasts);
  const pushToast = useGameStore((s) => s.pushToast);

  const [user, setUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [serverOnline, setServerOnline] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isAdminPage, setIsAdminPage] = useState<boolean>(() => checkIsAdminRoute());
  const hydratedRef = useRef(false);
  const lastAppliedCoopActionId = useRef(0);

  useEffect(() => {
    const syncRoute = () => setIsAdminPage(checkIsAdminRoute());
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  const openSuperadminPage = useCallback(() => {
    window.location.hash = 'superadmin';
    setIsAdminPage(true);
  }, []);

  const closeSuperadminPage = useCallback(() => {
    if (window.location.search || window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    setIsAdminPage(false);
    // Ensure game snapshot is hydrated if user logged in from Superadmin page
    void apiMe().then((me) => {
      if (me.ok && me.user) {
        setUser(me.user);
        if (me.save) {
          useGameStore.getState().loadSnapshot(me.save, true);
        }
      }
    });
  }, []);

  const performSave = useCallback(
    async (silent = false) => {
      const store = useGameStore.getState();
      if (store.visiting) return; // Jangan pernah timpa save sendiri saat berkunjung ke kebun teman!
      const snap = store.exportSnapshot();
      setSaving(true);
      try {
        const res = await apiSaveGame(snap);
        if (res.ok) {
          store.markClean();
          if (!silent) {
            pushToast('Progres kebun berhasil disimpan!', 'success');
          }
        } else if (!silent) {
          pushToast(res.error ?? 'Progres tersimpan di perangkat ini.', 'warn');
        }
      } finally {
        setSaving(false);
      }
    },
    [pushToast, user]
  );

  // Startup: check PHP server health + existing session or local save
  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;

    (async () => {
      try {
        const online = await apiHealthCheck();
        setServerOnline(online);
        if (online) {
          const me = await apiMe();
          if (me.ok && me.user) {
            setUser(me.user);
            if (me.save) {
              useGameStore.getState().loadSnapshot(me.save, true);
              return;
            }
            useGameStore.getState().setFarmName(me.user.farmName);
            return;
          }
        }
      } finally {
        setAuthChecked(true);
      }
    })();
  }, []);

  // Real-time simulation loop (ONLY runs after player logs in & outside Superadmin page!)
  useEffect(() => {
    if (!user || isAdminPage) return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(5, (now - last) / 1000);
      last = now;
      useGameStore.getState().tick(dt);
    }, 80);
    return () => window.clearInterval(timer);
  }, [user, isAdminPage]);

  // Co-op Online polling every 4 seconds (100% cPanel PHP + MySQL friendly!)
  useEffect(() => {
    if (!user || !serverOnline || isAdminPage) return;
    let active = true;
    const poll = async () => {
      const res = await apiCoopPoll();
      if (!active) return;
      if (res.ok) {
        const room = res.room ?? null;
        useGameStore.getState().setCoopRoom(room);
        if (room && room.recentActions.length > 0) {
          const latest = room.recentActions[room.recentActions.length - 1];
          if (lastAppliedCoopActionId.current === 0) {
            lastAppliedCoopActionId.current = latest.id;
          } else if (latest.id > lastAppliedCoopActionId.current) {
            const unseen = room.recentActions.filter(
              (a) => a.id > lastAppliedCoopActionId.current
            );
            lastAppliedCoopActionId.current = latest.id;
            unseen.forEach((act) => {
              if (act.actorName !== user.username && act.actionType !== 'chat') {
                useGameStore
                  .getState()
                  .applyCoopHelpAction(act.actionType, act.actorName);
              }
            });
          }
        }
      }
      // Also claim any direct friend visit helps when at our own farm
      if (!useGameStore.getState().visiting) {
        const fh = await apiClaimFriendHelps();
        if (fh.ok && fh.helps && fh.helps.length > 0) {
          fh.helps.forEach((h) => {
            useGameStore
              .getState()
              .applyCoopHelpAction(h.action_type, h.helper_name);
          });
        }
      }
    };
    void poll();
    const timer = window.setInterval(() => {
      void poll();
    }, 4000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [serverOnline, user, isAdminPage]);

  // Auto-save every 20 seconds + beforeunload local snapshot (only when logged in!)
  useEffect(() => {
    if (!user || isAdminPage) return;
    const interval = window.setInterval(() => {
      const store = useGameStore.getState();
      if (store.visiting) return;
      const snap = store.exportSnapshot();
      saveLocalBackup(snap);
      if (store.dirty) {
        void performSave(true);
      }
    }, 20000);

    const onUnload = () => {
      const store = useGameStore.getState();
      if (store.visiting) return;
      saveLocalBackup(store.exportSnapshot());
    };
    window.addEventListener('beforeunload', onUnload);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('beforeunload', onUnload);
    };
  }, [performSave, user, isAdminPage]);

  // Keyboard shortcuts (Cities: Skylines style: Space, 1, 2, 3, V — active only when logged in!)
  useEffect(() => {
    if (!user || isAdminPage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      const store = useGameStore.getState();
      if (e.code === 'Space') {
        e.preventDefault();
        store.setSpeed(store.speed === 0 ? 1 : 0);
      } else if (e.key === '1') {
        store.setSpeed(1);
      } else if (e.key === '2') {
        store.setSpeed(2);
      } else if (e.key === '3') {
        store.setSpeed(3);
      } else if (e.key.toLowerCase() === 'v') {
        store.setViewMode(store.viewMode === '3d' ? '2d' : '3d');
      } else if (e.key.toLowerCase() === 'l' && store.viewMode === '3d') {
        store.cycleLabelMode();
      } else if (e.key.toLowerCase() === 'b' && store.viewMode === '3d') {
        store.setLayoutEditMode(!store.layoutEditMode);
      } else if (e.key.toLowerCase() === 'r' && store.layoutEditMode) {
        if (store.layoutTool === 'build') {
          store.rotateBuildPalette();
        } else if (store.selectedCustomUid) {
          store.rotatePlacedBuilding(store.selectedCustomUid);
        } else if (store.selectedLayoutBuilding) {
          store.rotateGridBuilding(store.selectedLayoutBuilding);
        }
      } else if (e.key === 'Escape') {
        store.setLayoutEditMode(false);
        store.setActivePanel(null);
        store.setSelected(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [user, isAdminPage]);

  if (isAdminPage) {
    return (
      <SuperadminPage
        user={user}
        authChecked={authChecked}
        onAuthChange={setUser}
        onBackToGame={closeSuperadminPage}
      />
    );
  }

  return (
    <div className="fixed inset-0 w-full h-full overflow-hidden bg-[#1b2419] text-stone-100">
      <LandscapeGuard />

      <main className={`w-full h-full ${!user ? 'pointer-events-none select-none' : ''}`}>
        {viewMode === '3d' ? <Scene3D /> : <Scene2D />}
      </main>

      {!authChecked ? (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-stone-950/85 backdrop-blur-md text-center p-4">
          <div className="text-4xl mb-2 animate-bounce">🌴</div>
          <div className="text-sm font-extrabold text-amber-300">Memuat Kebun Nusantara...</div>
          <div className="text-[11px] text-stone-400 mt-1">Memeriksa sesi akun kamu</div>
        </div>
      ) : user ? (
        <>
          <TopHud
            user={user}
            serverOnline={serverOnline}
            saving={saving}
            onManualSave={() => void performSave(false)}
            onOpenSuperadmin={user.isSuperadmin ? openSuperadminPage : undefined}
          />
          <QuestTracker />
          <VisitBanner />
          <LayoutToolbar />
          <InspectorDrawer />
          <BottomDock />
          <ManagementModal />
          <CelebrationModals />
          <ItemInfoModal />
          <CoopModal user={user} serverOnline={serverOnline} />
        </>
      ) : null}

      <AuthModal
        user={user}
        serverOnline={serverOnline}
        forceLogin={authChecked && !user}
        onAuthSuccess={(u, hasCloudSave) => {
          setUser(u);
          if (!hasCloudSave) {
            void performSave(true);
          }
        }}
        onLogoutSuccess={() => {
          setUser(null);
          const store = useGameStore.getState();
          store.setActivePanel(null);
          store.setSelected(null);
          store.setLayoutEditMode(false);
          store.resetFarm();
        }}
        onManualSave={() => void performSave(false)}
        onOpenSuperadmin={user?.isSuperadmin ? openSuperadminPage : undefined}
      />

      {/* Toast notifications (always below modals so they never cover modal text!) */}
      <div className="pointer-events-none fixed bottom-20 [@media(max-height:520px)]:bottom-14 left-1/2 -translate-x-1/2 z-[45] flex flex-col items-center gap-1 w-[86vw] max-w-sm">
        {toasts.slice(-2).map((t) => (
          <div
            key={t.id}
            className={`px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold shadow-xl border backdrop-blur-md ${
              t.tone === 'success'
                ? 'bg-emerald-950/90 border-emerald-400/50 text-emerald-100'
                : t.tone === 'warn'
                  ? 'bg-amber-950/90 border-amber-400/50 text-amber-100'
                  : 'bg-stone-950/90 border-white/15 text-stone-100'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
};

export default App;
