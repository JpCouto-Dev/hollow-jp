'use strict';
// ============================================================
//  Inventário (pedido do usuário em 2026-12-09, a partir de uma imagem de referência):
//  uma mochila só, sem limite, com tudo o que o jogador tem: Fragmentos, Fragmentos
//  Dourados, Eco perdido, habilidades, relíquias, poções, flechas/cargas, anéis e
//  equipamentos. Abas, busca, ordenação, páginas de 16 itens e o detalhe do item
//  com o gráfico de atributos. Substitui a Mochila antiga e a lista do painel
//  Equipamento. Algumas partes da imagem ainda não existem no jogo (o espaço da
//  Bota, por exemplo) e aparecem só no visual, para serem ligadas depois.
// ============================================================

const INV_PER = 16; // 4 x 4 (era 20; tirada uma linha em 2026-12-10)
const INV_TABS = [['all', 'Todos'], ['cons', 'Consumíveis'], ['equip', 'Equipamentos'], ['mat', 'Materiais'], ['fav', 'Favoritos']];
const INV_SORTS = [['nota', 'Nota'], ['rar', 'Raridade'], ['nome', 'Nome'], ['qtd', 'Quantidade']];
// os 6 eixos do gráfico (atributos que os equipamentos dão)
const INV_AXES = [['dmg', 'Dano', '#ff9a6a'], ['hp', 'Vida', '#ff6a7a'], ['block', 'Bloqueio', '#6ab8ff'], ['crit', 'Crítico', '#ffd060'], ['xp', 'XP', '#c08aff'], ['frag', 'Fragmentos', '#7fe0ff']];
const INV_STAT_ICON = { dmg: 'sword', hp: 'heart', block: 'shield', xp: 'scroll', crit: 'target', frag: 'frag', soul: 'swirl', heal: 'hearth', luck: 'clover' };
const INV_EQ_SLOTS = [['arma', 'ARMA'], ['armadura', 'ARMADURA'], ['escudo', 'ESCUDO'], ['bota', 'BOTA'], ['capa', 'CAPA'], ['anel', 'ANEL']];
const INV_SLOT_ICON = { arma: 'sword', armadura: 'armor', escudo: 'shield', capa: 'cape', bota: 'boot', anel: 'ring' };

const Inv = {
  tab: 'all', q: '', sort: 'nota', page: 0, sel: null, _html: null, _radar: null,
  multi: false, pick: new Set(), lootView: false, _log: null, // modo Selecionar: vários itens para vender/descartar de uma vez

  favs() { if (!S.invFav || typeof S.invFav !== 'object') S.invFav = {}; return S.invFav; },
  // over: troca de cores (ex.: a pedra do anel na cor do elemento, Icons.GEM)
  ic(name, cls = '', over) {
    if (!Icons.ART[name]) return '';
    const b = Icons.build(name, over || undefined);
    return `<img class="pxi ${cls}" src="${b.src}" style="--pw:${b.w};--ph:${b.h}" alt="" draggable="false">`;
  },

  // ---------- notas dos equipamentos ----------
  // referência: uma Lendária do mesmo tier, com os bônus no máximo e sem Forja
  refScore(t) {
    const R = RARITIES[4].mult; let s = GEAR_STATS.dmg.v(t, R) * GEAR_STATS.dmg.w;
    for (const k of ['hp', 'block', 'crit', 'luck']) s += GEAR_STATS[k].v(t, R * .85) * GEAR_STATS[k].w;
    return Math.max(1, s);
  },
  nota(it) { return Math.max(1, Math.min(99.9, Gear.score(it) / this.refScore(it.t) * 100)); },
  grade(n) { return n >= 85 ? 'S' : n >= 70 ? 'A' : n >= 50 ? 'B' : n >= 30 ? 'C' : 'D'; },
  // qualidade: o quanto os bônus extras saíram perto do máximo do sorteio (.55 a .85)
  quality(it) {
    if (!it.aff.length) return 'Normal';
    const R = RARITIES[it.r].mult;
    const q = it.aff.reduce((a, x) => { const top = GEAR_STATS[x.k].v(it.t, R * .85) * (x.k === 'hp' ? .6 : 1); return a + Math.min(1, x.v / Math.max(1, top)); }, 0) / it.aff.length;
    return q >= .95 ? 'Épica' : q >= .85 ? 'Ótima' : q >= .72 ? 'Boa' : 'Normal';
  },

  // ---------- tudo o que o jogador tem ----------
  // (na ordem por Nota, como na imagem: Fragmentos, Dourados e Eco primeiro, depois consumíveis, habilidades e relíquias, e então anéis e equipamentos pela nota)
  all() {
    const L = [], g = Gear.ensure(), RG = Rings.ensure(), ringEq = RG.eq;
    const add = o => L.push(Object.assign({ qty: null, r: -1, score: 0, desc: '' }, o));
    if (S.frags > 0) add({ key: 'frag', kind: 'frag', cat: 'mat', icon: 'frag', name: 'Fragmentos', qty: S.frags, score: 1003, desc: 'A moeda do jogo. Cai dos inimigos e compra Status, poções e melhorias na Forja.' });
    if (S.gold > 0) add({ key: 'gold', kind: 'gold', cat: 'mat', icon: 'gold', name: 'Frag. Dourado', qty: S.gold, score: 1002, desc: 'Fragmentos raros. Invocam anéis e ativam as transformações no Perfil.' });
    if (S.echo) add({ key: 'echo', kind: 'echo', cat: 'mat', icon: 'ghost', name: 'Eco perdido', qty: 1, score: 1001, desc: `Ficou onde você caiu, guardando ◆ ${fmt(S.echo.frags)}. Volte lá e derrote-o para recuperar.` });
    for (const pt of POTIONS) { const n = (S.potions && S.potions[pt.id]) || 0; if (n > 0) add({ key: 'pot:' + pt.id, kind: 'pot', cat: 'cons', icon: pt.id === 'vida' ? 'potion' : 'potblue', name: pt.id === 'vida' ? 'Poção Vermelha' : 'Poção Azul', qty: n, score: 950, desc: `${pt.name}: ${pt.desc}`, ref: pt }); }
    const sp = Cls.supply();
    if (sp && S.ammo > 0) add({ key: 'ammo', kind: 'ammo', cat: 'cons', icon: CLS === 'arqueiro' ? 'quiver' : 'crystal', name: sp.name, qty: S.ammo, score: 940, desc: sp.desc });
    for (const [k, a] of Object.entries(ABILITIES)) if (S.abilities[k]) add({ key: 'ab:' + k, kind: 'ab', cat: 'mat', icon: k === 'dash' ? 'cape' : 'leaf', name: a.name, qty: 1, score: 900, desc: a.desc });
    for (const [k, it] of Object.entries(ITEMS)) if (S.items[k]) add({ key: 'rel:' + k, kind: 'rel', cat: 'mat', icon: 'chest', name: it.name, qty: 1, score: 890, desc: it.desc });
    for (const r of RG.list) add({ key: 'ring:' + r.id, kind: 'ring', cat: 'equip', icon: 'ring', name: Rings.name(r), qty: 1, r: r.r, rc: RING_RARITIES[r.r].color, score: 10 + r.r * 20, eq: r.id === ringEq, desc: Rings.desc(r), ref: r });
    for (const it of g.bag) add({ key: 'g:' + it.id, kind: 'gear', cat: 'equip', icon: INV_SLOT_ICON[it.slot], name: Gear.title(it), qty: 1, r: it.r, rc: RARITIES[it.r].color, score: 10 + this.nota(it), up: Gear.score(it) > Gear.score(g.equip[it.slot]), ref: it });
    const f = this.favs(); for (const e of L) e.fav = !!f[e.key];
    return L;
  },
  list() {
    const q = this.q.trim().toLowerCase();
    let L = this.all().filter(e => (this.tab === 'all' || (this.tab === 'fav' ? e.fav : e.cat === this.tab)) && (!q || e.name.toLowerCase().includes(q)));
    const by = {
      nota: (a, b) => b.score - a.score,
      rar: (a, b) => b.r - a.r || b.score - a.score,
      nome: (a, b) => a.name.localeCompare(b.name, 'pt'),
      qtd: (a, b) => (b.qty || 0) - (a.qty || 0),
    }[this.sort];
    return L.sort((a, b) => by(a, b) || a.key.localeCompare(b.key));
  },
  // item escolhido: da mochila ou um equipado (eq:arma)
  selected(L) {
    if (this.sel === 'eq:anel') {
      const r = Rings.equipped();
      return r ? { key: 'eq:anel', kind: 'ring', cat: 'equip', icon: 'ring', name: Rings.name(r), qty: 1, r: r.r, rc: RING_RARITIES[r.r].color, eq: true, slot: true, desc: Rings.desc(r), ref: r, fav: !!this.favs()['ring:' + r.id] }
        : { key: 'eq:anel', kind: 'ringslot', cat: 'equip', icon: 'ring', name: 'Anéis', r: -1, slot: true, fav: false };
    }
    if (this.sel && this.sel.startsWith('eq:')) {
      const it = Gear.ensure().equip[this.sel.slice(3)];
      if (it) return { key: this.sel, kind: 'gear', cat: 'equip', icon: INV_SLOT_ICON[it.slot], name: Gear.title(it), qty: 1, r: it.r, rc: RARITIES[it.r].color, worn: true, ref: it, fav: !!this.favs()[this.sel] };
      this.sel = null;
    }
    return L.find(e => e.key === this.sel) || null;
  },

  // ---------- painel ----------
  init() {
    const P = $('p-inv'); if (!P) return;
    if (!Icons.ART.potblue) Icons.ART.potblue = Icons.ART.potion.map(r => r.replace(/R/g, 'C').replace(/r/g, 'c'));
    $('inv-tabs').innerHTML = INV_TABS.map(([k, n]) => `<button class="inv-tab" data-itab="${k}">${n}</button>`).join('');
    $('inv-sort').innerHTML = INV_SORTS.map(([k, n]) => `<option value="${k}">Ordenar: ${n} ↓</option>`).join('');
    $('inv-lens').innerHTML = this.ic('lens');
    $('inv-tabs').addEventListener('click', e => { const b = e.target.closest('[data-itab]'); if (!b) return; this.tab = b.dataset.itab; this.page = 0; Sfx.play('ui'); this.render(true); });
    $('inv-q').addEventListener('input', e => { this.q = e.target.value; this.page = 0; this.render(true); });
    $('inv-q').addEventListener('keydown', e => e.stopPropagation()); // digitar na busca não mexe o herói
    $('inv-sort').addEventListener('change', e => { this.sort = e.target.value; this.page = 0; this.render(true); e.target.blur(); });
    P.addEventListener('click', e => {
      const t = e.target.closest('[data-isel],[data-ipage],[data-iact],[data-ieq],[data-imulti]'); if (!t) return;
      if (t.dataset.imulti !== undefined) { this.multi = !this.multi; this.pick.clear(); }
      else if (t.dataset.isel && this.multi && !t.closest('.inv-right')) {
        const k = t.dataset.isel, e2 = this.all().find(x => x.key === k);
        if (e2 && this.sellable(e2)) { if (this.pick.has(k)) this.pick.delete(k); else this.pick.add(k); }
        else if (e2) UI.toast('Só equipamentos e anéis que não estão equipados podem ser vendidos', 'warn');
      }
      else if (t.dataset.isel) {
        // duplo clique num equipamento ou anel da mochila: equipa (pedido do usuário em 2026-12-10). Contado
        // aqui porque o 1º clique redesenha o painel e o navegador perde o "dblclick"
        const k = t.dataset.isel, now = performance.now(), dbl = this._lastK === k && now - (this._lastT || 0) < 350 && !t.closest('.inv-right');
        this._lastK = k; this._lastT = now; this.sel = k;
        if (dbl) {
          this._lastK = null;
          const it = this.all().find(x => x.key === k);
          if (it && ((it.kind === 'gear' && !it.worn) || (it.kind === 'ring' && !it.eq))) this.act('equip');
        }
      }
      else if (t.dataset.ieq) { if (t.dataset.ieq !== 'bota') this.sel = 'eq:' + t.dataset.ieq; }
      else if (t.dataset.ipage) { const n = this.pages(); this.page = t.dataset.ipage === '<' ? Math.max(0, this.page - 1) : t.dataset.ipage === '>' ? Math.min(n - 1, this.page + 1) : +t.dataset.ipage; }
      else if (t.dataset.iact) this.act(t.dataset.iact);
      Sfx.play('ui'); this.render(true);
    });
    Loot.bind($('inv-loot'));
    $('inv-autoequip').addEventListener('change', e => { Gear.ensure().autoEquip = e.target.checked; if (e.target.checked) Gear.equipBest(); writeSave(); this.render(true); });
    $('inv-autosell').addEventListener('change', e => { Gear.ensure().autoSell = +e.target.value; writeSave(); this.render(true); e.target.blur(); });
  },
  // abre o inventário (na aba pedida); se já estiver aberto na mesma aba, fecha
  open(tab) {
    const vis = UI.visible('p-inv');
    if (vis && (!tab || tab === this.tab)) return UI.togglePanel('p-inv');
    if (tab) { this.tab = tab; this.page = 0; }
    if (!vis) UI.togglePanel('p-inv');
    this.render(true);
  },
  pages() { return Math.max(1, Math.ceil(this.list().length / INV_PER)); },
  sellable(e) { return (e.kind === 'gear' && !e.worn) || (e.kind === 'ring' && !e.eq); },
  // valor da seleção: ◆ dos equipamentos e ✦ dos anéis
  pickInfo() {
    const L = this.all().filter(e => this.pick.has(e.key) && this.sellable(e));
    let frags = 0, gold = 0; for (const e of L) { if (e.kind === 'gear') frags += Gear.sellValue(e.ref); else gold += RING_RARITIES[e.ref.r].refund; }
    return { L, frags, gold };
  },
  actMulti(a) {
    const { L, frags, gold } = this.pickInfo(); if (!L.length) return;
    if (a === 'pickpage') { const pg = this.list().slice(this.page * INV_PER, this.page * INV_PER + INV_PER); for (const e of pg) if (this.sellable(e)) this.pick.add(e.key); return; }
    if (a === 'pickclear') { this.pick.clear(); return; }
    if (a !== 'sell' && a !== 'drop') return;
    if (a === 'drop' && !UI.sure('dropmulti', `Descartar ${L.length} itens sem receber nada?`)) return;
    const g = Gear.ensure(), RG = Rings.ensure(), gone = new Set(L.map(e => e.ref));
    g.bag = g.bag.filter(it => !gone.has(it)); RG.list = RG.list.filter(r => !gone.has(r));
    if (a === 'sell') { if (frags) gainFrags(frags, true); if (gold) gainGold(gold); Sfx.play('coin'); UI.toast(`${L.length} itens vendidos${frags ? ' · +◆ ' + fmt(frags) : ''}${gold ? ' · +' + fmt(gold) + ' ✦' : ''}`, 'gold'); }
    else UI.toast(`${L.length} itens descartados`, 'info');
    this.pick.clear(); this.sel = null; writeSave(); UI.full = true; UI.dirty = true;
  },
  act(a) {
    if (a === 'loot') { this.lootView = !this.lootView; this._log = null; if (this.lootView) { this.multi = false; this.pick.clear(); $('inv-loot').innerHTML = Loot.html(); } return; }
    if (this.multi && ['sell', 'drop', 'pickpage', 'pickclear'].includes(a)) {
      if (a === 'pickpage') { const pg = this.list().slice(this.page * INV_PER, this.page * INV_PER + INV_PER); for (const e of pg) if (this.sellable(e)) this.pick.add(e.key); return; }
      return this.actMulti(a);
    }
    const L = this.all(), e = this.selected(L); if (!e) return;
    const g = Gear.ensure();
    if (a === 'summon1' || a === 'summon10') { Rings.summon(a === 'summon10' ? 10 : 1); return; }
    if (a === 'fav') { if (e.kind === 'ringslot') return; const k = e.kind === 'ring' ? 'ring:' + e.ref.id : e.key, f = this.favs(); if (f[k]) delete f[k]; else f[k] = 1; writeSave(); return; }
    if (e.kind === 'gear') {
      const it = e.ref;
      if (a === 'equip') { if (e.worn) Gear.unequip(it.slot); else { Gear.equip(it, false); this.sel = 'eq:' + it.slot; } }
      else if (a === 'sell' && !e.worn) { Gear.sell(it); this.sel = null; }
      else if (a === 'drop' && !e.worn) {
        if (!UI.sure('drop_' + it.id, `Descartar ${Gear.title(it)} sem receber nada?`)) return;
        g.bag.splice(g.bag.indexOf(it), 1); UI.toast(`Descartado: ${Gear.title(it)}`, 'info'); this.sel = null; writeSave(); UI.full = true; UI.dirty = true;
      }
    } else if (e.kind === 'ring') {
      const r = e.ref;
      if (a === 'equip') Rings.equip(r.id);
      else if (a === 'sell') { Rings.scrap(r.id); UI.toast(`Desfeito: ${Rings.name(r)} · +${RING_RARITIES[r.r].refund} ✦`, 'gold'); this.sel = e.slot ? 'eq:anel' : null; }
      else if (a === 'drop') {
        if (!UI.sure('dropr_' + r.id, `Descartar ${Rings.name(r)} sem receber nada?`)) return;
        const RG = Rings.ensure(); RG.list = RG.list.filter(x => x !== r); if (RG.eq === r.id) RG.eq = null;
        UI.toast(`Descartado: ${Rings.name(r)}`, 'info'); this.sel = e.slot ? 'eq:anel' : null; writeSave(); UI.full = true; UI.dirty = true;
      }
    } else if (e.kind === 'pot' && a === 'equip') {
      if (Game.mode !== 'play') return UI.toast('Entre no jogo para usar a poção', 'warn');
      usePotion(e.ref.id);
    }
  },

  render(force) {
    const all = this.all();
    const nb = $('nav-bag-count'); if (nb) nb.textContent = all.length;
    if (!UI.visible('p-inv')) return;
    const L = this.list(), pages = Math.max(1, Math.ceil(L.length / INV_PER));
    this.page = Math.min(this.page, pages - 1);
    if (!this.selected(all)) this.sel = L.length ? L[0].key : null;
    const sel = this.selected(all), g = Gear.ensure();
    for (const k of [...this.pick]) { const e = all.find(x => x.key === k); if (!e || !this.sellable(e)) this.pick.delete(k); }
    // cabeçalho, abas
    const head = `${CLASSES[CLS].name} Nv ${S.level} • ${World.room ? World.room.name.replace('Arena · ', '') : ''}`;
    // equipados
    let eq = '';
    for (const [k, n] of INV_EQ_SLOTS) {
      if (k === 'anel') {
        const r = Rings.equipped();
        eq += `<div class="inv-eqc ${this.sel === 'eq:anel' ? 'sel' : ''}" data-ieq="anel" title="${r ? Rings.name(r) + ' · ' + RING_RARITIES[r.r].name : 'Anel: vazio'} · clique para invocar anéis">
          <small>${n}</small><div class="inv-eqb" style="${r ? '--rc:' + RING_RARITIES[r.r].color : ''}">${this.ic('ring', r ? '' : 'ghosted', r && Icons.GEM[r.el])}${r ? `<i class="inv-el">${RING_ELEMENTS[r.el].icon}</i>` : ''}</div></div>`;
        continue;
      }
      const it = k === 'bota' ? null : g.equip[k];
      eq += `<div class="inv-eqc ${k === 'bota' ? 'soon' : ''} ${this.sel === 'eq:' + k ? 'sel' : ''}" data-ieq="${k}" title="${k === 'bota' ? 'Bota: em breve' : it ? Gear.title(it) + ' · ' + RARITIES[it.r].name : n + ': vazio'}">
        <small>${n}</small><div class="inv-eqb" style="${it ? '--rc:' + RARITIES[it.r].color : ''}">${it ? this.ic(INV_SLOT_ICON[k]) : this.ic(INV_SLOT_ICON[k], 'ghosted')}</div></div>`;
    }
    // grade da página
    let grid = '';
    const pg = L.slice(this.page * INV_PER, this.page * INV_PER + INV_PER);
    for (const e of pg) {
      const pk = this.multi ? (this.pick.has(e.key) ? 'picked' : this.sellable(e) ? 'pickable' : 'nopick') : '';
      grid += `<div class="inv-cell ${!this.multi && e.key === this.sel ? 'sel' : ''} ${e.r >= 0 ? 'rr' : ''} ${pk}" data-isel="${e.key}" style="${e.rc ? '--rc:' + e.rc : ''}" title="${e.name}">
        ${e.fav ? '<i class="inv-fav">★</i>' : ''}${e.eq ? '<i class="inv-badge">E</i>' : ''}${e.up ? '<i class="inv-up">▲</i>' : ''}
        ${this.multi && pk !== 'nopick' ? `<i class="inv-check">${pk === 'picked' ? '✔' : ''}</i>` : ''}
        <div class="inv-ci">${this.ic(e.icon, '', e.kind === 'ring' && e.ref && Icons.GEM[e.ref.el])}</div><b>${e.name}</b><em>x${fmt(e.qty || 1)}</em></div>`;
    }
    for (let i = pg.length; i < INV_PER; i++) grid += '<div class="inv-cell empty"></div>';
    // páginas: < 1 2 3 > (no máximo 5 números à vista)
    let a = Math.max(0, Math.min(this.page - 2, pages - 5)), b = Math.min(pages, a + 5), pager = `<button class="inv-pg arrow" data-ipage="<" ${this.page ? '' : 'disabled'}>&lt;</button>`;
    for (let i = a; i < b; i++) pager += `<button class="inv-pg ${i === this.page ? 'on' : ''}" data-ipage="${i}">${i + 1}</button>`;
    pager += `<button class="inv-pg arrow" data-ipage=">" ${this.page < pages - 1 ? '' : 'disabled'}>&gt;</button>`;
    const det = this.multi ? this.multiDetail() : this.detail(sel);
    const bar = this.multi ? this.multiBar() : this.bar(sel);
    const html = [head, this.tab, eq, grid, pager, this.page, pages, det, bar, g.autoEquip, g.autoSell, this.multi, this.lootView].join('|');
    if (this.lootView) { const lg = Loot.logHtml(); if (lg !== this._log) { this._log = lg; const el = $('lt-log'); if (el) el.innerHTML = lg; } }
    if (!force && html === this._html) return;
    this._html = html;
    $('inv-sub').textContent = head;
    document.querySelectorAll('#inv-tabs [data-itab]').forEach(b => b.classList.toggle('on', b.dataset.itab === this.tab));
    $('inv-sort').value = this.sort;
    $('inv-eq').innerHTML = eq;
    $('inv-opts').classList.toggle('hidden', this.tab !== 'equip');
    $('inv-autoequip').checked = !!g.autoEquip; $('inv-autosell').value = String(g.autoSell);
    $('inv-grid').innerHTML = grid;
    document.querySelector('#p-inv .inv-main').classList.toggle('hidden', this.lootView); $('inv-loot').classList.toggle('hidden', !this.lootView);
    const mb = $('inv-multi'); mb.textContent = this.multi ? 'Cancelar' : 'Selecionar'; mb.classList.toggle('on', this.multi);
    $('inv-count').textContent = `${fmt(L.length)} ${L.length === 1 ? 'item' : 'itens'}`;
    $('inv-pager').innerHTML = pager;
    $('inv-prog').style.width = ((this.page + 1) / pages * 100) + '%';
    $('inv-plabel').textContent = `Página ${this.page + 1}${pages > 1 ? ' de ' + pages : ''}`;
    $('inv-detail').innerHTML = det;
    $('inv-bar').innerHTML = bar;
    if (sel && sel.kind === 'gear') this.radar(sel.ref);
  },

  // ---------- modo Selecionar ----------
  multiDetail() {
    const { L, frags, gold } = this.pickInfo();
    return `<div class="inv-dh">Vender vários itens</div>
      <div class="inv-desc">Toque nos equipamentos e anéis da mochila para marcar. Os equipados não entram.</div>
      <div class="inv-pickn">${L.length}<small>${L.length === 1 ? 'item selecionado' : 'itens selecionados'}</small></div>
      <div class="inv-pickv">Você recebe: <b>◆ ${fmt(frags)}</b>${gold ? ` e <b>${fmt(gold)} ✦</b>` : ''}</div>
      <div class="inv-sumbtns"><button class="inv-btn gold" data-iact="pickpage"><span>Marcar a página</span></button><button class="inv-btn" data-iact="pickclear" ${L.length ? '' : 'disabled'}><span>Desmarcar tudo</span></button></div>
      ${L.length ? `<div class="inv-picklist">${L.slice(0, 40).map(e => `<span style="color:${e.rc || '#e9e1cf'}">${e.name}</span>`).join(' · ')}${L.length > 40 ? ' …' : ''}</div>` : ''}`;
  },
  multiBar() {
    const { L, frags, gold } = this.pickInfo(), n = L.length;
    return `<div class="inv-money">${this.ic('frag')}<div><small>Fragmentos</small><b>${fmt(S.frags)}</b></div></div>
      <button class="inv-btn green" disabled>${this.ic('sword')}<span>Equipar</span></button>
      <button class="inv-btn gold" data-iact="sell" ${n ? '' : 'disabled'}>${this.ic('pack')}<span>Vender ${n}</span></button>
      <button class="inv-btn red" data-iact="drop" ${n ? '' : 'disabled'}>${this.ic('no')}<span>Descartar ${n || ''}</span></button>
      <div class="inv-money gold">${this.ic('gold')}<div><small>Frag. Dourados</small><b>${fmt(S.gold || 0)}</b></div></div>`;
  },

  // ---------- detalhe do item ----------
  detail(e) {
    if (!e) return '<div class="inv-dh">Detalhe do Item</div><div class="inv-empty">Nada aqui ainda.</div>';
    const fav = `<button class="inv-star ${e.fav ? 'on' : ''}" data-iact="fav" title="${e.fav ? 'Tirar dos Favoritos' : 'Pôr nos Favoritos'}">${this.ic('star')}</button>`;
    const art = `<div class="inv-art" style="--rc:${e.rc || '#d9b26a'}"><div class="inv-glow"></div>${this.ic(e.icon, 'big', e.kind === 'ring' && e.ref && Icons.GEM[e.ref.el])}<span class="sp s1"></span><span class="sp s2"></span><span class="sp s3"></span><span class="sp s4"></span></div>`;
    let h = `<div class="inv-dh">Detalhe do Item</div>${fav}${art}<div class="inv-name" style="${e.rc ? 'color:' + e.rc : ''}">${e.name}</div>`;
    if (e.kind === 'gear') {
      const it = e.ref, rr = RARITIES[it.r], n = this.nota(it);
      h += `<div class="inv-meta"><span class="inv-tag" style="--rc:${rr.color}">${rr.name}</span>${GEAR_SLOTS[it.slot].name} • Tier ${it.t} • Nvl ${it.up || 0}${e.worn ? ' • <b class="g-up">Equipado</b>' : ''}</div>
        <div class="inv-qual">Qualidade: ${this.quality(it)}</div>
        <div class="inv-nota">Nota ${n.toFixed(1).replace('.', ',')} • ${this.grade(n)}</div>
        <div class="inv-radar"><canvas id="inv-radar" width="300" height="230"></canvas></div>
        <div class="inv-sh">${this.ic('pack')} Stats</div><div class="inv-stats">${this.statsGrid(it)}</div>`;
      const cur = g => g && g !== it ? g : null, other = cur(Gear.ensure().equip[it.slot]);
      if (!e.worn) {
        const A = Gear.stats(it), B = Gear.stats(other);
        const diff = Object.keys(Object.assign({}, A, B)).map(k => { const d = (A[k] || 0) - (B[k] || 0); return d ? `<span class="${d > 0 ? 'g-up' : 'g-down'}">${d > 0 ? '▲' : '▼'} ${GEAR_STATS[k].name} ${d > 0 ? '+' : ''}${d}</span>` : ''; }).join(' ');
        h += `<div class="inv-cmp"><small>Comparado ao equipado:</small> ${diff || '<span class="muted">igual</span>'}</div>`;
      }
    } else if (e.kind === 'ring') {
      const r = e.ref, R = RING_RARITIES[r.r], E = RING_ELEMENTS[r.el];
      h += `<div class="inv-meta"><span class="inv-tag" style="--rc:${R.color}">${R.name}</span>Anel • ${E.name}${e.eq ? ' • <b class="g-up">Equipado</b>' : ''}</div>
        <div class="inv-qual">Dano +${Math.round(R.dmg * 100)}%</div>
        <div class="inv-desc">${e.desc}</div>${this.summonBox()}`;
    } else if (e.kind === 'ringslot') {
      h += `<div class="inv-meta">Nenhum anel equipado</div><div class="inv-desc">Cada anel tem um elemento (Fogo, Gelo, Elétrico ou Sombrio) que muda o efeito dos seus golpes. A raridade deixa o efeito mais forte.</div>${this.summonBox()}`;
    } else {
      const type = { pot: 'Consumível', ammo: 'Consumível', frag: 'Material', gold: 'Material', echo: 'Material', ab: 'Habilidade', rel: 'Relíquia' }[e.kind];
      h += `<div class="inv-meta"><span class="inv-tag">${type}</span>Quantidade: ${fmt(e.qty || 1)}</div><div class="inv-desc">${e.desc}</div>`;
    }
    return h;
  },
  // invocação de anéis (trazida do painel Anéis): Fragmentos Dourados, chances e a última invocação
  summonBox() {
    const RG = Rings.ensure(), g = S.gold || 0, tot = RING_RARITIES.reduce((a, b) => a + b.chance, 0);
    const last = RG.last.map(id => RG.list.find(r => r.id === id)).filter(Boolean);
    return `<div class="inv-sum">
      <div class="inv-sh">${this.ic('ring')} Invocar anéis</div>
      <div class="inv-sumbtns">
        <button class="inv-btn gold" data-iact="summon1" ${g >= RING_COST ? '' : 'disabled'}><span>1x · ${RING_COST} ✦</span></button>
        <button class="inv-btn gold" data-iact="summon10" ${g >= RING_COST10 ? '' : 'disabled'}><span>10x · ${RING_COST10} ✦</span></button>
      </div>
      <div class="inv-odds">${RING_RARITIES.map(r => `<span style="color:${r.color}">${r.name} ${(r.chance / tot * 100).toFixed(1).replace('.0', '').replace('.', ',')}%</span>`).join(' · ')}<br>10x garante uma Rara ou melhor</div>
      ${last.length ? `<div class="inv-last"><small>Última invocação</small><div>${last.map(r => `<button class="inv-pull" data-isel="ring:${r.id}" style="--rc:${RING_RARITIES[r.r].color}" title="${Rings.name(r)} · ${RING_RARITIES[r.r].name}">${this.ic('ring', '', Icons.GEM[r.el])}<i>${RING_ELEMENTS[r.el].icon}</i></button>`).join('')}</div></div>` : ''}
    </div>`;
  },
  statsGrid(it) {
    const st = Gear.stats(it);
    return Object.keys(st).map(k => {
      const v = st[k], S2 = GEAR_STATS[k];
      const big = k === 'hp' ? '+' + fmt(v * HP_UNIT) : k === 'dmg' ? '+' + v : '+' + v + '%';
      return `<div class="inv-st"><span class="inv-sti">${this.ic(INV_STAT_ICON[k] || 'spark')}</span><div><b>${S2.name}</b><i class="${k === 'hp' || k === 'dmg' ? 'red' : 'green'}">${big}</i><small>(${S2.fmt(v).replace(/^\+?\S+ (de )?/, '')})</small></div></div>`;
    }).join('');
  },
  radar(it) {
    const cv = $('inv-radar'); if (!cv) return;
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, cx = W / 2, cy = H / 2 + 4, R = 78;
    const st = Gear.stats(it), t = it.t, top = RARITIES[4].mult;
    const val = k => { const v = (st[k] || 0) + (k === 'frag' ? (st.luck || 0) : 0); const ref = GEAR_STATS[k].v(t, top) * (1 + FORGE_STEP * (it.up || 0)); return Math.max(.08, Math.min(1, v / Math.max(1, ref))); };
    const n = INV_AXES.length, pt = (i, f) => [cx + Math.sin(i / n * Math.PI * 2) * R * f, cy - Math.cos(i / n * Math.PI * 2) * R * f];
    g.clearRect(0, 0, W, H);
    // teia
    for (let ring = 1; ring <= 4; ring++) {
      g.beginPath(); for (let i = 0; i <= n; i++) { const [x, y] = pt(i % n, ring / 4); i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.strokeStyle = ring === 4 ? 'rgba(176,122,255,.75)' : 'rgba(120,150,200,.25)'; g.lineWidth = ring === 4 ? 1.5 : 1; g.stroke();
    }
    for (let i = 0; i < n; i++) { const [x, y] = pt(i, 1); g.beginPath(); g.moveTo(cx, cy); g.lineTo(x, y); g.strokeStyle = 'rgba(120,150,200,.25)'; g.stroke(); }
    // área do item
    g.beginPath(); INV_AXES.forEach(([k], i) => { const [x, y] = pt(i, val(k)); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath();
    const gr = g.createRadialGradient(cx, cy, 4, cx, cy, R); gr.addColorStop(0, 'rgba(120,220,255,.95)'); gr.addColorStop(1, 'rgba(30,110,230,.75)');
    g.save(); g.shadowColor = '#3aa0ff'; g.shadowBlur = 16; g.fillStyle = gr; g.fill(); g.restore();
    g.strokeStyle = '#9fe4ff'; g.lineWidth = 1.5; g.stroke();
    // rótulos
    g.font = '600 12px Georgia, serif'; g.textAlign = 'center';
    INV_AXES.forEach(([k, name, col], i) => {
      const [x, y] = pt(i, 1.32), v = (st[k] || 0) + (k === 'frag' ? (st.luck || 0) : 0);
      g.fillStyle = col; g.fillText(name, x, y - 2);
      g.fillStyle = '#e9e1cf'; g.fillText(k === 'hp' ? fmt(v * HP_UNIT) : String(v), x, y + 12);
    });
  },
  // barra de baixo: Fragmentos · Equipar · Vender · Descartar · Fragmentos Dourados
  bar(e) {
    let eqTxt = 'Equipar', eqOk = false, sellTxt = 'Vender', sellOk = false, dropOk = false;
    if (e && e.kind === 'gear') { eqOk = true; if (e.worn) eqTxt = 'Desequipar'; else { sellOk = dropOk = true; sellTxt = `Vender ${fmt(Gear.sellValue(e.ref))}`; } }
    else if (e && e.kind === 'ring') { eqOk = true; eqTxt = e.eq ? 'Desequipar' : 'Equipar'; sellOk = dropOk = true; sellTxt = `Vender ${RING_RARITIES[e.ref.r].refund} ✦`; }
    else if (e && e.kind === 'pot') { eqOk = true; eqTxt = 'Usar'; }
    else if (e && e.kind === 'ringslot') eqTxt = 'Equipar';
    return `<div class="inv-money">${this.ic('frag')}<div><small>Fragmentos</small><b>${fmt(S.frags)}</b></div></div>
      <button class="inv-btn green" data-iact="equip" ${eqOk ? '' : 'disabled'}>${this.ic(eqTxt === 'Usar' ? 'potion' : 'sword')}<span>${eqTxt}</span></button>
      <button class="inv-btn gold" data-iact="sell" ${sellOk ? '' : 'disabled'}>${this.ic('pack')}<span>${sellTxt}</span></button>
      <button class="inv-btn loot ${Loot.on() ? 'on' : ''}" data-iact="loot" title="Filtro do que cai: o que vai para o Inventário e o que é vendido">${this.ic('chest')}<span>Loot automático</span><i>${Loot.on() ? 'ON' : 'OFF'}</i></button>
      <div class="inv-money gold">${this.ic('gold')}<div><small>Frag. Dourados</small><b>${fmt(S.gold || 0)}</b></div></div>`;
  },
};
