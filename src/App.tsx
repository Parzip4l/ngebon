import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, X } from 'lucide-react';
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
import { UnrestModals } from './components/UnrestModals';
import { VisitBanner } from './components/VisitBanner';
import { createInitialSnapshot } from './game/initialState';
import { useGameStore } from './game/store';
import { AuthUser } from './game/types';
import {
  apiGuestMarkConverted,
  apiGuestPing,
  apiHealthCheck,
  apiMe,
  apiSaveGame,
  loadLocalBackup,
  saveLocalBackup,
} from './services/api';
import { apiCoopPoll } from './services/coopApi';
import {
  apiClaimFriendHelps,
  apiListFriends,
  apiVisitFriendFarm,
} from './services/friendsApi';

function checkIsAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  if (params.has('superadmin') || params.has('admin')) return true;
  const hash = window.location.hash.toLowerCase();
  if (hash === '#superadmin' || hash === '#/superadmin' || hash === '#admin') return true;
  return false;
}

const GUEST_MODE_KEY = 'ngebon_guest_mode_v1';

export const App: React.FC = () => {
  const viewMode = useGameStore((s) => s.viewMode);
  const toasts = useGameStore((s) => s.toasts);
  const pushToast = useGameStore((s) => s.pushToast);
  const layoutEditMode = useGameStore((s) => s.layoutEditMode);
  const visiting = useGameStore((s) => s.visiting);
  const activePanel = useGameStore((s) => s.activePanel);

  const [user, setUser] = useState<AuthUser | null>(null);
  const [guestMode, setGuestMode] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [serverOnline, setServerOnline] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [showSobirinHint, setShowSobirinHint] = useState(false);
  const [visitingSobirinBusy, setVisitingSobirinBusy] = useState(false);
  const [isAdminPage, setIsAdminPage] = useState<boolean>(() => checkIsAdminRoute());
  const hydratedRef = useRef(false);
  const inFlightSaveRef = useRef(false);
  const lastAppliedCoopActionId = useRef(0);
  const isPlaying = Boolean(user || guestMode);

  const getSobirinHintKey = (username: string) =>
    `ngebon_seen_sobirin_hint_${username.toLowerCase()}`;

  const dismissSobirinHint = useCallback(() => {
    setShowSobirinHint(false);
    if (user) {
      try {
        localStorage.setItem(getSobirinHintKey(user.username), '1');
      } catch {
        // ignore storage errors
      }
    }
  }, [user]);

  const handleQuickVisitSobirin = useCallback(async () => {
    if (!user || !serverOnline || visitingSobirinBusy) return;
    setVisitingSobirinBusy(true);
    try {
      const listRes = await apiListFriends();
      const all = [...(listRes.friends ?? []), ...(listRes.discover ?? [])];
      const target = all.find((f) => f.username.toLowerCase() === 'sobirin');
      if (target) {
        const visitRes = await apiVisitFriendFarm(target.userId);
        if (visitRes.ok && visitRes.friend) {
          const snap = visitRes.snapshot ?? createInitialSnapshot(visitRes.friend.farmName);
          useGameStore
            .getState()
            .startVisitingFriend(
              visitRes.friend.userId,
              visitRes.friend.username,
              visitRes.friend.farmName,
              visitRes.friend.level,
              snap
            );
          dismissSobirinHint();
          return;
        }
      }
      // Fallback: open Teman modal so player can see sobirin & other friends
      dismissSobirinHint();
      useGameStore.getState().setActivePanel('coop');
    } finally {
      setVisitingSobirinBusy(false);
    }
  }, [dismissSobirinHint, serverOnline, user, visitingSobirinBusy]);

  // Show the helpful "@sobirin" hint card for non-sobirin players who haven't dismissed it yet
  useEffect(() => {
    if (!user || !serverOnline || user.username.toLowerCase() === 'sobirin') {
      setShowSobirinHint(false);
      return;
    }
    try {
      const seen = localStorage.getItem(getSobirinHintKey(user.username));
      if (!seen) {
        setShowSobirinHint(true);
      }
    } catch {
      setShowSobirinHint(true);
    }
  }, [user, serverOnline]);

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

  const enterGuestMode = useCallback(() => {
    try {
      localStorage.setItem(GUEST_MODE_KEY, '1');
    } catch {
      // ignore storage errors
    }
    const localSnap = loadLocalBackup();
    if (localSnap) {
      useGameStore.getState().loadSnapshot(localSnap, true);
    }
    setGuestMode(true);
    useGameStore.getState().setActivePanel(null);
    pushToast('🌱 Bermain sebagai Tamu! Daftar akun kapan saja untuk Auto-Save & Teman.', 'info');
  }, [pushToast]);

  const performSave = useCallback(
    async (silent = false, keepalive = false) => {
      const store = useGameStore.getState();
      if (store.visiting) return; // Jangan pernah timpa save sendiri saat berkunjung ke kebun teman!
      const snap = store.exportSnapshot();
      saveLocalBackup(snap);
      if (!user) {
        // Guest mode: simpan di perangkat lokal saja
        setLastSavedAt(Date.now());
        if (!silent) {
          pushToast('Progres Tamu tersimpan di perangkat ini. Daftar akun untuk simpan online otomatis!', 'info');
        }
        return;
      }
      if (inFlightSaveRef.current && !keepalive) return;
      inFlightSaveRef.current = true;
      setSaving(true);
      try {
        const res = await apiSaveGame(snap, { keepalive });
        if (res.ok) {
          store.markClean();
          setLastSavedAt(Date.now());
          if (!silent) {
            pushToast('Progres kebun berhasil disimpan!', 'success');
          }
        } else if (!silent) {
          pushToast(res.error ?? 'Progres tersimpan sementara di perangkat ini.', 'warn');
        }
      } finally {
        inFlightSaveRef.current = false;
        setSaving(false);
      }
    },
    [pushToast, user]
  );

  // Startup: check server health + existing session, or resume Guest mode if previously chosen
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
            setGuestMode(false);
            if (me.save) {
              useGameStore.getState().loadSnapshot(me.save, true);
              setLastSavedAt(Date.now());
              return;
            }
            useGameStore.getState().setFarmName(me.user.farmName);
            return;
          }
        }
        // Resume Guest session seamlessly if user previously played as Guest
        try {
          if (localStorage.getItem(GUEST_MODE_KEY) === '1') {
            const localSnap = loadLocalBackup();
            if (localSnap) {
              useGameStore.getState().loadSnapshot(localSnap, true);
            }
            setGuestMode(true);
          }
        } catch {
          // ignore
        }
      } finally {
        setAuthChecked(true);
      }
    })();
  }, []);

  // Real-time simulation loop (runs for both logged-in users AND Guest players!)
  useEffect(() => {
    if (!isPlaying || isAdminPage) return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(5, (now - last) / 1000);
      last = now;
      useGameStore.getState().tick(dt);
    }, 80);
    return () => window.clearInterval(timer);
  }, [isPlaying, isAdminPage]);

  // Anonymous Guest heartbeat every 20 seconds so Superadmin can monitor live Guest players
  useEffect(() => {
    if (!guestMode || user || !serverOnline || isAdminPage) return;
    const sendPing = () => {
      const s = useGameStore.getState();
      void apiGuestPing({
        farmName: s.farmName,
        level: s.level,
        coins: s.coins,
        day: s.day,
        unlockedPlots: s.plots.filter((p) => p.unlocked).length,
        animalCount: s.animals.length,
      });
    };
    sendPing();
    const timer = window.setInterval(sendPing, 20000);
    return () => window.clearInterval(timer);
  }, [guestMode, user, serverOnline, isAdminPage]);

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

  // Reliable Auto-Save:
  // - Logged-in user: fast debounced auto-save (~3.5s after player action), periodic 12s background auto-save, plus immediate keepalive save on tab hide / PWA switch / page close!
  // - Guest user: automatic local browser backup every 10s & on exit.
  useEffect(() => {
    if (!isPlaying || isAdminPage) return;

    let debounceTimer: number | null = null;
    const unsubDirty = useGameStore.subscribe((state, prev) => {
      if (!user || !serverOnline || state.visiting) return;
      if (state.dirty && (!prev.dirty || debounceTimer === null)) {
        if (debounceTimer !== null) window.clearTimeout(debounceTimer);
        debounceTimer = window.setTimeout(() => {
          debounceTimer = null;
          void performSave(true, false);
        }, 3500);
      }
    });

    const interval = window.setInterval(() => {
      const store = useGameStore.getState();
      if (store.visiting) return;
      if (user && serverOnline) {
        // Always auto-save logged-in player progress (captures passive crop/animal/palm/time progress too!)
        void performSave(true, false);
      } else {
        saveLocalBackup(store.exportSnapshot());
      }
    }, user ? 12000 : 10000);

    const flushOnExit = () => {
      const store = useGameStore.getState();
      if (store.visiting) return;
      const snap = store.exportSnapshot();
      saveLocalBackup(snap);
      if (user && serverOnline) {
        void apiSaveGame(snap, { keepalive: true });
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushOnExit();
      }
    };

    window.addEventListener('beforeunload', flushOnExit);
    window.addEventListener('pagehide', flushOnExit);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      if (debounceTimer !== null) window.clearTimeout(debounceTimer);
      unsubDirty();
      window.clearInterval(interval);
      window.removeEventListener('beforeunload', flushOnExit);
      window.removeEventListener('pagehide', flushOnExit);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [performSave, user, isPlaying, serverOnline, isAdminPage]);

  // Keyboard shortcuts (Cities: Skylines style: Space, 1, 2, 3, V — active when playing!)
  useEffect(() => {
    if (!isPlaying || isAdminPage) return;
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
  }, [isPlaying, isAdminPage]);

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

      <main className={`w-full h-full ${!isPlaying ? 'pointer-events-none select-none' : ''}`}>
        {viewMode === '3d' ? <Scene3D /> : <Scene2D />}
      </main>

      {!authChecked ? (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-stone-950/85 backdrop-blur-md text-center p-4">
          <div className="text-4xl mb-2 animate-bounce">🌴</div>
          <div className="text-sm font-extrabold text-amber-300">Memuat Kebun Nusantara...</div>
          <div className="text-[11px] text-stone-400 mt-1">Memeriksa sesi akun kamu</div>
        </div>
      ) : isPlaying ? (
        <>
          <TopHud
            user={user}
            isGuest={guestMode && !user}
            serverOnline={serverOnline}
            saving={saving}
            lastSavedAt={lastSavedAt}
            onManualSave={() => void performSave(false)}
            onOpenSuperadmin={user?.isSuperadmin ? openSuperadminPage : undefined}
          />
          <QuestTracker />
          <VisitBanner />

          {/* Friendly onboarding hint to visit @sobirin's farm */}
          {showSobirinHint && !layoutEditMode && !visiting && !activePanel && (
            <div className="fixed top-[62px] [@media(max-height:520px)]:top-[48px] right-2 sm:right-3 z-30 w-[230px] sm:w-[270px] p-2.5 rounded-2xl bg-stone-950/92 border border-amber-400/50 shadow-2xl backdrop-blur-xl space-y-1.5">
              <div className="flex items-start justify-between gap-1.5">
                <div className="text-[11px] font-extrabold text-amber-300 leading-tight">
                  👑 Berteman dengan @sobirin!
                </div>
                <button
                  type="button"
                  onClick={dismissSobirinHint}
                  title="Tutup Hint"
                  className="p-0.5 rounded-lg hover:bg-white/10 text-stone-400 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[10px] sm:text-[11px] text-stone-200 leading-snug">
                Kamu otomatis berteman dengan <span className="font-bold text-amber-200">sobirin</span>. Intip kebun & progresnya sebagai inspirasi!
              </p>
              <button
                type="button"
                disabled={visitingSobirinBusy}
                onClick={() => void handleQuickVisitSobirin()}
                className="w-full py-1.5 px-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-[11px] flex items-center justify-center gap-1.5 shadow disabled:opacity-60"
              >
                <Eye className="w-3.5 h-3.5" />
                {visitingSobirinBusy ? 'Membuka kebun...' : 'Lihat Kebun sobirin'}
              </button>
            </div>
          )}

          <LayoutToolbar />
          <InspectorDrawer />
          <BottomDock />
          <ManagementModal />
          <CelebrationModals />
          <UnrestModals />
          <ItemInfoModal />
          <CoopModal user={user} serverOnline={serverOnline} />
        </>
      ) : null}

      <AuthModal
        user={user}
        serverOnline={serverOnline}
        isGuest={guestMode && !user}
        welcomeGate={authChecked && !isPlaying}
        saving={saving}
        lastSavedAt={lastSavedAt}
        onContinueAsGuest={enterGuestMode}
        onAuthSuccess={(u, hasSavedFarm, isNewRegister) => {
          setUser(u);
          setGuestMode(false);
          void apiGuestMarkConverted();
          try {
            localStorage.removeItem(GUEST_MODE_KEY);
          } catch {
            // ignore
          }
          if (isNewRegister && u.username.toLowerCase() !== 'sobirin') {
            try {
              localStorage.removeItem(getSobirinHintKey(u.username));
            } catch {
              // ignore
            }
            setShowSobirinHint(true);
          }
          if (!hasSavedFarm) {
            // Immediately save newly created / upgraded guest farm to the logged-in account!
            window.setTimeout(() => {
              const snap = useGameStore.getState().exportSnapshot();
              void apiSaveGame(snap).then((res) => {
                if (res.ok) {
                  useGameStore.getState().markClean();
                  setLastSavedAt(Date.now());
                }
              });
            }, 150);
          } else {
            setLastSavedAt(Date.now());
          }
        }}
        onLogoutSuccess={() => {
          setUser(null);
          setGuestMode(false);
          setLastSavedAt(null);
          try {
            localStorage.removeItem(GUEST_MODE_KEY);
          } catch {
            // ignore
          }
          const store = useGameStore.getState();
          store.setActivePanel(null);
          store.setSelected(null);
          store.setLayoutEditMode(false);
          store.resetFarm();
        }}
        onManualSave={() => void performSave(false)}
        onOpenSuperadmin={user?.isSuperadmin ? openSuperadminPage : undefined}
      />

      {/* Ultra-slim single-line top toast pill (never blocks mobile bottom controls or farm center) */}
      {toasts.length > 0 && (
        <div className="pointer-events-none fixed top-[62px] [@media(max-height:520px)]:top-[44px] left-1/2 -translate-x-1/2 z-[45] max-w-[78vw] sm:max-w-md flex justify-center">
          {toasts.slice(-1).map((t) => (
            <div
              key={t.id}
              className={`px-3 py-1 [@media(max-height:520px)]:px-2.5 [@media(max-height:520px)]:py-0.5 rounded-full text-[11px] [@media(max-height:520px)]:text-[10px] font-bold shadow-lg border backdrop-blur-md truncate max-w-full ${
                t.tone === 'success'
                  ? 'bg-emerald-950/90 border-emerald-400/45 text-emerald-100'
                  : t.tone === 'warn'
                    ? 'bg-amber-950/90 border-amber-400/45 text-amber-100'
                    : 'bg-stone-950/90 border-white/15 text-stone-100'
              }`}
            >
              {t.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default App;
