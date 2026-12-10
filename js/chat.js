// ---------- chat (layout do print do usuário) ----------
// Abre dentro da tela do jogo: Enter abre e põe o cursor no campo; Enter com texto envia (o chat continua
// aberto); Enter com o campo vazio (ou Esc) fecha. Enquanto o chat está aberto, as teclas vão para o texto,
// não para o personagem. Por enquanto não há servidor: as mensagens ficam só neste computador
// (localStorage 'musgo_chat', últimas 60 por canal). Quando existir o servidor, é aqui que ele entra (Chat.send).
const Chat = (() => {
  const KEY = 'musgo_chat', MAX = 60;
  const CH = [
    { id: 'local',    name: 'Local',    ph: 'Escrever no chat local...' },
    { id: 'global',   name: 'Global',   ph: 'Escrever no chat global...' },
    { id: 'anuncios', name: 'Anúncios', ph: 'Anúncios são só do sistema', ro: true },
    { id: 'trade',    name: 'Trade',    ph: 'Escrever no chat de trade...' },
    { id: 'help',     name: 'Help',     ph: 'Pedir ajuda...' },
    { id: 'privado',  name: 'Privado',  ph: 'Mensagem privada...' },
    { id: 'guilda',   name: 'Guilda',   ph: 'Escrever no chat da guilda...' },
  ];
  let log = {}, unread = {}, cur = 'local', open = false, el, list, inp, tabs, menu;
  try { log = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { log = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(log)); } catch (e) { } };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const me = () => { try { return (Slots.get() || {}).name || 'Você'; } catch (e) { return 'Você'; } };
  const hhmm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

  function build() {
    el = document.createElement('div'); el.id = 'chat';
    el.innerHTML = `
      <div class="ch-head">
        <span class="ch-ico" title="Chat"><svg viewBox="0 0 16 16"><path d="M3 3h10a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H8l-3 3v-3H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/></svg></span>
        <div class="ch-tabs"></div>
        <button class="ch-more" title="Opções">▾</button>
        <div class="ch-menu"><button data-act="clear">Limpar este canal</button></div>
      </div>
      <div class="ch-list"></div>
      <div class="ch-foot"><input class="ch-inp" maxlength="120" autocomplete="off" spellcheck="false"><button class="ch-send">Enviar</button></div>`;
    document.getElementById('stage').appendChild(el);
    list = el.querySelector('.ch-list'); inp = el.querySelector('.ch-inp'); tabs = el.querySelector('.ch-tabs'); menu = el.querySelector('.ch-menu');
    tabs.innerHTML = CH.map(c => `<button data-ch="${c.id}">${c.name}<em></em></button>`).join('');
    tabs.addEventListener('click', e => { const b = e.target.closest('[data-ch]'); if (b) { setCh(b.dataset.ch); inp.focus(); } });
    el.querySelector('.ch-send').addEventListener('click', () => { send(); inp.focus(); });
    el.querySelector('.ch-more').addEventListener('click', e => { e.stopPropagation(); menu.classList.toggle('on'); });
    menu.addEventListener('click', e => {
      if (e.target.dataset.act === 'clear') { log[cur] = []; save(); render(); }
      menu.classList.remove('on'); inp.focus();
    });
    el.addEventListener('pointerdown', e => { if (!e.target.closest('.ch-menu, .ch-more')) menu.classList.remove('on'); e.stopPropagation(); });
    // teclas do campo: nunca chegam ao jogo
    inp.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); if (inp.value.trim()) send(); else hide(); }
      else if (e.key === 'Escape') { e.preventDefault(); hide(); }
    });
    setCh(cur);
  }

  function setCh(id) {
    cur = id; unread[id] = 0;
    const c = CH.find(x => x.id === id);
    tabs.querySelectorAll('[data-ch]').forEach(b => {
      b.classList.toggle('on', b.dataset.ch === id);
      const n = unread[b.dataset.ch] || 0, em = b.querySelector('em');
      em.textContent = n > 99 ? '99+' : n; em.style.display = n ? '' : 'none';
    });
    inp.placeholder = c.ph; inp.disabled = !!c.ro; el.querySelector('.ch-send').disabled = !!c.ro;
    render();
  }

  function render() {
    const L = log[cur] || [];
    list.innerHTML = L.length
      ? L.map(m => `<div class="ch-msg ${m.sys ? 'sys' : ''}"><i>${hhmm(m.t)}</i> ${m.sys ? '' : `<b>${esc(m.who)}:</b> `}${esc(m.txt)}</div>`).join('')
      : '<div class="ch-empty">Sem mensagens neste canal.</div>';
    list.scrollTop = list.scrollHeight;
  }

  // mensagem chegando num canal (hoje só as do próprio jogador; depois, as do servidor)
  function add(ch, who, txt, sys) {
    (log[ch] = log[ch] || []).push({ t: Date.now(), who, txt, sys: !!sys });
    if (log[ch].length > MAX) log[ch].splice(0, log[ch].length - MAX);
    save();
    if (ch !== cur) unread[ch] = (unread[ch] || 0) + 1;
    if (el) setCh(cur);
  }

  function send() {
    const txt = inp.value.trim(); if (!txt) return;
    inp.value = '';
    add(cur, me(), txt);
  }

  function show() {
    if (!el) build();
    open = true; el.classList.add('on'); setCh(cur);
    inp.focus();
  }
  function hide() {
    open = false; el.classList.remove('on'); menu.classList.remove('on');
    inp.blur();
  }

  // Enter no jogo abre o chat (só jogando: no título e nas janelas de aviso o Enter continua confirmando)
  addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.repeat || open) return;
    if (typeof Game === 'undefined' || Game.mode !== 'play') return;
    const t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    e.preventDefault(); e.stopPropagation();
    show();
  }, true);

  return { show, hide, add, get open() { return open; } };
})();
