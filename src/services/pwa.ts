// Reactive PWA Install Manager (Android Chrome native prompt + iOS Safari Add-to-Home-Screen guide)

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface PwaState {
  isInstalled: boolean;
  canPromptInstall: boolean;
  isIos: boolean;
}

type Listener = (state: PwaState) => void;

let deferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<Listener>();

function checkIsInstalled(): boolean {
  if (typeof window === 'undefined') return false;
  const standaloneMq =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: fullscreen)').matches;
  const iosStandalone = Boolean(
    (window.navigator as Navigator & { standalone?: boolean }).standalone
  );
  return Boolean(standaloneMq || iosStandalone);
}

function checkIsIos(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export function getPwaState(): PwaState {
  return {
    isInstalled: checkIsInstalled(),
    canPromptInstall: Boolean(deferredPrompt),
    isIos: checkIsIos(),
  };
}

function emit() {
  const s = getPwaState();
  listeners.forEach((fn) => fn(s));
}

export function subscribePwa(fn: Listener): () => void {
  listeners.add(fn);
  fn(getPwaState());
  return () => {
    listeners.delete(fn);
  };
}

export function initPwa(): void {
  if (typeof window === 'undefined') return;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    emit();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    emit();
  });

  // Register Service Worker on HTTPS or localhost
  if (
    'serviceWorker' in navigator &&
    (window.location.protocol === 'https:' ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1')
  ) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore registration errors in restricted sandboxes
      });
    });
  }
}

export async function triggerPwaInstall(): Promise<'accepted' | 'dismissed' | 'ios_guide' | 'manual_guide'> {
  if (deferredPrompt) {
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        deferredPrompt = null;
        emit();
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      return 'manual_guide';
    }
  }
  return checkIsIos() ? 'ios_guide' : 'manual_guide';
}
