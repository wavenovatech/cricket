// copied from shared/realtime.js, keep in sync
// Socket.IO wrapper shared by the website and admin panel.
// Server events:
//   data:changed   { entity: 'matches'|'teams'|'standings'|'stats'|'sponsors'|'tournaments'|'groups'|'content'|'banners'|'announcements'|'players', ... }
//   match:ticker   { matchId, status, result_text, innings: [{ number, batting_team_id, runs, wickets, overs }] }
//   match:update   full match snapshot (same shape as GET /api/matches/:id), only after joinMatch(id)
//   notification   a notification row (personal ones need a token)
// `io` is passed in (import it from 'socket.io-client' in the app) so this file has no dependencies.

export function createRealtime(io, baseUrl, getToken) {
  const socket = io(baseUrl, {
    transports: ['websocket', 'polling'],
    auth: (cb) => cb({ token: getToken?.() || null }),
    reconnection: true,
  });
  const joined = new Set();
  socket.on('connect', () => joined.forEach((id) => socket.emit('match:join', id)));

  return {
    socket,
    on(event, handler) {
      socket.on(event, handler);
      return () => socket.off(event, handler);
    },
    joinMatch(id) {
      joined.add(id);
      socket.emit('match:join', id);
      return () => {
        joined.delete(id);
        socket.emit('match:leave', id);
      };
    },
    /** Reconnect so the server re-reads the token (after login/logout). */
    refreshAuth() {
      socket.disconnect().connect();
    },
  };
}
