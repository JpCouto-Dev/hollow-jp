'use strict';
// ============================================================
//  Anéis: invocados com Fragmentos Dourados (✦). Cada anel tem
//  um elemento (Fogo, Gelo, Elétrico, Sombrio) que muda o efeito
//  dos ataques, e a raridade deixa o efeito mais forte e chamativo.
// ============================================================

const RING_RARITIES = [
  { id: 'normal', name: 'Normal', color: '#b8b0a0', chance: 62, power: 1, dmg: .03, refund: 1 },
  { id: 'rara', name: 'Rara', color: '#4aa8ff', chance: 28, power: 1.6, dmg: .06, refund: 2 },
  { id: 'ultra', name: 'Ultra Rara', color: '#ff8a2a', chance: 8.5, power: 2.4, dmg: .10, refund: 5 },
  { id: 'lenda', name: 'Lendária', color: '#ffd23a', chance: 1.5, power: 3.5, dmg: .15, refund: 15 },
];
const RING_ELEMENTS = {
  fogo: { name: 'Fogo', icon: '🔥', adj: 'Flamejante', legend: 'Coração da Fênix', colors: ['#ff4a1a', '#ffb020', '#fff0a0'] },
  gelo: { name: 'Gelo', icon: '❄️', adj: 'Glacial', legend: 'Lágrima do Inverno Eterno', colors: ['#5ac8ff', '#c8f2ff', '#ffffff'] },
  eletrico: { name: 'Elétrico', icon: '⚡', adj: 'Voltaico', legend: 'Olho da Tempestade', colors: ['#fff36a', '#8af0ff', '#ffffff'] },
  sombrio: { name: 'Sombrio', icon: '🌑', adj: 'Sombrio', legend: 'Selo do Vazio', colors: ['#8a4aff', '#2a0a4a', '#e0b0ff'] },
};
const RING_COST = 5, RING_COST10 = 45, RING_MAX = 60;

const Rings = {
  ensure() {
    if (!S.rings || typeof S.rings !== 'object') S.rings = {};
    const R = S.rings;
    R.list = R.list || []; R.seq = R.seq || 1;
    if (R.eq === undefined) R.eq = null;
    R.last = R.last || [];
    return R;
  },
  equipped() { const R = this.ensure(); return R.list.find(r => r.id === R.eq) || null; },
  name(r) { const E = RING_ELEMENTS[r.el]; return r.r === 3 ? E.legend : `Anel ${E.adj}`; },
  pw(r) { return RING_RARITIES[r.r].power; },
  dmgBonus() { const r = this.equipped(); return r ? RING_RARITIES[r.r].dmg : 0; },

  // números de cada efeito (usados no jogo e no texto do painel)
  stats(r) {
    const k = r.r, P = this.pw(r);
    switch (r.el) {
      case 'fogo': return { burn: .3 * P, secs: 3 };
      case 'gelo': return { slow: Math.min(.6, .2 * P), vuln: .08 * P, secs: 1.5 + .5 * k };
      case 'eletrico': return { jumps: 1 + k, chain: .3 + .1 * k, range: 56 + 8 * k };
      case 'sombrio': return { chance: Math.min(.6, .15 * P), extra: .6 + .1 * k, ess: 1 + k };
    }
    return {};
  },
  desc(r) {
    const s = this.stats(r), pc = v => Math.round(v * 100) + '%';
    switch (r.el) {
      case 'fogo': return `Queima o alvo: ${pc(s.burn)} do golpe por segundo durante ${s.secs}s.`;
      case 'gelo': return `Congela: o alvo fica ${pc(s.slow)} mais lento por ${s.secs}s e leva +${pc(s.vuln)} de dano enquanto lento.`;
      case 'eletrico': return `Descarga: salta para até ${s.jumps} inimigo${s.jumps > 1 ? 's' : ''} perto, com ${pc(s.chain)} do golpe.`;
      case 'sombrio': return `${pc(s.chance)} de chance de golpe sombrio: +${pc(s.extra)} de dano e +${s.ess} de Essência.`;
    }
    return '';
  },

  // ---------- invocação ----------
  roll() {
    const tot = RING_RARITIES.reduce((a, b) => a + b.chance, 0);
    let x = Math.random() * tot, r = 0;
    for (let i = 0; i < RING_RARITIES.length; i++) { x -= RING_RARITIES[i].chance; if (x <= 0) { r = i; break; } }
    const els = Object.keys(RING_ELEMENTS);
    return { id: this.ensure().seq++, el: els[Math.floor(Math.random() * els.length)], r };
  },
  summon(n = 1) {
    const R = this.ensure();
    const cost = n >= 10 ? RING_COST10 : RING_COST * n;
    if ((S.gold || 0) < cost) { UI.toast(`Precisa de ${cost} ✦ Fragmentos Dourados`, 'warn'); return false; }
    if (R.list.length + n > RING_MAX) { UI.toast(`Bolsa de anéis cheia (${RING_MAX}). Desfaça alguns anéis.`, 'warn'); return false; }
    S.gold -= cost;
    const got = [];
    for (let i = 0; i < n; i++) got.push(this.roll());
    // 10x: garante pelo menos uma Rara
    if (n >= 10 && got.every(g => g.r === 0)) got[Math.floor(Math.random() * n)].r = 1;
    R.list.push(...got);
    R.last = got.map(g => g.id);
    S.stats.rings = (S.stats.rings || 0) + n;
    // equipa sozinho se vier um melhor que o atual
    const best = got.reduce((a, b) => (b.r > a.r ? b : a), got[0]);
    const cur = this.equipped();
    if (!cur || best.r > cur.r) R.eq = best.id;
    const top = Math.max(...got.map(g => g.r));
    Sfx.play(top >= 2 ? 'relic' : 'buy');
    if (top === 3) { Game.flash = .8; Game.shake = 10; UI.toast(`💍 LENDÁRIO! ${this.name(got.find(g => g.r === 3))}`, 'gold'); }
    else if (top === 2) UI.toast(`💍 Ultra Rara: ${this.name(got.find(g => g.r === 2))}`, 'gold', '#ff8a2a');
    writeSave(); UI.full = true; UI.dirty = true;
    return got;
  },
  equip(id) { const R = this.ensure(); if (!R.list.some(r => r.id === id)) return; R.eq = R.eq === id ? null : id; Sfx.play('ui'); writeSave(); UI.full = true; UI.dirty = true; },
  scrap(id) {
    const R = this.ensure(), r = R.list.find(x => x.id === id);
    if (!r) return;
    R.list = R.list.filter(x => x !== r);
    if (R.eq === id) R.eq = null;
    gainGold(RING_RARITIES[r.r].refund);
    Sfx.play('coin'); writeSave(); UI.full = true; UI.dirty = true;
  },
  scrapNormals() {
    const R = this.ensure();
    const out = R.list.filter(r => r.r === 0 && r.id !== R.eq);
    if (!out.length) return;
    R.list = R.list.filter(r => !out.includes(r));
    gainGold(out.length * RING_RARITIES[0].refund);
    UI.toast(`Desfez ${out.length} anéis Normais: +${out.length * RING_RARITIES[0].refund} ✦`, 'gold');
    Sfx.play('coin'); writeSave(); UI.full = true; UI.dirty = true;
  },

  // ---------- combate ----------
  // dano de efeito (sem cristal de alma, sem empurrão)
  dmgEnemy(e, d, color) {
    if (e.dead || e.untargetable || d <= 0) return;
    d = Math.max(1, Math.round(d));
    e.hp -= d; e.flash = Math.max(e.flash, 3);
    S.stats.damage += d; Session.damage += d;
    FX.num(e.cx + (Math.random() - .5) * 10, e.y - 6, '-' + fmt(d), color);
    if (e.isBoss && e.onHurt) e.onHurt(0);
    if (e.hp <= 0) e.kill();
  },
  // chamado a cada golpe do jogador que acerta
  onHit(e, dmg, o = {}) {
    const r = this.equipped();
    if (!r || o.fx) return;
    const s = this.stats(r), E = RING_ELEMENTS[r.el], k = r.r, C = E.colors;
    // brilho do elemento no acerto: mais partículas e brilho conforme a raridade
    FX.burst(e.cx, e.cy, 4 + k * 5, C, { speed: 1.6 + k * .6, life: 16 + k * 6, grav: r.el === 'fogo' ? -.05 : .02, glow: k >= 1, size: k >= 2 ? 2 : undefined });
    if (r.el === 'fogo') {
      e.burnT = s.secs * 60; e.burnDmg = Math.max(1, Math.round(dmg * s.burn)); e.burnK = k;
      if (k >= 2) FX.burst(e.cx, e.y + e.h, 8 + k * 4, C, { speed: 2.2, life: 30, angle: -Math.PI / 2, spread: .7, grav: -.06, glow: true, size: 2 }); // labareda
    } else if (r.el === 'gelo') {
      if (e.slowT > 0 && !e.dead) this.dmgEnemy(e, dmg * s.vuln, '#9ae6ff');
      e.slowT = Math.round(s.secs * 60); e.slowF = e.isBoss ? s.slow / 2 : s.slow; e.slowK = k;
      if (k >= 2) for (let i = 0; i < 6 + k * 2; i++) { const a = i / (6 + k * 2) * Math.PI * 2; FX.parts.push({ x: e.cx + Math.cos(a) * 8, y: e.cy + Math.sin(a) * 8, vx: Math.cos(a) * 1.4, vy: Math.sin(a) * 1.4, life: 20, max: 20, size: 2, color: i % 2 ? '#ffffff' : '#7ad8ff', grav: 0, drag: .9, glow: true }); } // estilhaços
    } else if (r.el === 'eletrico') {
      let from = e; const hit = new Set([e]);
      for (let j = 0; j < s.jumps; j++) {
        let best = null, bd = s.range;
        for (const x of Game.enemies) { if (x.dead || x.untargetable || hit.has(x)) continue; const d = Math.hypot(x.cx - from.cx, x.cy - from.cy); if (d < bd) { bd = d; best = x; } }
        if (!best) break;
        this.bolt(from.cx, from.cy, best.cx, best.cy, k);
        hit.add(best); this.dmgEnemy(best, dmg * s.chain, '#fff36a'); from = best;
      }
      if (k >= 2) this.bolt(e.cx, e.y - 30, e.cx, e.cy, k); // raio do céu
    } else if (r.el === 'sombrio') {
      if (Math.random() < s.chance) {
        this.dmgEnemy(e, dmg * s.extra, '#c890ff');
        S.essence = Math.min(99, S.essence + s.ess);
        // implosão sombria: partículas puxadas para o alvo
        for (let i = 0; i < 8 + k * 6; i++) { const a = Math.random() * Math.PI * 2, rr = 14 + k * 4; FX.parts.push({ x: e.cx + Math.cos(a) * rr, y: e.cy + Math.sin(a) * rr, vx: -Math.cos(a) * (1 + k * .3), vy: -Math.sin(a) * (1 + k * .3), life: 14 + k * 3, max: 14 + k * 3, size: k >= 2 ? 2 : 1, color: C[i % 3], grav: 0, drag: 1, glow: true }); }
        if (k >= 3) { Game.shake = Math.max(Game.shake, 3); FX.num(e.cx, e.y - 16, 'SOMBRA!', '#c890ff'); }
      }
    }
    if (k >= 3) Game.shake = Math.max(Game.shake, 2);
  },
  bolt(x0, y0, x1, y1, k) {
    const n = Math.max(4, Math.round(Math.hypot(x1 - x0, y1 - y0) / 5));
    let jx = 0, jy = 0;
    for (let i = 0; i <= n; i++) {
      const t = i / n; jx = (Math.random() - .5) * 5; jy = (Math.random() - .5) * 5;
      FX.parts.push({ x: x0 + (x1 - x0) * t + jx, y: y0 + (y1 - y0) * t + jy, vx: 0, vy: 0, life: 8 + k * 2, max: 8 + k * 2, size: k >= 2 ? 2 : 1, color: Math.random() < .5 ? '#ffffff' : '#fff36a', grav: 0, drag: 1, glow: true });
    }
  },
  // estado dos inimigos (queimando / congelado). Retorna true quando o inimigo perde este quadro (lentidão)
  tickEnemy(e) {
    if (e.dead) return false;
    if (e.burnT > 0) {
      e.burnT--;
      if (e.burnT % 30 === 0) this.dmgEnemy(e, e.burnDmg / 2, '#ff8a2a');
      if (Game.frame % Math.max(2, 6 - (e.burnK || 0)) === 0) FX.parts.push({ x: e.x + Math.random() * e.w, y: e.y + e.h * Math.random(), vx: (Math.random() - .5) * .3, vy: -.6 - Math.random() * .5, life: 18, max: 18, size: 1, color: Math.random() < .5 ? '#ff6a1a' : '#ffd060', grav: 0, drag: .98, glow: true });
    }
    if (e.slowT > 0 && !e.dead) {
      e.slowT--;
      if (Game.frame % Math.max(3, 8 - (e.slowK || 0)) === 0) FX.parts.push({ x: e.x + Math.random() * e.w, y: e.y + Math.random() * e.h, vx: 0, vy: .2, life: 22, max: 22, size: 1, color: Math.random() < .5 ? '#bff0ff' : '#ffffff', grav: 0, drag: 1, glow: true });
      e.slowAcc = (e.slowAcc || 0) + (e.slowF || 0);
      if (e.slowAcc >= 1) { e.slowAcc--; return true; }
    }
    return false;
  },
  // rastro do elemento atrás das flechas e magias
  trail(s) {
    const r = this.equipped(); if (!r) return;
    const k = r.r, C = RING_ELEMENTS[r.el].colors, n = [1, 1, 2, 3][k];
    if (k === 0 && s.t % 2) return;
    for (let i = 0; i < n; i++) {
      const up = r.el === 'fogo' ? -.3 : r.el === 'gelo' ? .15 : 0;
      FX.parts.push({ x: s.x - s.vx * i / n, y: s.y - s.vy * i / n, vx: (Math.random() - .5) * (r.el === 'eletrico' ? 1.6 : .5), vy: up + (Math.random() - .5) * .5, life: 12 + k * 5, max: 12 + k * 5, size: k >= 2 && i === 0 ? 2 : 1, color: C[Math.floor(Math.random() * 3)], grav: 0, drag: .94, glow: true });
    }
    if (k >= 3 && s.t % 3 === 0) { const a = s.t * .7; FX.parts.push({ x: s.x + Math.cos(a) * 4, y: s.y + Math.sin(a) * 4, vx: 0, vy: 0, life: 10, max: 10, size: 1, color: '#ffffff', grav: 0, drag: 1, glow: true }); }
  },
  // partículas do anel em volta do personagem (Rara ou melhor)
  tickPlayer() {
    const r = this.equipped(), p = Game.player;
    if (!r || p.state === 'dead') return;
    const C = RING_ELEMENTS[r.el].colors, k = r.r;
    // faíscas saindo do golpe da espada (mais na Lendária)
    if (p.atkT > 4 && !p.atkRanged) {
      const n = [1, 2, 3, 5][k], dx = p.atkDir === 'fwd' ? p.facing : 0, dy = p.atkDir === 'up' ? -1 : p.atkDir === 'down' ? 1 : 0;
      for (let i = 0; i < n; i++) FX.parts.push({ x: p.cx + dx * (10 + Math.random() * 10) + (dy ? (Math.random() - .5) * 20 : 0), y: p.cy + dy * (10 + Math.random() * 10) + (dx ? (Math.random() - .5) * 20 : 0), vx: dx * (.5 + Math.random()) + (Math.random() - .5) * .6, vy: dy * (.5 + Math.random()) + (r.el === 'fogo' ? -.6 : (Math.random() - .5) * .6), life: 12 + k * 4, max: 12 + k * 4, size: k >= 2 ? 2 : 1, color: C[Math.floor(Math.random() * 3)], grav: 0, drag: .93, glow: true });
    }
    if (k < 1) return;
    if (Game.frame % [0, 14, 8, 4][k] === 0) FX.parts.push({ x: p.cx + (Math.random() - .5) * 12, y: p.y + p.h - Math.random() * p.h, vx: (Math.random() - .5) * .3, vy: r.el === 'gelo' ? .15 : -.4, life: 24, max: 24, size: 1, color: C[Math.floor(Math.random() * 3)], grav: 0, drag: .98, glow: true });
    if (k >= 3 && Game.frame % 3 === 0) { const a = Game.frame * .12; FX.parts.push({ x: p.cx + Math.cos(a) * 11, y: p.cy + Math.sin(a) * 6, vx: 0, vy: 0, life: 10, max: 10, size: 1, color: C[0], grav: 0, drag: 1, glow: true }); } // órbita do Lendário
  },
};
