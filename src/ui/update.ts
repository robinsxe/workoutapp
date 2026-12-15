export interface UpdateStatus {
  canCheck: boolean;
  canApply: boolean;
}

export interface Registration {
  update(): Promise<unknown>;
}

export interface Updater {
  needRefresh(): void;
  needReload(): void;
  registered(registration: Registration | undefined): void;
  status(next: UpdateStatus): void;
  foreground(): void;
}

export function updateStatus(app: {
  ready: boolean;
  sessionActive: boolean;
  home: boolean;
  pendingWrites: number;
  saveFailed: boolean;
}): UpdateStatus {
  const canCheck: boolean = app.ready && !app.sessionActive;
  return { canCheck, canApply: canCheck && app.home && app.pendingWrites === 0 && !app.saveFailed };
}

export function createUpdater(deps: { apply: () => Promise<void>; reload: () => void }): Updater {
  let waiting: boolean = false;
  let applying: boolean = false;
  let reloadDue: boolean = false;
  let current: UpdateStatus = { canCheck: false, canApply: false };
  let registration: Registration | undefined;

  const proceed = (): void => {
    if (!current.canApply) return;
    if (reloadDue) {
      reloadDue = false;
      deps.reload();
      return;
    }
    if (!waiting || applying) return;
    applying = true;
    deps.apply().catch((): void => {
      applying = false;
    });
  };

  return {
    needRefresh(): void {
      waiting = true;
      applying = false;
      proceed();
    },
    needReload(): void {
      reloadDue = true;
      proceed();
    },
    registered(next: Registration | undefined): void {
      registration = next;
    },
    status(next: UpdateStatus): void {
      current = next;
      proceed();
    },
    foreground(): void {
      const target: Registration | undefined = registration;
      if (!current.canCheck || target === undefined) return;
      try {
        target.update().catch((): void => undefined);
      } catch {
        return;
      }
    },
  };
}
