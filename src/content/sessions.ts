import { chains, movements } from './movements';
import { weeks1to2 } from './program/weeks1-2';
import { weeks3to4 } from './program/weeks3-4';
import { weeks5to6 } from './program/weeks5-6';
import { weeks7to8 } from './program/weeks7-8';
import type { Content, Session } from './types';

const sessions: Session[] = [...weeks1to2, ...weeks3to4, ...weeks5to6, ...weeks7to8];

export const content: Content = {
  movements,
  chains,
  sessions,
  program: { id: 'nyborjare-8v', sessionIds: sessions.map((s: Session) => s.id) },
};
