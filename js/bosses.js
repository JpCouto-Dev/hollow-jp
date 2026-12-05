'use strict';
// ============================================================
//  Chefes semanais + projéteis
// ============================================================

// ---------- projéteis ----------
class Wave {
  constructor(x, floorY, dir, spd, o = {}) {
    this.kind = 'wave';
    this.w = 9; this.h = o.h || 12; this.x = x; this.y = floorY - this.h; this.vx = dir * spd; this.life = 160; this.dead = false;
    this.c1 = o.c1; this.c2 = o.c2;
  }
  update() {
    this.x += this.vx; this.life--;
    const tx = Math.floor((this.vx > 0 ? this.x + this.w : this.x) / T), ty = Math.floor((this.y + this.h / 2) / T);
    if (World.isSolid(tx, ty) || this.life <= 0) { this.dead = true; FX.burst(this.x + 4, this.y + 8, 6, [this.c1 || '#4c8a2c', this.c2 || '#a5e06a'], { speed: 1.5, life: 20 }); }
    if (Game.frame % 3 === 0) FX.parts.push({ x: this.x + Math.random() * 9, y: this.y + this.h, vx: 0, vy: -.6, life: 15, max: 15, size: 1, color: this.c2 || '#6fb43a', grav: 0, drag: 1 });
  }
  draw(c, X, Y, f) { Art.wave(c, this, X, Y, f); }
}

class Spore {
  constructor(x, y) { this.kind = 'spore'; this.x = x; this.y = y; this.w = 5; this.h = 5; this.t = Math.random() * 100; this.vy = .4; this.dead = false; }
  update() {
    this.t++;
    this.vy = Math.min(this.vy + .03, 1.4);
    this.x += Math.sin(this.t * .08) * .5;
    this.y += this.vy;
    if (World.isSolid(Math.floor((this.x + 2) / T), Math.floor((this.y + this.h) / T)) || this.t > 600) {
      this.dead = true;
      FX.burst(this.x + 2, this.y + 3, 8, ['#e090ff', '#b05ad8'], { speed: 1.4, life: 20, glow: true });
    }
  }
  draw(c, X, Y, f) { Art.spore(c, this, X, Y, f); }
}

class Thorn {
  constructor(x, y, vx, vy, skin) { this.kind = 'thorn'; this.x = x; this.y = y; this.w = 6; this.h = 6; this.vx = vx; this.vy = vy; this.dead = false; this.t = 0; this.skin = skin || 'thorn'; }
  update() {
    this.t++;
    this.vy += .18;
    this.x += this.vx; this.y += this.vy;
    if (World.isSolid(Math.floor((this.x + 3) / T), Math.floor((this.y + 3) / T)) || this.t > 240) {
      this.dead = true;
      const k = THORN_SKINS[this.skin]; FX.burst(this.x + 3, this.y + 3, 6, [k[0], k[2]], { speed: 1.5, life: 18 });
    }
  }
  draw(c, X, Y) { Art.thorn(c, this, X, Y); }
}

// zona de erupção da Raiz (aviso no chão → espinhos)
class Zone {
  constructor(x, floorY) { this.kind = 'zone'; this.w = 40; this.h = 44; this.x = x - 20; this.floorY = floorY; this.y = floorY; this.under = true; this.harmless = true; this.locked = false; this.active = false; this.dead = false; }
  hitbox() { return { x: this.x + 4, y: this.floorY - this.h, w: this.w - 8, h: this.h }; }
  update() { }
  draw(c, X, Y, f) { Art.telegraph(c, this, X, Y, f); }
}

// ---------- base ----------
class BossBase extends Enemy {
  constructor(x, y, w, h, id) {
    const def = BOSSES[id];
    super(x, y, w, h, def.hp, id);
    this.def = def; this.isBoss = true;
    const D = arenaDiff(); if (D.hp > 1) this.hp = this.maxHp = Math.round(def.hp * D.hp);
    this.state = 'sleep'; this.t = 0; this.facing = -1; this.phase = 1;
  }
  setState(s) { this.state = s; this.t = 0; }
  get ph2() { return this.phase === 2; }
  // zona morta no centro: com o personagem bem em cima, o chefe não fica virando sem parar
  face() { const d = Game.player.cx - this.cx; if (Math.abs(d) > 12) this.facing = d < 0 ? -1 : 1; }
  common() {
    if (this.flash) this.flash--;
    this.t++;
    if (this.state === 'sleep') {
      const p = Game.player;
      if (this.t > 90 || Math.abs(p.cx - this.cx) < 150) {
        this.setState('roar'); this.face();
        World.locked = true;
        UI.bossBar(true, this.def.name + (Game.arena && Game.arena.diff ? ` · ${arenaDiff().name}` : ''));
        Sfx.play('roar'); Game.shake = 25;
      }
      return false;
    }
    if (this.state === 'roar') {
      if (this.t % 8 === 0) FX.burst(this.cx + this.facing * 14, this.y + 10, 4, ['#ffffff', '#d8cfb4'], { speed: 2, life: 20, grav: 0 });
      if (this.t > 70) this.setState(this.firstState || 'idle');
      UI.bossHp(this.hp / this.maxHp);
      return false;
    }
    UI.bossHp(this.hp / this.maxHp);
    return true;
  }
  onHurt() {
    if (this.phase === 1 && this.hp < this.maxHp / 2) {
      this.phase = 2; Game.shake = 12; Sfx.play('roar');
      UI.toast(`${this.def.name} se enfurece!`, 'warn');
    }
  }
  kill() {
    this.dead = true;
    Game.projectiles = [];
    for (const e of Game.enemies) if (e.minion) e.dead = true;
    Game.bossDefeated(this);
  }
}

// ---------- 1. Guardião do Musgo ----------
class Guardiao extends BossBase {
  constructor(tx, ty) {
    super(tx * T - 10, (ty + 1) * T - 30, 36, 30, 'guardiao');
    this.colors = ['#4c8a2c', '#26301f', '#d8cfb4', '#ff6a3a'];
  }
  update() {
    if (!this.common()) return;
    const p = Game.player, ph2 = this.ph2;
    switch (this.state) {
      case 'idle':
        this.face(); this.vx *= .8;
        if (this.t > (ph2 ? 26 : 44)) {
          if (Math.abs(p.cx - this.cx) > 70 && Math.random() < .55) this.setState('windup'); else this.startLeap();
        }
        break;
      case 'windup':
        this.vx = -this.facing * .3;
        if (this.t > (ph2 ? 16 : 26)) this.setState('charge');
        break;
      case 'charge':
        this.vx = this.facing * (ph2 ? 5 : 4);
        if (this.t % 3 === 0) FX.burst(this.cx - this.facing * 16, this.y + this.h, 2, ['#6b5a48', '#4c8a2c'], { speed: 1, life: 15, angle: -Math.PI / 2, spread: 2 });
        if (this.hitWall) {
          this.setState('stun'); this.vx = -this.facing * 1.6; this.vy = -2;
          Game.shake = 10; Sfx.play('slam');
          FX.burst(this.cx + this.facing * 18, this.cy, 16, ['#6b5a48', '#3a2716', '#8a7660'], { speed: 3, life: 35 });
        }
        break;
      case 'stun':
        this.vx *= .9;
        if (this.t % 10 === 0) FX.burst(this.cx + 12 * this.facing, this.y + 4, 1, ['#ffe07a'], { speed: .6, life: 20, grav: 0, glow: true });
        if (this.t > (ph2 ? 30 : 50)) this.setState('idle');
        break;
      case 'leap':
        if (this.t > 4 && this.onGround) {
          Game.shake = 9; Sfx.play('slam');
          const fy = this.y + this.h, spd = ph2 ? 3.2 : 2.4;
          Game.projectiles.push(new Wave(this.x - 10, fy, -1, spd), new Wave(this.x + this.w + 1, fy, 1, spd));
          FX.burst(this.cx, fy, 16, ['#6b5a48', '#4c8a2c'], { speed: 2.5, life: 25, angle: -Math.PI / 2, spread: 2.5 });
          this.vx = 0; this.setState('recover');
        }
        break;
      case 'recover':
        this.vx = 0;
        if (this.t > (ph2 ? 18 : 30)) {
          if (ph2 && !this.chained && Math.random() < .45) { this.chained = true; this.startLeap(); }
          else { this.chained = false; this.setState('idle'); }
        }
        break;
    }
    this.vy = Math.min(this.vy + GRAV, MAXFALL);
    moveBody(this);
  }
  startLeap() {
    const p = Game.player;
    this.setState('leap'); this.face();
    this.vy = -7;
    this.vx = Math.max(-3.5, Math.min(3.5, (p.cx - this.cx) / 46));
  }
  draw(c, X, Y, f) { Art.hires(c, X, Y, this.w, this.h, (g, x, y) => Art.boss(g, this, x, y, f)); }
}

// ---------- 2. Rainha Mariposa ----------
class Rainha extends BossBase {
  constructor(tx, ty, id = 'rainha', w = 30, h = 22) {
    super(tx * T - 7, (ty + 1) * T - h, w, h, id);
    this.floorY = (ty + 1) * T;
    this.ghost = true; this.flier = true;
    this.colors = ['#7a4ab8', '#e0c0ff', '#f2c94c', '#2a1d36'];
    this.firstState = 'rise';
    // tempos [fase 1, fase 2]: pairar, aviso do mergulho, descanso no chão, velocidade do mergulho
    this.cfg = { hover: [100, 70], tele: [32, 22], rest: [60, 40], spd: [4.2, 5], shots: [5, 8], summonP: .25 };
  }
  c(k) { return this.cfg[k][this.ph2 ? 1 : 0]; }
  // projétil do ataque de chuva e filhotes convocados (a Imperatriz troca os dois)
  shot() { return new Spore(this.cx - 2 + (Math.random() - .5) * 60, this.y + this.h); }
  minion() { return new Flyer(0, 0, 3, true); }
  hoverY() { return this.floorY - 94 + Math.sin(this.t * .05) * 5; }
  update() {
    if (!this.common()) return;
    const p = Game.player, ph2 = this.ph2;
    const steer = (tx, ty, acc, max) => {
      this.vx += Math.max(-acc, Math.min(acc, (tx - this.cx) * .02));
      this.vy += Math.max(-acc, Math.min(acc, (ty - this.y) * .03));
      const sp = Math.hypot(this.vx, this.vy); if (sp > max) { this.vx *= max / sp; this.vy *= max / sp; }
      this.vx *= .96; this.vy *= .92;
    };
    switch (this.state) {
      case 'hover':
        this.face();
        steer(p.cx + Math.sin(this.t * .03) * 50, this.hoverY(), .25, ph2 ? 2 : 1.5);
        if (this.t > this.c('hover')) {
          const r = Math.random();
          const minions = Game.enemies.filter(e => e.minion).length;
          if (ph2 && minions < 2 && r < this.cfg.summonP) this.setState('summon');
          else if (r < .55) this.setState('tele');
          else this.setState('spores');
        }
        break;
      case 'tele':
        this.vx *= .85; this.vy *= .85;
        this.face();
        if (this.t > this.c('tele')) {
          const tx = p.cx - this.w / 2, ty = p.y - 6;
          const dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy) || 1, sp = this.c('spd');
          this.vx = dx / d * sp; this.vy = Math.max(1.2, dy / d * sp);
          this.setState('swoop');
        }
        break;
      case 'swoop':
        if (this.t % 2 === 0) FX.parts.push({ x: this.cx, y: this.cy, vx: 0, vy: 0, life: 18, max: 18, size: 2, color: '#b98ae8', grav: 0, drag: 1, glow: true });
        if (this.y + this.h >= this.floorY - 1 || this.t > 70) {
          this.y = this.floorY - this.h; this.vx = 0; this.vy = 0;
          Game.shake = 5; Sfx.play('slam');
          FX.burst(this.cx, this.floorY, 14, ['#e0c0ff', '#7a4ab8'], { speed: 2, life: 24, angle: -Math.PI / 2, spread: 3 });
          this.setState('rest');
        }
        break;
      case 'rest':
        this.vx = 0; this.vy = 0;
        if (this.t > this.c('rest')) this.setState('rise');
        break;
      case 'rise':
        this.face();
        steer(this.cx, this.floorY - 94, .2, 1.6);
        if (this.y <= this.floorY - 90 || this.t > 90) this.setState('hover');
        break;
      case 'spores': {
        this.face();
        steer(p.cx, this.hoverY(), .2, 1);
        const n = this.c('shots');
        if (this.t % 12 === 0 && this.t / 12 <= n) {
          Game.projectiles.push(this.shot());
          Sfx.play('ui');
        }
        if (this.t > n * 12 + 20) this.setState('hover');
        break;
      }
      case 'summon':
        this.vx *= .9; this.vy *= .9;
        if (this.t === 30) {
          for (const s of [-1, 1]) {
            const m = this.minion(); m.minion = true; m.loot = 0; m.xp = 0;
            m.x = this.cx + s * 20; m.y = this.cy; m.hx = m.x; m.hy = m.y;
            Game.enemies.push(m);
            FX.burst(m.cx, m.cy, 12, ['#d86aa7', '#ffc0e0'], { speed: 2, life: 25, glow: true });
          }
          Sfx.play('roar');
        }
        if (this.t > 50) this.setState('hover');
        break;
    }
    // movimento livre, preso aos limites da arena
    this.x += this.vx; this.y += this.vy;
    this.x = Math.max(2 * T, Math.min((World.w - 2) * T - this.w, this.x));
    this.y = Math.max(3 * T, Math.min(this.floorY - this.h, this.y));
  }
  draw(c, X, Y, f) { Art.hires(c, X, Y, this.w, this.h, (g, x, y) => Art.rainha(g, this, x, y, f)); }
}

// ---------- 3. Raiz Ancestral ----------
class Raiz extends BossBase {
  constructor(tx, ty) {
    super(tx * T - 12, (ty + 1) * T - 34, 40, 34, 'raiz');
    this.floorY = (ty + 1) * T;
    this.rise = 1;
    this.colors = ['#5a3b22', '#4c8a2c', '#ff8a2a', '#3a2414'];
    this.firstState = 'walk';
  }
  update() {
    if (!this.common()) return;
    const p = Game.player, ph2 = this.ph2;
    this.untargetable = this.noContact = this.rise < .5;
    switch (this.state) {
      case 'walk':
        this.face();
        this.vx = this.facing * (ph2 ? .9 : .6);
        if (this.t > (ph2 ? 50 : 70)) {
          const r = Math.random();
          this.vx = 0;
          this.setState(r < .35 ? 'burrow' : r < .7 ? 'volleyWind' : 'slamWind');
        }
        break;
      case 'burrow':
        this.vx = 0;
        this.rise = Math.max(0, this.rise - .04);
        if (this.t % 4 === 0) FX.burst(this.cx, this.floorY, 3, ['#6b5a48', '#3a2716'], { speed: 1.5, life: 20, angle: -Math.PI / 2, spread: 2 });
        if (this.rise <= 0) {
          this.zone = new Zone(p.cx, this.floorY);
          Game.projectiles.push(this.zone);
          this.setState('under');
        }
        break;
      case 'under': {
        const z = this.zone;
        const follow = ph2 ? 45 : 60;
        if (this.t < follow) {
          const tx = p.cx - z.w / 2;
          z.x += (tx - z.x) * .08;
          z.x = Math.max(2 * T, Math.min((World.w - 2) * T - z.w, z.x));
        } else if (this.t < follow + 24) z.locked = true;
        else if (this.t === follow + 24) {
          z.active = true; z.harmless = false; z.under = false;
          Game.shake = 10; Sfx.play('slam');
          FX.burst(z.x + z.w / 2, this.floorY, 20, ['#5a3b22', '#7a5232', '#e8d8c0'], { speed: 3.5, life: 30, angle: -Math.PI / 2, spread: 1.5 });
        } else if (this.t > follow + 44) {
          z.dead = true; this.zone = null;
          this.x = z.x + z.w / 2 - this.w / 2;
          this.setState('emerge');
        }
        if (Game.frame % 3 === 0) FX.burst(z.x + Math.random() * z.w, this.floorY, 1, ['#6b5a48'], { speed: 1, life: 14, angle: -Math.PI / 2, spread: 1 });
        break;
      }
      case 'emerge':
        this.rise = Math.min(1, this.rise + .08);
        if (this.rise >= 1) this.setState('recover');
        break;
      case 'volleyWind':
        this.face();
        if (this.t > 24) {
          const n = ph2 ? 5 : 3;
          for (let i = 0; i < n; i++) {
            const tt = 55 + i * 6;
            const dx = p.cx - this.cx + (i - (n - 1) / 2) * 26;
            Game.projectiles.push(new Thorn(this.cx, this.y + 4, dx / tt, -(.18 * tt) / 2 - 1.5 - Math.random()));
          }
          Sfx.play('slash');
          this.setState('recover');
        }
        break;
      case 'slamWind':
        if (this.t > 24) {
          Game.shake = 10; Sfx.play('slam');
          const spd = ph2 ? 3.4 : 2.6, o = { h: 18, c1: '#5a3b22', c2: '#a8742a' };
          Game.projectiles.push(new Wave(this.x - 10, this.floorY, -1, spd, o), new Wave(this.x + this.w + 1, this.floorY, 1, spd, o));
          FX.burst(this.cx, this.floorY, 18, ['#6b5a48', '#5a3b22'], { speed: 2.5, life: 25, angle: -Math.PI / 2, spread: 2.5 });
          this.setState('recover');
        }
        break;
      case 'recover':
        this.vx = 0;
        if (this.t > (ph2 ? 24 : 40)) this.setState('walk');
        break;
    }
    if (this.state !== 'under') {
      this.vy = Math.min(this.vy + GRAV, MAXFALL);
      moveBody(this);
    }
  }
  draw(c, X, Y, f) { Art.hires(c, X, Y, this.w, this.h, (g, x, y) => Art.raiz(g, this, x, y, f)); }
}

// ---------- 4. Rei Grilo (Nv 30) ----------
// investidas, saltos que soltam ondas, chiado que arremessa espinhos sonoros; fase 2 chama grilos
class Grilo extends BossBase {
  constructor(tx, ty) {
    super(tx * T - 12, (ty + 1) * T - 28, 40, 28, 'grilo');
    this.colors = ['#2a9ac4', '#9ad8f0', '#f2c94c', '#123e52'];
  }
  update() {
    if (!this.common()) return;
    const p = Game.player, ph2 = this.ph2;
    if (this.state !== 'charge') this.contactDmg = 1;
    switch (this.state) {
      case 'idle':
        this.face(); this.vx *= .8;
        if (this.t > (ph2 ? 24 : 40)) {
          const r = Math.random(), far = Math.abs(p.cx - this.cx) > 80;
          const kids = Game.enemies.filter(e => e.minion && !e.dead).length;
          if (ph2 && kids < 2 && r < .18) this.setState('summon');
          else if (far && r < .5) this.setState('windup');
          else if (r < .78) this.startLeap();
          else this.setState('chirp');
        }
        break;
      case 'windup':
        this.vx = -this.facing * .3;
        if (this.t > (ph2 ? 16 : 24)) this.setState('charge');
        break;
      case 'charge':
        this.vx = this.facing * (ph2 ? 5.2 : 4.4);
        this.contactDmg = 2;
        if (this.t % 3 === 0) FX.burst(this.cx - this.facing * 18, this.y + this.h, 2, ['#3a9ac4', '#9ad8f0'], { speed: 1, life: 15, angle: -Math.PI / 2, spread: 2 });
        if (this.hitWall) {
          this.setState('stun'); this.vx = -this.facing * 1.6; this.vy = -2;
          Game.shake = 10; Sfx.play('slam');
          FX.burst(this.cx + this.facing * 20, this.cy, 16, ['#6b5a48', '#3a9ac4'], { speed: 3, life: 35 });
        }
        break;
      case 'stun':
        this.vx *= .9;
        if (this.t % 10 === 0) FX.burst(this.cx + 14 * this.facing, this.y + 2, 1, ['#ffe07a'], { speed: .6, life: 20, grav: 0, glow: true });
        if (this.t > (ph2 ? 28 : 46)) this.setState('idle');
        break;
      case 'leap':
        if (this.t > 4 && this.onGround) {
          Game.shake = 9; Sfx.play('slam');
          const fy = this.y + this.h, spd = ph2 ? 3.3 : 2.6, o = { h: 12, c1: '#1e6a8a', c2: '#9ad8f0' };
          Game.projectiles.push(new Wave(this.x - 10, fy, -1, spd, o), new Wave(this.x + this.w + 1, fy, 1, spd, o));
          FX.burst(this.cx, fy, 16, ['#6b5a48', '#3a9ac4'], { speed: 2.5, life: 25, angle: -Math.PI / 2, spread: 2.5 });
          this.vx = 0; this.setState('recover');
        }
        break;
      case 'chirp':
        this.face(); this.vx = 0;
        if (this.t % 6 === 0) FX.burst(this.cx + this.facing * 16, this.y + 6, 2, ['#e8fbff', '#7ad8f0'], { speed: 2, life: 16, grav: 0, glow: true });
        if (this.t > 26) {
          const n = ph2 ? 5 : 3;
          for (let i = 0; i < n; i++) {
            const tt = 50 + i * 7;
            const dx = p.cx - this.cx + (i - (n - 1) / 2) * 30;
            Game.projectiles.push(new Thorn(this.cx + this.facing * 14, this.y + 6, dx / tt, -(.18 * tt) / 2 - 1 - Math.random(), 'chirp'));
          }
          Sfx.play('slash');
          this.setState('recover');
        }
        break;
      case 'summon':
        this.vx = 0;
        if (this.t === 24) {
          for (const s of [-1, 1]) {
            const m = new Hopper(0, 0, 7); m.minion = true; m.loot = 0; m.xp = 0;
            m.x = this.cx + s * 30; m.y = this.y + this.h - m.h; m.dir = s;
            Game.enemies.push(m);
            FX.burst(m.cx, m.cy, 12, ['#3a9ac4', '#9ad8f0'], { speed: 2, life: 25 });
          }
          Sfx.play('roar');
        }
        if (this.t > 44) this.setState('idle');
        break;
      case 'recover':
        this.vx = 0;
        if (this.t > (ph2 ? 18 : 30)) {
          if (ph2 && !this.chained && Math.random() < .4) { this.chained = true; this.startLeap(); }
          else { this.chained = false; this.setState('idle'); }
        }
        break;
    }
    this.vy = Math.min(this.vy + GRAV, MAXFALL);
    moveBody(this);
  }
  startLeap() {
    const p = Game.player;
    this.setState('leap'); this.face();
    this.vy = -7.5;
    this.vx = Math.max(-3.8, Math.min(3.8, (p.cx - this.cx) / 48));
  }
  draw(c, X, Y, f) { Art.hires(c, X, Y, this.w, this.h, (g, x, y) => Art.grilo(g, this, x, y, f)); }
}

// ---------- 5. Imperatriz Vespa (Nv 38) ----------
// voa como a Rainha, mas mergulha mais rápido, chove ferrões e convoca vespas
class Imperatriz extends Rainha {
  constructor(tx, ty) {
    super(tx, ty, 'imperatriz', 32, 24);
    this.colors = ['#f2c230', '#1a1208', '#ff4a2a', '#e8f4ff'];
    this.cfg = { hover: [84, 60], tele: [28, 20], rest: [52, 36], spd: [4.8, 5.6], shots: [6, 9], summonP: .3 };
  }
  shot() { return new Thorn(this.cx - 3 + (Math.random() - .5) * 70, this.y + this.h, (Math.random() - .5) * .4, .6, 'sting'); }
  minion() { return new Wasp(0, 0, 10); }
  update() {
    super.update();
    this.contactDmg = this.state === 'swoop' ? 2 : 1;
  }
  draw(c, X, Y, f) { Art.hires(c, X, Y, this.w, this.h, (g, x, y) => Art.imperatriz(g, this, x, y, f)); }
}

// ---------- 6. Colosso de Âmbar (Nv 46) ----------
// lento e enorme: pisão com ondas, arremesso de âmbar e tremores que fazem cristais brotar do chão
class Colosso extends BossBase {
  constructor(tx, ty) {
    super(tx * T - 16, (ty + 1) * T - 40, 48, 40, 'colosso');
    this.floorY = (ty + 1) * T;
    this.colors = ['#ffb030', '#3a3036', '#fff0a0', '#8a4a0a'];
    this.firstState = 'walk';
    this.contactDmg = 2;
  }
  update() {
    if (!this.common()) return;
    const p = Game.player, ph2 = this.ph2;
    switch (this.state) {
      case 'walk':
        this.face();
        this.vx = this.facing * (ph2 ? .75 : .5);
        if (this.t % 30 === 0) { Game.shake = Math.max(Game.shake, 2); }
        if (this.t > (ph2 ? 44 : 60)) {
          const r = Math.random();
          this.vx = 0;
          this.setState(r < .33 ? 'quakeWind' : r < .66 ? 'volleyWind' : 'slamWind');
        }
        break;
      case 'quakeWind':
        // bate o punho no chão: o tremor persegue o personagem e explode em cristais
        if (this.t > 20) {
          Game.shake = 8; Sfx.play('slam');
          this.zone = new Zone(p.cx, this.floorY); this.zone.c1 = '#8a4a0a'; this.zone.c2 = '#ffb030';
          Game.projectiles.push(this.zone);
          this.setState('quake');
        }
        break;
      case 'quake': {
        const z = this.zone, follow = ph2 ? 40 : 56;
        if (this.t < follow) {
          z.x += (p.cx - z.w / 2 - z.x) * .08;
          z.x = Math.max(2 * T, Math.min((World.w - 2) * T - z.w, z.x));
        } else if (this.t < follow + 22) z.locked = true;
        else if (this.t === follow + 22) {
          z.active = true; z.harmless = false; z.under = false; z.dmg = 2;
          Game.shake = 10; Sfx.play('slam');
          FX.burst(z.x + z.w / 2, this.floorY, 20, ['#8a4a0a', '#ffb030', '#fff0a0'], { speed: 3.5, life: 30, angle: -Math.PI / 2, spread: 1.5 });
        } else if (this.t > follow + 42) { z.dead = true; this.zone = null; this.setState('recover'); }
        break;
      }
      case 'volleyWind':
        this.face();
        if (this.t > 26) {
          const n = ph2 ? 5 : 3;
          for (let i = 0; i < n; i++) {
            const tt = 56 + i * 6;
            const dx = p.cx - this.cx + (i - (n - 1) / 2) * 28;
            const th = new Thorn(this.cx, this.y + 6, dx / tt, -(.18 * tt) / 2 - 1.5 - Math.random(), 'amber'); th.dmg = 2;
            Game.projectiles.push(th);
          }
          Sfx.play('slash');
          this.setState('recover');
        }
        break;
      case 'slamWind':
        if (this.t > 26) {
          Game.shake = 12; Sfx.play('slam');
          const spd = ph2 ? 3.4 : 2.7, o = { h: 18, c1: '#8a4a0a', c2: '#ffb030' };
          const a = new Wave(this.x - 10, this.floorY, -1, spd, o), b = new Wave(this.x + this.w + 1, this.floorY, 1, spd, o);
          a.dmg = b.dmg = 2;
          Game.projectiles.push(a, b);
          FX.burst(this.cx, this.floorY, 18, ['#6b5a48', '#ffb030'], { speed: 2.5, life: 25, angle: -Math.PI / 2, spread: 2.5 });
          this.setState('recover');
        }
        break;
      case 'recover':
        this.vx = 0;
        if (this.t > (ph2 ? 22 : 36)) this.setState('walk');
        break;
    }
    this.vy = Math.min(this.vy + GRAV, MAXFALL);
    moveBody(this);
  }
  draw(c, X, Y, f) { Art.hires(c, X, Y, this.w, this.h, (g, x, y) => Art.colosso(g, this, x, y, f)); }
}

// ---------- 7. Tarasca Dourada (Nv 54) ----------
// fera de casco dourado e espinhoso com poderes de terra: tremores que perseguem,
// chuva de rochas do teto, rola como uma bola de espinhos e pisa criando ondas de terra
class Tarasca extends BossBase {
  constructor(tx, ty) {
    super(tx * T - 16, (ty + 1) * T - 40, 48, 40, 'tarasca');
    this.floorY = (ty + 1) * T;
    this.colors = ['#ffd84a', '#8a5a10', '#fff0a0', '#d8a020'];
    this.firstState = 'walk';
    this.contactDmg = 2;
    this.last = '';
  }
  // enrola (corpo baixo, dá para pular por cima) e desenrola
  curl(on) {
    if (on === this.rolled) return;
    this.rolled = on;
    const H = on ? 24 : 40;
    this.y += this.h - H; this.h = H;
  }
  update() {
    if (!this.common()) return;
    const p = Game.player, ph2 = this.ph2;
    switch (this.state) {
      case 'walk': {
        this.curl(false); this.face();
        this.vx = this.facing * (ph2 ? .8 : .55);
        if (this.t % 26 === 0) Game.shake = Math.max(Game.shake, 2);
        if (this.t > (ph2 ? 40 : 56)) {
          this.vx = 0;
          const opts = ['quakeWind', 'rockWind', 'rollWind', 'slamWind'].filter(o => o !== this.last);
          const far = Math.abs(p.cx - this.cx) > 110;
          const pick = far && Math.random() < .5 ? 'rollWind' : opts[Math.floor(Math.random() * opts.length)];
          this.last = pick; this.setState(pick);
        }
        break;
      }
      case 'quakeWind':
        // crava as garras no chão: a rachadura persegue o personagem e explode em espinhos de pedra
        if (this.t > 20) {
          Game.shake = 8; Sfx.play('slam');
          this.zones = [new Zone(p.cx, this.floorY)];
          if (ph2) this.zones.push(new Zone(p.cx + (p.cx < World.w * T / 2 ? 120 : -120), this.floorY));
          for (const z of this.zones) { z.c1 = '#8a5a10'; z.c2 = '#ffd84a'; Game.projectiles.push(z); }
          this.zone = this.zones[0];
          this.setState('quake');
        }
        break;
      case 'quake': {
        const follow = ph2 ? 38 : 52, z = this.zones[0];
        if (this.t < follow) {
          z.x += (p.cx - z.w / 2 - z.x) * .08;
          z.x = Math.max(2 * T, Math.min((World.w - 2) * T - z.w, z.x));
        } else if (this.t < follow + 22) { for (const q of this.zones) q.locked = true; }
        else if (this.t === follow + 22) {
          for (const q of this.zones) {
            q.active = true; q.harmless = false; q.under = false; q.dmg = 2;
            FX.burst(q.x + q.w / 2, this.floorY, 20, ['#8a5a10', '#ffd84a', '#fff0a0'], { speed: 3.5, life: 30, angle: -Math.PI / 2, spread: 1.5 });
          }
          Game.shake = 10; Sfx.play('slam');
        } else if (this.t > follow + 42) { for (const q of this.zones) q.dead = true; this.zones = null; this.zone = null; this.setState('recover'); }
        break;
      }
      case 'rockWind':
        // ruge para o teto: poeira cai e depois as rochas
        if (this.t % 4 === 0) {
          const x = p.cx + (Math.random() - .5) * 160;
          FX.parts.push({ x, y: 3 * T + 4, vx: 0, vy: .8, life: 30, max: 30, size: 1, color: '#c8a060', grav: .02, drag: 1 });
        }
        if (this.t === 1) { Game.shake = 6; Sfx.play('roar'); }
        if (this.t > 34) {
          const n = ph2 ? 6 : 4, ceil = 3 * T + 2;
          for (let i = 0; i < n; i++) {
            const x = Math.max(4 * T + 4, Math.min((World.w - 4) * T - 10, p.cx - 3 + (i - (n - 1) / 2) * 34 + (Math.random() - .5) * 10));
            const r = new Thorn(x, ceil - i * 10, 0, 0, 'rock'); r.dmg = 2; r.w = r.h = 8;
            Game.projectiles.push(r);
          }
          Game.shake = 8;
          this.setState('recover');
        }
        break;
      case 'rollWind':
        // se enrola no casco espinhoso…
        this.face(); this.curl(true); this.vx = -this.facing * .3;
        if (this.t % 3 === 0) FX.burst(this.cx, this.y + this.h, 2, ['#c8a060', '#ffd84a'], { speed: 1, life: 14, angle: -Math.PI / 2, spread: 2 });
        if (this.t > (ph2 ? 18 : 28)) { this.bounces = ph2 ? 1 : 0; this.setState('charge'); }
        break;
      case 'charge':
        // …e rola pela arena (pule por cima!)
        this.vx = this.facing * (ph2 ? 5 : 4.2);
        if (this.t % 3 === 0) FX.burst(this.cx - this.facing * 12, this.y + this.h, 2, ['#8a5a10', '#ffd84a'], { speed: 1, life: 15, angle: -Math.PI / 2, spread: 2 });
        if (this.hitWall) {
          Game.shake = 10; Sfx.play('slam');
          FX.burst(this.cx + this.facing * 12, this.cy, 14, ['#ffd84a', '#c8a060'], { speed: 2.5, life: 22 });
          if (this.bounces-- > 0) { this.facing = -this.facing; this.t = 0; }
          else { this.vx = -this.facing * 1.4; this.vy = -2; this.setState('stun'); }
        }
        break;
      case 'stun':
        this.vx *= .9;
        if (this.t > (ph2 ? 34 : 50)) { this.curl(false); this.setState('recover'); }
        break;
      case 'slamWind':
        if (this.t > 26) {
          Game.shake = 12; Sfx.play('slam');
          const spd = ph2 ? 3.6 : 2.8, o = { h: 18, c1: '#8a5a10', c2: '#ffd84a' };
          const a = new Wave(this.x - 10, this.floorY, -1, spd, o), b = new Wave(this.x + this.w + 1, this.floorY, 1, spd, o);
          a.dmg = b.dmg = 2;
          Game.projectiles.push(a, b);
          FX.burst(this.cx, this.floorY, 18, ['#6b5a48', '#ffd84a'], { speed: 2.5, life: 25, angle: -Math.PI / 2, spread: 2.5 });
          this.setState('recover');
        }
        break;
      case 'recover':
        this.vx = 0; this.curl(false);
        if (this.t > (ph2 ? 22 : 34)) this.setState('walk');
        break;
    }
    this.vy = Math.min(this.vy + GRAV, MAXFALL);
    moveBody(this);
  }
  draw(c, X, Y, f) { Art.hires(c, X, Y, this.w, this.h, (g, x, y) => Art.tarasca(g, this, x, y, f)); }
}

function makeBoss(id, tx, ty) {
  const C = { rainha: Rainha, raiz: Raiz, grilo: Grilo, imperatriz: Imperatriz, colosso: Colosso, tarasca: Tarasca }[id] || Guardiao;
  return new C(tx, ty);
}
