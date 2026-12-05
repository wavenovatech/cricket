// Types for the copied shared/realtime.js.
export interface Realtime {
  socket: any;
  on(event: string, handler: (payload: any) => void): () => void;
  joinMatch(id: number): () => void;
  refreshAuth(): void;
}
export function createRealtime(io: any, baseUrl: string, getToken?: () => string | null): Realtime;
