import type { JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';

const ARM_MS = 3000;

export function ArmButton(props: { label: string; armedLabel: string; onConfirm: () => void; class?: string }): JSX.Element {
  const [armed, setArmed] = useState<boolean>(false);

  useEffect(() => {
    if (!armed) return undefined;
    const timer: number = window.setTimeout(() => setArmed(false), ARM_MS);
    return () => window.clearTimeout(timer);
  }, [armed]);

  const press = (): void => {
    if (armed) {
      setArmed(false);
      props.onConfirm();
    } else {
      setArmed(true);
    }
  };

  return (
    <button type="button" class={`${props.class ?? ''}${armed ? ' armed' : ''}`} onClick={press}>
      {armed ? props.armedLabel : props.label}
    </button>
  );
}
