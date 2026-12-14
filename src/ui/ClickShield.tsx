import type { JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { TAP_GUARD_MS } from '../engine/block';

export function ClickShield(props: { ms?: number }): JSX.Element | null {
  const [up, setUp] = useState<boolean>(true);
  const ms: number = props.ms ?? TAP_GUARD_MS;

  useEffect(() => {
    const timer: number = window.setTimeout(() => setUp(false), ms);
    return () => window.clearTimeout(timer);
  }, []);

  return up ? <div class="click-shield" /> : null;
}
