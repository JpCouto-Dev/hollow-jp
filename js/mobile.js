'use strict';
// ============================================================
//  Celular e tablet (pedido do usuário): controles de toque,
//  painéis em "folha" de baixo (um por vez) em telas pequenas.
//  Classes no <body>: touch (tela de toque), small (tela pequena),
//  tall (celular em pé: jogo no topo, controles embaixo; ver resize()).
// ============================================================
const Mobile = {
  touch: matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0,
  smallQ: matchMedia('(max-width: 760px), (max-height: 500px)'),
  portQ: matchMedia('(orientation: portrait)'),
  // tela pequena, ou tablet em pé (toque + retrato): painéis em folha
  small() { return this.smallQ.matches || (this.touch && this.portQ.matches); },

  init() {
    const B = document.body;
    B.classList.toggle('touch', this.touch);
    const onSize = () => { B.classList.toggle('small', this.small()); };
    onSize();
    for (const q of [this.smallQ, this.portQ]) q.addEventListener('change', () => { onSize(); this.onePanel(); });
    // tela pequena: começa sem painel aberto (o jogo fica à mostra)
    if (this.small()) { document.querySelectorAll('.panel').forEach(p => p.classList.add('hidden')); UI.updateNav(); }
    // tela pequena: abrir um painel fecha os outros (cada um vira uma folha embaixo)
    const tog = UI.togglePanel.bind(UI);
    UI.togglePanel = id => {
      if (this.small() && !UI.visible(id)) document.querySelectorAll('.panel:not(.hidden)').forEach(p => { if (p.id !== id) p.classList.add('hidden'); });
      tog(id);
    };
    if (this.touch) this.buildPad();
  },
  // se passou para tela pequena com vários painéis abertos, fica só o último
  onePanel() {
    if (!this.small()) return;
    const open = [...document.querySelectorAll('.panel:not(.hidden)')];
    open.slice(0, -1).forEach(p => p.classList.add('hidden'));
    UI.updateNav();
  },

  // controles na tela: setas à esquerda; pular, atacar, dash e Poção de Vida à direita.
  // Tocar em qualquer um assume o controle (como apertar uma tecla); o botão AUTO devolve ao bot.
  buildPad() {
    const pad = document.createElement('div');
    pad.id = 'touchpad';
    pad.innerHTML =
      '<div class="tp-dpad">' +
        '<button data-a="up" class="tp-up" aria-label="Cima">▲</button>' +
        '<button data-a="left" class="tp-left" aria-label="Esquerda">◀</button>' +
        '<button data-a="right" class="tp-right" aria-label="Direita">▶</button>' +
        '<button data-a="down" class="tp-down" aria-label="Baixo">▼</button>' +
      '</div>' +
      '<div class="tp-acts">' +
        '<button data-a="heal" class="tp-heal" aria-label="Poção de Vida">✚<small>Poção</small></button>' +
        '<button data-a="dash" class="tp-dash" aria-label="Dash">»<small>Dash</small></button>' +
        '<button data-a="attack" class="tp-atk" aria-label="Atacar">⚔<small>Atacar</small></button>' +
        '<button data-a="jump" class="tp-jump" aria-label="Pular">⤒<small>Pular</small></button>' +
      '</div>';
    document.getElementById('stage').appendChild(pad);
    for (const b of pad.querySelectorAll('button')) {
      const a = b.dataset.a;
      const on = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) { } b.classList.add('on'); Input.touch(a, true); };
      const off = () => { if (!b.classList.contains('on')) return; b.classList.remove('on'); Input.touch(a, false); };
      b.addEventListener('pointerdown', on);
      b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
      b.addEventListener('contextmenu', e => e.preventDefault());
    }
    // na tela de título e nos menus os controles somem
    const sync = () => pad.classList.toggle('off', Game.mode === 'title' || !document.getElementById('pause').classList.contains('hidden'));
    setInterval(sync, 250); sync();
  },
};
window.addEventListener('load', () => Mobile.init());
