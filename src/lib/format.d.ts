// Types for the copied shared/format.js.
export function formatDate(v?: string | Date | null, opts?: Intl.DateTimeFormatOptions): string;
export function formatTime(v?: string | Date | null): string;
export function formatDateTime(v?: string | Date | null): string;
export function formatDayHeading(v?: string | Date | null): string;
export function toLocalInput(v?: string | null): string;
export function fromLocalInput(s?: string | null): string | null;
export const MATCH_STATUS: Record<string, string>;
export function isLive(status?: string | null): boolean;
export const STAGE: Record<string, string>;
export const FORMAT: Record<string, string>;
export const SPONSOR_CATEGORY: Record<string, string>;
export const SPONSOR_ORDER: string[];
export const PLAYER_ROLE: Record<string, string>;
export const DISMISSAL: Record<string, string>;
export const TEAM_STATUS: Record<string, string>;
export const USER_ROLE: Record<string, string>;
export function initials(name?: string | null): string;
export function score(inn?: { runs: number; wickets: number } | null): string;
export function nrr(v: number): string;
export function inningsFor<T extends { batting_team_id: number }>(match: { innings?: T[] }, teamId?: number | null): T | null;
export function shareText(match: any): string;
export function colorFor(text?: string | null): string;

export const TSHIRT_SIZES: string[];
