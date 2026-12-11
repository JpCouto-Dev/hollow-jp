'use strict';
// ============================================================
//  Painel ADMIN (pedido do usuário): velocidade, nível, equipamentos,
//  anéis e fragmentos. Só existe no jogo local; no link público os
//  botões de velocidade e nível continuam na barra.
// ============================================================

const Admin = {
  local: ['localhost', '127.0.0.1'].includes(location.hostname),
  // 2026-12-10 (pedido do usuário): por enquanto ADMIN liberado para todo mundo, também no link público,
  // para os amigos testarem (nível, anéis, equipamentos...). Para voltar a ser só no local: ALL = false
  ALL: true,
  el(id) { return document.getElementById(id); },

  build() {
    const av = document.querySelector('#navbar .nav-avatar'), col = document.querySelector('#navbar .nav-col');
    // botão embaixo do Perfil
    const b = document.createElement('button');
    b.className = 'nav-admin'; b.dataset.panel = 'p-admin'; b.title = 'Admin: velocidade, nível, equipamentos, anéis e fragmentos'; b.textContent = 'ADMIN';
    col.insertBefore(b, av.nextSibling);

    const opt = list => list.map(([v, t, c]) => `<option value="${v}"${c ? ` style="color:${c}"` : ''}>${t}</option>`).join('');
    const p = document.createElement('section');
    p.className = 'panel'; p.id = 'p-admin'; p.dataset.pos = 'left:50%;top:104px;transform:translateX(-50%)';
    p.innerHTML = `
      <div class="ph"><span class="pico">🛠</span><div class="ptitle"><small>HOLLOW JP</small>ADMIN</div>
        <div class="pbtns"><button data-act="lock">🔓</button><button data-act="close">✕</button></div></div>
      <div class="pb">
        <fieldset><legend>Velocidade</legend><div class="ad-row" id="ad-speed"></div></fieldset>
        <fieldset><legend>Nível</legend>
          <div class="ad-row" id="ad-level"></div>
          <div class="ad-row"><label>Ir para o nível <input type="number" id="ad-lv" min="1" max="200" value="50"></label><button class="ad-btn" data-ad="lv">Aplicar</button></div>
        </fieldset>
        <fieldset><legend>Recarga das skills · <span id="ad-cdcls"></span></legend>
          <div class="ad-grid">
            <label id="ad-cdql">Q (segundos) <input type="number" id="ad-cdq" min="0" max="300" step="0.5"></label>
            <label id="ad-cdel">E (segundos) <input type="number" id="ad-cde" min="0" max="300" step="0.5"></label>
          </div>
          <div class="ad-row"><button class="ad-btn gold" data-ad="cd">Aplicar</button><button class="ad-btn" data-ad="cdreset">Voltar ao normal</button></div>
          <div class="ad-note" id="ad-cdnote"></div>
        </fieldset>
        <fieldset><legend>Equipamentos</legend>
          <div class="ad-grid">
            <label>Peça <select id="ad-slot">${opt([['all', 'Conjunto completo'], ...Object.entries(GEAR_SLOTS).map(([k, s]) => [k, s.name])])}</select></label>
            <label>Raridade <select id="ad-rar">${opt(RARITIES.map((r, i) => [i, r.name, r.color]))}</select></label>
            <label>Nível do item <input type="number" id="ad-tier" min="1" max="13" value="13"></label>
            <label>Forja + <input type="number" id="ad-up" min="0" max="12" value="0"></label>
          </div>
          <div class="ad-row"><button class="ad-btn gold" data-ad="wear">Criar e vestir</button><button class="ad-btn" data-ad="bag">Criar na mochila</button></div>
        </fieldset>
        <fieldset><legend>Anéis</legend>
          <div class="ad-grid">
            <label>Elemento <select id="ad-el">${opt(Object.entries(RING_ELEMENTS).map(([k, e]) => [k, e.name]))}</select></label>
            <label>Raridade <select id="ad-rr">${opt(RING_RARITIES.map((r, i) => [i, r.name, r.color]))}</select></label>
          </div>
          <div class="ad-row"><button class="ad-btn gold" data-ad="ringeq">Criar e equipar</button><button class="ad-btn" data-ad="ring">Só criar</button></div>
        </fieldset>
        <fieldset><legend>Fragmentos</legend>
          <div class="ad-row"><label>Quantidade <input type="number" id="ad-frags" min="1" max="1000000000" value="1000" style="width:110px"></label></div>
          <div class="ad-row"><button class="ad-btn" data-ad="frags">◆ Dar comuns</button><button class="ad-btn gold" data-ad="gold">✦ Dar dourados</button></div>
        </fieldset>
      </div>`;
    document.getElementById('p-bestiario').parentNode.appendChild(p);
    if (!DEFAULT_HIDDEN.includes('p-admin')) DEFAULT_HIDDEN.push('p-admin');
    this.el('ad-rar').value = '4'; this.el('ad-rr').value = '3';

    // os botões que estavam na barra vêm para cá (continuam com a mesma função)
    this.el('ad-speed').appendChild(this.el('nav-speed'));
    this.el('ad-level').appendChild(this.el('nav-dev'));

    p.addEventListener('click', e => { const t = e.target.closest('[data-ad]'); if (t) this.act(t.dataset.ad); });
    // a recarga mostrada é sempre a da classe do personagem atual (atualiza ao abrir o painel)
    b.addEventListener('click', () => setTimeout(() => this.cdSync(), 0));
    this.cdSync();
    p.addEventListener('change', e => { if (e.target.tagName === 'SELECT') e.target.blur(); });
  },

  num(id) {
    const i = this.el(id), lo = +i.min, hi = +i.max;
    const v = Math.max(lo, Math.min(hi, Math.floor(+i.value) || lo));
    i.value = v; return v;
  },
  // recarga das skills Q e E da classe atual (vale só para essa classe; "Voltar ao normal" volta ao valor do jogo)
  cdSync() {
    if (typeof Skills === 'undefined' || typeof CLS === 'undefined' || !CLASSES[CLS]) return;
    const q = Skills.def(), e = Skills.def2(), o = (S.adminCd || {})[CLS] || {};
    this.el('ad-cdcls').textContent = CLASSES[CLS].name;
    this.el('ad-cdql').firstChild.textContent = `Q · ${q.name} (s) `;
    this.el('ad-cdq').value = Skills.cdOf('q');
    this.el('ad-cdel').style.display = e ? '' : 'none';
    if (e) { this.el('ad-cdel').firstChild.textContent = `E · ${e.name} (s) `; this.el('ad-cde').value = Skills.cdOf('e'); }
    const mod = o.q != null || o.e != null;
    this.el('ad-cdnote').textContent = mod ? `Normal: Q ${q.cd} s${e ? ` · E ${e.cd} s` : ''}` : 'Usando a recarga normal do jogo';
  },
  // segundos (aceita meio segundo); vazio ou inválido mantém o valor atual
  sec(id, k) {
    const i = this.el(id), n = parseFloat(String(i.value).replace(',', '.'));
    const v = isNaN(n) ? Skills.cdOf(k) : Math.max(0, Math.min(300, Math.round(n * 2) / 2));
    i.value = v; return v;
  },
  done(msg, col) { Sfx.play('relic'); UI.toast(`ADMIN: ${msg}`, 'gold', col); writeSave(); UI.dirty = true; UI.full = true; },

  act(a) {
    if (Game.mode !== 'play') return UI.toast('Entre no jogo primeiro', 'warn');
    if (a === 'lv') {
      S.level = this.num('ad-lv'); S.xp = 0; S.huntPinned = false; Game.player.hp = Stats.maxHp();
      return this.done(`nível ${S.level}`);
    }
    if (a === 'cd' || a === 'cdreset') {
      S.adminCd = S.adminCd || {};
      if (a === 'cdreset') delete S.adminCd[CLS];
      else { const q = this.sec('ad-cdq', 'q'), e = Skills.def2() ? this.sec('ad-cde', 'e') : null; S.adminCd[CLS] = { q }; if (e != null) S.adminCd[CLS].e = e; }
      // a recarga que já estava correndo não passa do novo valor
      Skills.cdT = Math.min(Skills.cdT, Skills.cdOf('q') * 60); Skills.cd2T = Math.min(Skills.cd2T, Skills.cdOf('e') * 60);
      this.cdSync(); if (typeof Bar !== 'undefined') Bar._key = null;
      return this.done(a === 'cdreset' ? `recarga normal (${CLASSES[CLS].name})` : `recarga ${CLASSES[CLS].name}: Q ${Skills.cdOf('q')} s${Skills.def2() ? ' · E ' + Skills.cdOf('e') + ' s' : ''}`);
    }
    if (a === 'frags') { const n = this.num('ad-frags'); S.frags += n; return this.done(`+◆ ${fmt(n)}`); }
    if (a === 'gold') { const n = this.num('ad-frags'); S.gold = (S.gold || 0) + n; return this.done(`+✦ ${fmt(n)} dourados`); }
    if (a === 'wear' || a === 'bag') return this.gear(a === 'wear');
    if (a === 'ring' || a === 'ringeq') return this.ring(a === 'ringeq');
  },

  gear(wear) {
    const g = Gear.ensure(), sel = this.el('ad-slot').value, r = +this.el('ad-rar').value, tier = this.num('ad-tier'), up = Math.min(FORGE_MAX[r], this.num('ad-up'));
    const slots = sel === 'all' ? Object.keys(GEAR_SLOTS) : [sel];
    // ao vestir, só o que é de verdade volta para a mochila; as peças criadas aqui que estavam vestidas somem
    const need = wear ? slots.filter(s => g.equip[s] && !g.equip[s].test).length : slots.length;
    if (g.bag.length + need > GEAR_BAG_MAX) return UI.toast(`Mochila de equipamentos cheia (${GEAR_BAG_MAX}). Venda algo antes.`, 'warn');
    for (const s of slots) {
      const it = Gear.make(tier, r, s); it.test = true; if (up) it.up = up;
      if (!wear) { g.bag.push(it); continue; }
      if (g.equip[s] && g.equip[s].test) g.equip[s] = null;
      Gear.equip(it, false);
    }
    if (wear) Game.player.hp = Stats.maxHp();
    this.done(`${sel === 'all' ? 'conjunto' : GEAR_SLOTS[sel].name} ${RARITIES[r].name}${up ? ' +' + up : ''} ${wear ? 'vestido' : 'na mochila'}`, RARITIES[r].color);
  },

  ring(eq) {
    const R = Rings.ensure();
    if (R.list.length >= RING_MAX) return UI.toast(`Bolsa de anéis cheia (${RING_MAX}). Desfaça alguns anéis.`, 'warn');
    const r = { id: R.seq++, el: this.el('ad-el').value, r: +this.el('ad-rr').value };
    R.list.push(r); R.last = [r.id]; if (eq) R.eq = r.id;
    this.done(`${Rings.name(r)} · ${RING_RARITIES[r.r].name}${eq ? ' equipado' : ''}`, RING_RARITIES[r.r].color);
  },
};
if (Admin.local || Admin.ALL) Admin.build();
