'use strict';
// ============================================================
//  Motor principal: mundo, física, jogador, inimigos, progressão idle
// ============================================================
const GRAV = 0.3, MAXFALL = 7, RUN = 2.0, JUMP = 5.6, DJUMP = 5.0, DASH_SPD = 5, DASH_T = 11;
let RS = 2; // escala de render: 2x em telas pequenas, 4x em telas grandes (ajustada em resize)
const HEAL_COST = 33, VIEW_H = 270, OFFLINE_CAP_H = 12, OFFLINE_EFF = 0.5;
let VIEW_W = 480;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const lightC = document.createElement('canvas');
const lctx = lightC.getContext('2d');

// ---------------- Save ----------------
const SAVE_KEY = 'musgo_save_v2';
function defaultSave() {
  return {
    bench: { room: 'clareira' },
    level: 1, xp: 0, essence: 0, frags: 0,
    up: {}, items: {},
    potions: {}, // poções compradas na Loja (usadas no botão Usar)
    potAuto: { vida: 0, essencia: 0 }, // AUTO toma a poção abaixo destes % (0 = desligado), escolhido no Perfil
    potBuy: { vida: { on: false, qty: 10 }, essencia: { on: false, qty: 10 } }, // compra automática de cada poção quando acaba (Perfil)
    abilities: { dash: false, double: false },
    auto: true, autoBuy: false, hunt: 'clareira', huntD: 0, huntTab: 0, autoAdvance: true, huntPinned: false, speed: 1,
    attr: {}, attrAuto: false, econ: 2,
    cls: CLS, ammo: ARROW_START, autoAmmo: true, spellAcc: 0,
    gold: 0, daily: { key: '', tasks: [], bonus: false, huntT: 0 }, challenges: {}, autoClaim: false,
    gear: { equip: { arma: null, armadura: null, escudo: null, capa: null }, bag: [], autoEquip: true, autoSell: 0, seq: 1 },
    weekly: { key: '', done: {} }, bossKills: {},
    rates: {}, lastSeen: Date.now(),
    flags: {}, visited: {}, bestiary: {}, echo: null,
    stats: { kills: 0, deaths: 0, damage: 0, hits: 0, time: 0, fragsEarned: 0, xpEarned: 0, rares: 0, goldEarned: 0 },
  };
}
// Mago novo: sem isso ele começa sem Essência e sem Fragmentos para a poção e não sai do Nv1 no AUTO (pedido do usuário)
const MAGE_POTS = 20;
function mageKit(o) {
  o.essence = ESS_MAX;
  o.potions = Object.assign({}, o.potions, { essencia: ((o.potions && o.potions.essencia) || 0) + MAGE_POTS });
  // no AUTO já bebe e repõe a Poção de Essência; dá para mudar no Perfil
  o.potAuto = Object.assign({ vida: 0 }, o.potAuto, { essencia: 30 });
  o.potBuy = Object.assign({ vida: { on: false, qty: 10 } }, o.potBuy, { essencia: { on: true, qty: 10 } });
  o.flags = Object.assign({}, o.flags, { mageKit: 1 });
  return o;
}
let S = defaultSave();
function writeSave() {
  S.lastSeen = Date.now();
  if (!SLOT) return;
  try { localStorage.setItem(saveKey(), JSON.stringify(S)); } catch (e) { }
}
// saves antigos: pontos de Status (por nível) e melhorias da Forja viram
// pontos de Status com o mesmo efeito; o que não tem equivalente vira fragmentos
function migrateEcon(o) {
  const a = o.attr || {}, u = o.up || {}, n = {};
  const cap = (k, v) => { const d = ATTRS.find(x => x.id === k); return Math.max(0, Math.min(d.max || 1e9, Math.round(v))); };
  n.for = cap('for', (a.for || 0) * .3 + (u.blade || 0));
  n.agi = cap('agi', Math.floor((a.agi || 0) / 4) + Math.round((u.speed || 0) * 1.2));
  n.pre = cap('pre', (a.pre || 0) * 1.2);
  n.vit = cap('vit', Math.floor((a.vit || 0) / 6) + (u.vigor || 0));
  n.esp = cap('esp', (a.esp || 0) * .6);
  n.frt = cap('frt', (a.frt || 0) / 5 + (u.greed || 0) * 1.5);
  n.sab = cap('sab', (u.wisdom || 0) * 1.5);
  let refund = 0;
  for (const id of ['soul', 'luck']) { const [b, m] = OLD_UPGRADES[id]; for (let i = 0; i < (u[id] || 0); i++) refund += Math.floor(b * Math.pow(m, i)); }
  o.attr = n; o.up = {}; o.frags = (o.frags || 0) + refund; o.econ = 2;
}
function readSave(id = SLOT) {
  if (!id) return null;
  try {
    const s = JSON.parse(Store.get(saveKey(id)));
    if (s && s.bench) {
      const d = defaultSave();
      const o = Object.assign(d, s, { stats: Object.assign(d.stats, s.stats), weekly: s.weekly || d.weekly });
      if (o.econ !== 2) migrateEcon(o);
      // retira o bônus de teste de 1.000 Fragmentos Dourados de quem recebeu (sem ficar negativo)
      if (o.flags && o.flags.testGold) { o.gold = Math.max(0, (o.gold || 0) - 1000); delete o.flags.testGold; }
      // presente pedido pelo usuário (2026-12-06): +1.000 Fragmentos Dourados, uma única vez por personagem
      o.flags = o.flags || {};
      if (o.potBuy && o.potBuy.on !== undefined) { const ab = { on: !!o.potBuy.on, qty: o.potBuy.qty || 10 }; o.potBuy = { vida: { ...ab }, essencia: { ...ab } }; }
      if (!o.flags.gift1000) { o.gold = (o.gold || 0) + 1000; o.flags.gift1000 = 1; }
      // presente pedido pelo usuário (2026-12-06): um anel Lendário de cada elemento no Arqueiro, uma única vez
      const sl = Slots.get(id);
      if (sl && sl.cls === 'arqueiro' && !o.flags.giftLegendRings && typeof RING_ELEMENTS !== 'undefined') {
        const R = o.rings = (o.rings && typeof o.rings === 'object') ? o.rings : {};
        R.list = R.list || []; R.seq = R.seq || 1; if (R.eq === undefined) R.eq = null; R.last = R.last || [];
        for (const el of Object.keys(RING_ELEMENTS)) R.list.push({ id: R.seq++, el, r: 3 });
        o.flags.giftLegendRings = 1;
      }
      // Mago que já tinha ficado preso no começo recebe o kit inicial, uma única vez
      if (sl && Cls.caster(sl.cls) && (o.level || 1) <= 3 && !o.flags.mageKit) mageKit(o);
      // presente pedido pelo usuário (2026-12-07): devolve o Salto Duplo ao Andarilho e ao Arqueiro, uma única vez
      if (sl && (sl.cls === 'andarilho' || sl.cls === 'arqueiro') && !o.flags.giftDouble) {
        o.abilities = Object.assign({ dash: false, double: false }, o.abilities, { double: true });
        o.flags.giftDouble = 1;
      }
      return o;
    }
  } catch (e) { }
  return null;
}

// sessão atual (painel Registro)
const Session = {
  time: 0, frags: 0, xp: 0, kills: 0, deaths: 0, damage: 0,
  reset() { this.time = 0; this.frags = 0; this.xp = 0; this.kills = 0; this.deaths = 0; this.damage = 0; },
};

// ---------------- Atributos derivados ----------------
const HP_UNIT = 200, HP_BASE = 1000, HP_LEVEL = 20, HP_VIT = .10; // 1 "máscara" antiga = 200 de vida
const Stats = {
  attr(k) { return (S.attr && S.attr[k]) || 0; },
  attrCost(a) { return Math.floor(a.base * Math.pow(a.mult, this.attr(a.id))); },
  attrMaxed(a) { return a.max !== undefined && this.attr(a.id) >= a.max; },
  // vida em números (pedido do usuário): 1000 no começo + 20 por nível; Vitalidade dá +10% por ponto em cima disso;
  // itens e equipamentos que davam 1 máscara agora dão HP_UNIT (200) de vida cada
  maxHp() {
    const flat = HP_BASE + HP_LEVEL * Math.max(0, S.level - 1) + HP_UNIT * ((S.items.coracao ? 1 : 0) + (S.items.ambar ? 1 : 0) + (S.items.escama ? 1 : 0) + Gear.sum('hp'));
    return Math.round(flat * (1 + this.attr('vit') * HP_VIT));
  },
  // cura: 200 ou 15% da vida máxima, o que for maior
  healAmt() { return Math.max(HP_UNIT, Math.round(this.maxHp() * .15)); },
  dmg() { return Math.floor((6 + this.attr('for') * 2 + Math.floor(S.level * 0.8) + Gear.sum('dmg')) * (S.items.ambar ? 1.1 : 1) * (1 + Rings.dmgBonus()) * Transform.mult() * (typeof Skills !== 'undefined' ? Skills.dmgMult() : 1)); },
  crit() { return Math.min(.75, this.attr('pre') * .01 + (S.items.ferrao ? .05 : 0) + Gear.sum('crit') / 100); },
  block() { return Math.min(.5, Gear.sum('block') / 100); },
  healTime() { return Math.round(50 * (1 - Math.min(.6, this.attr('esp') * .02 + Gear.sum('heal') / 100))); },
  // recarga do golpe em quadros; x2 = metade da velocidade de ataque nas 3 classes (pedido do usuário)
  atkCD() { return Math.max(8, 19 - this.attr('agi')) * 2; },
  fragMult() { return (1 + this.attr('frt') * .1) * (S.items.po ? 1.25 : 1) * (S.items.escama ? 1.15 : 1) * (1 + Gear.sum('frag') / 100); },
  xpMult() { return (1 + this.attr('sab') * .1) * (S.items.antena ? 1.1 : 1) * (1 + Gear.sum('xp') / 100); },
  // Essência por ataque acertado: metade do que era (11 -> 5,5 na base; pedido do usuário)
  soul() { return Math.max(1, Math.round(5.5 * (1 + this.attr('esp') * .04 + Gear.sum('soul') / 100))); },
  luck() { return Math.min(60, this.attr('frt')) * .01 + Gear.sum('luck') / 100; },
  // até o Nv20: x1,42 por nível; depois x1,25 (Nv50 no AUTO 1x com compra automática de Status)
  // até o Nv50 igual a antes; depois do 50 cada nível pede +11,5% (antes +25%), acompanhando as hunts Médio/Difícil
  xpNeed(l = S.level) { const b = 30 * Math.pow(1.42, Math.min(l, 20) - 1); return Math.floor(l <= 20 ? b : l <= 50 ? b * Math.pow(1.25, l - 20) : b * Math.pow(1.25, 30) * Math.pow(1.115, l - 50)); },
};

function gainFrags(n, noQuest) {
  n = Math.floor(n);
  S.frags += n; S.stats.fragsEarned += n; Session.frags += n;
  Bot.track(n, 0);
  if (!noQuest && n > 0) Quests.prog('frags', n);
  UI.dirty = true;
}
function bestHunt() {
  return HUNTS.filter(id => (ROOMS[id].level || 1) <= S.level).pop() || HUNTS[0];
}
// ---------- dificuldades das hunts (pedido do usuário): os mesmos mapas em Normal, Médio e Difícil ----------
// Médio começa no Nv56 (Clareira) e sobe de 4 em 4; Difícil começa logo depois do último Médio (Nv112).
// Os mobs continuam a escada de força do jogo: Clareira Médio fica um degrau acima do Trono do Vazio, e assim por diante.
const HUNT_DIFFS = [
  { name: 'Normal', lv0: 0, dmg: 1, col: '#9ae86a' },
  { name: 'Médio', lv0: 56, dmg: 2, col: '#ffb020' },
  { name: 'Difícil', lv0: 112, dmg: 3, col: '#ff5a5a' },
];
const huntLevel = (id, d = 0) => d ? HUNT_DIFFS[d].lv0 + 4 * HUNTS.indexOf(id) : (ROOMS[id].level || 1);
const huntTier = (id, d = 0) => (ROOMS[id].tier || 1) + HUNTS.length * d;
const huntKey = (id, d = 0) => d ? id + '@' + d : id;
const huntName = (id, d = 0) => ROOMS[id].name + (d ? ' (' + HUNT_DIFFS[d].name + ')' : '');
// todas as hunts em ordem de nível: Normal, depois Médio, depois Difícil
const HUNT_LADDER = [0, 1, 2].flatMap(d => HUNTS.map(id => ({ id, d })));
const ladderIdx = (id, d = 0) => HUNT_LADDER.findIndex(h => h.id === id && h.d === d);
function bestHuntD() { return HUNT_LADDER.filter(h => huntLevel(h.id, h.d) <= S.level).pop() || HUNT_LADDER[0]; }
function gainXP(n, silent, noQuest) {
  n = Math.floor(n);
  S.xp += n; S.stats.xpEarned += n; Session.xp += n;
  Bot.track(0, n);
  if (!noQuest && n > 0) Quests.prog('xp', n);
  let ups = 0;
  const lv0 = S.level;
  while (S.xp >= Stats.xpNeed()) { S.xp -= Stats.xpNeed(); S.level++; ups++; }
  // liberou uma área nova? solta a "área fixada" para o idle poder avançar
  const novas = HUNT_LADDER.filter(h => huntLevel(h.id, h.d) > lv0 && huntLevel(h.id, h.d) <= S.level);
  if (ups && novas.length) {
    S.huntPinned = false;
    const nova = novas.pop();
    if (!silent) setTimeout(() => UI.toast(`Nova área liberada: ${huntName(nova.id, nova.d)}`, 'gold'), 900);
  }
  if (ups && !silent) {
    const p = Game.player;
    p.hp = Stats.maxHp();
    FX.burst(p.cx, p.cy, 30, ['#f2d08a', '#ffffff', '#7cc94a'], { speed: 3, life: 45, grav: -.03, glow: true });
    FX.num(p.cx, p.y - 8, 'NÍVEL ' + S.level, '#f2d08a');
    Sfx.play('level');
    UI.toast(`Nível ${S.level}!`, 'gold');
  }
  UI.dirty = true;
  return ups;
}
// ---------- Status: comprar pontos com fragmentos ----------
function addAttr(id, n = 1) {
  const a = ATTRS.find(x => x.id === id); if (!a) return false;
  let bought = 0;
  const hp0 = Stats.maxHp();
  while (bought < n && !Stats.attrMaxed(a)) {
    const c = Stats.attrCost(a);
    if (S.frags < c) break;
    S.frags -= c; S.attr[id] = Stats.attr(id) + 1; bought++;
  }
  if (!bought) return false;
  const gain = Stats.maxHp() - hp0;
  if (gain > 0) Game.player.hp = Math.min(Stats.maxHp(), Game.player.hp + gain);
  Sfx.play('buy'); UI.dirty = true; UI.full = true;
  return true;
}
// próxima compra automática (Status e/ou Forja): a mais barata que couber no bolso
function autoSpend() {
  let n = 0;
  const res = Cls.reserve();
  while (n < 50) {
    let best = null, bv = 1e30;
    if (S.attrAuto) for (const a of ATTRS) {
      if (Stats.attrMaxed(a)) continue;
      const c = Stats.attrCost(a);
      if (c <= S.frags - res && c / ATTR_AUTO[a.id] < bv) { bv = c / ATTR_AUTO[a.id]; best = () => addAttr(a.id); }
    }
    if (S.autoBuy) for (const it of Object.values(S.gear.equip)) {
      if (!it || Gear.upMaxed(it)) continue;
      const c = Gear.upCost(it);
      if (c <= S.frags - res && c / 2 < bv) { bv = c / 2; best = () => Gear.upgrade(it, true); }
    }
    if (!best) break;
    best(); n++;
  }
  if (n) writeSave();
}

// ---------------- Semana (chefes) ----------------
function weekStart(d = new Date()) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - (x.getDay() + 6) % 7); // segunda-feira 00:00
  return x;
}
function weekKey() {
  const w = weekStart();
  return `${w.getFullYear()}-${String(w.getMonth() + 1).padStart(2, '0')}-${String(w.getDate()).padStart(2, '0')}`;
}
function ensureWeek() {
  const k = weekKey();
  if (S.weekly.key !== k) { S.weekly = { key: k, done: {} }; UI.dirty = true; }
  for (const id in S.weekly.done) if (!S.bossKills[id.split('@')[0]]) delete S.weekly.done[id]; // saves antigos marcavam ao entrar
}
// dificuldades dos chefes: cada uma tem a própria entrada semanal; a seguinte libera ao vencer a anterior
const BOSS_DIFFS = [
  { id: 'facil', name: 'Fácil', hp: 1, dmg: 1, speed: 1, reward: 1, gold: 0, gear: [2, 1.5] },
  { id: 'dificil', name: 'Difícil', hp: 2.5, dmg: 2, speed: 1.2, reward: 4, gold: 5, gear: [3, 1.8] },
  { id: 'extreme', name: 'Extreme', hp: 6, dmg: 3, speed: 1.5, reward: 12, gold: 15, gear: [3, 2.6] },
];
function bossKey(id, d = 0) { return d ? id + '@' + BOSS_DIFFS[d].id : id; }
function bossWins(id, d = 0) { return d ? (S.bossKillsD && S.bossKillsD[bossKey(id, d)]) || 0 : S.bossKills[id] || 0; }
function bossUnlocked(id, d = 0) { return d === 0 || bossWins(id, d - 1) > 0; }
function arenaDiff() { return Game.arena ? BOSS_DIFFS[Game.arena.diff || 0] : BOSS_DIFFS[0]; }
function nextReset() { const w = weekStart(); w.setDate(w.getDate() + 7); return w; }

// ---------------- Mundo ----------------
const World = {
  id: null, room: null, grid: null, w: 0, h: 0, tiles: null, bg: null, doors: {}, ents: [], locked: false,
  load(id) {
    const def = ROOMS[id];
    this.id = id; this.room = def;
    this.h = def.map.length; this.w = def.map[0].length;
    this.grid = []; this.ents = []; this.doors = {}; this.spikes = [];
    for (let y = 0; y < this.h; y++) {
      const r = [];
      for (let x = 0; x < this.w; x++) {
        let ch = def.map[y][x] || '#';
        if ('PBLcfsvgKDo'.includes(ch)) { this.ents.push({ ch, tx: x, ty: y }); ch = '.'; }
        if (ch >= '1' && ch <= '9') (this.doors[ch] = this.doors[ch] || []).push({ x, y });
        if (ch === '^') this.spikes.push({ x, y });
        r.push(ch);
      }
      this.grid.push(r);
    }
    this.lids = new Map();
    for (const [d, cells] of Object.entries(this.doors)) {
      const yd = Math.max(...cells.map(c => c.y));
      if (yd < this.h - 2) continue; // só portas no fundo do mapa (buracos)
      const xs = cells.filter(c => c.y === yd).map(c => c.x), x0 = Math.min(...xs), x1 = Math.max(...xs);
      let top = -1;
      for (let y = yd - 1; y >= 0 && this.grid[y][x0 - 1] === '#' && this.grid[y][x1 + 1] === '#'; y--) top = y;
      if (top >= 0) for (let x = x0; x <= x1; x++) this.lids.set(top * this.w + x, d);
    }
    // fosso de espinhos: tampa invisível na altura do chão que só os bichos pisam, para não caírem
    // lá dentro (pulo curto, empurrão de golpe ou investida). Pedido do usuário em 2026-12-10 (Abismo Verde)
    this.mobLids = new Set();
    const solid = (x, y) => this.isSolid(x, y);
    for (const s of this.spikes) {
      let top = -1;
      for (let y = s.y - 1; y >= 0 && y >= s.y - 6 && !solid(s.x, y); y--) {
        // fosso = nessa altura, andando para os lados pelo ar, bate em parede dos dois lados (até 6 blocos)
        let l = s.x, r = s.x;
        while (l > s.x - 6 && !solid(l - 1, y)) l--;
        while (r < s.x + 6 && !solid(r + 1, y)) r++;
        if (!solid(l - 1, y) || !solid(r + 1, y)) break;
        top = y;
      }
      if (top >= 0) this.mobLids.add(top * this.w + s.x);
    }
    const seed = Object.keys(ROOMS).indexOf(id) * 1000 + 7;
    if (def._tiles && Art.bgKey && def._tiles.k && (def._tiles.key || '') !== Art.bgKey(id)) def._tiles = null; // enfeites do Normal x Médio/Difícil
    if (!def._tiles) def._tiles = Art.buildTiles({ w: this.w, h: this.h, grid: this.grid, seed, id });
    // o fundo em camadas ocupa memória: só a sala atual fica guardada
    if (this._bgDef && this._bgDef !== def) delete this._bgDef._bg;
    // a mesma sala pode trocar de fundo (hunt Normal x Médio/Difícil)
    if (def._bg && Art.bgKey && (def._bg.key || '') !== Art.bgKey(id)) def._bg = null;
    if (!def._bg) def._bg = Art.buildBg(def.theme, seed, id);
    this._bgDef = def;
    this.tiles = def._tiles; this.bg = def._bg;
    this.locked = false;
    this.lvLock = {}; for (const d in this.doors) this.lvLock[d] = this.doorNeed(d);
  },
  at(x, y) { return (x < 0 || y < 0 || x >= this.w || y >= this.h) ? '#' : this.grid[y][x]; },
  isDoor(t) { return t >= '1' && t <= '9'; },
  isSolid(x, y) {
    const t = this.at(x, y);
    // portas viram parede quando a arena está trancada ou o bot está caçando
    // (menos a porta da rota quando o AUTO está indo a pé para o próximo mapa)
    return t === '#' || (this.isDoor(t) && (this.locked || !!this.lvLock[t] || (Bot.controlling() && t !== Bot.openDoor)));
  },
  // passagem para uma área de nível maior que o do herói: porta de madeira (ou alçapão no buraco)
  // trancada até ele chegar no nível pedido (pedido do usuário). Devolve o nível que falta, ou 0.
  doorNeed(t) {
    const L = this.room && this.room.doors && this.room.doors[t];
    if (!L || !ROOMS[L.to]) return 0;
    const lv = HUNTS.includes(L.to) ? huntLevel(L.to, Game.huntD()) : (ROOMS[L.to].level || 1);
    return S.level < lv ? lv : 0;
  },
  lvLock: {},
  isOneWay(x, y) { return this.at(x, y) === '='; },
  // boca dos buracos que levam a outra sala (ex.: Trilha -> Abismo): no AUTO vira chão invisível,
  // para o empurrão de golpes/tiros não derrubar o personagem lá dentro (pedido do usuário).
  // Só abre quando o AUTO está indo a pé para o próximo mapa por esse buraco.
  pitLid(x, y) { const d = this.lids && this.lids.get(y * this.w + x); return !!d && (!!this.lvLock[d] || Bot.controlling() && Bot.openDoor !== d); },
  // alçapão trancado por nível (tábuas com cadeado): para os bichos é chão firme, atravessam andando
  // por cima (pedido do usuário em 2026-12-11; antes caíam no buraco mesmo com ele fechado)
  lidShut(x, y) { const d = this.lids && this.lids.get(y * this.w + x); return !!d && !!this.lvLock[d]; },
  // onde os bichos pisam além do chão normal: tampa do fosso de espinhos ou alçapão fechado
  // alçapão fechado é chão firme para os monstros; aberto é buraco, que eles pulam (Enemy.lidJump)
  lidOpen(x, y) { const d = this.lids && this.lids.get(y * this.w + x); return !!d && !this.lvLock[d]; },
  mobFloor(x, y) { return this.mobLids.has(y * this.w + x) || this.lidShut(x, y); },
  doorAt(b) {
    const x0 = Math.floor(b.x / T), x1 = Math.floor((b.x + b.w - .01) / T);
    const y0 = Math.floor(b.y / T), y1 = Math.floor((b.y + b.h - .01) / T);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const t = this.at(x, y);
      if (this.isDoor(t)) return t;
    }
    return null;
  },
};

function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
function insetBox(b, i) { return { x: b.x + i, y: b.y + i, w: b.w - i * 2, h: b.h - i * 2 }; }

// move um corpo com colisão por tiles
function moveBody(b) {
  b.hitWall = 0;
  b.x += b.vx;
  const y0 = Math.floor(b.y / T), y1 = Math.floor((b.y + b.h - .01) / T);
  if (b.vx > 0) {
    const tx = Math.floor((b.x + b.w - .01) / T);
    for (let ty = y0; ty <= y1; ty++) if (World.isSolid(tx, ty)) { b.x = tx * T - b.w; b.vx = 0; b.hitWall = 1; break; }
  } else if (b.vx < 0) {
    const tx = Math.floor(b.x / T);
    for (let ty = y0; ty <= y1; ty++) if (World.isSolid(tx, ty)) { b.x = (tx + 1) * T; b.vx = 0; b.hitWall = -1; break; }
  }
  const prevBottom = b.y + b.h;
  b.y += b.vy;
  b.onGround = false; b.hitCeil = false;
  const x0 = Math.floor(b.x / T), x1 = Math.floor((b.x + b.w - .01) / T);
  if (b.vy > 0) {
    const ty = Math.floor((b.y + b.h - .01) / T);
    for (let tx = x0; tx <= x1; tx++) {
      const oneway = !b.ghost && !b.dropping && World.isOneWay(tx, ty) && prevBottom <= ty * T + .01;
      const lid = (b === Game.player ? World.pitLid(tx, ty) : World.mobFloor(tx, ty)) && prevBottom <= ty * T + .01;
      if (World.isSolid(tx, ty) || oneway || lid) { b.y = ty * T - b.h; b.vy = 0; b.onGround = true; break; }
    }
  } else if (b.vy < 0) {
    const ty = Math.floor(b.y / T);
    for (let tx = x0; tx <= x1; tx++) if (World.isSolid(tx, ty)) { b.y = (ty + 1) * T; b.vy = 0; b.hitCeil = true; break; }
  }
}

// ---------------- Efeitos ----------------
const FX = {
  parts: [], nums: [], ambient: [],
  burst(x, y, n, colors, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = o.angle !== undefined ? o.angle + (Math.random() - .5) * (o.spread || 1) : Math.random() * Math.PI * 2;
      const sp = (o.speed || 2) * (.4 + Math.random() * .8);
      this.parts.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: (o.life || 30) * (.6 + Math.random() * .6),
        max: o.life || 30, size: o.size || (Math.random() < .5 ? 1 : 2), color: colors[i % colors.length],
        grav: o.grav ?? .08, drag: o.drag ?? .95, glow: !!o.glow,
      });
    }
    if (this.parts.length > 900) this.parts.splice(0, this.parts.length - 900);
  },
  num(x, y, text, color = '#ff5a3a') { this.nums.push({ x, y, text, color, t: 0 }); },
  update() {
    for (const p of this.parts) {
      p.vy += p.grav; p.vx *= p.drag; p.vy *= p.drag;
      p.x += p.vx; p.y += p.vy; p.life--;
    }
    this.parts = this.parts.filter(p => p.life > 0);
    for (const n of this.nums) { n.t++; n.y -= n.t < 20 ? .6 : .15; }
    this.nums = this.nums.filter(n => n.t < 50);
    const cam = Game.cam;
    // partículas do ambiente conforme a área (js/ambience.js)
    Ambience.spawn(this.ambient, cam);
    for (const a of this.ambient) Ambience.move(a);
    this.ambient = this.ambient.filter(a => a.life > 0 && a.y < cam.y + VIEW_H + 20 && a.y > cam.y - 40 && a.x < cam.x + VIEW_W + 40);

  },
  clear() { this.parts = []; this.nums = []; this.ambient = []; },
  drawNums(ctx, cx, cy) {
    ctx.font = 'bold 10px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    for (const n of this.nums) {
      const X = Math.round(n.x - cx), Y = Math.round(n.y - cy);
      ctx.globalAlpha = n.t > 35 ? (50 - n.t) / 15 : 1;
      ctx.fillStyle = '#1a0505';
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.fillText(n.text, X + dx, Y + dy);
      ctx.fillStyle = n.color; ctx.fillText(n.text, X, Y);
    }
    ctx.globalAlpha = 1; ctx.textAlign = 'left';
  },
};

// ---------------- Jogador ----------------
class Player {
  constructor() { this.w = 10; this.h = 14; this.reset(); }
  reset() {
    Object.assign(this, {
      x: 0, y: 0, vx: 0, vy: 0, facing: 1, onGround: false, coyote: 0, jumpBuf: 0, canDouble: true, airDash: true,
      dashT: 0, dashCD: 0, atkT: 0, atkCD: 0, atkDir: 'fwd', atkHit: new Set(), inv: 0, kbT: 0, healT: 0,
      hp: Stats.maxHp(), state: 'normal', anim: 0, jumpHeld: false, dropT: 0, dropping: false, lastSafe: null, deadT: 0, hazT: 0, doorLock: true,
    });
  }
  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }

  standingOnOneWay() {
    const ty = Math.floor((this.y + this.h + 1) / T);
    const x0 = Math.floor(this.x / T), x1 = Math.floor((this.x + this.w - .01) / T);
    let ow = false;
    for (let tx = x0; tx <= x1; tx++) { if (World.isSolid(tx, ty)) return false; if (World.isOneWay(tx, ty)) ow = true; }
    return ow;
  }

  boxFor(dir, facing = this.facing) {
    if (dir === 'up') return { x: this.x - 6, y: this.y - 22, w: 22, h: 24 };
    if (dir === 'down') return { x: this.x - 6, y: this.y + this.h - 2, w: 22, h: 22 };
    return facing > 0 ? { x: this.x + this.w - 2, y: this.y - 3, w: 24, h: 18 } : { x: this.x - 22, y: this.y - 3, w: 24, h: 18 };
  }
  atkBox() { return this.atkT < 5 || this.atkRanged ? null : this.boxFor(this.atkDir); }

  update() {
    this.anim++;
    if (this.inv > 0) this.inv--;
    if (this.dashCD > 0) this.dashCD--;
    if (this.atkCD > 0) this.atkCD--;
    if (this.atkT > 0) this.atkT--;

    if (this.state === 'dead') {
      this.deadT--;
      if (this.deadT === 60) FX.burst(this.cx, this.cy, 30, ['#0b0b14', '#2a2540', '#ece6d6'], { speed: 3, life: 50, grav: 0 });
      if (this.deadT <= 0) Game.respawn();
      return;
    }
    if (this.state === 'hazard') {
      this.hazT--;
      if (this.hazT === 14 && this.lastSafe) { this.x = this.lastSafe.x; this.y = this.lastSafe.y; this.vx = this.vy = 0; Game.snapCam(); }
      if (this.hazT <= 0) { this.state = 'normal'; this.inv = 60; }
      return;
    }
    if (this.state === 'rest') {
      if (Input.hit('left') || Input.hit('right') || Input.hit('jump') || Input.hit('down') || Input.hit('attack')) this.state = 'normal';
      else return;
    }

    const L = Input.held('left'), R = Input.held('right'), U = Input.held('up'), D = Input.held('down');
    let move = (R ? 1 : 0) - (L ? 1 : 0);
    if (Input.hit('jump')) this.jumpBuf = 7; else if (this.jumpBuf > 0) this.jumpBuf--;

    // cura por Essência removida (pedido do usuário): a tecla de cura bebe uma Poção de Vida
    if (Input.hit('heal')) usePotion('vida');
    this.healT = 0;

    // dash
    if (Input.hit('dash') && S.abilities.dash && this.dashCD === 0 && this.airDash && !this.dashT && this.kbT === 0) {
      if (move) this.facing = move;
      this.dashT = DASH_T; this.dashCD = 26; this.healT = 0;
      if (!this.onGround) this.airDash = false;
      Sfx.play('dash');
    }

    if (this.dashT > 0) {
      this.dashT--;
      this.vx = this.facing * DASH_SPD; this.vy = 0;
      if (this.dashT % 2 === 0) FX.parts.push({ x: this.cx - this.facing * 6, y: this.cy + (Math.random() - .5) * 8, vx: -this.facing * .5, vy: 0, life: 14, max: 14, size: 2, color: '#0b0b14', grav: 0, drag: .9 });
    } else if (this.kbT > 0) {
      this.kbT--;
      this.vx *= .88;
      this.vy = Math.min(this.vy + GRAV, MAXFALL);
    } else {
      if (move && this.atkT <= 0) this.facing = move;
      this.vx = move * RUN;
      this.vy = Math.min(this.vy + GRAV, MAXFALL);
    }

    // pulo (coyote time + buffer)
    if (this.onGround) { this.coyote = 6; this.canDouble = true; this.airDash = true; } else if (this.coyote > 0) this.coyote--;
    if (this.jumpBuf > 0 && !this.dashT && this.kbT === 0) {
      if (this.coyote > 0) {
        if (D && this.standingOnOneWay()) { this.dropT = 12; }
        else {
          this.vy = -JUMP; this.jumpHeld = true; Sfx.play('jump');
          FX.burst(this.cx, this.y + this.h, 5, ['#6b5a48', '#4c8a2c'], { speed: 1, life: 15, angle: -Math.PI / 2, spread: 2 });
        }
        this.coyote = 0; this.jumpBuf = 0;
      } else if (S.abilities.double && this.canDouble) {
        this.vy = -DJUMP; this.canDouble = false; this.jumpHeld = true; this.jumpBuf = 0;
        this._djF = Game.frame; // quadro do pulo duplo (animação do Sacerdote encolhido)
        Sfx.play('djump');
        FX.burst(this.cx, this.y + this.h, 12, ['#a5e06a', '#6fb43a', '#ffffff'], { speed: 1.8, life: 22, angle: Math.PI / 2, spread: 2.4, grav: .02 });
      }
    }
    if (this.jumpHeld && !Input.held('jump')) { if (this.vy < 0) this.vy *= .45; this.jumpHeld = false; }
    if (this.vy >= 0) this.jumpHeld = false;

    // ataque
    // segurar J/X: continua atacando sozinho a cada recarga, até soltar (pedido do usuário)
    if ((Input.hit('attack') || Input.held('attack')) && this.atkCD === 0 && !this.dashT) {
      if (move) this.facing = move; // golpe novo pode virar, mesmo com o anterior ainda na tela (recarga < 12)
      this.atkT = 12; this.atkCD = Stats.atkCD() + Cls.cdExtra(); this.healT = 0;
      this.atkDir = U ? 'up' : (D && !this.onGround) ? 'down' : 'fwd';
      this.atkHit = new Set();
      // Arqueiro/Mago atiram; sem flechas ou fragmentos, dão um golpe fraco de perto
      this.atkRanged = Cls.ranged() && Cls.canShoot();
      this.meleeMult = Cls.ranged() ? FALLBACK_MULT : 1;
      if (this.atkRanged) Cls.fire(this);
      else { if (Cls.ranged()) this.atkCD = Stats.atkCD(); Sfx.play('slash'); }
    }

    if (this.dropT > 0) this.dropT--;
    this.dropping = this.dropT > 0;
    const wasGround = this.onGround, fallV = this.vy;
    moveBody(this);
    if (this.onGround && !wasGround && fallV > 3) { Sfx.play('land'); FX.burst(this.cx, this.y + this.h, 4, ['#6b5a48'], { speed: .8, life: 12, angle: -Math.PI / 2, spread: 3 }); }

    if (this.onGround && !this.dashT && this.isSafeGround()) this.lastSafe = { x: this.x, y: this.y };
    if (this.touchSpikes()) Game.hazard();
  }

  isSafeGround() {
    const ty = Math.floor((this.y + this.h + 1) / T);
    const x0 = Math.floor(this.x / T), x1 = Math.floor((this.x + this.w - .01) / T);
    for (let tx = x0 - 1; tx <= x1 + 1; tx++) if (World.at(tx, ty - 1) === '^') return false;
    for (let tx = x0; tx <= x1; tx++) if (!World.isSolid(tx, ty) && !World.isOneWay(tx, ty)) return false;
    return true;
  }

  touchSpikes() {
    const x0 = Math.floor(this.x / T), x1 = Math.floor((this.x + this.w - .01) / T);
    const y0 = Math.floor(this.y / T), y1 = Math.floor((this.y + this.h - .01) / T);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (World.at(x, y) === '^' && overlap(this, { x: x * T + 3, y: y * T + 7, w: T - 6, h: T - 7 })) return true;
    }
    return false;
  }
}

// ---------------- Inimigos comuns ----------------
// partículas de morte dos monstros na cor do anel equipado (pedido do usuário); sem anel, null
function ringDeathColors() {
  if (typeof Rings === 'undefined' || typeof RING_ELEMENTS === 'undefined') return null;
  const r = Rings.equipped(), E = r && RING_ELEMENTS[r.el];
  return E ? E.colors : null;
}
const tierMul = (t, k) => Math.pow(k, (t || 1) - 1);
// vida dos inimigos: cresce 1,6x por tier até o 6; depois 1,25x (senão os tiers altos viram esponjas)
const hpTier = t => (t = t || 1) <= 6 ? Math.pow(1.6, t - 1) : Math.pow(1.6, 5) * Math.pow(1.25, t - 6);

class Enemy {
  constructor(x, y, w, h, hp, kind) {
    Object.assign(this, { x, y, w, h, hp, maxHp: hp, kind, vx: 0, vy: 0, flash: 0, kbT: 0, dead: false, onGround: false, loot: 0, xp: 0 });
    this.seed = Math.random() * 10;
  }
  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }
  hurt(d, dir) {
    this.hp -= d; this.flash = 6;
    this.onHurt(dir);
    if (this.hp > 0) this.provoke();
    if (this.hp <= 0) this.kill();
  }
  onHurt() { }
  // ---- visão dos monstros de chão (pedido do usuário): enxergam o jogador e vão atrás ----
  // vê o jogador se ele estiver perto, mais ou menos na mesma altura e sem parede no meio
  seesPlayer(range) {
    const p = Game.player;
    if (p.state !== 'normal' || Game.mode !== 'play') return false;
    const dx = p.cx - this.cx, dy = p.cy - this.cy;
    if (Math.abs(dx) > range || dy < -56 || dy > 40) return false;
    return Cls.los(this.cx, this.cy - 2, p.cx, p.cy - 2);
  }
  // há buraco, espinho ou porta logo à frente? (não cai da plataforma correndo atrás)
  blockedAhead(dir) {
    const ax = dir > 0 ? this.x + this.w + 1 : this.x - 1;
    const tx = Math.floor(ax / T), ty = Math.floor((this.y + this.h + 2) / T), tyB = Math.floor((this.y + this.h - 2) / T);
    const tb = World.at(tx, tyB);
    // em cima da tampa do fosso de espinhos (caiu ali por empurrão): pode andar sobre ela para sair
    if (World.mobLids.has(ty * World.w + tx) && World.mobLids.has(ty * World.w + Math.floor(this.cx / T))) return false;
    if (World.lidShut(tx, ty)) return false;   // alçapão fechado: chão firme, segue andando
    // degrau para baixo de 1 ou 2 blocos (chão firme embaixo, sem espinho): desce andando, como sobe
    if (!World.isSolid(tx, ty) && !World.isOneWay(tx, ty) && tb !== '^' && World.at(tx, ty) !== '^' && !World.isDoor(tb) && !World.isDoor(World.at(tx, ty)) && !World.lids?.has(ty * World.w + tx)) {
      const firm = y => World.isSolid(tx, y) || World.isOneWay(tx, y) || World.lidShut(tx, y);
      if (firm(ty + 1) || (!World.lids?.has((ty + 1) * World.w + tx) && World.at(tx, ty + 1) !== '^' && firm(ty + 2))) return false;
    }
    return (!World.isSolid(tx, ty) && !World.isOneWay(tx, ty)) || tb === '^' || World.isDoor(tb);
  }
  // ---- IA melhorada (pedido do usuário em 2026-12-10) ----
  // apanhou: fica bravo e se vira para quem bateu, mesmo sem ter visto
  provoke() {
    if (this.minion || this.isBoss) return;
    const p = Game.player;
    if (!(this.aggro > 0)) { FX.num(this.cx, this.y - 4, '!', '#ffcc33'); this.shout(); }
    this.aggro = Math.max(this.aggro || 0, 150); this.lx = p.cx;
    if (this.dir !== undefined) { const s = Math.sign(p.cx - this.cx); if (s) this.dir = s; }
  }
  // avisa os bichos de chão por perto (eles reagem com um pequeno atraso)
  shout() {
    for (const e of Game.enemies) {
      if (e === this || e.dead || e.isBoss || e.minion || e.aggro > 0 || e.dir === undefined) continue;
      if (Math.abs(e.cx - this.cx) < 120 && Math.abs(e.cy - this.cy) < 48) {
        e.aggro = 90; e.lx = Game.player.cx; e.callT = 8 + (Math.random() * 18 | 0);
        FX.num(e.cx, e.y - 4, '?', '#ffd88a');
      }
    }
  }
  // parede de 1 bloco à frente com espaço em cima: dá para subir pulando
  canStep(dir) {
    const tx = Math.floor((dir > 0 ? this.x + this.w + 1 : this.x - 1) / T), ty = Math.floor((this.y + this.h - 1) / T);
    return World.isSolid(tx, ty) && !World.isSolid(tx, ty - 1) && !World.isSolid(tx, ty - 2) && World.at(tx, ty - 1) !== '^' && !World.isSolid(Math.floor(this.cx / T), ty - 1);
  }
  // buraco de até 2 blocos com chão firme (sem espinho) do outro lado: dá para pular por cima
  canLeap(dir) {
    const ax = dir > 0 ? this.x + this.w + 1 : this.x - 1, tx0 = Math.floor(ax / T), fy = Math.floor((this.y + this.h + 2) / T), by = Math.floor((this.y + this.h - 2) / T);
    for (let k = 1; k <= 3; k++) {
      const tx = tx0 + dir * k;
      if (World.isSolid(tx, by) || World.isSolid(tx, by - 1)) return false; // parede no caminho
      if (World.mobLids.has(fy * World.w + tx)) return false; // fosso de espinhos: não tenta pular
      if (World.isSolid(tx, fy) || World.isOneWay(tx, fy) || World.lidShut(tx, fy)) return World.at(tx, by) !== '^' && !World.isDoor(World.at(tx, by));
    }
    return false;
  }
  // passagem aberta no chão (alçapão aberto) logo à frente: pula para o outro lado num salto só, em vez de
  // cair (pedido do usuário). Mede a largura do buraco e acerta a velocidade para pousar no chão firme.
  lidJump(dir) {
    if (!this.onGround) return false;
    const ax = dir > 0 ? this.x + this.w + 1 : this.x - 1, tx0 = Math.floor(ax / T), fy = Math.floor((this.y + this.h + 2) / T), by = fy - 1;
    if (!World.lidOpen(tx0, fy)) return false;
    let k = 1; while (k < 8 && World.lidOpen(tx0 + dir * k, fy)) k++;
    const land = tx0 + dir * k;
    if (!World.isSolid(land, fy) && !World.isOneWay(land, fy)) return false;
    if (World.at(land, by) === '^' || World.isDoor(World.at(land, by))) return false;
    for (let j = 0; j <= k; j++) for (let h = 0; h < 3; h++) if (World.isSolid(tx0 + dir * j, by - h)) return false; // parede ou teto no caminho
    const target = dir > 0 ? land * T + 3 : (land + 1) * T - this.w - 3, VY = -4.2, air = 2 * -VY / GRAV;
    this.vy = VY; this.leapVx = (target - this.x) / air; this.leapT = Math.ceil(air) + 6;
    return true;
  }
  // patrulha ou perseguição; devolve a velocidade a usar. Lembra onde viu o jogador por último,
  // chama os amigos, sobe degraus e pula buracos pequenos
  groundAI(range, walk, run) {
    // no meio do salto por cima da passagem: mantém a velocidade do salto até pousar
    if (this.leapT > 0) { this.leapT--; if (!this.onGround || this.vy < 0) return this.leapVx; this.leapT = 0; }
    const p = Game.player, sees = this.seesPlayer(range);
    if (sees) { if (!(this.aggro > 0)) { FX.num(this.cx, this.y - 4, '!', '#ffcc33'); this.shout(); } this.aggro = 120; this.lx = p.cx; }
    else if (this.aggro > 0) this.aggro--;
    if (this.callT > 0) { this.callT--; return 0; } // ouviu o chamado: vira e se prepara
    if (this.aggro > 0) {
      const tx = sees ? p.cx : (this.lx ?? p.cx), dx = tx - this.cx;
      // chegou onde viu por último e não acha: olha para os lados e desiste aos poucos
      if (!sees && Math.abs(dx) < 6) { if (Game.frame % 40 === 0) this.dir *= -1; this.aggro = Math.min(this.aggro, 60); return 0; }
      if (Math.abs(dx) > 3) this.dir = Math.sign(dx);
      const v = run * (.9 + (this.seed % 1) * .2); // cada um num passo, para não andarem grudados
      if (this.onGround && this.hitWall && this.canStep(this.dir)) { this.vy = -3.9; return this.dir * v; }
      if (this.onGround && this.blockedAhead(this.dir)) {
        if (this.lidJump(this.dir)) return this.leapVx;
        // pula o buraco se o jogador não estiver lá embaixo
        if (p.cy - this.cy < 24 && this.canLeap(this.dir)) { this.vy = -3.6; return this.dir * Math.max(v, 1.5); }
        return 0;
      }
      return this.dir * v;
    }
    return this.dir * walk;
  }
  kill() {
    this.dead = true;
    S.stats.kills++; Session.kills++;
    S.bestiary[this.kind] = (S.bestiary[this.kind] || 0) + 1;
    if (!this.minion && !this.isBoss) { Quests.prog('kill'); Quests.prog('beast', 1, this.kind); }
    if (this.rare) onRareKill(this);
    Gear.onKill(this);
    { const rc = ringDeathColors(); FX.burst(this.cx, this.cy, 18, rc || this.colors || ['#fff'], { speed: 2.5, life: 35, glow: !!rc }); }
    if (this.loot) {
      let n = Math.max(1, Math.round(this.loot * Stats.fragMult()));
      if (Math.random() < Stats.luck()) { n *= 2; FX.num(this.cx, this.y - 20, 'SORTE x2!', '#7fe0ff'); }
      Game.dropCoins(this.cx, this.cy, n);
    }
    if (this.xp) { const x = Math.round(this.xp * Stats.xpMult()); gainXP(x); FX.num(this.cx, this.y - 10, '+' + x + ' XP', '#9ae86a'); }
    Sfx.play('kill');
    UI.dirty = true;
  }
}

class Crawler extends Enemy {
  constructor(tx, ty, tier = 1) {
    super(tx * T + 1, (ty + 1) * T - 10, 14, 10, Math.round(20 * hpTier(tier)), 'crawler');
    this.tier = tier;
    this.dir = Math.random() < .5 ? -1 : 1;
    const pal = CRAWLER_PAL[tier - 1] || CRAWLER_PAL[0];
    this.colors = [pal[1], pal[2], '#2a1a12'];
    this.loot = Math.round(3 * tierMul(tier, 1.7));
    this.xp = Math.round(4 * tierMul(tier, 1.6));
  }
  onHurt(dir) { this.kbT = 8; this.vx = dir * 2.6; this.vy = -1.5; }
  update() {
    if (this.flash) this.flash--;
    const walk = .5 + this.tier * .05, p = Game.player;
    this.dcd = (this.dcd ?? 60 + Math.random() * 60) - 1;
    if (this.kbT > 0) { this.kbT--; this.vx *= .85; this.windT = this.dashT = 0; }
    else if (this.windT > 0) {
      // preparando o dash: para, treme e solta poeira (aviso para o jogador)
      this.vx = 0;
      if (Game.frame % 3 === 0) FX.parts.push({ x: this.cx - this.dir * 6, y: this.y + this.h, vx: -this.dir * .6, vy: -.4, life: 14, max: 14, size: 1, color: '#c8b48a', grav: 0, drag: .95 });
      if (--this.windT === 0) this.dashT = 16;
    } else if (this.dashT > 0) {
      this.dashT--; this.vx = this.dir * (2.7 + this.tier * .05);
      if (Game.frame % 2 === 0) FX.parts.push({ x: this.cx, y: this.cy, vx: 0, vy: 0, life: 10, max: 10, size: 2, color: this.colors[0], grav: 0, drag: 1 });
      if (this.onGround && this.blockedAhead(this.dir)) this.dashT = 0;
    } else {
      this.vx = this.groundAI(140, walk, walk * 1.9);
      const dx = p.cx - this.cx;
      if (this.aggro > 0 && this.onGround && this.dcd <= 0 && Math.abs(dx) > 14 && Math.abs(dx) < 60 && Math.abs(p.cy - this.cy) < 20 && this.seesPlayer(70) && !this.blockedAhead(Math.sign(dx))) {
        this.dir = Math.sign(dx); this.windT = 20; this.dcd = 120 + Math.random() * 80;
      }
    }
    this.vy = Math.min(this.vy + GRAV, MAXFALL);
    moveBody(this);
    if (this.kbT === 0 && !(this.aggro > 0)) {
      // degrau de 1 bloco: sobe pulando também na patrulha (antes só subia correndo atrás do herói e, quando
      // desistia no meio da escada, travava no degrau seguinte; pedido do usuário)
      if (this.hitWall) { if (!this.onGround) { /* no meio do pulo do degrau: segue em frente */ } else if (this.canStep(this.dir)) this.vy = -3.9; else this.dir *= -1; }
      else if (this.onGround) {
        if (this.blockedAhead(this.dir) && !this.lidJump(this.dir)) this.dir *= -1; // buraco, espinho ou porta à frente (a passagem aberta ele pula)
      }
    }
  }
  draw(c, X, Y, f) { Art.crawler(c, this, X + (this.windT > 0 ? (f % 2 ? 1 : -1) : 0), Y, f); }
}

class Flyer extends Enemy {
  constructor(tx, ty, tier = 1, minion = false) {
    super(tx * T + 2, ty * T + 3, 12, 10, Math.round(15 * hpTier(tier)), 'flyer');
    this.tier = tier;
    this.hx = this.x; this.hy = this.y; this.t = Math.random() * 100; this.ghost = true;
    // paira baixo, na altura do ataque do personagem (antes ficava lá no alto, fora de alcance)
    if (!minion && World.room) {
      let fy = ty + 1;
      while (fy < ty + 20 && !World.isSolid(tx, fy) && !World.isOneWay(tx, fy)) fy++;
      if (fy < ty + 20) this.hy = this.y = fy * T - 24;
    }
    const pal = FLYER_PAL[tier - 1] || FLYER_PAL[0];
    this.colors = [pal[0], pal[1], '#ffe07a'];
    this.loot = minion ? 0 : Math.round(4 * tierMul(tier, 1.7));
    this.xp = minion ? 0 : Math.round(5 * tierMul(tier, 1.6));
    this.minion = minion;
  }
  onHurt(dir) { this.kbT = 12; this.vx = dir * 3.4; this.vy = -1.2; this.swoopT = 0; this.seen = 120; }
  // enxerga o jogador sem parede no meio (confere de 10 em 10 quadros); depois de ver, lembra um tempo
  eyes(p) {
    if ((this.t + (this.seed * 10 | 0)) % 10 === 0) { if (Cls.los(this.cx, this.cy, p.cx, p.cy - 2)) this.seen = 120; }
    return (this.seen = (this.seen || 0) - 1) > 0;
  }
  update() {
    if (this.flash) this.flash--;
    this.t++;
    const p = Game.player;
    const dx = p.cx - this.cx, dy = (p.cy - 4) - this.cy, d = Math.hypot(dx, dy) || 1;
    if (this.kbT > 0) { this.kbT--; this.vx *= .9; this.vy *= .9; }
    else if (this.swoopT > 0) { this.swoopT--; } // rasante: segue em linha reta
    else if ((this.minion || (d < 130 && this.eyes(p))) && p.state === 'normal') {
      // ziguezague em volta do caminho (mais difícil de acertar) e rasante quando chega perto
      const wv = Math.sin(this.t * .12 + this.seed) * .05;
      this.vx += dx / d * .07 - dy / d * wv; this.vy += dy / d * .07 + dx / d * wv;
      this.scd = (this.scd ?? 60) - 1;
      if (!this.minion && d < 70 && this.scd <= 0) { this.swoopT = 18; this.scd = 110 + Math.random() * 60; this.vx = dx / d * 2.6; this.vy = dy / d * 2.6; }
    }
    else {
      this.vx += (this.hx - this.x) * .002;
      this.vy += (this.hy + Math.sin(this.t * .05) * 4 - this.y) * .004;
    }
    const max = this.kbT > 0 ? 4 : this.swoopT > 0 ? 2.6 : 1.1 + this.tier * .03, sp = Math.hypot(this.vx, this.vy);
    if (sp > max) { this.vx *= max / sp; this.vy *= max / sp; }
    this.vx *= .99; this.vy *= .99;
    moveBody(this);
  }
  draw(c, X, Y, f) { Art.flyer(c, this, X, Y, f); }
}

// ---------- criaturas das áreas altas (Nv 24+) ----------
// Grilo-Saltador: agacha e salta na direção do Andarilho
class Hopper extends Enemy {
  constructor(tx, ty, tier = 7) {
    super(tx * T + 1, (ty + 1) * T - 10, 14, 10, Math.round(22 * hpTier(tier)), 'hopper');
    this.tier = tier;
    this.dir = Math.random() < .5 ? -1 : 1;
    this.cd = 40 + Math.random() * 60;
    const pal = CRAWLER_PAL[tier - 1] || CRAWLER_PAL[0];
    this.colors = [pal[1], pal[2], '#2a1a12'];
    this.loot = Math.round(3.6 * tierMul(tier, 1.7));
    this.xp = Math.round(5 * tierMul(tier, 1.6));
  }
  get crouch() { return this.onGround && this.kbT === 0 && this.cd < 14; }
  onHurt(dir) { this.kbT = 8; this.vx = dir * 2.4; this.vy = -1.5; }
  update() {
    if (this.flash) this.flash--;
    this.vy = Math.min(this.vy + GRAV, MAXFALL);
    // visão (pedido do usuário): enxergou o jogador, vai atrás pulando em cima dele
    const p = Game.player, sees = this.seesPlayer(160);
    if (sees) { if (!this.aggro) { FX.num(this.cx, this.y - 4, '!', '#ffcc33'); this.cd = Math.min(this.cd, 18); } this.aggro = 90; }
    else if (this.aggro > 0) this.aggro--;
    if (this.kbT > 0) { this.kbT--; this.vx *= .85; }
    else if (this.onGround) {
      this.vx = 0;
      const dx = p.cx - this.cx;
      if (this.aggro > 0) {
        if (Math.abs(dx) > 3) this.dir = Math.sign(dx);
        // entre um pulo e outro anda na direção dele (sem cair da beirada)
        if (this.cd > 14 && Math.abs(dx) > 10 && !this.blockedAhead(this.dir)) this.vx = this.dir * .6;
      }
      if (--this.cd <= 0) {
        if (this.aggro > 0) {
          // pulo medido para cair em cima do jogador (tempo de voo ~28 quadros)
          this.vx = this.dir * Math.min(2.4, Math.max(.8, Math.abs(dx) / 28));
          this.vy = -4.2;
          this.cd = 32 + Math.random() * 16 - this.tier * .5;
        } else {
          this.vx = this.dir * 1.1;
          this.vy = -3.2;
          this.cd = 55 + Math.random() * 40 - this.tier;
        }
      }
    }
    moveBody(this);
    if (this.hitWall) { this.dir *= -1; this.vx = -this.vx; }
  }
  draw(c, X, Y, f) { Art.hopper(c, this, X, Y, f); }
}

// Vespa-Lança: paira, vibra (aviso) e dispara em linha reta
class Wasp extends Enemy {
  constructor(tx, ty, tier = 8) {
    super(tx * T + 2, ty * T + 3, 12, 9, Math.round(14 * hpTier(tier)), 'wasp');
    this.tier = tier; this.ghost = true;
    this.hx = this.x; this.hy = this.y; this.t = Math.random() * 100;
    this.state = 'hover'; this.st = 0; this.facing = 1;
    if (World.room) {
      let fy = ty + 1;
      while (fy < ty + 20 && !World.isSolid(tx, fy) && !World.isOneWay(tx, fy)) fy++;
      if (fy < ty + 20) this.hy = this.y = fy * T - 26;
    }
    const pal = FLYER_PAL[tier - 1] || FLYER_PAL[0];
    this.colors = [pal[0], pal[1], '#ffd23a'];
    this.loot = Math.round(4.4 * tierMul(tier, 1.7));
    this.xp = Math.round(6 * tierMul(tier, 1.6));
  }
  onHurt(dir) { this.kbT = 12; this.vx = dir * 3.2; this.vy = -1; this.state = 'rest'; this.st = 10; }
  update() {
    if (this.flash) this.flash--;
    this.t++;
    const p = Game.player;
    const dx = p.cx - this.cx, dy = (p.cy - 2) - this.cy, d = Math.hypot(dx, dy) || 1;
    let max = 1.2;
    if (this.kbT > 0) { this.kbT--; this.vx *= .9; this.vy *= .9; max = 4; }
    else if (this.state === 'hover') {
      if (d < 160 && p.state === 'normal') {
        this.facing = Math.sign(dx) || 1;
        const gx = p.cx - this.facing * 46 - this.cx, gy = p.cy - 16 - this.cy;
        const gd = Math.hypot(gx, gy) || 1;
        this.vx += gx / gd * .08; this.vy += gy / gd * .08;
        if (d < 100 && ++this.st > 45) { this.state = 'wind'; this.st = 0; }
      } else {
        this.vx += (this.hx - this.x) * .002;
        this.vy += (this.hy + Math.sin(this.t * .05) * 4 - this.y) * .004;
      }
    } else if (this.state === 'wind') {
      this.vx *= .8; this.vy *= .8; this.facing = Math.sign(dx) || this.facing;
      if (++this.st >= 26) { this.state = 'dash'; this.st = 0; this.vx = dx / d * 3.8; this.vy = dy / d * 3.8; }
      max = 1;
    } else if (this.state === 'dash') {
      max = 3.8;
      if (++this.st > 16 || this.hitWall) { this.state = 'rest'; this.st = 0; }
    } else {
      // depois do ataque recua um pouco antes de tentar de novo
      this.vx = this.vx * .9 - Math.sign(dx) * .05; this.vy = this.vy * .9 - .03;
      if (++this.st > 50) { this.state = 'hover'; this.st = 0; }
    }
    const sp = Math.hypot(this.vx, this.vy);
    if (sp > max) { this.vx *= max / sp; this.vy *= max / sp; }
    moveBody(this);
  }
  draw(c, X, Y, f) { Art.wasp(c, this, X, Y, f); }
}

// Golem de Musgo: lento e resistente, rende bem mais
class Golem extends Enemy {
  constructor(tx, ty, tier = 9) {
    super(tx * T - 1, (ty + 1) * T - 16, 18, 16, Math.round(55 * hpTier(tier)), 'golem');
    this.tier = tier;
    this.dir = Math.random() < .5 ? -1 : 1;
    const pal = CRAWLER_PAL[tier - 1] || CRAWLER_PAL[0];
    this.colors = ['#6a6a72', '#3f8a2c', pal[2]];
    this.loot = Math.round(8 * tierMul(tier, 1.7));
    this.xp = Math.round(10 * tierMul(tier, 1.6));
  }
  onHurt(dir) { this.kbT = 4; this.vx = dir * 1.2; }
  update() {
    if (this.flash) this.flash--;
    const walk = .32 + this.tier * .015, p = Game.player;
    this.scd = (this.scd ?? 90 + Math.random() * 90) - 1;
    if (this.kbT > 0) { this.kbT--; this.vx *= .8; }
    else if (this.windT > 0) {
      // levanta os braços e treme antes do pisão (aviso)
      this.vx = 0;
      if (Game.frame % 4 === 0) FX.parts.push({ x: this.x + Math.random() * this.w, y: this.y + this.h, vx: 0, vy: -.7, life: 18, max: 18, size: 1, color: '#8fd06a', grav: 0, drag: 1 });
      if (--this.windT === 0 && this.onGround) {
        const fy = this.y + this.h, o = { h: 8, c1: '#6a6a72', c2: '#8fd06a' };
        const a = new Wave(this.x - 10, fy, -1, 1.7, o), b = new Wave(this.x + this.w + 1, fy, 1, 1.7, o);
        a.life = b.life = 55; Game.projectiles.push(a, b);
        FX.burst(this.cx, fy - 2, 14, ['#6a6a72', '#8fd06a', '#c8b48a'], { speed: 2, life: 24 });
        Game.shake = Math.max(Game.shake || 0, 3); Sfx.play('kill');
      }
    } else {
      this.vx = this.groundAI(120, walk, walk * 1.7);
      if (this.aggro > 0 && this.onGround && this.scd <= 0 && Math.abs(p.cx - this.cx) < 100 && Math.abs(p.cy - this.cy) < 24 && this.seesPlayer(110)) {
        this.windT = 34; this.scd = 220 + Math.random() * 100;
      }
    }
    this.vy = Math.min(this.vy + GRAV, MAXFALL);
    moveBody(this);
    if (this.kbT === 0 && !(this.aggro > 0)) {
      // degrau de 1 bloco: sobe pulando também na patrulha (antes só subia correndo atrás do herói e, quando
      // desistia no meio da escada, travava no degrau seguinte; pedido do usuário)
      if (this.hitWall) { if (!this.onGround) { /* no meio do pulo do degrau: segue em frente */ } else if (this.canStep(this.dir)) this.vy = -3.9; else this.dir *= -1; }
      else if (this.onGround) {
        if (this.blockedAhead(this.dir) && !this.lidJump(this.dir)) this.dir *= -1; // buraco, espinho ou porta à frente (a passagem aberta ele pula)
      }
    }
  }
  draw(c, X, Y, f) { Art.golem(c, this, X + (this.windT > 0 ? (f % 2 ? 1 : -1) : 0), Y - (this.windT > 0 && this.windT < 10 ? 1 : 0), f); }
}

// coletáveis
class Coin {
  constructor(x, y, value = 1, gold = false) {
    this.gold = gold;
    this.x = x; this.y = y; this.w = 4; this.h = 4; this.value = value; this.t = 0; this.dead = false;
    const a = Math.random() * Math.PI * 2, s = 1.5 + Math.random() * 2;
    this.vx = Math.cos(a) * s; this.vy = Math.sin(a) * s - 1.5; // pequena explosão ao sair do inimigo
  }
  // os fragmentos voam sozinhos até o personagem (atravessam paredes)
  update() {
    this.t++;
    const p = Game.player;
    const dx = p.cx - 2 - this.x, dy = p.cy - 2 - this.y, d = Math.hypot(dx, dy) || 1;
    if (this.t < 10 || p.state === 'dead' || p.state === 'hazard') {
      this.vx *= .88; this.vy *= .88;
    } else {
      const sp = Math.min(8, 1.5 + (this.t - 10) * .25);
      this.vx += (dx / d * sp - this.vx) * .35;
      this.vy += (dy / d * sp - this.vy) * .35;
    }
    this.x += this.vx; this.y += this.vy;
    // rastro de quadradinhos só no dourado (o azul agora é a chama das partículas de morte)
    if (this.t % 2 === 0 && (this.gold || typeof Souls === 'undefined' || !Souls.ready)) FX.parts.push({ x: this.x + 2, y: this.y + 2, vx: 0, vy: 0, life: this.gold ? 16 : 10, max: this.gold ? 16 : 10, size: 1, color: this.gold ? '#ffd23a' : '#4a8cff', grav: 0, drag: 1, glow: true });
    if (this.t > 10 && (d < 7 || overlap(this, p)) && p.state !== 'dead') {
      this.dead = true; this.collect();
      if (!this.gold && typeof Souls !== 'undefined') Souls.pop(this.x + 2, this.y + 2); // vira brilho ao pegar
      Sfx.play('coin');
    }
    if (this.t > 60 * 10) { this.dead = true; this.collect(); } // nunca perde fragmento
  }
  collect() {
    if (this.gold) { gainGold(this.value); Sfx.play('relic'); } else gainFrags(this.value);
  }
  draw(c, X, Y, f) {
    if (this.gold) Art.goldCoin(c, X, Y, f + this.x);
    else if (typeof Souls !== 'undefined' && Souls.ready) Souls.flame(c, X, Y, this.t, Math.floor(this.x)); // chama azul (partículas de morte)
    else Art.coin(c, X, Y, f + this.x);
  }
}

// ---------------- Jogo ----------------
const Game = {
  mode: 'title', player: new Player(), enemies: [], projectiles: [], shots: [], pickups: [], props: [], spawners: [], boss: null, arena: null,
  cam: { x: 0, y: 0 }, shake: 0, hitstop: 0, flash: 0, frame: 0,
  fade: { a: 0, phase: null, cb: null },

  newGame() {
    S = defaultSave();
    if (Cls.caster()) mageKit(S);
    Store.set('musgo_online', SLOT || '');
    ensureWeek();
    Session.reset();
    this.arena = null; this.walk = null;
    this.player.reset();
    this.enterRoom('clareira', { spawn: true });
    this.mode = 'play';
    writeSave();
    UI.dirty = true; UI.full = true;
    setTimeout(() => UI.toast(`O modo AUTO está ligado: o ${Cls.def().name} caça sozinho`, 'info'), 1200);
    setTimeout(() => UI.toast('Aperte qualquer tecla de jogo para assumir o controle', 'info'), 4200);
  },
  continueGame() {
    const s = readSave();
    if (!s) return this.newGame();
    S = s;
    const away = (Date.now() - (S.lastSeen || Date.now())) / 1000;
    ensureWeek();
    Session.reset();
    this.arena = null; this.walk = null;
    this.player.reset();
    const room = S.auto && ROOMS[S.hunt] ? S.hunt : S.bench.room;
    this.enterRoom(room, S.auto ? { spawn: true } : { bench: true });
    this.mode = 'play';
    UI.dirty = true; UI.full = true;
    // só o personagem que estava conectado continua farmando enquanto o jogo fica fechado;
    // quem foi trocado por outro personagem fica parado (pedido do usuário)
    const on = Store.get('musgo_online'), earn = on === null ? SLOT === Store.get('musgo_last_cls') : on === SLOT;
    Store.set('musgo_online', SLOT);
    if (earn) this.applyOffline(away);
  },

  // ----- ganhos offline -----
  estimateRate(room, d = 0) {
    const r = S.rates[huntKey(room, d)];
    if (r && r.t > 120) return r;
    const tier = huntTier(room, d), kills = 300, up = tierMul(tier, 1.6) / tierMul(ROOMS[room].tier || 1, 1.6);
    return {
      frags: kills * 3.5 * tierMul(tier, 1.7) * Stats.fragMult(),
      xp: (ROOMS[room].xpRange ? (ROOMS[room].xpRange[0] + ROOMS[room].xpRange[1]) / 2 * up : kills * 4.5 * tierMul(tier, 1.6) * (ROOMS[room].xpMul || 1)) * Stats.xpMult(),
    };
  },
  applyOffline(secs) {
    if (!S.auto || secs < 60 || !ROOMS[S.hunt]) return;
    const s = Math.min(secs, OFFLINE_CAP_H * 3600);
    const r = this.estimateRate(S.hunt, S.huntD || 0);
    const f = Math.floor(r.frags * s / 3600 * OFFLINE_EFF), x = Math.floor(r.xp * s / 3600 * OFFLINE_EFF);
    const lv0 = S.level;
    S.frags += f; S.stats.fragsEarned += f;
    gainXP(x, true);
    this.player.hp = Stats.maxHp();
    writeSave();
    const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
    this.mode = 'popup';
    UI.popup({
      sub: 'Enquanto você esteve fora', icon: '🌙',
      title: `${h ? h + 'h ' : ''}${m}min caçando em ${huntName(S.hunt, S.huntD || 0)}`,
      desc: `+◆ ${fmt(f)} fragmentos\n+${fmt(x)} XP${S.level > lv0 ? `\nNível ${lv0} → ${S.level}` : ''}${secs > s ? `\n(limite de ${OFFLINE_CAP_H}h de ganhos offline)` : ''}`,
    });
  },

  // ----- salas -----
  enterRoom(id, entry) {
    World.load(id);
    const def = World.room;
    if (!def.arena) S.visited[id] = true;
    if (HUNTS.includes(id)) { if (id !== S.hunt) S.huntD = 0; S.hunt = id; }
    const keep = entry.keep ? this.spawners : null; // renascer no mesmo mapa: os bichos ficam como estavam
    this.enemies = []; this.projectiles = []; this.shots = []; this.pickups = []; this.props = []; this.spawners = []; this.boss = null;
    FX.clear();
    this.spawnPoint = null;
    for (const e of World.ents) {
      const X = e.tx * T, Y = e.ty * T;
      switch (e.ch) {
        case 'c': case 'f': case 's': case 'v': case 'g': {
          const old = keep && keep.find(o => o.ch === e.ch && o.tx === e.tx && o.ty === e.ty);
          if (old) { this.spawners.push(old); if (old.e && !old.e.dead) this.enemies.push(old.e); break; }
          const sp = { ch: e.ch, tx: e.tx, ty: e.ty, e: null, timer: 0 };
          this.spawnEnemy(sp);
          this.spawners.push(sp);
          break;
        }
        case 'K': if (this.arena && !this.arena.over) this.enemies.push(this.boss = makeBoss(def.boss, e.tx, e.ty)); break;
        // bancos e pedras de lore foram tirados dos mapas (pedido do usuário, 2026-12-07);
        // sem banco, renascer e "continuar" usam o ponto de entrada da sala
        case 'B': case 'L': break;
        case 'D': if (!S.abilities.dash) this.props.push({ type: 'relic', ability: 'dash', x: X + 8, y: Y + 6 }); break;
        case 'o': {
          const key = `${id}:${e.tx}:${e.ty}`;
          if (!S.flags[key]) this.props.push({ type: 'stash', key, x: X, y: Y });
          break;
        }
        case 'P': this.spawnPoint = { x: X + 3, y: Y + T - 14 }; break;
      }
    }
    if (def.spawn) this.spawnPoint = { x: def.spawn[0] * T + 3, y: (def.spawn[1] + 1) * T - 14 };
    if (!this.spawnPoint) this.spawnPoint = { x: 2 * T, y: 2 * T };
    if (S.echo && S.echo.room === id) this.props.push({ type: 'echo', x: S.echo.x, y: S.echo.y });

    const p = this.player;
    p.vx = 0; p.vy = 0; p.dashT = 0; p.kbT = 0; p.atkT = 0; p.dropT = 0;
    if (entry.door) this.placeAtDoor(entry.door);
    else if (entry.bench) {
      const b = this.props.find(o => o.type === 'bench');
      if (b) { p.x = b.x + 7; p.y = b.y + T - p.h; } else { p.x = this.spawnPoint.x; p.y = this.spawnPoint.y; }
    } else { p.x = this.spawnPoint.x; p.y = this.spawnPoint.y; }
    p.doorLock = true;
    p.lastSafe = { x: p.x, y: p.y };
    Bot.onRoom();
    this.snapCam();
    UI.area(def.name);
    UI.dirty = true;
    writeSave();
  },

  // dificuldade da hunt em que o jogador está agora (0 fora de hunt ou em outra sala)
  huntD() { return !this.arena && World.id === S.hunt && HUNTS.includes(World.id) ? (S.huntD || 0) : 0; },

  spawnEnemy(sp) {
    const tier = World.room.tier || 1;
    const C = { c: Crawler, f: Flyer, s: Hopper, v: Wasp, g: Golem }[sp.ch] || Crawler;
    sp.e = new C(sp.tx, sp.ty, tier);
    if (World.room.xpMul) sp.e.xp = Math.round(sp.e.xp * World.room.xpMul);
    // Médio/Difícil: a mesma criatura (mesmo jeito de andar), com vida, dano e recompensa de um degrau de força maior
    const hd = this.huntD();
    if (hd) {
      const e = sp.e, tE = tier + HUNTS.length * hd;
      e.hp = e.maxHp = Math.round(e.maxHp * hpTier(tE) / hpTier(tier));
      e.xp = Math.round(e.xp * tierMul(tE, 1.6) / tierMul(tier, 1.6));
      e.loot = Math.round(e.loot * tierMul(tE, 1.7) / tierMul(tier, 1.7));
      e.contactDmg = HUNT_DIFFS[hd].dmg; e.hd = hd;
    }
    if (!this.arena && HUNTS.includes(World.id)) { const r = rollRare(); if (r) makeRare(sp.e, r); }
    sp.e.home = { x: sp.e.x, y: sp.e.y }; // onde nasceu: volta para cá se cair num poço de porta
    sp.timer = 0;
    this.enemies.push(sp.e);
  },

  placeAtDoor(d) {
    const p = this.player, cells = World.doors[d];
    if (!cells) { p.x = this.spawnPoint.x; p.y = this.spawnPoint.y; return; }
    const xs = cells.map(c => c.x), ys = cells.map(c => c.y);
    const minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
    if (minx === 0 && maxy > miny) { p.x = T + 6; p.y = (maxy + 1) * T - p.h; p.facing = 1; }
    else if (maxx === World.w - 1 && maxy > miny) { p.x = (World.w - 1) * T - p.w - 6; p.y = (maxy + 1) * T - p.h; p.facing = -1; }
    else if (miny === 0) { p.x = (minx + maxx + 1) * T / 2 - p.w / 2; p.y = (maxy + 1) * T + 2; p.vy = 1; }
    else {
      // entrando por baixo: procura chão firme ao lado da abertura
      for (let dist = 0; dist < 12; dist++) {
        for (const s of [-1, 1]) {
          const tx = s < 0 ? minx - 1 - dist : maxx + 1 + dist;
          for (let ty = miny - 1; ty >= miny - 4; ty--) {
            if (World.at(tx, ty) === '.' && (World.isSolid(tx, ty + 1) || World.isOneWay(tx, ty + 1)) && World.at(tx, ty - 1) !== '#') {
              p.x = tx * T + 3; p.y = (ty + 1) * T - p.h; p.vy = -2.5; p.facing = s;
              return;
            }
          }
        }
      }
      p.x = (minx + maxx) / 2 * T; p.y = (miny - 2) * T; p.vy = -6;
    }
  },

  // veneno roxo por cima dos espinhos (pedido do usuário): brilho, gosma ondulando nas pontas,
  // gotas escorrendo e bolhas subindo
  drawPoison(c, cx, cy, f) {
    const rnd = k => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
    c.save();
    for (const s of World.spikes) {
      const X = s.x * T - cx, Y = s.y * T - cy;
      if (X < -T || X > VIEW_W || Y < -T * 2 || Y > VIEW_H) continue;
      const L = World.at(s.x - 1, s.y) === '^', R = World.at(s.x + 1, s.y) === '^';
      // brilho roxo
      c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(X + T / 2, Y + 10, 1, X + T / 2, Y + 10, 15);
      g.addColorStop(0, 'rgba(170,70,255,' + (.32 + .08 * Math.sin(f * .07 + s.x)) + ')'); g.addColorStop(1, 'rgba(120,30,200,0)');
      c.fillStyle = g; c.fillRect(X - 8, Y - 6, T + 16, T + 10);
      // gosma: faixa ondulada cobrindo as pontas
      c.globalCompositeOperation = 'source-over';
      const top = k => Y + 8 + Math.sin(f * .06 + (s.x * T + k) * .45) * .9;
      const x0 = X + (L ? 0 : 2), x1 = X + T - (R ? 0 : 2);
      c.beginPath(); c.moveTo(x0, Y + 12.5);
      for (let k = 0; k <= x1 - x0; k++) c.lineTo(x0 + k, top(x0 - X + k));
      c.lineTo(x1, Y + 12.5); c.closePath();
      const gg = c.createLinearGradient(0, Y + 7, 0, Y + 13);
      gg.addColorStop(0, 'rgba(205,120,255,.9)'); gg.addColorStop(.4, 'rgba(140,45,210,.82)'); gg.addColorStop(1, 'rgba(70,15,120,.55)');
      c.fillStyle = gg; c.fill();
      // brilho na superfície
      c.beginPath(); for (let k = 0; k <= x1 - x0; k++) { const yy = top(x0 - X + k) + .3; k ? c.lineTo(x0 + k, yy) : c.moveTo(x0, yy); }
      c.strokeStyle = 'rgba(240,200,255,.7)'; c.lineWidth = .5; c.stroke();
      // gotas escorrendo
      for (let i = 0; i < 2; i++) {
        const per = 70 + rnd(s.x * 7 + i) * 60, t = ((f + rnd(s.x * 3 + i) * per) % per) / per;
        const dx = X + 3 + rnd(s.x * 11 + i) * (T - 6), dy = Y + 11 + t * 4;
        c.globalAlpha = t < .85 ? .85 : (1 - t) * 5.6;
        c.fillStyle = '#a040e8'; c.beginPath(); c.ellipse(dx, dy, .8, 1 + t * .8, 0, 0, 6.29); c.fill();
      }
      c.globalAlpha = 1;
      // bolhas subindo
      for (let i = 0; i < 3; i++) {
        const per = 50 + rnd(s.x * 5 + i * 13) * 50, cyc = Math.floor((f + rnd(s.x + i * 7) * per) / per), t = ((f + rnd(s.x + i * 7) * per) % per) / per;
        const bx = X + 2 + rnd(cyc * 3.3 + s.x + i) * (T - 4) + Math.sin(t * 6 + i) * .8, by = Y + 8 - t * 12, a = Math.sin(Math.PI * t) * .9;
        if (!(typeof VFX !== 'undefined' && VFX.dot(c, bx, by, '#b850ff', 3 + t * 1.5, a, s.x + i))) {
          c.globalAlpha = a; c.strokeStyle = '#d090ff'; c.lineWidth = .4; c.beginPath(); c.arc(bx, by, .7 + t * .6, 0, 6.29); c.stroke(); c.globalAlpha = 1;
        }
      }
    }
    c.restore();
  },

  snapCam() { this.updateCam(true); },
  updateCam(snap) {
    const p = this.player;
    const rw = World.w * T, rh = World.h * T;
    let tx = p.cx - VIEW_W / 2 + p.facing * 22, ty = p.cy - VIEW_H / 2 - 12;
    tx = rw <= VIEW_W ? (rw - VIEW_W) / 2 : Math.max(0, Math.min(rw - VIEW_W, tx));
    ty = rh <= VIEW_H ? (rh - VIEW_H) / 2 : Math.max(0, Math.min(rh - VIEW_H, ty));
    if (snap) { this.cam.x = tx; this.cam.y = ty; }
    else { this.cam.x += (tx - this.cam.x) * .1; this.cam.y += (ty - this.cam.y) * .12; }
  },

  transition(cb) {
    if (this.fade.phase) return;
    this.fade = { a: 0, phase: 'out', cb };
  },

  // viagem rápida (painel Hunts)
  travel(id, manual = true, d = 0) {
    if (this.arena) return UI.toast('Termine ou abandone a luta contra o chefe primeiro', 'warn');
    if (S.level < huntLevel(id, d)) return UI.toast(`Requer nível ${huntLevel(id, d)}`, 'warn');
    if (this.fade.phase) return; // já está trocando de sala
    // escolher à mão uma área abaixo da melhor "fixa" a caçada ali
    if (manual) { const b = bestHuntD(); S.huntPinned = ladderIdx(id, d) < ladderIdx(b.id, b.d); }
    this.walk = null;
    Sfx.play('door');
    this.transition(() => { S.hunt = id; S.huntD = d; this.player.state = 'normal'; this.enterRoom(id, { spawn: true }); });
    UI.full = true;
  },

  // idle: vai sozinho para a melhor área liberada
  checkAdvance() {
    if (!S.auto || !S.autoAdvance || S.huntPinned || this.arena || this.fade.phase) return;
    if (!Bot.controlling() || this.player.state !== 'normal') return;
    // pega a relíquia da sala (ex.: Dash no Santuário) antes de avançar
    if (this.props.some(o => o.type === 'relic' && !o.gone)) return;
    const best = bestHuntD();
    const cur = HUNTS.includes(World.id) ? World.id : S.hunt;
    const curD = HUNTS.includes(World.id) ? this.huntD() : (S.huntD || 0);
    if (ladderIdx(best.id, best.d) > ladderIdx(cur, curD)) {
      if (this.walk && this.walk.id === best.id && this.walk.d === best.d) return; // já está indo
      // vai andando, sala por sala, até a porta do próximo mapa (pedido do usuário);
      // trocar de dificuldade não tem porta: aí viaja direto, como antes
      if (best.d === curD && Bot.doorToward(World.id, best.id)) {
        this.walk = { id: best.id, d: best.d };
        UI.toast(`Indo a pé para ${huntName(best.id, best.d)} (Nv. ${huntLevel(best.id, best.d)}+)`, 'gold');
        return;
      }
      UI.toast(`Avançando para ${huntName(best.id, best.d)} (Nv. ${huntLevel(best.id, best.d)}+)`, 'gold');
      this.travel(best.id, false, best.d);
    } else this.walk = null;
  },

  // ----- chefes semanais -----
  enterBoss(id, diff = 0) {
    ensureWeek();
    const def = BOSSES[id], D = BOSS_DIFFS[diff], key = bossKey(id, diff);
    if (this.arena) return UI.toast('Você já está numa arena', 'warn');
    if (!bossUnlocked(id, diff)) return UI.toast(`Vença ${def.name} no ${BOSS_DIFFS[diff - 1].name} para liberar o ${D.name}`, 'warn');
    if (S.weekly.done[key]) return UI.toast(`${def.name} (${D.name}) já foi derrotado esta semana`, 'warn');
    if (this.player.state !== 'normal' && this.player.state !== 'rest') return;
    S.weekly.tries = S.weekly.tries || {}; S.weekly.tries[key] = (S.weekly.tries[key] || 0) + 1; // só conta como feito ao vencer
    this.arena = { id, diff, over: false, endT: 0, won: false }; this.walk = null;
    writeSave();
    Sfx.play('door');
    this.transition(() => {
      this.player.state = 'normal';
      this.player.hp = Stats.maxHp();
      this.enterRoom(def.arena, { spawn: true });
      UI.toast(`Tentativa ${S.weekly.tries[key]} · ${def.name} · ${D.name}`, 'gold');
    });
    UI.dirty = true;
  },
  bossDefeated(b) {
    const def = BOSSES[b.kind];
    const a = this.arena;
    if (a) { a.over = true; a.won = true; a.endT = 260; }
    const di = (a && a.diff) || 0, D = BOSS_DIFFS[di];
    ensureWeek(); S.weekly.done[bossKey(b.kind, di)] = true; // concluído só ao matar o chefe
    if (di) { S.bossKillsD = S.bossKillsD || {}; S.bossKillsD[bossKey(b.kind, di)] = (S.bossKillsD[bossKey(b.kind, di)] || 0) + 1; }
    World.locked = false;
    UI.bossBar(false);
    // chefe morto: só uma tremidinha leve de ~1 s que vai sumindo (pedido do usuário)
    this.hitstop = 10; this.shake = 6; this.shakeDecay = .94;
    { const rc = ringDeathColors(); FX.burst(b.cx, b.cy, 70, rc || b.colors, { speed: 4, life: 60, glow: !!rc }); }
    Sfx.play('relic');
    const firstKill = !S.bossKills[b.kind];
    S.bossKills[b.kind] = (S.bossKills[b.kind] || 0) + 1;
    S.stats.kills++; Session.kills++;
    S.bestiary[b.kind] = (S.bestiary[b.kind] || 0) + 1;
    this.dropCoins(b.cx, b.cy, 40); // efeito visual; o valor real vem abaixo
    for (const c of this.pickups) c.value = 0;
    const fr = def.frags * D.reward, xp = def.xp * D.reward * Stats.xpMult();
    gainFrags(fr);
    if (D.gold) gainGold(D.gold);
    const lv0 = S.level;
    gainXP(xp);
    let extra = '';
    if (firstKill && def.first) {
      if (def.first.ability) { S.abilities[def.first.ability] = true; extra = `\n\nNova habilidade: ${ABILITIES[def.first.ability].icon} ${ABILITIES[def.first.ability].name}\n${ABILITIES[def.first.ability].desc}`; }
      if (def.first.item) { S.items[def.first.item] = true; extra = `\n\nItem raro: ${ITEMS[def.first.item].icon} ${ITEMS[def.first.item].name}\n${ITEMS[def.first.item].desc}`; }
    }
    const ch = Quests.bossDone(b.kind, a || { fightT: 0, hurt: 1, heals: 1 });
    const drop = Gear.onBoss(b);
    extra += `\n\nEquipamento: ${GEAR_SLOTS[drop.slot].icon} ${drop.name} (${RARITIES[drop.r].name})`;
    if (ch.done.length) extra += `\n\nDesafios cumpridos:\n${ch.done.join('\n')}`;
    writeSave();
    UI.popup({
      sub: `Chefe semanal derrotado · ${D.name}`, icon: def.icon, title: def.name,
      desc: `Tempo: ${ch.secs.toFixed(1)}s · Dano sofrido: ${fmt((a && a.hurt) || 0)}\n+◆ ${fmt(fr)} fragmentos${D.gold ? ` · +${D.gold} ✦` : ''}\n+${fmt(xp)} XP${S.level > lv0 ? ` · Nível ${S.level}!` : ''}${extra}`,
    });
    this.mode = 'popup';
    UI.dirty = true;
  },
  leaveArena(msg) {
    this.arena = null;
    UI.bossBar(false);
    this.transition(() => {
      const p = this.player;
      p.reset();
      this.enterRoom(S.hunt || 'clareira', { spawn: true });
      if (msg) UI.toast(msg, 'info');
    });
  },

  dropCoins(x, y, n) {
    let left = n;
    const chunk = Math.max(1, Math.ceil(n / 10));
    while (left > 0) { const v = Math.min(left, chunk); this.pickups.push(new Coin(x, y, v)); left -= v; }
  },

  // o: { mult, dir, ranged, noSoul, angle } (flechas e orbes passam opções)
  hitEnemy(e, o = {}) {
    const p = this.player;
    const base = Stats.dmg();
    const crit = Math.random() < Stats.crit() + (o.critAdd || 0); // critAdd: Chuva de Flechas
    const mult = o.mult !== undefined ? o.mult : (p.meleeMult || 1);
    const dmg = Math.max(1, Math.round((base + Math.floor(Math.random() * 3) - 1) * mult)) * (crit ? 2 : 1);
    const dir = o.dir !== undefined ? o.dir : p.atkDir === 'fwd' ? p.facing : Math.sign(e.cx - p.cx) || p.facing;
    e.hurt(dmg, dir);
    Rings.onHit(e, dmg, o);
    S.stats.damage += dmg; S.stats.hits++; Session.damage += dmg;
    // sem ganho de Essência por acerto (pedido do usuário): Essência vem das poções e do anel sombrio
    FX.num(e.cx + (Math.random() - .5) * 8, e.y - 2, (crit ? 'CRÍTICO ' : '') + '-' + dmg, crit ? '#ffb347' : undefined);
    FX.burst(e.cx, e.cy, 8, ['#ffffff', '#fff2b0', ...(e.colors || [])], { speed: 3, life: 18, angle: o.angle !== undefined ? o.angle : p.atkDir === 'up' ? -Math.PI / 2 : p.atkDir === 'down' ? Math.PI / 2 : (p.facing > 0 ? 0 : Math.PI), spread: 1.4, grav: .05 });
    this.hitstop = Math.max(this.hitstop, o.ranged ? (e.dead ? 3 : 1) : (e.dead ? 6 : 3)); this.shake = Math.max(this.shake, o.ranged ? 1 : 2);
    Sfx.play('hit');
    if (o.ranged) { UI.dirty = true; return; }
    if (p.atkDir === 'down') { p.vy = -4.8; p.canDouble = true; p.airDash = true; p.jumpHeld = false; }
    else if (p.atkDir === 'fwd' && !e.isBoss) { p.kbT = 5; p.vx = -p.facing * 1.8; }
    UI.dirty = true;
  },

  // nível da área atual: hunt (com Normal/Médio/Difícil), chefe da arena ou sala comum
  areaLevel() {
    if (this.arena && BOSSES[this.arena.id]) return BOSSES[this.arena.id].level || 1;
    const id = World.id;
    if (HUNTS.includes(id)) return huntLevel(id, this.huntD());
    return (ROOMS[id] && ROOMS[id].level) || 1;
  },
  // dano dos monstros cresce como a vida base: um golpe de "1 máscara" tira 20% da vida base de quem tem o nível da área
  dmgScale() { return (HP_BASE + HP_LEVEL * Math.max(0, this.areaLevel() - 1)) / HP_BASE; },

  hurtPlayer(srcX, dmg = 1) {
    const p = this.player;
    if (p.inv > 0 || p.state !== 'normal' && p.state !== 'rest') return;
    // escudo: chance de bloquear o golpe inteiro
    if (Math.random() < Stats.block()) {
      p.inv = 30; p.kbT = 6; p.vx = (p.cx < srcX ? -1 : 1) * 1.6;
      FX.burst(p.cx + (p.cx < srcX ? 6 : -6), p.cy, 10, ['#e8f4ff', '#9ab0c8'], { speed: 2, life: 18 });
      FX.num(p.cx, p.y - 10, 'BLOQUEIO', '#bfe8ff'); Sfx.play('hit');
      return;
    }
    p.state = 'normal';
    if (this.arena && !this.arena.over) dmg *= arenaDiff().dmg;
    dmg = Math.round(dmg * HP_UNIT * this.dmgScale()); // 1, 2, 3 "máscaras" em vida, crescendo com o nível da área
    if (typeof Skills !== 'undefined') dmg = Math.round(dmg * (1 - Skills.defense())); // Corte Giratório: defesa
    p.hp = Math.max(0, p.hp - dmg); FX.num(p.cx, p.y - 10, '-' + fmt(dmg), '#ff4a4a'); p.inv = 75; p.kbT = 14; p.dashT = 0; p.healT = 0;
    if (this.arena && !this.arena.over) this.arena.hurt = (this.arena.hurt || 0) + dmg;
    p.vx = (p.cx < srcX ? -1 : 1) * 2.6; p.vy = -3.2;
    this.hitstop = 8; this.shake = 7; this.flash = 1;
    FX.burst(p.cx, p.cy, 14, ['#0b0b14', '#ffffff', '#2a2540'], { speed: 3, life: 30 });
    Sfx.play('hurt');
    UI.dirty = true;
    if (p.hp <= 0) this.die();
  },

  hazard() {
    const p = this.player;
    if (p.state !== 'normal') return;
    const hz = Math.round(HP_UNIT * this.dmgScale());
    p.hp = Math.max(0, p.hp - hz); this.shake = 6; this.flash = 1; Sfx.play('hurt'); FX.num(p.cx, p.y - 10, '-' + fmt(hz), '#ff4a4a');
    if (this.arena && !this.arena.over) this.arena.hurt = (this.arena.hurt || 0) + hz;
    FX.burst(p.cx, p.cy, 14, ['#0b0b14', '#ffffff'], { speed: 3, life: 30 });
    UI.dirty = true;
    if (p.hp <= 0) return this.die();
    p.state = 'hazard'; p.hazT = 30; p.vx = p.vy = 0; p.dashT = 0;
    if (!p.lastSafe) p.lastSafe = { ...this.spawnPoint };
  },

  die() {
    const p = this.player;
    p.state = 'dead'; p.deadT = 110; p.vx = p.vy = 0; p.hp = 0;
    S.stats.deaths++; Session.deaths++;
    if (this.arena) {
      this.arena.over = true;
      UI.toast(`Derrotado por ${BOSSES[this.arena.id].name} (${arenaDiff().name}). Tente de novo na próxima semana!`, 'warn');
    } else if (S.frags > 0) {
      // o eco guarda os fragmentos (acumula se já existir um eco)
      const prev = S.echo && S.echo.room === World.id ? S.echo.frags : 0;
      if (S.echo && S.echo.room !== World.id) UI.toast(`O eco anterior (◆ ${fmt(S.echo.frags)}) se perdeu`, 'warn');
      const spot = p.lastSafe || { x: p.x, y: p.y };
      S.echo = { room: World.id, x: spot.x, y: spot.y - 4, frags: S.frags + prev };
      UI.toast(`Você deixou ◆ ${fmt(S.frags)} no seu eco. Toque nele para recuperar.`, 'warn');
      S.frags = 0;
    }
    UI.bossBar(false);
    writeSave();
  },

  respawn() {
    if (this.arena) return this.leaveArena('Você caiu! Pode tentar de novo no painel Bosses.');
    // renasce no começo do mesmo mapa e na mesma dificuldade em que morreu (pedido do usuário).
    // Painel Automação: "Voltar à hunt ao morrer" desligado, ou sem Poção de Vida → renasce na Clareira Musgosa
    let id = World.id, hd = this.huntD();
    const pots = (S.potions && S.potions.vida) || 0;
    if (id !== 'clareira' && (S.autoReturn === false || pots <= 0)) {
      id = 'clareira'; hd = 0; S.hunt = 'clareira'; S.huntD = 0;
      UI.toast(S.autoReturn === false ? 'Voltar à hunt desligado: você renasceu na Clareira Musgosa' : 'Sem Poção de Vida: você renasceu na Clareira Musgosa', 'warn');
    }
    this.transition(() => {
      const p = this.player;
      p.reset(); S.essence = 0;
      if (HUNTS.includes(id)) { S.hunt = id; S.huntD = hd; }
      this.enterRoom(id, { spawn: true, keep: World.id === id }); // os bichos continuam com a vida em que pararam (pedido do usuário)
      p.inv = 60;
    });
  },

  recall() {
    if (this.fade.phase) return;
    this.transition(() => {
      const p = this.player;
      p.x = this.spawnPoint.x; p.y = this.spawnPoint.y; p.vx = p.vy = 0; p.state = 'normal';
      this.snapCam();
    });
  },

  interact() {
    const p = this.player;
    if (!p.onGround || p.state !== 'normal') return;
    for (const o of this.props) {
      if (o.type === 'bench' && Math.abs(p.cx - (o.x + 12)) < 16 && Math.abs(p.y + p.h - (o.y + T)) < 4) {
        p.state = 'rest'; p.hp = Stats.maxHp(); p.x = o.x + 7; p.vx = 0;
        S.bench = { room: World.id };
        writeSave();
        Sfx.play('bench');
        FX.burst(o.x + 12, o.y - 10, 20, ['#ffd36a', '#fff4c0'], { speed: 1.5, life: 40, grav: -.02, glow: true });
        UI.toast('Descansando no banco · Jogo salvo', 'gold');
        UI.dirty = true;
        return;
      }
      if (o.type === 'lore' && Math.abs(p.cx - (o.x + 8)) < 18 && Math.abs(p.cy - (o.y + 8)) < 20) {
        this.mode = 'dialog';
        UI.dialog(o.text);
        return;
      }
    }
  },

  update() {
    this.frame++;
    S.stats.time += 1 / 60; Session.time += 1 / 60;
    if (this.frame % 600 === 0) writeSave();
    if (this.frame % 60 === 0) { ensureWeek(); Quests.ensure(); if (Cls.ranged() && S.autoAmmo && S.ammo < 40) Cls.autoAmmo(); if (S.autoBuy || S.attrAuto) autoSpend(); }
    // cronômetro da luta (desafios) e minutos de caçada (tarefa diária)
    if (this.arena && !this.arena.over && this.boss && this.boss.state !== 'sleep' && this.boss.state !== 'roar') this.arena.fightT = (this.arena.fightT || 0) + 1;
    if (!this.arena && HUNTS.includes(World.id) && S.daily && this.player.state === 'normal') { S.daily.huntT = (S.daily.huntT || 0) + 1; if (S.daily.huntT % 3600 === 0) Quests.prog('hunt'); }
    if (this.frame % 90 === 45 && this.mode === 'play') this.checkAdvance();
    if (this.mode === 'play') { potionAuto(); if (this.frame % 30 === 0) potionAutoBuy(); if (typeof Skills !== 'undefined') Skills.update(); }

    if (this.fade.phase) {
      if (this.fade.phase === 'out') { this.fade.a += .09; if (this.fade.a >= 1) { this.fade.a = 1; this.fade.cb && this.fade.cb(); this.fade.phase = 'in'; } }
      else { this.fade.a -= .07; if (this.fade.a <= 0) { this.fade.a = 0; this.fade.phase = null; } }
      if (this.fade.phase === 'out') return;
    }
    if (this.hitstop > 0) { this.hitstop--; return; }
    if (this.shake > 0) { this.shake *= this.shakeDecay || .85; if (this.shake < .3) { this.shake = 0; this.shakeDecay = 0; } }
    if (this.flash > 0) this.flash = Math.max(0, this.flash - .08);

    Bot.think();

    const p = this.player;
    if (Input.hit('up') && p.state === 'normal' && !Bot.controlling()) this.interact();
    p.update();
    Transform.tick();
    Rings.tickPlayer();

    const spd = this.arena ? arenaDiff().speed : 1;
    for (const e of this.enemies) {
      if (!Rings.tickEnemy(e)) e.update(); // anel: queimadura e lentidão
      // Difícil/Extreme: o chefe age mais rápido (atualizações extras)
      if (spd > 1 && e.isBoss && !e.dead) { e.spdAcc = (e.spdAcc || 0) + spd - 1; while (e.spdAcc >= 1 && !e.dead) { e.spdAcc--; e.update(); } }
      if (e.rare && this.frame % 4 === 0) FX.parts.push({ x: e.x + Math.random() * e.w, y: e.y + Math.random() * e.h, vx: 0, vy: -.4, life: 26, max: 26, size: 1, color: Math.random() < .5 ? e.colors[0] : e.colors[1], grav: 0, drag: 1, glow: true });
    }
    for (const pr of this.projectiles) pr.update();
    for (const sh of this.shots) sh.update();
    for (const c of this.pickups) c.update();
    FX.update();

    // combate
    const box = p.atkBox();
    if (box) {
      for (const e of this.enemies) if (!e.dead && !e.untargetable && !p.atkHit.has(e) && overlap(box, e)) { p.atkHit.add(e); this.hitEnemy(e); }
    }
    if (p.state === 'normal' && p.inv === 0) {
      const pb = insetBox(p, 1);
      for (const e of this.enemies) if (!e.dead && !e.noContact && overlap(pb, insetBox(e, 2))) { this.hurtPlayer(e.cx, e.contactDmg || 1); break; }
      for (const pr of this.projectiles) {
        if (pr.dead || pr.harmless) continue;
        const hb = pr.hitbox ? pr.hitbox() : pr;
        if (overlap(pb, hb)) { this.hurtPlayer(hb.x + hb.w / 2, pr.dmg || 1); break; }
      }
    }
    // quem anda no chão e cai num poço de porta (ou para fora do mapa) fica fora do alcance: volta para onde nasceu
    for (const e of this.enemies) {
      if (e.dead || e.ghost || !e.home || e.isBoss) continue;
      if (e.y > World.h * T || World.doorAt({ x: e.x, y: e.y, w: e.w, h: e.h + 2 })) { e.x = e.home.x; e.y = e.home.y; e.vx = e.vy = 0; e.kbT = 0; }
    }
    this.enemies = this.enemies.filter(e => !e.dead);
    this.projectiles = this.projectiles.filter(e => !e.dead);
    this.shots = this.shots.filter(e => !e.dead);
    this.pickups = this.pickups.filter(e => !e.dead);

    // inimigos renascem nas áreas de caça
    for (const sp of this.spawners) {
      if (!sp.e || sp.e.dead) {
        sp.timer++;
        const d = Math.hypot(p.cx - (sp.tx * T + 8), p.cy - (sp.ty * T + 8));
        if (sp.timer > 300 && d > 90) this.spawnEnemy(sp);
      }
    }

    // objetos tocáveis
    for (const o of this.props) {
      if (o.type === 'relic' && overlap(p, { x: o.x - 7, y: o.y - 7, w: 14, h: 14 }) && p.state === 'normal') {
        o.gone = true;
        S.abilities[o.ability] = true;
        writeSave();
        Sfx.play('relic');
        FX.burst(o.x, o.y, 40, o.ability === 'dash' ? ['#b9a0ff', '#ffffff'] : ['#a5e06a', '#ffffff'], { speed: 3, life: 50, grav: 0, glow: true });
        this.mode = 'popup';
        UI.popup({ sub: 'Nova habilidade', ...ABILITIES[o.ability], title: ABILITIES[o.ability].name });
        UI.dirty = true;
      }
      if (o.type === 'stash' && overlap(p, { x: o.x + 2, y: o.y + 2, w: 12, h: 14 })) {
        o.gone = true; S.flags[o.key] = true;
        const crate = Art.bgKey && !!Art.bgKey(World.id); // nas hunts do Normal é uma caixa: lascas de madeira
        FX.burst(o.x + 8, o.y + 8, 12, crate ? (Art.bgKey(World.id) === 'D' ? ['#ff7a2a', '#ffc060', '#2a1a14'] : ['#a0703a', '#e0b070', '#5a3a1a']) : ['#7fe0ff', '#ffffff'], { speed: 2, life: 25, glow: !crate });
        this.dropCoins(o.x + 8, o.y + 4, Math.round(5 * tierMul(World.room.tier, 1.7)));
      }
      if (o.type === 'echo' && overlap(p, { x: o.x, y: o.y, w: 12, h: 16 }) && p.state === 'normal') {
        o.gone = true;
        const f = S.echo.frags;
        S.echo = null;
        S.frags += f;
        UI.toast(`Eco recuperado · ◆ ${fmt(f)}`, 'gold');
        writeSave();
        FX.burst(o.x + 6, o.y + 8, 30, ['#e8e0ff', '#6a4ad8', '#0b0b14'], { speed: 3, life: 40, grav: 0, glow: true });
        Sfx.play('relic'); UI.dirty = true;
      }
    }
    this.props = this.props.filter(o => !o.gone);

    // fim de luta na arena
    if (this.arena && this.arena.over && this.arena.won && this.mode === 'play') {
      if (--this.arena.endT <= 0) this.leaveArena('De volta à caçada!');
    }

    // portas trancadas por nível: abrem sozinhas quando o herói alcança o nível
    for (const d in World.doors) {
      const need = World.doorNeed(d);
      if (World.lvLock[d] && !need) {
        const c = World.doors[d], x = (Math.min(...c.map(q => q.x)) + Math.max(...c.map(q => q.x)) + 1) * T / 2, y = (Math.min(...c.map(q => q.y)) + Math.max(...c.map(q => q.y)) + 1) * T / 2;
        Sfx.play('door'); FX.burst(x, y, 24, ['#a0703a', '#e0b070', '#ffd86a'], { speed: 2.4, life: 34 });
        UI.toast('🔓 Passagem liberada: ' + ROOMS[World.room.doors[d].to].name, 'gold');
      }
      World.lvLock[d] = need;
    }
    // portas
    if (p.state === 'normal') {
      const d = World.doorAt(p);
      if (!d) p.doorLock = false;
      else if (!p.doorLock && !World.locked && !World.lvLock[d]) {
        const link = World.room.doors[d], hd = this.huntD();
        // Médio/Difícil (pedido do usuário): passar por qualquer porta entre áreas de caça
        // mantém a dificuldade (Difícil -> Difícil, Médio -> Médio); nunca volta ao Normal
        if (link) {
          p.doorLock = true;
          Sfx.play('door');
          this.transition(() => {
            if (hd > 0 && HUNTS.includes(link.to)) { S.hunt = link.to; S.huntD = hd; }
            // chegou a pé no próximo mapa: passa a caçar nele
            if (this.walk && link.to === this.walk.id) { S.hunt = link.to; S.huntD = this.walk.d; S.huntPinned = false; this.walk = null; UI.full = true; }
            this.enterRoom(link.to, { door: link.door });
          });
        }
      }
    }
    if (p.y > World.h * T + 40) this.hazard();

    this.updateCam(false);
  },

  // porta de madeira trancada (saída do lado) ou alçapão de madeira (buraco no chão), com cadeado e o nível pedido
  drawLockedDoor(c, d, cx, cy, f) {
    const cells = World.doors[d], need = World.lvLock[d];
    let lid = null; for (const [k, v] of World.lids) if (v === d) (lid = lid || []).push(k);
    const wood = ['#3a2412', '#5a3a1c', '#7a5028', '#9a6a36'], iron = '#2a2a30', ironHi = '#6a6a74';
    let tx, ty, lx, ly;
    if (lid) {
      // alçapão: tábuas deitadas sobre a boca do buraco
      const xs = lid.map(k => k % World.w), y = Math.floor(lid[0] / World.w);
      const X = Math.min(...xs) * T - cx - 2, W = (Math.max(...xs) - Math.min(...xs) + 1) * T + 4, Y = y * T - cy;
      c.fillStyle = '#1a1008'; c.fillRect(X, Y - 1, W, 7);
      for (let i = 0, n = Math.ceil(W / 6); i < n; i++) { const px = X + i * 6, pw = Math.min(6, X + W - px); c.fillStyle = wood[1 + (i % 3)]; c.fillRect(px, Y, pw - 1, 5); c.fillStyle = wood[0]; c.fillRect(px, Y + 4, pw - 1, 1); }
      c.fillStyle = iron; c.fillRect(X + 3, Y + 1, W - 6, 1.5); c.fillStyle = ironHi; c.fillRect(X + 3, Y + 1, W - 6, .5);
      for (const rx of [X + 4, X + W - 5]) { c.fillStyle = ironHi; c.fillRect(rx, Y + 1, 1, 1); }
      lx = X + W / 2; ly = Y + 2; tx = lx; ty = Y - 6;
    } else {
      // porta: ocupa a abertura toda, com tábuas em pé, duas faixas de ferro e um arco por cima
      const xs = cells.map(q => q.x), ys = cells.map(q => q.y);
      const X = Math.min(...xs) * T - cx, W = (Math.max(...xs) - Math.min(...xs) + 1) * T, Y = Math.min(...ys) * T - cy, H = (Math.max(...ys) - Math.min(...ys) + 1) * T;
      c.fillStyle = '#1a1008'; c.fillRect(X - 1, Y - 1, W + 2, H + 1);
      for (let i = 0, n = Math.max(2, Math.round(W / 5)); i < n; i++) { const px = X + i * W / n, pw = W / n; c.fillStyle = wood[1 + (i % 3)]; c.fillRect(px, Y, pw - .7, H); c.fillStyle = wood[0]; c.fillRect(px + pw - .7, Y, .7, H); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(px + pw * .4, Y + 3, .5, H - 6); }
      for (const by of [Y + H * .22, Y + H * .72]) { c.fillStyle = iron; c.fillRect(X, by, W, 2); c.fillStyle = ironHi; c.fillRect(X, by, W, .5); for (let rx = X + 1.5; rx < X + W - 1; rx += 4) { c.fillStyle = ironHi; c.fillRect(rx, by + .7, 1, 1); } }
      lx = X + W / 2; ly = Y + H * .47; tx = lx; ty = Y - 4;
    }
    // cadeado dourado balançando de leve
    const sw = Math.sin(f * .06) * .6;
    c.save(); c.translate(lx, ly); c.rotate(sw * .08);
    c.strokeStyle = '#8a7a50'; c.lineWidth = 1; c.beginPath(); c.arc(0, -1, 2, Math.PI, 0); c.stroke();
    c.fillStyle = '#c99a2e'; c.fillRect(-2.5, -1, 5, 4); c.fillStyle = '#ffd86a'; c.fillRect(-2.5, -1, 5, 1); c.fillStyle = '#3a2406'; c.fillRect(-.5, .5, 1, 1.5);
    c.restore();
    this.drawName('Nv ' + need, tx, ty);
  },
  drawName(t, x, y) {
    ctx.save(); ctx.font = '600 5px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const X = Math.round(x), Y = Math.round(y);
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(10,6,4,.85)'; ctx.lineJoin = 'round'; ctx.strokeText(t, X, Y);
    ctx.fillStyle = '#f2e6c8'; ctx.fillText(t, X, Y); ctx.restore();
  },

  // barrinha de vida pequenininha (herói embaixo do nome, monstros em cima da cabeça):
  // verde até 70%, de amarelo para laranja entre 70% e 30%, vermelha abaixo de 30%
  hpCol(k) {
    if (k >= .7) return '#4fd24a';
    if (k >= .3) { const t = (k - .3) / .4; return `rgb(255,${Math.round(140 + 80 * t)},${Math.round(30 + 20 * t)})`; }
    return '#e8302a';
  },
  drawHpBar(x, y, k, w = 16) {
    k = Math.max(0, Math.min(1, k));
    const X = Math.round(x - w / 2), Y = Math.round(y * 2) / 2;
    ctx.fillStyle = 'rgba(10,6,4,.85)'; ctx.fillRect(X - .5, Y - .5, w + 1, 2.5);
    ctx.fillStyle = 'rgba(60,40,36,.9)'; ctx.fillRect(X, Y, w, 1.5);
    if (k > 0) { ctx.fillStyle = this.hpCol(k); ctx.fillRect(X, Y, Math.max(.5, w * k), 1.5); }
  },

  // ---------------- Render ----------------
  render() {
    ctx.setTransform(RS, 0, 0, RS, 0, 0); ctx.imageSmoothingEnabled = false;
    const th = World.room.theme;
    const sx = this.shake ? (Math.random() - .5) * this.shake : 0, sy = this.shake ? (Math.random() - .5) * this.shake : 0;
    const cx = Math.round(this.cam.x + sx), cy = Math.round(this.cam.y + sy);
    const f = this.frame;

    const grd = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    grd.addColorStop(0, th.top); grd.addColorStop(1, th.bot);
    ctx.fillStyle = grd; ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    const bg = World.bg;
    const layer = (img, fx, fy) => {
      const ox = -Math.round((cx * fx) % bg.LW) - (cx * fx < 0 ? bg.LW : 0);
      const oy = Math.max(VIEW_H - bg.LH, Math.min(0, Math.round(-cy * fy)));
      if (img.img) { // faixa em alta resolução (Normal): metade normal, metade espelhada
        const W = bg.LW / 2;
        for (let x = ox, i = 0; x < VIEW_W; x += W, i++) {
          if (x + W <= 0) continue;
          if (i % 2 === 0) ctx.drawImage(img.img, x, oy + img.y, W, img.h);
          else { ctx.save(); ctx.translate(x + W, 0); ctx.scale(-1, 1); ctx.drawImage(img.img, 0, oy + img.y, W, img.h); ctx.restore(); }
        }
        return;
      }
      for (let x = ox; x < VIEW_W; x += bg.LW) ctx.drawImage(img, x, oy);
    };
    layer(bg.far, .2, .1);
    ctx.fillStyle = 'rgba(120,200,160,.04)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    if (bg.rays) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .75 + Math.sin(f * .012) * .25; layer(bg.rays, .3, .15); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    if (bg.front) { layer(bg.mid, .35, .15); layer(bg.near, .55, .25); layer(bg.front, .75, .35); } // Médio: 4 planos
    else { layer(bg.mid, .45, .2); if (bg.near) layer(bg.near, .7, .35); }

    // chão em meio-pixel (k = 2, js/refart.js) desenha só o pedaço da tela
    const tk = World.tiles.k || 1;
    if (tk === 1) ctx.drawImage(World.tiles, -cx, -cy);
    else ctx.drawImage(World.tiles, cx * tk, cy * tk, VIEW_W * tk, VIEW_H * tk, 0, 0, VIEW_W, VIEW_H);
    if (World.spikes.length) this.drawPoison(ctx, cx, cy, f);
    for (const d in World.lvLock) if (World.lvLock[d]) this.drawLockedDoor(ctx, d, cx, cy, f);

    const p = this.player;
    for (const o of this.props) {
      const X = o.x - cx, Y = o.y - cy;
      if (o.type === 'bench') Art.bench(ctx, X, Y, f);
      else if (o.type === 'lore') Art.tablet(ctx, X, Y, Math.abs(p.cx - (o.x + 8)) < 18 && Math.abs(p.cy - (o.y + 8)) < 20, f);
      else if (o.type === 'relic') Art.relic(ctx, X, Y, o.ability, f);
      else if (o.type === 'stash') Art.stash(ctx, X, Y, f);
      else if (o.type === 'echo') {
        ctx.globalAlpha = .75 + Math.sin(f * .1) * .2;
        Art.player(ctx, { w: 10, facing: -1, onGround: true, vx: 0, anim: 0 }, X + 1, Y + Math.sin(f * .05) * 2, { shadow: true });
        ctx.globalAlpha = 1;
        if (f % 6 === 0) FX.parts.push({ x: o.x + 6 + (Math.random() - .5) * 10, y: o.y + 14, vx: 0, vy: -.4, life: 30, max: 30, size: 1, color: '#6a4ad8', grav: 0, drag: 1, glow: true });
      }
    }
    if (!Bot.controlling()) for (const o of this.props) {
      const near = (o.type === 'bench' && Math.abs(p.cx - (o.x + 12)) < 16 && Math.abs(p.y + p.h - (o.y + T)) < 4 && p.state === 'normal') ||
        (o.type === 'lore' && Math.abs(p.cx - (o.x + 8)) < 18 && Math.abs(p.cy - (o.y + 8)) < 20);
      if (near) {
        const X = Math.round(p.cx - cx), Y = Math.round(p.y - cy - 12 + Math.sin(f * .15) * 1.5);
        ctx.fillStyle = 'rgba(10,8,6,.8)'; ctx.fillRect(X - 5, Y - 4, 11, 9);
        ctx.fillStyle = '#f2d08a';
        ctx.fillRect(X, Y - 2, 1, 5); ctx.fillRect(X - 1, Y - 1, 3, 1); ctx.fillRect(X - 2, Y, 5, 1);
      }
    }

    // sombras suaves no chão (inimigos e herói)
    for (const e of this.enemies) if (!e.dead) Ambience.shadow(ctx, e, cx, cy);
    if (p.state !== 'dead') Ambience.shadow(ctx, p, cx, cy);
    for (const pr of this.projectiles) if (pr.under) pr.draw(ctx, Math.round(pr.x - cx), Math.round(pr.y - cy), f);
    for (const c of this.pickups) c.draw(ctx, Math.round(c.x - cx), Math.round(c.y - cy), f);
    for (const e of this.enemies) { if (e.rare) Art.rareAura(ctx, e, e.x - cx, e.y - cy, f); e.draw(ctx, e.x - cx, e.y - cy, f); }
    // vida dos monstros (os chefes já têm a barra grande lá em cima)
    for (const e of this.enemies) if (!e.dead && !e.isBoss && e.maxHp > 0) this.drawHpBar(e.x - cx + e.w / 2, e.y - cy - 5, e.hp / e.maxHp, 14);
    for (const pr of this.projectiles) if (!pr.under) pr.draw(ctx, Math.round(pr.x - cx), Math.round(pr.y - cy), f);

    const pX = p.x - cx, pY = p.y - cy;
    if (p.state !== 'dead' || p.deadT > 60) {
      const blink = p.inv > 0 && Math.floor(p.inv / 4) % 2 === 0;
      if (p.state === 'hazard') ctx.globalAlpha = Math.abs(p.hazT - 15) / 15;
      // heróis e auras 20% maiores (pedido do usuário): cresce a partir do pé; a caixa de colisão não muda
      ctx.save(); ctx.translate(pX + p.w / 2, pY + p.h); ctx.scale(HERO_ZOOM, HERO_ZOOM); ctx.translate(-(pX + p.w / 2), -(pY + p.h)); Hero.zoom = HERO_ZOOM;
      if (Transform.active() && p.state !== 'dead') Art.aura(ctx, p, pX, pY, f);
      if (!blink) Art.player(ctx, p, pX, pY);
      // Dourada: metade da frente da espiral e as estrelinhas, por cima do boneco
      // auras da prancha (js/auras.js): um brilho leve por cima do boneco; sem a prancha, os desenhos antigos
      const SH = typeof AuraSheet !== 'undefined' && AuraSheet.ready;
      if (SH && Transform.active() && p.state !== 'dead') AuraSheet.draw(ctx, p, pX, pY, S.transformLv || 0, Transform.cur().time - (S.transformT || 0), f, .16, 'lighter');
      if (!SH && Transform.active() && p.state !== 'dead' && !(S.transformLv || 0)) Art.goldAura(ctx, p, pX, pY, f, true);
      if (!SH && Transform.active() && p.state !== 'dead' && S.transformLv === 1) Art.blueAura(ctx, p, pX, pY, f, true); // Azul: faíscas por cima
      if (!SH && Transform.active() && p.state !== 'dead' && S.transformLv === 3) Art.kaiokenAura(ctx, p, pX, pY, f, true); // Kaioken: redemoinho e vermelho por cima
      ctx.restore(); Hero.zoom = 1;
      ctx.globalAlpha = 1;
      // nome que o jogador deu ao personagem, pequenininho em cima da cabeça
      const nm = Slots.get(); if (nm && p.state !== 'dead') this.drawName(nm.name, pX + p.w / 2, pY - 10 - HERO_LIFT);
      if (p.state !== 'dead') this.drawHpBar(pX + p.w / 2, pY - 8 - HERO_LIFT, p.hp / Stats.maxHp()); // vida embaixo do nome
      if (p.state === 'rest') { ctx.fillStyle = '#f2d08a'; ctx.font = 'bold 8px monospace'; ctx.fillText('z', pX + 10 + Math.sin(f * .05) * 2, pY - 4 - (f % 60) / 10); }
    }
    for (const sh of this.shots) sh.draw(ctx, sh.x - cx, sh.y - cy, f);
    if (!p.atkRanged) Art.slash(ctx, p, pX, pY);

    // partículas: sprites das pranchas de VFX (fumaça aqui, antes da luz); sem elas, o quadradinho antigo
    if (!(typeof VFX !== 'undefined' && VFX.drawParts(ctx, FX.parts, cx, cy, 'dark'))) for (const pt of FX.parts) {
      ctx.globalAlpha = Math.min(1, pt.life / (pt.max * .5));
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x - cx), Math.round(pt.y - cy), pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
    Ambience.drawBack(ctx, FX.ambient, cx, cy);

    // iluminação
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, VIEW_W, VIEW_H);
    lctx.fillStyle = Ambience.darkColor(th);
    lctx.fillRect(0, 0, VIEW_W, VIEW_H);
    lctx.globalCompositeOperation = 'destination-out';
    const light = (x, y, r, i) => {
      const g = lctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(0,0,0,${i})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g; lctx.fillRect(x - r, y - r, r * 2, r * 2);
    };
    light(p.cx - cx, p.cy - cy, 120, 1);
    for (const o of this.props) {
      if (o.type === 'bench') light(o.x + 12 - cx, o.y - 10 - cy, 70, .9);
      if (o.type === 'relic') light(o.x - cx, o.y - cy, 70, 1);
      if (o.type === 'lore') light(o.x + 8 - cx, o.y + 8 - cy, 34, .6);
      if (o.type === 'echo') light(o.x + 6 - cx, o.y + 8 - cy, 40, .7);
      if (o.type === 'stash') light(o.x + 8 - cx, o.y + 8 - cy, 30, .6);
    }
    if (this.boss && !this.boss.dead) light(this.boss.cx - cx, this.boss.cy - cy, 80, .7);
    Ambience.holes(FX.ambient, light, cx, cy);
    const LS = Ambience.sources(this, cx, cy, f);
    for (const [x, y, r] of LS.slice(1)) light(x, y, r * .7, .5); // cristais e cogumelos também clareiam
    ctx.drawImage(lightC, 0, 0);
    Ambience.glowPass(ctx, LS); // luz colorida por cima

    ctx.globalCompositeOperation = 'lighter';
    Ambience.drawGlow(ctx, FX.ambient, cx, cy);
    ctx.globalCompositeOperation = 'lighter';
    // as partículas que brilham (todas menos a fumaça) somam luz depois da escuridão
    if (!(typeof VFX !== 'undefined' && VFX.drawParts(ctx, FX.parts, cx, cy, 'glow'))) for (const pt of FX.parts) if (pt.glow) {
      ctx.globalAlpha = Math.min(1, pt.life / (pt.max * .5)) * .6;
      ctx.fillStyle = pt.color; ctx.fillRect(Math.round(pt.x - cx) - 1, Math.round(pt.y - cy) - 1, 3, 3);
    }
    ctx.globalCompositeOperation = 'lighter';
    if (typeof Impact !== 'undefined') Impact.draw(ctx, cx, cy, f); // impactos, ondas e brilhos (Etapa 4)
    if (typeof Powers !== 'undefined') Powers.draw(ctx, cx, cy); // explosão das magias
    if (typeof SkillFX !== 'undefined') SkillFX.draw(ctx, cx, cy); // efeito das skills Q (Corte, Explosão Arcana, Bênção)
    if (typeof Souls !== 'undefined') Souls.draw(ctx, cx, cy); // brilho dos fragmentos pegos
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    // números de dano (js/impact.js troca por uma versão com contorno e "pulo")
    FX.drawNums(ctx, cx, cy);

    const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * .35, VIEW_W / 2, VIEW_H / 2, VIEW_W * .7);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    if (this.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${this.flash * .35})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
    if (p.state === 'dead') { ctx.fillStyle = `rgba(0,0,0,${Math.min(.7, (110 - p.deadT) / 80)})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
    if (this.fade.a > 0) { ctx.fillStyle = `rgba(0,0,0,${this.fade.a})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
  },
};

// ---------------- Loop ----------------
function resize() {
  const st = canvas.parentElement.getBoundingClientRect();
  // tela mais alta que larga (celular em pé): o jogo fica no topo, na proporção certa, e sobra espaço
  // embaixo para os controles de toque (js/mobile.js)
  // (em pé a vista fica mais estreita, 256 de largura, para o jogo ocupar mais da tela)
  const MINW = 256, tall = st.width / Math.max(1, st.height) < 320 / VIEW_H;
  const gh = tall ? Math.min(Math.round(st.width * VIEW_H / MINW), Math.round(st.height * .62)) : Math.round(st.height);
  // Moldura (pedido do usuário em 2026-12-10): em telas largas o jogo fica numa janela no meio,
  // com os painéis (HUD) em volta: Perfil à esquerda, Mapa e Analyzer à direita, barra em cima
  const framed = !tall && st.width >= 1000 && st.height >= 560;
  const RT = document.documentElement.style;
  if (framed) {
    const side = Math.round(Math.max(300, Math.min(360, st.width * .19)));
    const top = 96, bot = 20, aw = st.width - side * 2 - 20, ah = st.height - top - bot;
    // +15% (pedido do usuário): cresce sobre a medida base, sem deixar as colunas laterais menores que 285px
    const base = Math.min(aw, ah * 1.95);
    // tamanho escolhido pelo jogador no cantinho da tela (UI.gameScale); 1 = padrão
    const gs = typeof UI !== 'undefined' && UI.gameScale ? UI.gameScale() : 1;
    const fw0 = Math.min(st.width - 285 * 2, base * 1.15) * gs;
    const fw = Math.round(Math.min(st.width - 20, fw0)), fh = Math.round(Math.min(st.height - top - 8, ah * Math.max(1, gs), fw / 1.75));
    const sideW = Math.max(250, Math.floor((st.width - fw) / 2) - 10);
    const fx = Math.round((st.width - fw) / 2), fy = Math.round(top + Math.max(0, (ah - fh) * .45));
    Object.assign(canvas.style, { left: fx + 'px', top: fy + 'px', width: fw + 'px', height: fh + 'px', right: 'auto', bottom: 'auto' });
    RT.setProperty('--fx', fx + 'px'); RT.setProperty('--fy', fy + 'px'); RT.setProperty('--fw', fw + 'px'); RT.setProperty('--fh', fh + 'px');
    RT.setProperty('--fb', (st.height - fy - fh) + 'px'); RT.setProperty('--side', sideW + 'px');
  } else {
    Object.assign(canvas.style, { left: '', top: '', width: '', right: '' });
    canvas.style.height = tall ? gh + 'px' : '';
    canvas.style.bottom = tall ? 'auto' : '';
    RT.setProperty('--fx', '0px'); RT.setProperty('--fy', '10px'); RT.setProperty('--fb', '10px'); RT.setProperty('--side', '300px');
  }
  document.body.classList.toggle('framed', framed);
  // retângulo da tela do jogo dentro do palco (o Mapa abre cobrindo exatamente essa área)
  { const c = canvas.getBoundingClientRect(); RT.setProperty('--gx', (c.left - st.left) + 'px'); RT.setProperty('--gy', (c.top - st.top) + 'px'); RT.setProperty('--gw', c.width + 'px'); RT.setProperty('--gh', c.height + 'px'); }
  document.documentElement.style.setProperty('--game-h', gh + 'px');
  document.body.classList.toggle('tall', tall);
  const r = canvas.getBoundingClientRect();
  VIEW_W = Math.max(tall ? MINW : 320, Math.min(760, Math.round(VIEW_H * r.width / Math.max(1, r.height))));
  // resolução interna: 4x quando a tela é grande (auras e efeitos ficam lisos, sem serrilhado), 2x nas pequenas;
  // sempre par, para o personagem em meio-pixel continuar certinho
  const dev = r.height * (window.devicePixelRatio || 1);
  RS = dev > VIEW_H * 2.6 ? 4 : 2;
  canvas.width = VIEW_W * RS; canvas.height = VIEW_H * RS;
  // ampliando: pixel duro (arte em pixel); reduzindo: suave (não some linha da arte)
  canvas.style.imageRendering = canvas.height > dev + 1 ? 'auto' : 'pixelated';
  lightC.width = VIEW_W; lightC.height = VIEW_H;
  ctx.imageSmoothingEnabled = false;
}
addEventListener('resize', resize);

const SPEEDS = [1, 2, 3, 5];
function setSpeed(v) { if (!SPEEDS.includes(v)) return; S.speed = v; writeSave(); UI.dirty = true; UI.toast(`Velocidade ${v}x`); }
let last = performance.now(), acc = 0, fpsT = 0, fpsN = 0;
function loop(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  acc += dt;
  fpsT += dt; fpsN++;
  if (fpsT >= 1) { UI.fps(fpsN); fpsT = 0; fpsN = 0; }
  const spd = SPEEDS.includes(S.speed) ? S.speed : 1;
  while (acc >= 1 / 60) {
    for (let k = 0; k < spd; k++) {
      step();
      Input.endFrame();
    }
    acc -= 1 / 60;
  }
  if (World.room) Game.render();
  UI.update();
  requestAnimationFrame(loop);
}

function step() {
  const m = Game.mode;
  if (m === 'title') {
    Game.frame++;
    FX.update();
    Game.cam.x += Math.sin(Game.frame * .004) * .3;
    if (Input.realHit('confirm')) UI.titleConfirm();
    return;
  }
  if (m === 'dialog') {
    if (Input.realHit('confirm') || Input.realHit('jump') || Input.realHit('up') || Input.realHit('attack') || Input.realHit('pause')) { UI.closeDialog(); Game.mode = 'play'; }
    return;
  }
  if (m === 'popup') {
    UI.popupT++;
    if (Input.realHit('confirm') || Input.realHit('jump') || Input.realHit('attack') || (S.auto && UI.popupT > 60 * 8)) { UI.closePopup(); Game.mode = 'play'; }
    return;
  }
  if (m === 'pause') {
    if (Input.realHit('pause')) UI.togglePause(false);
    return;
  }
  if (Input.realHit('pause')) { UI.togglePause(true); return; }
  if (Input.realHit('map')) UI.togglePanel('p-mapa');
  if (Input.realHit('bag')) Inv.open();
  if (Input.realHit('autom')) UI.togglePanel('p-auto');
  if (Input.realHit('status')) UI.togglePanel('p-status');
  if (Input.realHit('quests')) UI.togglePanel('p-tarefas');
  if (Input.realHit('gear')) Inv.open('equip');
  if (Input.realHit('auto')) UI.toggleAuto();
  Game.update();
}

// a aba ficou escondida: o jogo para, então conta como tempo offline
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); if (Game.mode !== 'title') writeSave(); }
  else if (hiddenAt && Game.mode === 'play') { Game.applyOffline((Date.now() - hiddenAt) / 1000); hiddenAt = 0; }
});
addEventListener('beforeunload', () => { if (Game.mode !== 'title') writeSave(); });

window.addEventListener('load', () => {
  resize();
  UI.init();
  World.load('clareira');
  const sp = World.ents.find(e => e.ch === 'P');
  Game.player.x = sp.tx * T; Game.player.y = sp.ty * T;
  Game.cam.x = 60; Game.cam.y = World.h * T - VIEW_H;
  UI.showTitle(!!readSave());
  requestAnimationFrame(loop);
});
