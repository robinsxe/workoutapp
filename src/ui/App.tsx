import type { JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { content } from '../content/sessions';
import type { Session } from '../content/types';
import type { BlockEvent } from '../engine/block';
import {
  beginSession,
  dispatch,
  finish,
  nextPointer,
  setLevel,
  settingsForProgram,
  skipPointer,
  startBlocks,
  submitLog,
  type ActiveSession,
  type LogInput,
} from '../flow/session';
import { importedSettings, type ExportFile } from '../store/transfer';
import { DEFAULT_SETTINGS, type SessionLog, type Settings as SettingsData, type Store } from '../store/types';
import { ArmButton } from './ArmButton';
import { brokenActiveText, checkActive, finishedExport, sessionChanged, wantsWake, type ActiveCheck } from './display';
import { History } from './History';
import { Home } from './Home';
import { canWrite, type LoadState } from './load';
import { LogEntry } from './LogEntry';
import { Prep } from './Prep';
import { Run } from './Run';
import { Settings } from './Settings';
import { exportLog } from './share';
import { Summary } from './Summary';
import { updateStatus, type Updater } from './update';
import { releaseWake, requestWake } from './wake';

type View = 'home' | 'history' | 'settings';

function freshSettings(): SettingsData {
  return settingsForProgram(content.program, { ...DEFAULT_SETTINGS, levels: {} });
}

export function App(props: { store: Store; updater: Updater }): JSX.Element {
  const { store, updater } = props;
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [settings, setSettingsValue] = useState<SettingsData>(freshSettings);
  const [logs, setLogs] = useState<SessionLog[]>([]);
  const [active, setActiveState] = useState<ActiveSession | null>(null);
  const [now, setNow] = useState<number>(Date.now);
  const [view, setView] = useState<View>('home');
  const [saveFailed, setSaveFailed] = useState<boolean>(false);
  const [pendingWrites, setPendingWrites] = useState<number>(0);
  const activeRef = useRef<ActiveSession | null>(null);
  const loadRef = useRef<LoadState>('loading');
  const settingsRef = useRef<SettingsData>(settings);

  const setSettingsState = (next: SettingsData): void => {
    settingsRef.current = next;
    setSettingsValue(next);
  };

  const enterLoadState = (next: LoadState): void => {
    loadRef.current = next;
    setLoadState(next);
  };

  const persist = (write: () => Promise<void>): void => {
    if (!canWrite(loadRef.current)) return;
    setPendingWrites((n: number) => n + 1);
    write()
      .catch(() => setSaveFailed(true))
      .finally(() => setPendingWrites((n: number) => n - 1));
  };

  const updateActive = (next: ActiveSession | null): void => {
    activeRef.current = next;
    setActiveState(next);
    persist(() => store.setActive(next));
  };

  const saveSettings = (next: SettingsData): void => {
    setSettingsState(next);
    persist(() => store.setSettings(next));
  };

  const load = (): void => {
    enterLoadState('loading');
    Promise.all([store.getSettings(), store.getLogs(), store.getActive<ActiveSession>()])
      .then(([s, l, stored]: [SettingsData, SessionLog[], ActiveSession | null]) => {
        const dropped: boolean = stored !== null && checkActive(content, stored).state === 'drop';
        const a: ActiveSession | null = dropped ? null : stored;
        setSettingsState(settingsForProgram(content.program, s));
        setLogs(l);
        activeRef.current = a;
        setActiveState(a);
        enterLoadState('ready');
        if (dropped) persist(() => store.setActive(null));
      })
      .catch(() => enterLoadState('failed'));
  };

  useEffect(load, []);

  const running: boolean = active?.stage === 'block' && brokenActiveText(content, active) === null;
  useEffect(() => {
    if (!running) return undefined;
    let frame: number = 0;
    const loop = (): void => {
      const current: ActiveSession | null = activeRef.current;
      if (current !== null) {
        const t: number = Date.now();
        const next: ActiveSession = dispatch(content, current, { type: 'tick' }, t);
        if (sessionChanged(current, next)) updateActive(next);
        setNow(t);
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [running]);

  const wantWake: boolean = wantsWake(content, active);
  useEffect(() => {
    if (wantWake) void requestWake();
    else releaseWake();
  }, [wantWake]);

  useEffect(() => {
    updater.status(
      updateStatus({ ready: loadState === 'ready', sessionActive: active !== null, home: view === 'home', pendingWrites, saveFailed }),
    );
  }, [loadState, active === null, view, pendingWrites, saveFailed]);

  useEffect(() => () => updater.status({ canCheck: false, canApply: false }), []);

  const withActive = (change: (a: ActiveSession, t: number) => ActiveSession): void => {
    const current: ActiveSession | null = activeRef.current;
    if (current === null) return;
    const t: number = Date.now();
    updateActive(change(current, t));
    setNow(t);
  };

  const start = (sessionId: string): void => {
    updater.status({ canCheck: false, canApply: false });
    updateActive(beginSession(content, settings, sessionId, crypto.randomUUID(), Date.now()));
  };

  const endSession = (countsAsDone: boolean): void => {
    const current: ActiveSession | null = activeRef.current;
    if (current === null) return;
    const log: SessionLog = finish(current, countsAsDone, Date.now());
    const nextSettings: SettingsData = { ...settings, pointer: nextPointer(content.program, settings, log) };
    activeRef.current = null;
    setActiveState(null);
    setLogs([...logs, log]);
    setSettingsState(nextSettings);
    setView('home');
    persist(() => store.finishSession(log, nextSettings));
  };

  const discardActive = (): void => {
    updateActive(null);
    setView('home');
  };

  const doExport = async (exported: SessionLog[], exportedSettings: SettingsData): Promise<string | null> => {
    const t: number = Date.now();
    try {
      const outcome: 'done' | 'cancelled' = await exportLog(exported, exportedSettings, t);
      if (outcome === 'cancelled') return null;
      saveSettings({ ...settingsRef.current, lastExportAt: t });
      return 'Loggen är exporterad.';
    } catch {
      return 'Exporten misslyckades. Försök igen.';
    }
  };

  const replaceAll = (nextLogs: SessionLog[], nextSettings: SettingsData): void => {
    setLogs(nextLogs);
    setSettingsState(nextSettings);
    persist(() => store.replaceAll(nextLogs, nextSettings));
  };

  const banner: JSX.Element | null = saveFailed ? (
    <div class="banner">Kunde inte spara. Exportera loggen från Inställningar.</div>
  ) : null;

  if (loadState === 'loading') return <div class="app" />;

  if (loadState === 'failed') {
    return (
      <div class="app">
        <div class="screen">
          <h1>Kunde inte läsa sparad data.</h1>
          <button type="button" class="primary" onClick={load}>
            Försök igen
          </button>
        </div>
      </div>
    );
  }

  if (active !== null) {
    const session: Session | undefined = content.sessions.find((s: Session) => s.id === active.sessionId);
    const check: ActiveCheck = checkActive(content, active);
    if (session === undefined || check.state !== 'ok') {
      return (
        <div class="app">
          {banner}
          <div class="screen">
            <p>{check.state === 'broken' ? check.text : 'Passet har ändrats sedan det startades.'}</p>
            <div class="row">
              {check.state === 'broken' && check.canSave && (
                <button type="button" class="primary" onClick={() => endSession(active.stage === 'summary')}>
                  Spara det som loggats
                </button>
              )}
              <ArmButton label="Släng passet" armedLabel="Tryck igen för att slänga passet" onConfirm={discardActive} />
            </div>
          </div>
        </div>
      );
    }
    let screen: JSX.Element;
    switch (active.stage) {
      case 'prep':
        screen = (
          <Prep
            content={content}
            session={session}
            active={active}
            settings={settings}
            logs={logs}
            onLevel={(chainId: string, level: number) => withActive((a: ActiveSession) => setLevel(a, chainId, level))}
            onAccept={(chainId: string, level: number) => {
              saveSettings({ ...settings, levels: { ...settings.levels, [chainId]: level } });
              withActive((a: ActiveSession) => setLevel(a, chainId, level));
            }}
            onBegin={() => withActive((a: ActiveSession, t: number) => startBlocks(content, a, t))}
            onCancel={discardActive}
          />
        );
        break;
      case 'block':
        screen = (
          <Run
            content={content}
            session={session}
            active={active}
            logs={logs}
            now={now}
            onEvent={(event: BlockEvent) => withActive((a: ActiveSession, t: number) => dispatch(content, a, event, t))}
            onAbandon={endSession}
          />
        );
        break;
      case 'log':
        screen = (
          <LogEntry
            content={content}
            session={session}
            active={active}
            logs={logs}
            onSubmit={(input: LogInput) => withActive((a: ActiveSession, t: number) => submitLog(content, a, input, t))}
          />
        );
        break;
      case 'summary':
        screen = (
          <Summary
            content={content}
            session={session}
            active={active}
            settings={settings}
            onDone={() => endSession(true)}
            onExport={() => {
              const exported: { logs: SessionLog[]; settings: SettingsData } = finishedExport(content.program, logs, settingsRef.current, active, Date.now());
              return doExport(exported.logs, exported.settings);
            }}
          />
        );
        break;
    }
    return (
      <div class="app">
        {banner}
        {screen}
      </div>
    );
  }

  let screen: JSX.Element;
  switch (view) {
    case 'history':
      screen = <History content={content} logs={logs} onBack={() => setView('home')} />;
      break;
    case 'settings':
      screen = (
        <Settings
          content={content}
          settings={settings}
          onSaveSettings={saveSettings}
          onExport={() => doExport(logs, settingsRef.current)}
          onImport={(file: ExportFile) => replaceAll(file.logs, settingsForProgram(content.program, importedSettings(file)))}
          onReset={() => {
            replaceAll([], freshSettings());
            updateActive(null);
          }}
          onBack={() => setView('home')}
        />
      );
      break;
    case 'home':
      screen = (
        <Home
          content={content}
          settings={settings}
          onStart={start}
          onSkip={() => saveSettings({ ...settings, pointer: skipPointer(content.program, settings) })}
          onHistory={() => setView('history')}
          onSettings={() => setView('settings')}
        />
      );
      break;
  }
  return (
    <div class="app">
      {banner}
      {screen}
    </div>
  );
}
