import type { JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { TAP_GUARD_MS } from '../engine/block';

export function ClickShield(): JSX.Element | null {
  const [up, setUp] = useState<boolean>(true);

  useEffect(() => {
    const timer: number = window.setTimeout(() => setUp(false), TAP_GUARD_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return up ? <div class="click-shield" /> : null;
}
