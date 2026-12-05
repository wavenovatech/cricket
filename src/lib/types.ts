// Shapes returned by the API (see docs/API.md). Only the fields the app reads.
export type TeamRef = { id: number; name: string; short_name?: string | null; logo_url?: string | null; captain_id?: number | null; vice_captain_id?: number | null };

export type CardInnings = { number: number; batting_team_id: number; runs: number; wickets: number; overs: string; legal_balls?: number };

export type MatchCard = {
  id: number;
  match_no?: number | null;
  stage: string;
  round?: number | null;
  group_id?: number | null;
  group_name?: string | null;
  scheduled_at?: string | null;
  venue?: string | null;
  overs: number;
  status: string;
  team_a: TeamRef | null;
  team_b: TeamRef | null;
  toss_winner_id?: number | null;
  toss_decision?: string | null;
  result_text?: string | null;
  winner_id?: number | null;
  player_of_match?: { id: number; full_name: string } | null;
  player_of_match_auto?: boolean;
  innings: CardInnings[];
};

export type Ticker = { matchId: number; status: string; result_text: string | null; innings: CardInnings[] };

export type BatRow = { player_id: number; name: string; runs: number; balls: number; fours: number; sixes: number; strike_rate: number; is_out: boolean; dismissal: string };
export type BowlRow = { player_id: number; name: string; overs: string; maidens: number; runs: number; wickets: number; economy: number | null; wides: number; noballs: number; dots: number };

export type Innings = {
  number: number;
  batting_team_id: number;
  bowling_team_id: number;
  striker_id: number | null;
  non_striker_id: number | null;
  bowler_id: number | null;
  is_closed: boolean;
  runs: number;
  wickets: number;
  overs: string;
  legal_balls: number;
  run_rate: number;
  target: number | null;
  max_wickets: number;
  extras: { wd: number; nb: number; b: number; lb: number; total: number };
  batting: BatRow[];
  bowling: BowlRow[];
  fall_of_wickets: { wicket: number; runs: number; overs: string; player_id: number; name: string }[];
  overs_timeline: { over: number; bowler: string; runs: number; wickets: number; balls: string[] }[];
  last_six: string[];
  partnership: { runs: number; balls: number };
  ball_count: number;
};

export type SquadPlayer = { id: number; full_name: string; photo_url?: string | null; jersey_number?: number | null; role?: string | null };

export type MvpRow = { player_id: number; name: string; team_id: number | null; batting: number; bowling: number; fielding: number; points: number };

export type Snapshot = {
  mvp?: MvpRow[];
  match: MatchCard & { team_a_id: number; team_b_id: number; current_innings?: number | null; scorer?: { id: number; name: string } | null; started_at?: string | null };
  tournament: { id: number; name: string; overs_per_innings: number; players_per_team: number };
  squads: Record<string, SquadPlayer[]>;
  innings: Innings[];
  live: null | {
    innings_number: number;
    batting_team_id: number;
    bowling_team_id: number;
    striker: BatRow | null;
    non_striker: BatRow | null;
    bowler: BowlRow | null;
    this_over: string[];
    last_six: string[];
    crr: number;
    target: number | null;
    runs_needed: number | null;
    balls_left: number | null;
    rrr: number | null;
    partnership: { runs: number; balls: number };
    needs: { striker: boolean; non_striker: boolean; bowler: boolean };
  };
  commentary: { id?: number; innings: number; over: string; label: string; runs: number; is_wicket: boolean; is_boundary: boolean; text: string; note?: string | null; score: string }[];
};

export type User = { id: number; name: string; email: string | null; mobile: string | null; role: string; avatar_url: string | null; has_password: boolean };

export type Notification = { id: number; type: string; title: string; body: string; data: any; created_at: string; is_read: boolean };

export type Sponsor = { id: number; name: string; logo_url: string | null; website: string | null; category: string; display_order: number };

export type Player = {
  id: number;
  full_name: string;
  photo_url?: string | null;
  mobile?: string | null;
  jersey_number?: number | null;
  age?: number | null;
  role?: string | null;
  batting_style?: string | null;
  bowling_style?: string | null;
};
