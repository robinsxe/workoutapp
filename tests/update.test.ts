import { describe, expect, test } from 'vitest';
import { createUpdater, updateStatus, type Updater } from '../src/ui/update';

interface Fake {
  updater: Updater;
  applied: number;
  reloads: number;
}

function fake(apply: () => Promise<void> = () => Promise.resolve()): Fake {
  const state: Fake = {
    applied: 0,
    reloads: 0,
    updater: createUpdater({
      apply: (): Promise<void> => {
        state.applied += 1;
        return apply();
      },
      reload: (): void => {
        state.reloads += 1;
      },
    }),
  };
  return state;
}

const idle = { canCheck: true, canApply: true };
const busy = { canCheck: false, canApply: false };

async function settle(): Promise<void> {
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
}

describe('updateStatus', () => {
  test('kollar bara utan pass och installerar bara på hemskärmen när allt är sparat', () => {
    expect(updateStatus({ ready: true, sessionActive: false, home: true, pendingWrites: 0, saveFailed: false })).toEqual(idle);
    expect(updateStatus({ ready: true, sessionActive: true, home: true, pendingWrites: 0, saveFailed: false })).toEqual(busy);
    expect(updateStatus({ ready: true, sessionActive: false, home: false, pendingWrites: 0, saveFailed: false })).toEqual({ canCheck: true, canApply: false });
    expect(updateStatus({ ready: true, sessionActive: false, home: true, pendingWrites: 1, saveFailed: false })).toEqual({ canCheck: true, canApply: false });
    expect(updateStatus({ ready: false, sessionActive: false, home: true, pendingWrites: 0, saveFailed: false })).toEqual(busy);
  });

  test('laddar aldrig om efter ett misslyckat sparande, så att osparad data kan exporteras', () => {
    expect(updateStatus({ ready: true, sessionActive: false, home: true, pendingWrites: 0, saveFailed: true })).toEqual({ canCheck: true, canApply: false });
  });
});

describe('createUpdater', () => {
  test('en ny version som hittas under ett pass väntar tills hemskärmen visas', () => {
    const f: Fake = fake();
    f.updater.status(busy);
    f.updater.needRefresh();
    expect(f.applied).toBe(0);
    f.updater.status({ canCheck: true, canApply: false });
    expect(f.applied).toBe(0);
    f.updater.status(idle);
    expect(f.applied).toBe(1);
  });

  test('en ny version som hittas på hemskärmen installeras direkt, en gång per version', () => {
    const f: Fake = fake();
    f.updater.status(idle);
    f.updater.needRefresh();
    f.updater.status(idle);
    expect(f.applied).toBe(1);
    f.updater.needRefresh();
    expect(f.applied).toBe(2);
  });

  test('utan ny version händer ingenting', () => {
    const f: Fake = fake();
    f.updater.status(idle);
    expect(f.applied).toBe(0);
    expect(f.reloads).toBe(0);
  });

  test('omladdningen skjuts upp om ett pass hann starta', () => {
    const f: Fake = fake();
    f.updater.status(idle);
    f.updater.needRefresh();
    f.updater.status(busy);
    f.updater.needReload();
    expect(f.reloads).toBe(0);
    f.updater.status(idle);
    expect(f.reloads).toBe(1);
    f.updater.status(idle);
    expect(f.reloads).toBe(1);
  });

  test('misslyckad installation försöks igen nästa gång hemskärmen visas', async () => {
    let fail: boolean = true;
    const f: Fake = fake(() => (fail ? Promise.reject(new Error('nej')) : Promise.resolve()));
    f.updater.needRefresh();
    f.updater.status(idle);
    await settle();
    expect(f.applied).toBe(1);
    fail = false;
    f.updater.status(busy);
    f.updater.status(idle);
    expect(f.applied).toBe(2);
  });

  test('i förgrunden letas ny version bara när inget pass pågår, och fel tystas', async () => {
    const f: Fake = fake();
    let checks: number = 0;
    f.updater.foreground();
    f.updater.registered({
      update: (): Promise<unknown> => {
        checks += 1;
        return Promise.reject(new TypeError('offline'));
      },
    });
    f.updater.status(busy);
    f.updater.foreground();
    expect(checks).toBe(0);
    f.updater.status({ canCheck: true, canApply: false });
    f.updater.foreground();
    expect(checks).toBe(1);
    await settle();
  });

  test('ett synkront fel från update tystas också', () => {
    const f: Fake = fake();
    f.updater.registered({
      update: (): Promise<unknown> => {
        throw new Error('trasig');
      },
    });
    f.updater.status(idle);
    expect(() => f.updater.foreground()).not.toThrow();
  });

  test('utan registrering görs ingen kontroll', () => {
    const f: Fake = fake();
    f.updater.registered(undefined);
    f.updater.status(idle);
    expect(() => f.updater.foreground()).not.toThrow();
  });
});
