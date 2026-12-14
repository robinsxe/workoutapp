import type { JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { armPress } from './display';

const ARM_MS = 3000;

export function ArmButton(props: { label: string; armedLabel: string; onConfirm: () => void; class?: string }): JSX.Element {
  const [armedAt, setArmedAt] = useState<number | null>(null);
  const armed: boolean = armedAt !== null;

  useEffect(() => {
    if (!armed) return undefined;
    const timer: number = window.setTimeout(() => setArmedAt(null), ARM_MS);
    return () => window.clearTimeout(timer);
  }, [armed]);

  const press = (): void => {
    const now: number = Date.now();
    switch (armPress(armedAt, now)) {
      case 'arm':
        setArmedAt(now);
        break;
      case 'confirm':
        setArmedAt(null);
        props.onConfirm();
        break;
      case 'ignore':
        break;
    }
  };

  return (
    <button type="button" class={`${props.class ?? ''}${armed ? ' armed' : ''}`} onClick={press}>
      {armed ? props.armedLabel : props.label}
    </button>
  );
}
