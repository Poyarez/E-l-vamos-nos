// Conexão WebSocket com o servidor + estado compartilhado do cliente. O cliente nunca decide progresso.
import Phaser from 'phaser';
import type { CharacterView, ClientMsg, GateView, HuntView, PresenceView, ServerMsg } from '../../../shared/protocol.ts';

function token() {
  const KEY = 'chiqueiro.identidade';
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
  players: PresenceView[] = [];
  hunt: HuntView | null = null;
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
        break;
      case 'character': this.character = m.character; break;
      case 'gate': this.gate = m.gate; break;
      case 'presence': this.players = m.players; break;
      case 'hunt.state':
        this.hunt = m.hunt;
        if (m.hunt) this.clockSkew = m.hunt.serverNow - Date.now();
        break;
      case 'hunt.events':
        this.clockSkew = m.serverNow - Date.now();
        if (this.hunt) { this.hunt.hp = m.hp; this.hunt.skillReadyAt = m.skillReadyAt; }
        break;
    }
    this.emit(m.type, m);
  }
}

export const net = new Net();
