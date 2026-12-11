'use strict';
// ============================================================
//  Aviso de atualização (pedido do usuário em 2026-12-10): quem está com o jogo aberto
//  vê um aviso quando sai uma versão nova no GitHub. A versão fica em version.json,
//  trocada a cada commit que sobe; o jogo confere de minuto em minuto (só com a aba visível).
// ============================================================
const Update = {
  cur: null, shown: false,
  async get() {
    try {
      const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return null;
      return (await r.json()).v || null;
    } catch (e) { return null; }
  },
  async check() {
    if (this.shown || document.hidden) return;
    const v = await this.get();
    if (!v) return;
    if (!this.cur) { this.cur = v; return; }
    if (v !== this.cur) this.show();
  },
  show() {
    this.shown = true;
    const d = document.createElement('div');
    d.id = 'update-bar';
    d.innerHTML = `<span>✦ Nova atualização disponível!</span><button id="upd-go">Atualizar cliente</button><button id="upd-later" title="Depois">✕</button>`;
    (document.getElementById('stage') || document.body).appendChild(d);   // dentro da tela do jogo
    document.body.classList.add('has-upd');
    // na tela de personagens (título) a posição da tela do jogo não vale: o aviso fica fixo embaixo, no centro
    const place = () => { if (!d.isConnected) return clearInterval(this._pl); d.classList.toggle('upd-title', this.onTitle()); };
    place(); clearInterval(this._pl); this._pl = setInterval(place, 400);
    d.querySelector('#upd-go').addEventListener('click', () => {
      try { if (typeof Game !== 'undefined' && Game.mode !== 'title') writeSave(); } catch (e) { }
      location.reload();
    });
    // "depois": some e volta a avisar em 10 minutos
    d.querySelector('#upd-later').addEventListener('click', () => { d.remove(); document.body.classList.remove('has-upd'); setTimeout(() => { this.shown = false; this.cur = null; this.check().then(() => this.check()); }, 600000); });
  },
  onTitle() {
    const t = document.getElementById('title');
    return (typeof Game !== 'undefined' && Game.mode === 'title') || !!(t && !t.classList.contains('hidden') && t.offsetParent !== null);
  },
  init() {
    this.check();
    setInterval(() => this.check(), 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.check(); });
  },
};
Update.init();
