'use strict';
// ============================================================
//  Personagens: Andarilho (agulha, corpo a corpo), Arqueiro
//  (flechas) e Mago (cargas de magia + Essência). Flechas e cargas
//  são vendidas na Loja. Cada personagem tem o próprio save.
// ============================================================

const CLASSES = {
  andarilho: { name: 'Andarilho', icon: '🗡️', tag: 'Corpo a corpo', desc: 'Golpes rápidos de agulha, de perto. Não gasta nada para atacar.' },
  arqueiro: { name: 'Arqueiro', icon: '🏹', tag: 'Distância · flechas', desc: 'Atira flechas de longe, mirando sozinho. As flechas são compradas na Loja.' },
  mago: { name: 'Mago', icon: '🔮', tag: 'Magia · cargas e Essência', desc: 'Orbes que perseguem o alvo e explodem em área. Cada magia gasta uma carga (da Loja) e Essência.' },
};
let CLS = CLASSES[Store.get('musgo_last_cls')] ? Store.get('musgo_last_cls') : 'andarilho';
// o Andarilho mantém a chave antiga para não perder o progresso
function saveKey(cls = CLS) { return cls === 'andarilho' ? 'musgo_save_v2' : 'musgo_save_v2_' + cls; }
function setClass(cls) { CLS = cls; Store.set('musgo_last_cls', cls); }

// suprimentos da Loja (S.ammo = flechas do Arqueiro ou cargas do Mago, cada um no seu save)
const SUPPLIES = {
  arqueiro: { name: 'Flechas', one: 'flecha', icon: '🏹', desc: 'Cada disparo gasta 1 flecha.', base: 14 },
  mago: { name: 'Cargas de magia', one: 'carga', icon: '🔮', desc: 'Cada magia gasta 1 carga e 8 de Essência.', base: 22 },
};
const ARROW_PACK = 50;        // unidades por pacote
const ARROW_START = 100;      // suprimento inicial
const ARROW_MULT = .9;        // dano da flecha (x dano do personagem)
const ORB_MULT = 1.25;        // dano do orbe no alvo; vizinhos levam 60%
const ORB_SPLASH = .6, ORB_RADIUS = 28;
const SPELL_ESS = 8;          // Essência gasta por magia; acertos de magia devolvem metade
const FALLBACK_MULT = .2;     // sem suprimentos: golpe de perto 5x mais fraco

const Cls = {
  ranged() { return CLS !== 'andarilho'; },
  def() { return CLASSES[CLS]; },
  supply() { return SUPPLIES[CLS]; },
  // preços acompanham o tier da melhor área liberada
  tierNow() { const r = ROOMS[bestHunt()]; return (r && r.tier) || 1; },
  packCost() { const sp = this.supply(); return sp ? Math.max(10, Math.round(sp.base * Math.pow(1.7, this.tierNow() - 1))) : 0; },
  range() { return CLS === 'mago' ? 190 : 230; },
  cdExtra() { return CLS === 'mago' ? 9 : CLS === 'arqueiro' ? 3 : 0; },

  canShoot() {
    if (!this.ranged()) return false;
    if (S.ammo <= 0 && !this.autoAmmo()) return false;
    if (CLS === 'mago') {
      // no AUTO, com a vida baixa, guarda Essência para a cura (usa o cajado, que devolve Essência)
      const p = Game.player;
      if (Bot.controlling() && p.hp <= Stats.maxHp() * .6 && S.essence < HEAL_COST + SPELL_ESS) return false;
      return S.essence >= SPELL_ESS;
    }
    return true;
  },
  // fragmentos guardados para a compra automática da Loja (a compra automática de Status não gasta isso)
  reserve() { return this.ranged() && S.autoAmmo ? this.packCost() * 2 : 0; },
  buyAmmo(packs = 1, quiet) {
    if (!this.ranged()) return false;
    let n = 0;
    while (n < packs && S.frags >= this.packCost()) { S.frags -= this.packCost(); S.ammo = (S.ammo || 0) + ARROW_PACK; n++; }
    if (n) { if (!quiet) { Sfx.play('buy'); writeSave(); UI.toast(`Loja: +${fmt(n * ARROW_PACK)} ${this.supply().name.toLowerCase()}`, 'info'); } UI.dirty = true; UI.full = true; }
    else if (!quiet) UI.toast('Fragmentos insuficientes', 'warn');
    return n > 0;
  },
  autoAmmo() { return this.ranged() && S.autoAmmo && this.buyAmmo(1, true); },

  // inimigo mais próximo dentro do cone à frente (ou acima), com linha de visão
  target(p, foes, facing) {
    const R = this.range();
    let best = null, bd = 1e9;
    for (const e of foes) {
      if (e.dead || e.untargetable || this.doomed(e)) continue;
      const dx = e.cx - p.cx, dy = e.cy - p.cy, d = Math.hypot(dx, dy);
      if (d > R) continue;
      const up = Math.abs(dx) < 8 + e.w / 2 && dy < 0;
      const cone = Math.abs(dy) <= Math.abs(dx) * .9 + 10 && (facing === undefined || Math.sign(dx) === facing || Math.abs(dx) < 4);
      if (!up && !cone) continue;
      if (!this.los(p.cx, p.cy - 2, e.cx, e.y + e.h * .4)) continue;
      if (d < bd) { bd = d; best = { e, dir: Math.sign(dx) || p.facing, up: up && !cone }; }
    }
    return best;
  },
  // já há tiros no ar que bastam para matar este inimigo? (não gasta outro tiro nele)
  doomed(e) {
    if (e.isBoss || e.hp === undefined) return false;
    const per = Stats.dmg() * (CLS === 'mago' ? ORB_MULT : ARROW_MULT) * .9;
    let dmg = 0; for (const s of Game.shots) if (!s.dead && s.target === e) dmg += per;
    return dmg > 0 && dmg >= e.hp;
  },
  los(x0, y0, x1, y1) {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 3);
    for (let i = 1; i < n; i++) {
      const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
      if (World.isSolid(Math.floor(x / T), Math.floor(y / T))) return false;
    }
    return true;
  },

  // ângulo de interceptação: onde o projétil (velocidade spd) encontra o alvo andando com a velocidade atual
  lead(x0, y0, e, spd) {
    const ex = e.cx, ey = e.y + e.h * .4, evx = e.kbT > 0 ? 0 : (e.vx || 0), evy = e.kbT > 0 ? 0 : (e.vy || 0);
    let tt = Math.hypot(ex - x0, ey - y0) / spd;
    for (let i = 0; i < 4; i++) { tt = Math.min(30, Math.hypot(ex + evx * tt - x0, ey + evy * tt - y0) / spd); }
    let px = ex + evx * tt, py = ey + evy * tt;
    // se o ponto previsto fica atrás de uma parede, mira no alvo mesmo
    if (!this.los(x0, y0, px, py)) { px = ex; py = ey; }
    return Math.atan2(py - y0, px - x0);
  },
  // dispara (chamado pelo Player no início do ataque)
  fire(p) {
    const kind = CLS === 'mago' ? 'orb' : 'arrow';
    const spd = kind === 'orb' ? 4.5 : 7;
    let vx, vy, tgt = null;
    const x0 = p.cx, y0 = p.cy - 2;
    // mira em qualquer ângulo: escolhe o alvo e mira onde ele VAI estar (não onde está agora)
    let t = null;
    if (p.atkDir === 'up') { t = this.target(p, Game.enemies); if (t && !(t.e.cy < p.cy)) t = null; }
    else if (p.atkDir === 'down') { t = this.target(p, Game.enemies); if (t && !(t.e.cy > p.cy)) t = null; }
    else t = this.target(p, Game.enemies, p.facing);
    if (t) {
      tgt = t.e;
      const a = this.lead(x0, y0, t.e, spd);
      vx = Math.cos(a) * spd; vy = Math.sin(a) * spd;
    } else if (p.atkDir === 'up') { vx = 0; vy = -spd; }
    else if (p.atkDir === 'down') { vx = 0; vy = spd; }
    else { vx = p.facing * spd; vy = 0; }
    S.ammo--;
    if (kind === 'orb') S.essence = Math.max(0, S.essence - SPELL_ESS);
    if (S.ammo < 15) this.autoAmmo();
    UI.dirty = true;
    Game.shots.push(new Shot(kind, p.cx, p.cy - 2, vx, vy, tgt));
    Sfx.play(kind === 'orb' ? 'djump' : 'dash');
  },
};

// projétil do jogador
class Shot {
  constructor(kind, x, y, vx, vy, target) {
    Object.assign(this, { kind, x, y, vx, vy, target, dead: false, w: 4, h: 4, t: 0 });
    this.life = kind === 'orb' ? 52 : 40;
  }
  retarget() {
    const a = Math.atan2(this.vy, this.vx); let best = null, bd = 1e9;
    for (const e of Game.enemies) {
      if (e.dead || e.untargetable) continue;
      const dx = e.cx - this.x, dy = e.cy - this.y, d = Math.hypot(dx, dy);
      let da = Math.atan2(dy, dx) - a; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
      if (d < 140 && Math.abs(da) < .9 && d < bd && Cls.los(this.x, this.y, e.cx, e.y + e.h * .4)) { bd = d; best = e; }
    }
    return best;
  }
  get cx() { return this.x; }
  get cy() { return this.y; }
  update() {
    this.t++;
    // o orbe persegue o alvo; a flecha só corrige um pouco a rota
    {
      // o alvo morreu com o tiro anterior: procura outro à frente do projétil
      if (this.target && (this.target.dead || this.target.untargetable)) this.target = this.retarget();
      const tg = this.target && !this.target.dead && !this.target.untargetable ? this.target : null;
      if (tg) {
        const spd = Math.hypot(this.vx, this.vy);
        const want = Cls.lead(this.x, this.y, tg, spd), cur = Math.atan2(this.vy, this.vx);
        let d = want - cur; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
        const turn = this.kind === 'orb' ? .09 : .035; // a flecha corrige pouco, o orbe persegue
        const a = cur + Math.max(-turn, Math.min(turn, d));
        this.vx = Math.cos(a) * spd; this.vy = Math.sin(a) * spd;
      }
    }
    // sem anel: rastro de faíscas azuis (cores da prancha)
    if (!Rings.equipped() && (this.kind === 'orb' || this.t % 2 === 0)) FX.parts.push({ x: this.x - this.vx * .5, y: this.y - this.vy * .5, vx: (Math.random() - .5) * .5, vy: -.2 - Math.random() * .4, life: this.kind === 'orb' ? 18 : 12, max: this.kind === 'orb' ? 18 : 12, size: this.kind === 'orb' && Math.random() < .5 ? 2 : 1, color: ['#7ec8ff', '#dff4ff', '#4a8cff'][Math.floor(Math.random() * 3)], grav: 0, drag: .95, glow: true });
    Rings.trail(this);
    this.x += this.vx; this.y += this.vy;
    if (--this.life <= 0) return this.end(null);
    if (World.isSolid(Math.floor(this.x / T), Math.floor(this.y / T))) return this.end(null);
    const box = { x: this.x - 3, y: this.y - 3, w: 6, h: 6 };
    for (const e of Game.enemies) {
      if (e.dead || e.untargetable || !overlap(box, e)) continue;
      return this.end(e);
    }
  }
  end(e) {
    this.dead = true;
    const dir = Math.sign(this.vx) || Game.player.facing;
    if (this.kind === 'arrow') {
      if (e) Game.hitEnemy(e, { mult: ARROW_MULT, dir, ranged: true, angle: Math.atan2(this.vy, this.vx) });
      else FX.burst(this.x, this.y, 4, Rings.equipped() ? ['#8a6a48', '#c8b090'] : ['#7ec8ff', '#dff4ff'], { speed: 1.2, life: 12, glow: !Rings.equipped() });
      return;
    }
    // orbe: explode em área (só explode de verdade se acertar alguém ou parede)
    if (typeof Powers !== 'undefined' && Powers.ready) Powers.boom(this.x, this.y);
    FX.burst(this.x, this.y, e ? 22 : 10, Rings.equipped() ? [...RING_ELEMENTS[Rings.equipped().el].colors, '#ffffff'] : ['#7ec8ff', '#dff4ff', '#4a8cff', '#ffffff'], { speed: e ? 2.6 : 1.4, life: 26, grav: 0, glow: true });
    let first = true;
    for (const en of Game.enemies) {
      if (en.dead || en.untargetable) continue;
      const main = en === e;
      if (!main && Math.hypot(en.cx - this.x, en.cy - this.y) > ORB_RADIUS + en.w / 2) continue;
      Game.hitEnemy(en, { mult: main ? ORB_MULT : ORB_MULT * ORB_SPLASH, dir: Math.sign(en.cx - this.x) || dir, ranged: true, noSoul: !first, angle: Math.atan2(en.cy - this.y, en.cx - this.x) });
      first = false;
    }
  }
  draw(c, X, Y, f) { Art.shot(c, this, X, Y, f); }
}
