// Data hooks: fetch with loading/error/refresh state, debounced realtime refetches.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, realtime } from './client';
import type { CardInnings, MatchCard, Snapshot, Ticker } from './types';

type Params = Record<string, string | number | boolean | null | undefined>;

export type ApiState<T> = {
  data: T | undefined;
  error: string | null;
  loading: boolean;
  refreshing: boolean;
  reload: () => Promise<void>;
  refresh: () => Promise<void>;
  /** Refetch without spinners; keeps old data on failure. */
  refetch: () => Promise<void>;
  setData: React.Dispatch<React.SetStateAction<T | undefined>>;
};

/**
 * GET `path` (null = skip). `refetchOn` lists data:changed entities that should trigger a
 * refetch ('*' = any); bursts of events are collapsed into one request.
 */
export function useApi<T = any>(path: string | null, params?: Params, refetchOn?: string[] | '*'): ApiState<T> {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!!path);
  const [refreshing, setRefreshing] = useState(false);
  const key = path ? `${path}?${JSON.stringify(params || {})}` : null;
  const reqId = useRef(0);
  const paramsRef = useRef(params);
  paramsRef.current = params;

  const run = useCallback(async (mode: 'load' | 'refresh' | 'silent') => {
    if (!path) return;
    const id = ++reqId.current;
    if (mode === 'load') setLoading(true);
    if (mode === 'refresh') setRefreshing(true);
    try {
      const res = await api.get<T>(path, paramsRef.current);
      if (id !== reqId.current) return;
      setData(res);
      setError(null);
    } catch (e: any) {
      if (id !== reqId.current) return;
      // Keep showing old data on a failed background refetch.
      if (mode !== 'silent') setError(e?.message || 'Something went wrong');
    } finally {
      if (id === reqId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (!key) {
      setLoading(false);
      return;
    }
    run('load');
  }, [key, run]);

  const entities = Array.isArray(refetchOn) ? refetchOn.join(',') : refetchOn;
  useDataChanged(
    useCallback((e: { entity: string; matchId?: number; event?: string }) => {
      if (!entities || isBallEvent(e)) return false;
      return entities === '*' || entities.split(',').includes(e.entity);
    }, [entities]),
    useCallback(() => run('silent'), [run]),
    !!key && !!entities,
  );

  const actions = useMemo(() => ({
    reload: () => run('load'),
    refresh: () => run('refresh'),
    refetch: () => run('silent'),
  }), [run]);

  return { data, error, loading, refreshing, ...actions, setData };
}

/**
 * Every delivery also emits data:changed { entity: matches, matchId }. Lists get those through
 * match:ticker instead, so they are ignored here to avoid a refetch per ball.
 */
export const isBallEvent = (e: any) => e?.entity === 'matches' && !!e.matchId && !e.event;

/** Call `fn` (debounced) when a matching data:changed event arrives. */
export function useDataChanged(match: (e: any) => boolean, fn: () => void, enabled = true, delay = 900) {
  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const off = realtime().on('data:changed', (e) => {
      if (!match(e)) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(fn, delay);
    });
    return () => {
      off();
      if (timer) clearTimeout(timer);
    };
  }, [match, fn, enabled, delay]);
}

/** Apply match:ticker updates to a list of match cards. */
export function applyTicker<T extends MatchCard>(list: T[] | undefined, t: Ticker): T[] | undefined {
  if (!list || !list.some((m) => m.id === t.matchId)) return list;
  return list.map((m) =>
    m.id === t.matchId
      ? { ...m, status: t.status, result_text: t.result_text, innings: t.innings as CardInnings[] }
      : m);
}

/** Subscribe to match:ticker for the lifetime of the component. */
export function useTicker(onTick: (t: Ticker) => void) {
  const ref = useRef(onTick);
  ref.current = onTick;
  useEffect(() => realtime().on('match:ticker', (t: Ticker) => ref.current(t)), []);
}

/**
 * Keep match cards inside `state.data` live: patch scores from match:ticker, and refetch
 * (once) when a match changes status, since it may then move between lists.
 */
export function useCardTicker<T>(
  state: ApiState<T>,
  cards: (d: T) => MatchCard[],
  patch: (d: T, t: Ticker) => T,
) {
  const dataRef = useRef(state.data);
  dataRef.current = state.data;
  const { setData, refetch } = state;
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (pending.current) clearTimeout(pending.current);
  }, []);
  useTicker((t) => {
    const d = dataRef.current;
    if (!d) return;
    const known = cards(d).find((m) => m.id === t.matchId);
    if (known && known.status !== t.status) {
      if (pending.current) clearTimeout(pending.current);
      pending.current = setTimeout(() => refetch(), 600);
    }
    if (known) setData((cur) => (cur ? patch(cur, t) : cur));
  });
}

/** Full match snapshot, kept live through match:join / match:update. */
export function useLiveMatch(id: number) {
  const state = useApi<Snapshot>(Number.isFinite(id) ? `/matches/${id}` : null);
  const { setData, refetch } = state;
  useEffect(() => {
    if (!Number.isFinite(id)) return;
    const rt = realtime();
    const leave = rt.joinMatch(id);
    const offUpdate = rt.on('match:update', (snap: Snapshot) => {
      if (snap?.match?.id === id) setData(snap);
    });
    // Reconnects can miss updates: refetch when the socket comes back.
    const onConnect = () => refetch();
    rt.socket.on('connect', onConnect);
    return () => {
      leave();
      offUpdate();
      rt.socket.off('connect', onConnect);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  return state;
}
