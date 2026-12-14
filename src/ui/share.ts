import { buildExport } from '../store/transfer';
import type { SessionLog, Settings } from '../store/types';
import { exportFileName } from './display';

export async function exportLog(logs: SessionLog[], settings: Settings, now: number): Promise<'done' | 'cancelled'> {
  const body: string = JSON.stringify(buildExport(logs, settings, now), null, 2);
  const file: File = new File([body], exportFileName(now), { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'done';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
      throw e;
    }
  }
  const url: string = URL.createObjectURL(file);
  const link: HTMLAnchorElement = document.createElement('a');
  link.href = url;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'done';
}
