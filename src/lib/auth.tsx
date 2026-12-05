// Auth state: token in SecureStore, current user, owned teams, unread notification count.
import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { api, realtime, setToken, setUnauthorizedHandler } from './client';
import { clearPushToken, getPushToken, registerForPush } from './push';
import type { User } from './types';

const KEY = 'cjs_token';

const store = {
  async get() {
    try {
      if (Platform.OS === 'web') return globalThis.localStorage?.getItem(KEY) ?? null;
      return await SecureStore.getItemAsync(KEY);
    } catch {
      return null;
    }
  },
  async set(v: string | null) {
    try {
      if (Platform.OS === 'web') {
        if (v) globalThis.localStorage?.setItem(KEY, v);
        else globalThis.localStorage?.removeItem(KEY);
        return;
      }
      if (v) await SecureStore.setItemAsync(KEY, v);
      else await SecureStore.deleteItemAsync(KEY);
    } catch {
      // Storage unavailable: the session just won't survive a restart.
    }
  },
};

export type MyTeamRef = { id: number; name: string; logo_url: string | null; status: string; tournament_id: number };

type AuthCtx = {
  ready: boolean;
  user: User | null;
  teams: MyTeamRef[];
  unread: number;
  isStaff: boolean;
  signIn: (session: { token: string; user: User }) => Promise<void>;
  signOut: () => Promise<void>;
  refreshMe: () => Promise<void>;
  setUser: (u: User) => void;
  refreshUnread: () => Promise<void>;
  setUnread: React.Dispatch<React.SetStateAction<number>>;
};

const Ctx = createContext<AuthCtx | null>(null);

export const STAFF = ['scorer', 'tournament_admin', 'super_admin'];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUserState] = useState<User | null>(null);
  const [teams, setTeams] = useState<MyTeamRef[]>([]);
  const [unread, setUnread] = useState(0);
  const userRef = useRef<User | null>(null);
  userRef.current = user;

  const clear = useCallback(async () => {
    setToken(null);
    await store.set(null);
    setUserState(null);
    setTeams([]);
    setUnread(0);
    clearPushToken();
    realtime().refreshAuth();
  }, []);

  const refreshUnread = useCallback(async () => {
    if (!userRef.current) return;
    try {
      const r = await api.get<{ unread: number }>('/me/notifications');
      setUnread(r.unread);
    } catch {
      /* ignore */
    }
  }, []);

  const refreshMe = useCallback(async () => {
    const r = await api.get<{ user: User; teams: MyTeamRef[] }>('/auth/me');
    setUserState(r.user);
    setTeams(r.teams);
  }, []);

  // Restore the session on launch.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clear();
    });
    (async () => {
      const saved = await store.get();
      if (saved) {
        setToken(saved);
        try {
          const r = await api.get<{ user: User; teams: MyTeamRef[] }>('/auth/me');
          setUserState(r.user);
          setTeams(r.teams);
          realtime().refreshAuth();
          registerForPush();
        } catch (e: any) {
          // Offline: keep the token and try again later; 401 already cleared it.
          if (e?.status === 401) await clear();
        }
      }
      setReady(true);
      // Not signed in: still get match alerts (start, wickets, results) on this phone.
      if (!saved) registerForPush();
    })();
    return () => setUnauthorizedHandler(null);
  }, [clear]);

  useEffect(() => {
    if (user) refreshUnread();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const signIn = useCallback(async (session: { token: string; user: User }) => {
    setToken(session.token);
    await store.set(session.token);
    setUserState(session.user);
    realtime().refreshAuth();
    try {
      await refreshMe();
    } catch {
      /* the user object we have is enough */
    }
    registerForPush();
  }, [refreshMe]);

  const signOut = useCallback(async () => {
    try {
      await api.post('/auth/logout', getPushToken() ? { push_token: getPushToken() } : {});
    } catch {
      /* log out locally anyway */
    }
    await clear();
    // The phone keeps public match alerts after signing out.
    registerForPush();
  }, [clear]);

  const value = useMemo<AuthCtx>(() => ({
    ready,
    user,
    teams,
    unread,
    isStaff: !!user && STAFF.includes(user.role),
    signIn,
    signOut,
    refreshMe,
    setUser: setUserState,
    refreshUnread,
    setUnread,
  }), [ready, user, teams, unread, signIn, signOut, refreshMe, refreshUnread]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth outside AuthProvider');
  return ctx;
}
