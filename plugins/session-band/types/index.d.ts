export type Limit = { kind: string; percentUsed: number; resetsAt?: string }
export type Peer = { id: string; title: string; state: string }

declare module 'claude-code' {
  interface PluginState {
    'session-band': { limits: Limit[]; peers: Peer[]; now: number; problem: string | null }
  }
}
