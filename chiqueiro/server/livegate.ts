// LiveGate: o jogo só progride quando o servidor CONFIRMA que o Poyarex está ao vivo em alguma plataforma.
// Cada fonte responde online/offline ou lança erro. Erro → "unknown"; após o período de tolerância
// sem confirmação, a plataforma deixa de contar como online. Na dúvida, o jogo pausa.
import type { GateView, PlatformStatus } from '../shared/protocol.ts';

export interface LiveSource {
  platform: PlatformStatus['platform'];
  check(): Promise<boolean>;
}

export const GRACE_MS = 90_000;

interface Entry { source: LiveSource; status: PlatformStatus['status']; lastOnlineAt: number | null; checkedAt: number | null; error?: string }

export class LiveGate {
  private entries: Entry[];
  private timer: NodeJS.Timeout | null = null;
  private listeners = new Set<(v: GateView) => void>();
  private lastActive = false;
  private onLog: (platform: string, status: string, error: string | null) => void;
  private now: () => number;

  constructor(sources: LiveSource[], onLog: LiveGate['onLog'] = () => {}, now = () => Date.now()) {
    this.entries = sources.map((source) => ({ source, status: 'unknown', lastOnlineAt: null, checkedAt: null }));
    this.onLog = onLog;
    this.now = now;
  }

  /** Online confirmado OU última confirmação dentro da tolerância (falha passageira da API). */
  isActive(): boolean {
    const t = this.now();
    return this.entries.some((e) => e.status === 'online' || (e.status === 'unknown' && e.lastOnlineAt !== null && t - e.lastOnlineAt < GRACE_MS));
  }

  view(): GateView {
    return {
      active: this.isActive(),
      platforms: this.entries.map((e) => ({ platform: e.source.platform, status: e.status, checkedAt: e.checkedAt, error: e.error })),
    };
  }

  onChange(fn: (v: GateView) => void) { this.listeners.add(fn); return () => this.listeners.delete(fn); }

  async poll() {
    await Promise.all(this.entries.map(async (e) => {
      const prev = e.status;
      try {
        const online = await e.source.check();
        e.status = online ? 'online' : 'offline';
        e.error = undefined;
        if (online) e.lastOnlineAt = this.now();
      } catch (err) {
        e.status = 'unknown';
        e.error = err instanceof Error ? err.message : String(err);
      }
      e.checkedAt = this.now();
      if (prev !== e.status) this.onLog(e.source.platform, e.status, e.error ?? null);
    }));
    const active = this.isActive();
    const changed = active !== this.lastActive;
    this.lastActive = active;
    if (changed) for (const fn of this.listeners) fn(this.view());
    return this.view();
  }

  start(intervalMs: number) {
    void this.poll();
    this.timer = setInterval(() => void this.poll(), intervalMs);
  }

  stop() { if (this.timer) clearInterval(this.timer); }
}

/**
 * Fonte de DESENVOLVIMENTO controlada pelo servidor (variável LIVEGATE_DEV=online|offline ou arquivo).
 * Nunca é controlada pelo navegador. Deve ser desligada em produção (sem LIVEGATE_DEV).
 */
export function devSource(read: () => string | undefined): LiveSource {
  return { platform: 'dev', check: async () => read() === 'online' };
}
