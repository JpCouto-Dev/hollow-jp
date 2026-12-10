// ---------- chat (layout do print do usuário) ----------
// Fica dentro da tela do jogo, no canto de baixo à esquerda. Minimizado, sobra só o balãozinho.
// Enter com o campo vazio minimiza/maximiza (mesmo se o jogador clicou fora e o campo perdeu o foco);
// Enter com texto envia. Clicar no balãozinho também minimiza/maximiza. Esc minimiza.
// Enquanto o campo está com o cursor, as teclas vão para o texto, não para o personagem. Por enquanto não há servidor: as mensagens ficam só neste computador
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
  let log = {}, unread = {}, pend = 0, cur = 'local', open = false, el, list, inp, tabs;
  try { log = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { log = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(log)); } catch (e) { } };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const me = () => { try { return (Slots.get() || {}).name || 'Você'; } catch (e) { return 'Você'; } };
  const hhmm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

  function build() {
    el = document.createElement('div'); el.id = 'chat';
    el.innerHTML = `
      <div class="ch-head">
        <span class="ch-ico" title="Minimizar / abrir o chat (Enter)"><em class="ch-new"></em><svg viewBox="0 0 16 16"><path d="M3 3h10a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H8l-3 3v-3H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/></svg></span>
        <div class="ch-tabs"></div>
      </div>
      <div class="ch-list"></div>
      <div class="ch-foot"><input class="ch-inp" maxlength="120" autocomplete="off" spellcheck="false"><button class="ch-send">Enviar</button></div>`;
    document.getElementById('stage').appendChild(el);
    list = el.querySelector('.ch-list'); inp = el.querySelector('.ch-inp'); tabs = el.querySelector('.ch-tabs');
    tabs.innerHTML = CH.map(c => `<button data-ch="${c.id}">${c.name}<em></em></button>`).join('');
    tabs.addEventListener('click', e => { const b = e.target.closest('[data-ch]'); if (b) { setCh(b.dataset.ch); inp.focus(); } });
    el.querySelector('.ch-send').addEventListener('click', () => { send(); inp.focus(); });
    // balãozinho: minimiza / maximiza, o mesmo que Enter com o campo vazio
    el.querySelector('.ch-ico').addEventListener('click', e => { e.stopPropagation(); open ? hide() : show(); });
    el.addEventListener('pointerdown', e => {
      e.stopPropagation();
      // clicar em qualquer parte do chat aberto devolve o cursor ao campo
      if (open && !e.target.closest('.ch-ico, input')) setTimeout(() => inp.focus(), 0);
    });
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
    const tot = pend + Object.values(unread).reduce((a, b) => a + b, 0), bd = el.querySelector('.ch-new');
    bd.textContent = tot > 99 ? '99+' : tot; bd.style.display = tot && !open ? '' : 'none';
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
    else if (!open) pend++;
    if (el) setCh(cur);
  }

  function send() {
    const txt = inp.value.trim(); if (!txt) return;
    inp.value = '';
    add(cur, me(), txt);
  }

  function show() {
    if (!el) build();
    open = true; pend = 0; el.classList.remove('min'); setCh(cur);
    inp.focus();
  }
  function hide() {
    if (!el) build();
    open = false; el.classList.add('min'); setCh(cur);
    inp.blur();
  }

  // Enter no jogo (com o campo do chat sem o cursor): campo vazio → minimiza/maximiza; com texto → envia.
  // Só jogando: no título e nas janelas de aviso o Enter continua confirmando.
  addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.repeat) return;
    if (typeof Game === 'undefined' || Game.mode !== 'play') return;
    const t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    e.preventDefault(); e.stopPropagation();
    if (!open) show();
    else if (inp.value.trim()) { send(); inp.focus(); }
    else hide();
  }, true);
  // o balãozinho minimizado só aparece com o jogo rodando (some no título)
  setInterval(() => {
    const playing = typeof Game !== 'undefined' && Game.mode !== 'title';
    if (playing && !el) hide();
    if (el) el.style.visibility = playing ? '' : 'hidden';
  }, 400);

  return { show, hide, add, get open() { return open; } };
})();
