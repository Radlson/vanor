import { registerSW } from 'virtual:pwa-register';

const UPDATE_INTERVAL_MS = 60 * 60 * 1000;

export function registerAppUpdates(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

  registerSW({
    immediate: true,
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      const update = () => {
        void registration.update().catch(() => undefined);
      };
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') update();
      });
      window.setInterval(update, UPDATE_INTERVAL_MS);
    },
  });
}
