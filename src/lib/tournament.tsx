// Which tournament the app shows. Remembered on the device; defaults to the server's current one.
import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { api, realtime } from './client';

const KEY = 'cjs_tournament';

const store = {
  async get(): Promise<number | null> {
    try {
      const v = Platform.OS === 'web' ? globalThis.localStorage?.getItem(KEY) : await SecureStore.getItemAsync(KEY);
      return v ? Number(v) || null : null;
    } catch {
      return null;
    }
  },
  async set(id: number | null) {
    try {
      if (Platform.OS === 'web') {
        if (id) globalThis.localStorage?.setItem(KEY, String(id));
        else globalThis.localStorage?.removeItem(KEY);
        return;
      }
      if (id) await SecureStore.setItemAsync(KEY, String(id));
      else await SecureStore.deleteItemAsync(KEY);
    } catch {
      // Not remembered across restarts; fine.
    }
  },
};

export type TournamentRef = { id: number; name: string; short_name: string | null; edition: string | null; year: number | null; is_active: boolean };

type Ctx = {
  /** Resolved tournament id (null when there are no tournaments). */
  tid: number | null;
  /** True once tid is known, so screens can start loading. */
  resolved: boolean;
  tournaments: TournamentRef[];
  select: (id: number) => void;
};

const TournamentContext = createContext<Ctx>({ tid: null, resolved: false, tournaments: [], select: () => {} });

export function TournamentProvider({ children }: { children: React.ReactNode }) {
  const [tid, setTid] = useState<number | null>(null);
  const [resolved, setResolved] = useState(false);
  const [tournaments, setTournaments] = useState<TournamentRef[]>([]);
  const tidRef = useRef<number | null>(null);
  tidRef.current = tid;

  const resolve = useCallback(async () => {
    const [saved, list] = await Promise.all([
      store.get(),
      api.get<TournamentRef[]>('/tournaments').catch(() => null),
    ]);
    if (list) setTournaments(list);
    let id = saved && (!list || list.some((t) => t.id === saved)) ? saved : null;
    if (!id) {
      const current = await api.get<{ id: number } | null>('/tournaments/current').catch(() => null);
      id = current?.id ?? null;
    }
    setTid(id);
    setResolved(true);
  }, []);

  useEffect(() => {
    resolve();
  }, [resolve]);

  // New or deleted tournaments: refresh the list (and fall back if ours was deleted).
  useEffect(() => realtime().on('data:changed', (e: { entity?: string }) => {
    if (e?.entity !== 'tournaments') return;
    api.get<TournamentRef[]>('/tournaments').then((list) => {
      setTournaments(list);
      if (tidRef.current && !list.some((t) => t.id === tidRef.current)) {
        store.set(null);
        resolve();
      }
    }).catch(() => {});
  }), [resolve]);

  const select = useCallback((id: number) => {
    store.set(id);
    setTid(id);
  }, []);

  const value = useMemo(() => ({ tid, resolved, tournaments, select }), [tid, resolved, tournaments, select]);
  return <TournamentContext.Provider value={value}>{children}</TournamentContext.Provider>;
}

export const useTournament = () => useContext(TournamentContext);

/** Path for the selected tournament's details, or null until known. */
export function useTournamentPath(): string | null {
  const { tid, resolved } = useTournament();
  if (!resolved) return null;
  return tid ? `/tournaments/${tid}` : '/tournaments/current';
}
