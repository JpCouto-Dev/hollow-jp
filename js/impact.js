'use strict';
// ============================================================
//  Efeitos de combate (Etapa 4): estrela de impacto nos golpes,
//  onda de choque quando o inimigo morre, faixa de luz nos drops
//  raros, brilho nos Fragmentos Dourados, faísca ao coletar e
//  números de dano com contorno e "pulo" ao aparecer.
//  Só visual: os ganchos chamam a função original primeiro e não
//  mudam dano, drops, XP nem tempo de nada.
//  Para voltar ao visual antigo, tire a tag deste arquivo do index.html.
// ============================================================

const Impact = {
  list: [], MAX: 70,
  add(o) { if (this.list.length < this.MAX) this.list.push(Object.assign({ t: 0 }, o)); },
  HERO: { andarilho: '#9ad8ff', mago: '#b89aff', arqueiro: '#c8f0a0', sacerdote: '#ffe08a' },

  update() {
    for (const o of this.list) o.t++;
    this.list = this.list.filter(o => o.t < o.max);
    // subiu de nível: anel dourado grande
    if (typeof S !== 'undefined' && S.level !== undefined) {
      if (this._lv !== undefined && S.level > this._lv && Game.player) {
        const p = Game.player;
        this.add({ k: 'ring', x: p.cx, y: p.cy, max: 34, r0: 4, r1: 46, col: '#f2d08a', w: 2 });
        this.add({ k: 'ring', x: p.cx, y: p.cy, max: 26, r0: 2, r1: 30, col: '#ffffff', w: 1 });
        this.add({ k: 'flash', x: p.cx, y: p.cy, max: 14, r: 34, col: '#f2d08a' });
      }
      this._lv = S.level;
    }
  },

  // tudo aqui é desenhado somando luz (o render já está em 'lighter')
  draw(c, cx, cy, f) {
    const P = Math.PI * 2;
    for (const o of this.list) {
      const k = o.t / o.max, X = Math.round(o.x - cx), Y = Math.round(o.y - cy);
      if (X < -80 || Y < -120 || X > VIEW_W + 80 || Y > VIEW_H + 80) continue;
      if (o.k === 'star') {
        // estrela de impacto: 4 raios que encolhem, mais 4 diagonais curtas
        const L = Math.round(o.len * (1 - k * .7)), a = 1 - k;
        c.globalAlpha = a; c.fillStyle = o.col;
        c.fillRect(X - L, Y, L * 2 + 1, 1); c.fillRect(X, Y - L, 1, L * 2 + 1);
        const d = Math.round(L * .45);
        for (let i = 1; i <= d; i++) { c.fillRect(X + i, Y + i, 1, 1); c.fillRect(X - i, Y + i, 1, 1); c.fillRect(X + i, Y - i, 1, 1); c.fillRect(X - i, Y - i, 1, 1); }
        c.fillStyle = '#ffffff'; c.globalAlpha = a * (o.t < 3 ? 1 : .6);
        c.fillRect(X - 1, Y - 1, 3, 3);
      } else if (o.k === 'ring') {
        const r = o.r0 + (o.r1 - o.r0) * (1 - (1 - k) * (1 - k));
        // anel desenhado em pixels (sem serrilhado suave, no estilo pixel art)
        c.globalAlpha = (1 - k) * .9; c.fillStyle = o.col;
        const n = Math.max(8, Math.round(r * 5)), w = o.w || 1;
        for (let i = 0; i < n; i++) { const a = i / n * P; c.fillRect(X + Math.round(Math.cos(a) * r), Y + Math.round(Math.sin(a) * r), w, w); }
      } else if (o.k === 'flash') {
        const g = c.createRadialGradient(X, Y, 0, X, Y, o.r);
        g.addColorStop(0, Scenery.rgba(o.col, .55 * (1 - k))); g.addColorStop(1, Scenery.rgba(o.col, 0));
        c.globalAlpha = 1; c.fillStyle = g; c.fillRect(X - o.r, Y - o.r, o.r * 2, o.r * 2);
      } else if (o.k === 'beam') {
        // faixa de luz do drop raro: sobe, fica e some devagar
        const up = Math.min(1, o.t / 10), fade = o.t > o.max - 30 ? (o.max - o.t) / 30 : 1, h = Math.round(o.h * up);
        const w = o.w + (Math.sin(f * .2) > 0 ? 1 : 0);
        const g = c.createLinearGradient(0, Y - h, 0, Y);
        g.addColorStop(0, Scenery.rgba(o.col, 0)); g.addColorStop(1, Scenery.rgba(o.col, .8 * fade));
        c.globalAlpha = 1; c.fillStyle = g; c.fillRect(X - w, Y - h, w * 2 + 1, h);
        c.globalAlpha = .8 * fade; c.fillStyle = '#ffffff'; c.fillRect(X, Y - Math.round(h * .7), 1, Math.round(h * .7));
        if (o.t % 6 === 0) FX.parts.push({ x: o.x + (Math.random() - .5) * o.w * 2, y: o.y - Math.random() * 6, vx: 0, vy: -.6 - Math.random() * .5, life: 26, max: 26, size: 1, color: o.col, grav: 0, drag: 1, glow: true });
      }
    }
    // Fragmentos Dourados no chão/voando: halo que pulsa
    for (const o of Game.pickups) if (o.gold && !o.dead) {
      const X = Math.round(o.x + 2 - cx), Y = Math.round(o.y + 2 - cy), r = 7 + Math.sin(f * .15 + o.x) * 1.5;
      const g = c.createRadialGradient(X, Y, 0, X, Y, r);
      g.addColorStop(0, 'rgba(255,210,58,.45)'); g.addColorStop(1, 'rgba(255,210,58,0)');
      c.globalAlpha = 1; c.fillStyle = g; c.fillRect(X - r, Y - r, r * 2, r * 2);
    }
    c.globalAlpha = 1; c.lineWidth = 1;
  },

  // números de dano: contorno escuro em 8 direções, sombra e "pulo" ao surgir
  drawNums(ctx, cx, cy) {
    ctx.textAlign = 'center';
    const K = .5; // tamanho dos números (pedido do usuário: 50% menores), contorno e sombra acompanham
    for (const n of FX.nums) {
      const crit = n.text.startsWith('CRÍTICO'), big = crit || /!$/.test(n.text);
      const pop = n.t < 6 ? 1.45 - n.t * .075 : 1, size = (big ? 11 : 10) * pop * K;
      let X = Math.round(n.x - cx), Y = Math.round(n.y - cy);
      if (crit && n.t < 10) X += (n.t % 2 ? 1 : -1);
      ctx.font = `bold ${size}px "Trebuchet MS", sans-serif`;
      ctx.globalAlpha = n.t > 35 ? (50 - n.t) / 15 : 1;
      ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillText(n.text, X + K, Y + 2 * K);
      ctx.fillStyle = '#140808';
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) ctx.fillText(n.text, X + dx * K, Y + dy * K);
      ctx.fillStyle = n.color; ctx.fillText(n.text, X, Y);
      // brilho no topo das letras (luz vinda de cima, como nos heróis)
      ctx.save(); ctx.beginPath(); ctx.rect(X - 200, Y - size, 400, size * .45); ctx.clip();
      ctx.globalAlpha *= .35; ctx.fillStyle = '#ffffff'; ctx.fillText(n.text, X, Y); ctx.restore();
    }
    ctx.globalAlpha = 1; ctx.textAlign = 'left';
  },
};

// ---------- ganchos (sempre chamam o original antes) ----------
(() => {
  const upd = FX.update, clr = FX.clear;
  FX.update = function () { upd.call(FX); Impact.update(); };
  FX.clear = function () { clr.call(FX); Impact.list = []; };
  FX.drawNums = (ctx, cx, cy) => Impact.drawNums(ctx, cx, cy);

  // golpe acertou: estrela de impacto (maior e laranja no crítico)
  const hit = Game.hitEnemy;
  Game.hitEnemy = function (e, o = {}) {
    const n0 = FX.nums.length, r = hit.call(this, e, o);
    const last = FX.nums.length > n0 ? FX.nums[FX.nums.length - 1] : null, crit = !!(last && last.text.startsWith('CRÍTICO'));
    const p = this.player, dx = Math.sign(p.cx - e.cx) || 0;
    const x = e.cx + dx * Math.min(4, e.w * .3), y = e.cy - 1;
    const col = crit ? '#ffb347' : (Impact.HERO[CLS] || '#ffffff');
    Impact.add({ k: 'star', x, y, max: crit ? 12 : 8, len: crit ? 9 : 6, col });
    if (crit) Impact.add({ k: 'ring', x, y, max: 14, r0: 2, r1: 14, col: '#ffb347' });
    return r;
  };

  // inimigo derrotado: onda de choque na cor dele e um clarão rápido
  const kill = Enemy.prototype.kill;
  Enemy.prototype.kill = function () {
    const r = kill.apply(this, arguments);
    const col = (this.colors && this.colors[0]) || '#ffffff', big = this.isBoss ? 3 : this.rare ? 2 : 1;
    Impact.add({ k: 'ring', x: this.cx, y: this.cy, max: 18 + big * 6, r0: 2, r1: 10 + this.w * .6 * big, col, w: big > 1 ? 2 : 1 });
    Impact.add({ k: 'flash', x: this.cx, y: this.cy, max: 10 + big * 4, r: 12 + this.w * .5 * big, col });
    return r;
  };

  // fragmento coletado: faísca pequena no herói
  const col = Coin.prototype.collect;
  Coin.prototype.collect = function () {
    const r = col.apply(this, arguments), p = Game.player;
    Impact.add({ k: 'ring', x: p.cx, y: p.cy, max: 9, r0: 2, r1: this.gold ? 12 : 7, col: this.gold ? '#ffd23a' : '#7fe0ff' });
    return r;
  };

  // equipamento raro caiu: faixa de luz na cor da raridade
  const ann = Gear.announce;
  Gear.announce = function (it, src) {
    const r = ann.apply(this, arguments);
    if (src && src.cx !== undefined && it.r >= 1) {
      const rr = RARITIES[it.r], gy = (src.y + src.h) || src.cy;
      Impact.add({ k: 'beam', x: src.cx, y: gy, max: 70 + it.r * 25, h: 26 + it.r * 10, w: 2 + Math.min(2, it.r >> 1), col: rr.color });
      Impact.add({ k: 'ring', x: src.cx, y: src.cy, max: 22, r0: 3, r1: 14 + it.r * 4, col: rr.color, w: it.r >= 3 ? 2 : 1 });
    }
    return r;
  };
})();
