import { Button } from '@/components/ui/button';
import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

const UPDATE_CHECK_MS = 60 * 60 * 1000;

type CacheState = 'saving' | 'ready' | 'failed' | 'unsupported';

const cacheMessages: Record<CacheState, string> = {
  saving: 'Saving app for offline use…',
  ready: 'Ready to use offline',
  failed: 'Not saved for offline use. Reload with a connection to retry.',
  unsupported: 'Offline use is not available in this browser',
};

function useOnline() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return online;
}

/**
 * Registers the service worker, tells the scout whether this device can be
 * taken offline, and offers updates without ever reloading on its own.
 */
export function PwaStatus() {
  const online = useOnline();
  const [cacheState, setCacheState] = useState<CacheState>(
    'serviceWorker' in navigator ? 'saving' : 'unsupported',
  );
  const [registration, setRegistration] = useState<ServiceWorkerRegistration>();

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      if (!reg) return;
      setRegistration(reg);
      // A first install that loses the connection ends up "redundant".
      const watch = (worker: ServiceWorker | null) =>
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'redundant' && !reg.active) {
            setCacheState('failed');
          }
        });
      watch(reg.installing);
      reg.addEventListener('updatefound', () => watch(reg.installing));
    },
    onRegisterError(error) {
      console.error('Service worker registration failed', error);
      setCacheState('failed');
    },
  });

  // An active worker means every file of the app has been cached.
  useEffect(() => {
    navigator.serviceWorker?.ready.then(() => {
      setCacheState('ready');
      // Ask the browser not to evict the app and saved data when space is low.
      navigator.storage?.persist?.().catch(() => {});
    });
  }, []);

  // An installed app can stay open for days, so look for updates ourselves.
  useEffect(() => {
    if (!registration) return;
    const check = () => {
      if (navigator.onLine && document.visibilityState === 'visible') {
        registration.update().catch(() => {});
      }
    };
    const timer = window.setInterval(check, UPDATE_CHECK_MS);
    window.addEventListener('online', check);
    document.addEventListener('visibilitychange', check);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('online', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, [registration]);

  const applyUpdate = () => {
    // Another tab may have already switched to the new version.
    if (!registration?.waiting) {
      window.location.reload();
      return;
    }
    // The plugin only reloads pages that had a service worker when they opened,
    // which excludes the first visit, so reload here as well.
    navigator.serviceWorker.addEventListener(
      'controllerchange',
      () => window.location.reload(),
      { once: true },
    );
    updateServiceWorker(true);
  };

  // The dev server does not run a service worker.
  if (import.meta.env.DEV) return null;

  return (
    <>
      <p role="status" className="text-center text-xs text-muted-foreground">
        {!online && 'Offline · '}
        {cacheMessages[cacheState]}
      </p>
      {needRefresh && (
        <div
          role="alert"
          className="fixed inset-x-2 bottom-2 z-40 mx-auto flex max-w-md flex-col gap-2 rounded-lg border bg-card p-4 text-sm text-card-foreground shadow-lg"
        >
          <p>
            <strong>A new version is ready.</strong> Updating reloads the page
            and clears the match you are entering.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setNeedRefresh(false)}>
              Later
            </Button>
            <Button onClick={applyUpdate}>Update</Button>
          </div>
        </div>
      )}
    </>
  );
}
