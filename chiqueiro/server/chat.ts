// Leitura do chat da live (só leitura, sem chaves): Twitch pelo IRC anônimo, Kick pelo WebSocket público (Pusher) do site.
// Cada mensagem vira onMsg({ platform, user, text }); reconecta sozinho se cair.

export interface ChatMsg { platform: 'twitch' | 'kick'; user: string; text: string; /** evento da live (sub, presente, bits, raid) em vez de mensagem */ event?: { kind: 'sub' | 'gift' | 'bits' | 'raid'; amount: number } }
type OnMsg = (m: ChatMsg) => void;
type Log = (...a: unknown[]) => void;

/** Linha IRC da Twitch → mensagem (ou null). Usa o display-name das tags quando existe. */
export function parseTwitchLine(line: string): ChatMsg | null {
  const tag = (t: string, k: string) => new RegExp(`(?:^|;)${k}=([^;]*)`).exec(t)?.[1];
  const u = /^(?:@(\S+) )?:tmi\.twitch\.tv USERNOTICE #\w+/.exec(line.trim());
  if (u) { // sub, resub, sub de presente e raid chegam como USERNOTICE; só funciona com a tag msg-id (CAP tags)
    const t = u[1] ?? '', id = tag(t, 'msg-id') ?? '';
    const user = (tag(t, 'display-name') || tag(t, 'login') || '').toLowerCase();
    const kind = /^(sub|resub)$/.test(id) ? 'sub' : /^(subgift|anonsubgift)$/.test(id) ? 'gift' : id === 'raid' ? 'raid' : null;
    if (!kind || !user) return null;
    return { platform: 'twitch', user, text: '', event: { kind, amount: kind === 'raid' ? Number(tag(t, 'msg-param-viewerCount')) || 1 : 1 } };
  }
  const m = /^(?:@(\S+) )?:(\w+)!\S+ PRIVMSG #\w+ :(.*)$/.exec(line.trim());
  if (!m) return null;
  const display = tag(m[1] ?? '', 'display-name');
  const bits = Number(tag(m[1] ?? '', 'bits')) || 0;
  return { platform: 'twitch', user: (display || m[2]).toLowerCase(), text: m[3], ...(bits > 0 && { event: { kind: 'bits' as const, amount: bits } }) };
}

/** Evento do Pusher da Kick → mensagem (ou null). */
export function parseKickEvent(raw: string): ChatMsg | null {
  try {
    const e = JSON.parse(raw);
    if (e.event !== 'App\\Events\\ChatMessageEvent') return null;
    const d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
    const user = d?.sender?.username, text = d?.content;
    return typeof user === 'string' && typeof text === 'string' ? { platform: 'kick', user: user.toLowerCase(), text } : null;
  } catch { return null; }
}

function keepAlive(name: string, open: (done: () => void) => void, log: Log) {
  let tries = 0;
  const go = () => open(() => { const ms = Math.min(60_000, 2000 * 2 ** tries++); log(`[chat] ${name} caiu, tentando de novo em ${ms / 1000}s`); setTimeout(go, ms); });
  go();
  return { ok: () => { tries = 0; } };
}

export function twitchChat(channel: string, onMsg: OnMsg, log: Log = console.log) {
  const ch = channel.toLowerCase().replace(/^#/, '');
  const k = keepAlive('Twitch', (done) => {
    const ws = new WebSocket('wss://irc-ws.chat.twitch.tv:443');
    ws.onopen = () => {
      ws.send('CAP REQ :twitch.tv/tags twitch.tv/commands');
      ws.send(`NICK justinfan${Math.floor(10000 + Math.random() * 80000)}`);
      ws.send(`JOIN #${ch}`);
      k.ok(); log(`[chat] lendo o chat da Twitch #${ch}`);
    };
    ws.onmessage = (ev) => {
      for (const line of String(ev.data).split('\r\n')) {
        if (line.startsWith('PING')) ws.send('PONG :tmi.twitch.tv');
        const m = parseTwitchLine(line);
        if (m) onMsg(m);
      }
    };
    ws.onclose = done;
    ws.onerror = () => {};
  }, log);
}

/** Chave pública do Pusher que o próprio site da Kick usa; a Kick troca de vez em quando (out/2026), então pergunta antes de conectar. */
export async function kickPusherUrl(f: typeof fetch = fetch) {
  let key = '34bf7a0ff419a2a775b9', cluster = 'us2';
  try {
    const r = await f('https://web.kick.com/api/v1/realtime/connection', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ client: { id: crypto.randomUUID(), type: 'web' }, capabilities: { accepted_providers: [{ provider: 'pusher' }] } }),
    });
    const c = r.ok ? (await r.json())?.data?.connections?.find((x: { provider?: string }) => x.provider === 'pusher')?.credentials : null;
    if (/^\w+$/.test(c?.app_key ?? '') && /^[a-z0-9]+$/.test(c?.cluster ?? '')) ({ app_key: key, cluster } = c);
  } catch { /* fica com a última chave conhecida */ }
  return `wss://ws-${cluster}.pusher.com/app/${key}?protocol=7&client=js&version=8.4.0-rc2&flash=false`;
}

/** shortcut: a API do site da Kick (kick.com/api/v2) pode bloquear robôs; KICK_CHATROOM_ID no .env pula essa consulta. */
export async function kickChatroomId(slug: string, f: typeof fetch = fetch): Promise<number | null> {
  try {
    const r = await f(`https://kick.com/api/v2/channels/${encodeURIComponent(slug)}`, { headers: { accept: 'application/json', 'user-agent': 'Mozilla/5.0' } });
    const id = r.ok ? (await r.json())?.chatroom?.id : null;
    return Number.isInteger(id) ? id : null;
  } catch { return null; }
}

export function kickChat(slug: string, onMsg: OnMsg, log: Log = console.log, chatroomId?: number) {
  let room = chatroomId ?? null;
  const k = keepAlive('Kick', async (done) => {
    room ??= await kickChatroomId(slug);
    if (!room) { log('[chat] Kick: não achei a sala do chat. Coloque KICK_CHATROOM_ID no .env.'); return done(); }
    const ws = new WebSocket(await kickPusherUrl());
    ws.onopen = () => {
      ws.send(JSON.stringify({ event: 'pusher:subscribe', data: { auth: '', channel: `chatrooms.${room}.v2` } }));
    };
    ws.onmessage = (ev) => {
      const raw = String(ev.data);
      if (raw.includes('pusher:error')) { log('[chat] Kick recusou:', raw.slice(0, 200)); return ws.close(); }
      if (raw.includes('subscription_succeeded')) { k.ok(); log(`[chat] lendo o chat da Kick ${slug} (sala ${room})`); }
      if (raw.includes('pusher:ping')) return ws.send(JSON.stringify({ event: 'pusher:pong', data: {} }));
      const m = parseKickEvent(raw);
      if (m) onMsg(m);
    };
    ws.onclose = done;
    ws.onerror = () => {};
  }, log);
}
