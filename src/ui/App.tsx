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
  skipPointer,
  startBlocks,
  submitLog,
  type ActiveSession,
  type LogInput,
} from '../flow/session';
import { createIdbStore } from '../store/idb';
import type { ExportFile } from '../store/transfer';
import { DEFAULT_SETTINGS, type SessionLog, type Settings as SettingsData, type Store } from '../store/types';
import { sessionChanged } from './display';
import { History } from './History';
import { Home } from './Home';
import { LogEntry } from './LogEntry';
import { Prep } from './Prep';
import { Run } from './Run';
import { Settings } from './Settings';
import { exportLog } from './share';
import { Summary } from './Summary';
import { releaseWake, requestWake } from './wake';

type View = 'home' | 'history' | 'settings';

const store: Store = createIdbStore();

function freshSettings(): SettingsData {
  return { ...DEFAULT_SETTINGS, levels: {} };
}

export function App(): JSX.Element {
  const [loaded, setLoaded] = useState<boolean>(false);
  const [settings, setSettingsState] = useState<SettingsData>(freshSettings);
  const [logs, setLogs] = useState<SessionLog[]>([]);
  const [active, setActiveState] = useState<ActiveSession | null>(null);
  const [now, setNow] = useState<number>(Date.now);
  const [view, setView] = useState<View>('home');
  const [saveFailed, setSaveFailed] = useState<boolean>(false);
  const activeRef = useRef<ActiveSession | null>(null);

  const guard = (pending: Promise<void>): void => {
    pending.catch(() => setSaveFailed(true));
  };

  const updateActive = (next: ActiveSession | null): void => {
    activeRef.current = next;
    setActiveState(next);
    guard(store.setActive(next));
  };

  const saveSettings = (next: SettingsData): void => {
    setSettingsState(next);
    guard(store.setSettings(next));
  };

  useEffect(() => {
    Promise.all([store.getSettings(), store.getLogs(), store.getActive<ActiveSession>()])
      .then(([s, l, a]: [SettingsData, SessionLog[], ActiveSession | null]) => {
        setSettingsState(s);
        setLogs(l);
        activeRef.current = a;
        setActiveState(a);
      })
      .catch(() => setSaveFailed(true))
      .finally(() => setLoaded(true));
  }, []);

  const running: boolean = active?.stage === 'block';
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

  const wantWake: boolean = active !== null && (active.stage === 'block' || active.stage === 'log');
  useEffect(() => {
    if (wantWake) void requestWake();
    else releaseWake();
  }, [wantWake]);

  const withActive = (change: (a: ActiveSession, t: number) => ActiveSession): void => {
    const current: ActiveSession | null = activeRef.current;
    if (current === null) return;
    const t: number = Date.now();
    updateActive(change(current, t));
    setNow(t);
  };

  const start = (sessionId: string): void => {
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
    guard(
      store
        .putLog(log)
        .then(() => store.setSettings(nextSettings))
        .then(() => store.setActive(null)),
    );
  };

  const doExport = async (): Promise<string | null> => {
    const t: number = Date.now();
    try {
      const outcome: 'done' | 'cancelled' = await exportLog(logs, settings, t);
      if (outcome === 'cancelled') return null;
      saveSettings({ ...settings, lastExportAt: t });
      return 'Loggen är exporterad.';
    } catch {
      return 'Exporten misslyckades. Försök igen.';
    }
  };

  const replaceAll = (nextLogs: SessionLog[], nextSettings: SettingsData): void => {
    setLogs(nextLogs);
    setSettingsState(nextSettings);
    guard(store.replaceAll(nextLogs, nextSettings));
  };

  const banner: JSX.Element | null = saveFailed ? (
    <div class="banner">Kunde inte spara. Exportera loggen från Inställningar.</div>
  ) : null;

  if (!loaded) return <div class="screen">{banner}</div>;

  if (active !== null) {
    const session: Session | undefined = content.sessions.find((s: Session) => s.id === active.sessionId);
    if (session === undefined) {
      return (
        <div class="screen">
          {banner}
          <p>Passet {active.sessionId} finns inte längre i programmet.</p>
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
          />
        );
        break;
      case 'block':
        screen = (
          <Run
            content={content}
            session={session}
            active={active}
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
            onExport={doExport}
          />
        );
        break;
    }
    return (
      <>
        {banner}
        {screen}
      </>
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
          onExport={doExport}
          onImport={(file: ExportFile) => replaceAll(file.logs, file.settings)}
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
    <>
      {banner}
      {screen}
    </>
  );
}
