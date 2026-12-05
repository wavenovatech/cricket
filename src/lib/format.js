// copied from shared/format.js, keep in sync
// Display helpers shared by every client. Times are shown in India Standard Time.
const TZ = 'Asia/Kolkata';

export const formatDate = (v, opts = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  v ? new Date(v).toLocaleDateString('en-IN', { timeZone: TZ, ...opts }) : 'TBA';
export const formatTime = (v) =>
  v ? new Date(v).toLocaleTimeString('en-IN', { timeZone: TZ, hour: 'numeric', minute: '2-digit' }) : '';
export const formatDateTime = (v) => (v ? `${formatDate(v, { weekday: 'short', day: 'numeric', month: 'short' })}, ${formatTime(v)}` : 'Date to be announced');
export const formatDayHeading = (v) => (v ? formatDate(v, { weekday: 'long', day: 'numeric', month: 'long' }) : 'Date to be announced');

/** 'YYYY-MM-DDTHH:mm' in IST for <input type="datetime-local">, and back to ISO. */
export function toLocalInput(v) {
  if (!v) return '';
  const d = new Date(new Date(v).getTime() + 330 * 60_000);
  return d.toISOString().slice(0, 16);
}
export const fromLocalInput = (s) => (s ? new Date(`${s}:00+05:30`).toISOString() : null);

export const MATCH_STATUS = {
  scheduled: 'Upcoming',
  live: 'Live',
  innings_break: 'Innings break',
  completed: 'Completed',
  abandoned: 'No result',
  cancelled: 'Cancelled',
};
export const isLive = (status) => status === 'live' || status === 'innings_break';

export const STAGE = {
  group: 'Group stage',
  league: 'League',
  quarter_final: 'Quarter-final',
  semi_final: 'Semi-final',
  final: 'Final',
  knockout: 'Knockout',
};

export const FORMAT = {
  league: 'League',
  group: 'Group stage + final',
  knockout: 'Knockout',
  group_knockout: 'Groups + semi-finals + final',
};

export const SPONSOR_CATEGORY = {
  title: 'Title Sponsor',
  powered_by: 'Powered By',
  gold: 'Gold Sponsor',
  silver: 'Silver Sponsor',
  associate: 'Associate Sponsor',
  supporting: 'Supporting Sponsor',
};
export const SPONSOR_ORDER = ['title', 'powered_by', 'gold', 'silver', 'associate', 'supporting'];

export const PLAYER_ROLE = {
  batter: 'Batter',
  bowler: 'Bowler',
  all_rounder: 'All-rounder',
  wicket_keeper: 'Wicket-keeper',
};

export const DISMISSAL = {
  bowled: 'Bowled',
  caught: 'Caught',
  lbw: 'LBW',
  run_out: 'Run out',
  stumped: 'Stumped',
  hit_wicket: 'Hit wicket',
  retired_out: 'Retired out',
  obstructing: 'Obstructing the field',
};

export const TEAM_STATUS = { pending: 'Pending approval', approved: 'Approved', rejected: 'Rejected', suspended: 'Suspended' };
export const USER_ROLE = { super_admin: 'Super Admin', tournament_admin: 'Tournament Admin', team_owner: 'Team Owner', scorer: 'Scorer', user: 'User' };

export const initials = (name = '') =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';

export const score = (inn) => (inn ? `${inn.runs}/${inn.wickets}` : '');
export const nrr = (v) => (v > 0 ? `+${v.toFixed(3)}` : v.toFixed(3));

/** Team's innings in a match card, if any. */
export const inningsFor = (match, teamId) => match.innings?.find((i) => i.batting_team_id === teamId) || null;

/** Text for sharing a match. */
export function shareText(match) {
  const a = match.team_a?.name;
  const b = match.team_b?.name;
  const ia = inningsFor(match, match.team_a?.id);
  const ib = inningsFor(match, match.team_b?.id);
  const line = (n, i) => `${n}${i ? ` ${score(i)} (${i.overs})` : ''}`;
  return `${line(a, ia)} vs ${line(b, ib)}${match.result_text ? ` - ${match.result_text}` : ` - ${MATCH_STATUS[match.status]}`}`;
}

/** Stable colour for a team/player without a logo. */
export function colorFor(text = '') {
  const palette = ['#0E7C3A', '#1D4ED8', '#B45309', '#7C3AED', '#BE123C', '#0F766E', '#4338CA', '#A16207'];
  let h = 0;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return palette[h % palette.length];
}

/** T-shirt sizes accepted by the API (kit orders). The number printed is the jersey number. */
export const TSHIRT_SIZES = ['Kids S', 'Kids M', 'Kids L', 'XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'];
