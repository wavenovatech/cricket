// Matches the signed-in user may score (scorer: assigned matches; admins: their tournaments).
import { useMemo } from 'react';
import { useAuth } from '@/lib/auth';
import { applyTicker, useApi, useCardTicker } from '@/lib/hooks';
import type { MatchCard as Match } from '@/lib/types';

export function useScorable() {
  const { isStaff, user } = useAuth();
  const list = useApi<Match[]>(isStaff ? '/scoring/matches' : null, user ? { u: user.id } : undefined, ['matches']);
  useCardTicker(list, (d) => d, (d, t) => applyTicker(d, t) || d);
  const ids = useMemo(() => new Set((list.data || []).map((m) => m.id)), [list.data]);
  const live = (list.data || []).filter((m) => m.status === 'live' || m.status === 'innings_break').length;
  const toStart = (list.data || []).filter((m) => m.status === 'scheduled').length;
  return { list, ids, live, toStart, isStaff };
}
