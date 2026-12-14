let sentinel: WakeLockSentinel | null = null;
let wanted = false;

export function wakeHeld(): boolean {
  return sentinel !== null && !sentinel.released;
}

export async function requestWake(): Promise<boolean> {
  wanted = true;
  if (wakeHeld()) return true;
  if (!('wakeLock' in navigator)) return false;
  try {
    const lock: WakeLockSentinel = await navigator.wakeLock.request('screen');
    if (!wanted) {
      await lock.release();
      return false;
    }
    sentinel = lock;
    return true;
  } catch {
    return false;
  }
}

export function releaseWake(): void {
  wanted = false;
  const lock: WakeLockSentinel | null = sentinel;
  sentinel = null;
  if (lock !== null && !lock.released) {
    lock.release().catch(() => undefined);
  }
}

document.addEventListener('visibilitychange', () => {
  if (wanted && document.visibilityState === 'visible') void requestWake();
});
