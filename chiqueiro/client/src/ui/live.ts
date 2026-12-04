// Janela da live dentro do jogo: vídeo + chat oficiais da Twitch ou da Kick (iframes das próprias plataformas).
// Fica fora das cenas do Phaser, então não recarrega ao trocar vila ↔ caçada. Só um vídeo por vez (sem áudio dobrado).
import { net } from '../game/net.ts';

type Plat = 'twitch' | 'kick';
const KEY = 'chiqueiro.live';
const read = (): { open?: boolean; plat?: Plat } => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
const save = (v: { open: boolean; plat: Plat }) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* aba anônima */ } };

export function embedUrls(plat: Plat, channel: string, host: string) {
  const c = encodeURIComponent(channel), h = encodeURIComponent(host);
  return plat === 'twitch'
    ? { video: `https://player.twitch.tv/?channel=${c}&parent=${h}&autoplay=true`, chat: `https://www.twitch.tv/embed/${c}/chat?parent=${h}&darkpopout` }
    : { video: `https://player.kick.com/${c}?autoplay=true`, chat: `https://kick.com/popout/${c}/chat` };
}

let mounted = false;
export function mountLive() {
  const ch = net.channels;
  if (mounted || !ch) return;
  mounted = true;
  const saved = read();
  const st = { open: saved.open ?? window.innerWidth >= 900, plat: (saved.plat ?? 'twitch') as Plat };

  const dock = document.createElement('aside');
  dock.className = 'live-dock';
  dock.setAttribute('aria-label', 'Live e chat');
  dock.innerHTML = `<div class="live-bar">
      <div class="live-tabs" role="tablist">
        <button role="tab" data-p="twitch" class="live-tab twitch">Twitch</button>
        <button role="tab" data-p="kick" class="live-tab kick">Kick</button>
      </div>
      <button class="live-x" data-a="pop" title="Abrir o chat numa janela própria (se o chat aqui não deixar entrar na conta)" aria-label="Abrir o chat numa janela própria">↗</button>
      <button class="live-x" data-a="close" aria-label="Fechar a live">✕</button>
    </div>
    <div class="live-video"></div>
    <div class="live-chat"></div>`;
  const toggle = document.createElement('button');
  toggle.className = 'live-toggle';
  toggle.textContent = '📺 Live e chat';
  document.body.append(dock, toggle);

  const render = () => {
    document.body.classList.toggle('live-open', st.open);
    toggle.hidden = st.open;
    dock.hidden = !st.open;
    dock.querySelectorAll<HTMLElement>('[data-p]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.p === st.plat)));
    const u = embedUrls(st.plat, ch[st.plat], location.hostname);
    const frame = (box: string, src: string, title: string) => {
      const el = dock.querySelector<HTMLElement>(box)!;
      // fechado: tira os iframes (para o vídeo e o som); aberto: só recria se mudou de plataforma
      if (!st.open) { el.replaceChildren(); return; }
      if (el.firstElementChild?.getAttribute('src') === src) return;
      el.innerHTML = `<iframe src="${src}" title="${title}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
    };
    frame('.live-video', u.video, `Live na ${st.plat === 'twitch' ? 'Twitch' : 'Kick'}`);
    frame('.live-chat', u.chat, `Chat da ${st.plat === 'twitch' ? 'Twitch' : 'Kick'}`);
    save(st);
    window.dispatchEvent(new Event('resize')); // o jogo se ajusta ao espaço que sobrou
  };
  dock.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b) return;
    if (b.dataset.p) st.plat = b.dataset.p as Plat;
    if (b.dataset.a === 'close') st.open = false;
    if (b.dataset.a === 'pop') {
      // janela própria da plataforma: o login funciona mesmo com o navegador bloqueando cookies dentro do jogo
      const c = encodeURIComponent(ch[st.plat]);
      window.open(st.plat === 'twitch' ? `https://www.twitch.tv/popout/${c}/chat?popout=` : `https://kick.com/popout/${c}/chat`, 'chiqueiro-chat', 'width=400,height=700');
      return;
    }
    render();
  });
  toggle.addEventListener('click', () => { st.open = true; render(); });
  render();
}
