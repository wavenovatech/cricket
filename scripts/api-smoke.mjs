// Smoke test: calls every API endpoint the mobile app uses and checks the fields the screens read.
// Usage: node scripts/api-smoke.mjs [http://localhost:4000]
// Creates a test user (+919999000222) and a pending test team; never touches scoring state.
import { io } from 'socket.io-client';

const BASE = (process.argv[2] || process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/$/, '');
const API = `${BASE}/api`;
let pass = 0;
let fail = 0;
const failures = [];

function check(name, cond, detail = '') {
  if (cond) pass++;
  else {
    fail++;
    failures.push(`${name}${detail ? ` -> ${detail}` : ''}`);
  }
}
const has = (obj, keys) => keys.filter((k) => !(obj && k in obj));

async function call(method, path, { body, token, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(`${API}${path}`, { method, headers, body: payload });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

function shape(name, obj, keys) {
  const missing = has(obj, keys);
  check(name, missing.length === 0, missing.length ? `missing ${missing.join(', ')}` : '');
}

async function main() {
  // --- Public reads --------------------------------------------------------
  const home = await call('GET', '/home');
  check('GET /home 200', home.status === 200, home.status);
  shape('/home keys', home.data, ['tournament', 'announcements', 'sponsors', 'live', 'upcoming', 'recent']);
  shape('/home tournament', home.data.tournament, ['id', 'name', 'short_name', 'edition', 'year', 'start_date', 'end_date', 'venue', 'summary', 'champion', 'registration_open', 'squad_limit']);
  shape('/home summary', home.data.tournament.summary, ['teams', 'matches', 'completed', 'live']);
  const anyCard = [...home.data.live, ...home.data.upcoming, ...home.data.recent][0];
  shape('match card', anyCard, ['id', 'match_no', 'stage', 'group_name', 'scheduled_at', 'venue', 'status', 'team_a', 'team_b', 'result_text', 'winner_id', 'innings']);
  shape('sponsor', home.data.sponsors[0], ['id', 'name', 'logo_url', 'website', 'category']);
  const tid = home.data.tournament.id;

  const cur = await call('GET', '/tournaments/current');
  shape('/tournaments/current', cur.data, ['id', 'format', 'overs_per_innings', 'players_per_team', 'squad_limit', 'qualifiers_per_group', 'points_win', 'points_tie', 'points_no_result', 'rules', 'description', 'summary']);

  const groups = await call('GET', `/tournaments/${tid}/groups`);
  check('groups array', Array.isArray(groups.data) && groups.data.length > 0);
  shape('group', groups.data[0], ['id', 'name', 'teams']);

  const pt = await call('GET', `/tournaments/${tid}/points-table`);
  shape('points-table', pt.data, ['qualifiers_per_group', 'tables']);
  shape('points row', pt.data.tables[0].rows[0], ['position', 'team_id', 'name', 'short_name', 'logo_url', 'played', 'won', 'lost', 'tied', 'no_result', 'points', 'nrr', 'form']);

  const stats = await call('GET', `/tournaments/${tid}/stats?limit=15`);
  shape('stats', stats.data, ['most_runs', 'most_wickets', 'highest_scores', 'best_bowling', 'most_sixes', 'most_fours', 'best_strike_rate', 'best_economy', 'player_of_match', 'qualification']);
  shape('stats most_runs row', stats.data.most_runs[0], ['id', 'full_name', 'photo_url', 'team_name', 'batting', 'bowling', 'matches']);
  shape('stats batting', stats.data.most_runs[0].batting, ['runs', 'highest', 'highest_not_out', 'strike_rate', 'fours', 'sixes', 'balls']);
  shape('stats highest_scores row', stats.data.highest_scores[0], ['id', 'full_name', 'team_name', 'runs', 'balls', 'fours', 'sixes', 'not_out']);
  shape('stats best_bowling row', stats.data.best_bowling[0], ['id', 'full_name', 'team_name', 'wickets', 'runs', 'overs']);
  shape('stats potm row', stats.data.player_of_match[0], ['id', 'full_name', 'team_name', 'awards']);

  const sponsors = await call('GET', '/sponsors');
  check('GET /sponsors', Array.isArray(sponsors.data) && sponsors.data.length > 0);

  const teams = await call('GET', '/teams');
  shape('team list item', teams.data[0], ['id', 'name', 'short_name', 'logo_url', 'group_name', 'captain', 'players', 'record']);
  const team = await call('GET', `/teams/${teams.data[0].id}`);
  shape('team detail', team.data, ['name', 'group_name', 'tournament_name', 'description', 'players', 'fixtures', 'record', 'captain_id', 'vice_captain_id', 'status']);
  shape('team player', team.data.players[0], ['id', 'full_name', 'photo_url', 'role', 'jersey_number', 'stats']);

  const playerId = stats.data.most_runs[0].id;
  const player = await call('GET', `/players/${playerId}`);
  shape('player profile', player.data, ['full_name', 'photo_url', 'role', 'batting_style', 'bowling_style', 'jersey_number', 'age', 'teams', 'player_of_match', 'stats']);
  shape('player overall', player.data.stats.overall, ['matches', 'batting', 'bowling']);
  check('player recent array', Array.isArray(player.data.stats.recent));

  for (const status of ['upcoming', 'live', 'completed']) {
    const r = await call('GET', `/matches?status=${status}`);
    check(`GET /matches?status=${status}`, r.status === 200 && Array.isArray(r.data), r.status);
  }
  const byGroup = await call('GET', `/matches?groupId=${groups.data[0].id}&status=completed`);
  check('matches by group', byGroup.status === 200 && byGroup.data.every((m) => m.group_id === groups.data[0].id));

  const completed = (await call('GET', '/matches?status=completed')).data;
  const snap = await call('GET', `/matches/${completed[0].id}`);
  shape('snapshot', snap.data, ['match', 'tournament', 'squads', 'innings', 'live', 'commentary']);
  shape('snapshot match', snap.data.match, ['id', 'status', 'team_a', 'team_b', 'toss_winner_id', 'toss_decision', 'result_text', 'player_of_match', 'scorer', 'overs', 'venue', 'scheduled_at']);
  shape('snapshot innings', snap.data.innings[0], ['number', 'batting_team_id', 'bowling_team_id', 'runs', 'wickets', 'overs', 'run_rate', 'extras', 'batting', 'bowling', 'fall_of_wickets', 'overs_timeline', 'ball_count', 'is_closed']);
  shape('snapshot batting row', snap.data.innings[0].batting[0], ['player_id', 'name', 'runs', 'balls', 'fours', 'sixes', 'strike_rate', 'is_out', 'dismissal']);
  shape('snapshot bowling row', snap.data.innings[0].bowling[0], ['player_id', 'name', 'overs', 'maidens', 'runs', 'wickets', 'economy']);
  shape('commentary item', snap.data.commentary[0], ['innings', 'over', 'label', 'is_wicket', 'is_boundary', 'text', 'score']);

  const live = (await call('GET', '/matches?status=live')).data;
  if (live.length) {
    const ls = await call('GET', `/matches/${live[0].id}`);
    shape('live block', ls.data.live, ['innings_number', 'batting_team_id', 'striker', 'non_striker', 'bowler', 'this_over', 'last_six', 'crr', 'target', 'runs_needed', 'balls_left', 'rrr', 'partnership', 'needs']);
  }

  const content = await call('GET', '/content');
  check('GET /content', content.status === 200 && typeof content.data === 'object');

  // --- Realtime ------------------------------------------------------------
  await new Promise((resolve) => {
    const socket = io(BASE, { transports: ['websocket'], auth: { token: null } });
    const t = setTimeout(() => {
      check('socket connects', false, 'timeout');
      socket.close();
      resolve();
    }, 5000);
    socket.on('connect', () => {
      check('socket connects', true);
      socket.emit('match:join', completed[0].id);
      clearTimeout(t);
      socket.close();
      resolve();
    });
  });

  // --- Mobile + password: register on first run, log in by mobile after that ----
  const mobile = '9999000222';
  const smokePass = 'Smoke@12345';
  await call('POST', '/auth/register', { body: { name: 'Smoke Tester', mobile, password: smokePass } });
  const session = await call('POST', '/auth/login', { body: { identifier: mobile, password: smokePass } });
  check('mobile + password login -> token', session.status === 200 && !!session.data.token, JSON.stringify(session.data));
  const token = session.data.token;
  shape('session user', session.data.user, ['id', 'name', 'email', 'mobile', 'role', 'avatar_url', 'has_password']);

  const me = await call('GET', '/auth/me', { token });
  shape('/auth/me', me.data, ['user', 'teams']);
  const patched = await call('PATCH', '/auth/me', { token, body: { name: 'Smoke Tester' } });
  check('PATCH /auth/me', patched.status === 200 && patched.data.user.name === 'Smoke Tester', patched.status);
  const push = await call('POST', '/auth/push-token', { token, body: { token: 'ExponentPushToken[smoke-test-token]' } });
  check('POST /auth/push-token', push.status === 200, push.status);

  // 1x1 PNG
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  const form = new FormData();
  form.append('file', new Blob([png], { type: 'image/png' }), 'logo.png');
  const up = await call('POST', '/uploads?folder=teams', { token, form });
  check('POST /uploads', up.status === 201 && /^https?:\/\//.test(up.data?.url || ''), JSON.stringify(up.data));
  const avForm = new FormData();
  avForm.append('file', new Blob([png], { type: 'image/png' }), 'me.png');
  const av = await call('POST', '/auth/me/avatar', { token, form: avForm });
  check('POST /auth/me/avatar', av.status === 200 && !!av.data?.user?.avatar_url, av.status);

  // --- Create a pending team with 2 players ---------------------------------
  const suffix = Date.now().toString().slice(-6);
  const created = await call('POST', '/me/teams', {
    token,
    body: {
      tournament_id: tid,
      name: `Smoke XI ${suffix}`,
      short_name: 'SMK',
      logo_url: up.data?.url,
      description: 'Created by the mobile smoke test',
      players: [
        { full_name: 'Smoke Player One', mobile: `+91999901${suffix.slice(-4)}`, jersey_number: 7, age: 25, batting_style: 'Right-hand bat', bowling_style: null, role: 'batter', photo_url: null },
        { full_name: 'Smoke Player Two', mobile: `+91999902${suffix.slice(-4)}`, jersey_number: 10, age: null, batting_style: 'Left-hand bat', bowling_style: 'Left-arm orthodox', role: 'all_rounder', photo_url: null },
      ],
      captain_index: 0,
      vice_captain_index: 1,
    },
  });
  check('POST /me/teams 201', created.status === 201, `${created.status} ${JSON.stringify(created.data)}`);
  check('team pending', created.data?.status === 'pending');
  check('captain/vc set', !!created.data?.captain_id && !!created.data?.vice_captain_id && created.data.captain_id !== created.data.vice_captain_id);
  const teamId = created.data?.id;

  const mine = await call('GET', '/me/teams', { token });
  shape('my team row', mine.data.find((t) => t.id === teamId), ['tournament_name', 'group_name', 'player_count', 'status', 'status_reason']);
  const detail = await call('GET', `/me/teams/${teamId}`, { token });
  shape('my team detail', detail.data, ['players', 'fixtures', 'record', 'squad_limit', 'registration_open', 'captain_id', 'vice_captain_id', 'status']);
  shape('my team player', detail.data.players[0], ['id', 'full_name', 'mobile', 'jersey_number', 'age', 'batting_style', 'bowling_style', 'role', 'photo_url']);

  const upd = await call('PATCH', `/me/teams/${teamId}`, { token, body: { description: 'Updated', captain_id: detail.data.vice_captain_id, vice_captain_id: detail.data.captain_id } });
  check('PATCH /me/teams/:id', upd.status === 200 && upd.data.description === 'Updated', `${upd.status} ${JSON.stringify(upd.data?.error || '')}`);
  const added = await call('POST', `/me/teams/${teamId}/players`, { token, body: { full_name: 'Smoke Player Three', role: 'bowler', mobile: null, photo_url: null, jersey_number: null, age: null, batting_style: null, bowling_style: 'Right-arm medium' } });
  check('POST /me/teams/:id/players', added.status === 201 && added.data.players.length === 3, `${added.status} ${JSON.stringify(added.data?.error || '')}`);
  const third = added.data.players.find((p) => p.full_name === 'Smoke Player Three');
  const pp = await call('PATCH', `/me/players/${third.id}`, { token, body: { jersey_number: 99, role: 'all_rounder' } });
  check('PATCH /me/players/:id', pp.status === 200 && pp.data.jersey_number === 99, `${pp.status} ${JSON.stringify(pp.data)}`);
  const del = await call('DELETE', `/me/teams/${teamId}/players/${third.id}`, { token });
  check('DELETE /me/teams/:id/players/:pid', del.status === 200 && del.data.players.length === 2, del.status);
  const pub = await call('GET', `/teams/${teamId}`);
  check('pending team hidden from public', pub.status === 404, pub.status);

  // --- Notifications -------------------------------------------------------
  const notes = await call('GET', '/me/notifications', { token });
  shape('/me/notifications', notes.data, ['items', 'unread']);
  if (notes.data.items[0]) shape('notification item', notes.data.items[0], ['id', 'type', 'title', 'body', 'data', 'created_at', 'is_read']);
  const read = await call('POST', '/me/notifications/read', { token, body: {} });
  check('mark all read', read.status === 200);
  const after = await call('GET', '/me/notifications', { token });
  check('unread is 0 after read', after.data.unread === 0, after.data.unread);

  // --- Password logins ---------------------------------------------------------
  const owner = await call('POST', '/auth/login', { body: { identifier: 'owner@chopanekda.org', password: 'Password@123' } });
  check('owner login', owner.status === 200, owner.status);
  const ownerTeams = await call('GET', '/me/teams', { token: owner.data.token });
  check('owner sees Mahavir Warriors + Gautam Gladiators',
    ownerTeams.data.some((t) => t.name === 'Mahavir Warriors') && ownerTeams.data.some((t) => t.name === 'Gautam Gladiators' && t.status === 'pending'));
  const fan = await call('POST', '/auth/login', { body: { identifier: 'fan@chopanekda.org', password: 'Password@123' } });
  check('fan login', fan.status === 200, fan.status);
  const fanScore = await call('GET', '/scoring/matches', { token: fan.data.token });
  check('fan cannot score (403)', fanScore.status === 403, fanScore.status);
  const otpGone = await call('POST', '/auth/otp/request', { body: { target: 'fan@chopanekda.org' } });
  check('OTP endpoints removed (404)', otpGone.status === 404, otpGone.status);

  // --- Scoring (read-only + validation probes, no state change) ------------------
  const scorer = await call('POST', '/auth/login', { body: { identifier: 'scorer@chopanekda.org', password: 'Password@123' } });
  check('scorer login', scorer.status === 200, scorer.status);
  const sList = await call('GET', '/scoring/matches', { token: scorer.data.token });
  check('scorer match list', sList.status === 200 && Array.isArray(sList.data) && sList.data.length > 0, sList.status);
  const upcoming = sList.data.find((m) => m.status === 'scheduled' && m.id !== 8);
  if (upcoming) {
    const ss = await call('GET', `/scoring/matches/${upcoming.id}`, { token: scorer.data.token });
    shape('scoring snapshot', ss.data, ['match', 'squads', 'innings', 'live']);
    const bad = await call('POST', `/scoring/matches/${upcoming.id}/start`, { token: scorer.data.token, body: { toss_winner_id: 999999, toss_decision: 'bat', striker_id: 1, non_striker_id: 2, bowler_id: 3 } });
    check('start validates toss winner (400)', bad.status === 400, `${bad.status} ${bad.data?.error}`);
    const ball = await call('POST', `/scoring/matches/${upcoming.id}/ball`, { token: scorer.data.token, body: { runs_bat: 1, extras_runs: 0, is_wicket: false, expected_seq: 0 } });
    check('ball refused before start (400)', ball.status === 400, `${ball.status} ${ball.data?.error}`);
    const after2 = await call('GET', `/matches/${upcoming.id}`);
    check('probe left match unchanged', after2.data.match.status === 'scheduled');
  }

  // --- Logout removes the push token --------------------------------------------
  const out = await call('POST', '/auth/logout', { token, body: { push_token: 'ExponentPushToken[smoke-test-token]' } });
  check('POST /auth/logout', out.status === 200, out.status);

  console.log(`\nAPI smoke test against ${BASE}: ${pass} passed, ${fail} failed`);
  if (failures.length) console.log(failures.map((f) => `  FAIL ${f}`).join('\n'));
  if (teamId) console.log(`Test team created: id ${teamId} (pending), owner ${mobile}`);
  process.exit(fail ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
