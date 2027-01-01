import { create } from 'zustand';
import type { PlayerProfile } from '../content/schema';
import type { Roster } from '../net/client';

export type Screen = 'loading' | 'lobby' | 'connecting' | 'playing' | 'ended';

export interface GameState {
  screen: Screen;
  profile: PlayerProfile | null;
  /** Shown in the lobby, for example why joining failed. */
  notice: string | null;
  endMessage: string;
  isHost: boolean;
  roomCode: string;
  roster: Roster;
  myEntityId: number;
  reconnecting: boolean;
  pingMs: number | null;
  hp: number;
  maxHp: number;
  zoneName: string;
}

/** The one bridge between the running game and the React interface. */
export const useGame = create<GameState>()(() => ({
  screen: 'loading',
  profile: null,
  notice: null,
  endMessage: '',
  isHost: false,
  roomCode: '',
  roster: [],
  myEntityId: -1,
  reconnecting: false,
  pingMs: null,
  hp: 0,
  maxHp: 0,
  zoneName: '',
}));
