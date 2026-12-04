// Conexão WebSocket com o servidor + estado compartilhado do cliente. O cliente nunca decide progresso.
import Phaser from 'phaser';
import type { HuntEvent } from '../../../shared/hunt.ts';
import type { CharacterView, ClientMsg, GateView, HuntView, PresenceView, RaidView, ServerMsg } from '../../../shared/protocol.ts';

const KEY = 'chiqueiro.identidade';

/** Código de recuperação = a identidade local. Permite levar o personagem para outro aparelho. */
export function identityToken() { return token(); }

export function useIdentity(code: string) {
  const t = code.trim();
  if (!/^[\w-]{16,128}$/.test(t)) return 'Código inválido.';
  try { localStorage.setItem(KEY, t); } catch { return 'Este navegador não permite salvar o código.'; }
  location.reload();
  return null;
}

function token() {
  try {
    let t = localStorage.getItem(KEY);
    if (!t) { t = crypto.randomUUID() + crypto.randomUUID(); localStorage.setItem(KEY, t); }
    return t;
  } catch {
    return crypto.randomUUID() + crypto.randomUUID(); // sem storage: identidade só desta aba
  }
}

class Net extends Phaser.Events.EventEmitter {
  character: CharacterView | null = null;
  gate: GateView = { active: false, platforms: [] };
  devGate = false;
  /** login "Conectar com a Twitch/Kick" ligado no servidor */
  login = { twitch: false, kick: false };
  channels: { twitch: string; kick: string } | null = null;
  /** conta da Twitch/Kick já conectada, esperando a criação do porquinho */
  account: { platform: string; user: string } | null = null;
  players: PresenceView[] = [];
  hunt: HuntView | null = null;
  /** Chefe da Live ativo (o último estado recebido) */
  raid: RaidView | null = null;
  /** Hora (do servidor) em que o personagem volta sozinho à caçada após um nocaute. */
  restUntil: number | null = null;
  /** Eventos de caçada ainda não animados: chegam antes da cena de caçada abrir (fade da vila). */
  backlog: HuntEvent[] = [];
  connected = false;
  welcomed = false;
  /** diferença relógio do servidor − relógio local */
  clockSkew = 0;
  private ws: WebSocket | null = null;
  private retry = 0;

  connect() {
    const url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
    const ws = new WebSocket(url);
    this.ws = ws;
    ws.onopen = () => { this.connected = true; this.retry = 0; this.send({ type: 'hello', token: token() }); this.emit('connection', true); };
    ws.onclose = () => {
      this.connected = false;
      this.emit('connection', false);
      setTimeout(() => this.connect(), Math.min(10_000, 500 * 2 ** this.retry++));
    };
    ws.onmessage = (e) => this.receive(JSON.parse(e.data) as ServerMsg);
  }

  send(msg: ClientMsg) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(msg));
  }

  serverNow() { return Date.now() + this.clockSkew; }

  private receive(m: ServerMsg) {
    switch (m.type) {
      case 'welcome':
        this.character = m.character; this.gate = m.gate; this.players = m.players; this.devGate = m.devGate; this.welcomed = true;
        this.login = m.login ?? this.login;
        this.channels = m.channels ?? this.channels;
        { // volta do login da Twitch/Kick: ?entrar=BILHETE (uso único) ou ?erro=mensagem
          const q = new URLSearchParams(location.search), t = q.get('entrar'), err = q.get('erro');
          if (t || err) history.replaceState(null, '', location.pathname);
          if (t) this.send({ type: 'login.ticket', ticket: t });
          if (err) setTimeout(() => this.emit('error', { type: 'error', message: err }), 500);
        }
        break;
      case 'character': this.character = m.character; break;
      case 'gate': this.gate = m.gate; break;
      case 'presence': this.players = m.players; break;
      case 'raid': this.raid = m.raid; break;
      case 'presence.delta': {
        const byId = new Map(this.players.map((p) => [p.id, p]));
        for (const id of m.gone) byId.delete(id);
        for (const p of m.add) byId.set(p.id, p);
        for (const [id, x, y] of m.moves) { const p = byId.get(id); if (p) byId.set(id, { ...p, x, y }); }
        this.players = [...byId.values()];
        this.emit('presence', { type: 'presence', players: this.players });
        return;
      }
      case 'hunt.state':
        this.hunt = m.hunt;
        this.backlog = []; // o retrato do estado substitui os eventos anteriores
        this.restUntil = m.hunt ? null : m.restUntil ?? null;
        if (m.hunt) this.clockSkew = m.hunt.serverNow - Date.now();
        break;
      case 'login.account': this.account = { platform: m.platform, user: m.user }; break;
      case 'hunt.events':
        this.clockSkew = m.serverNow - Date.now();
        if (this.hunt) { this.hunt.hp = m.hp; this.hunt.skillReadyAt = m.skillReadyAt; }
        this.backlog.push(...m.events);
        if (this.backlog.length > 300) this.backlog.splice(0, this.backlog.length - 300);
        break;
    }
    this.emit(m.type, m);
  }
}

export const net = new Net();
