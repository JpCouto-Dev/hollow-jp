'use strict';
// ============================================================
//  Partículas de morte (prancha do usuário img/particulas.png, 1324x245,
//  fundo transparente): o fragmento que sai do monstro e voa até o
//  personagem é uma chama azul; quando ele pega, vira brilhos que somem.
//  Linha de cima: chama nascendo (0-5), chama voando (6-11), virando
//  brilho (12-15). Linha de baixo: brilhos sumindo (16-27).
// ============================================================
const Souls = {
  ready: false, f: [], pops: [],
  ROW1: { y: [58, 135], x: [[25, 56], [92, 125], [161, 201], [243, 286], [328, 370], [411, 459], [505, 543], [588, 630], [671, 713], [753, 798], [838, 883], [921, 968], [1000, 1048], [1085, 1134], [1171, 1224], [1258, 1302]] },
  ROW2: { y: [150, 235], x: [[22, 55], [91, 127], [169, 201], [248, 280], [329, 361], [425, 454], [505, 536], [580, 629], [667, 715], [759, 798], [839, 875], [937, 948]] },
  CELL: 80, // todas as células do mesmo tamanho, centradas na peça (a animação não pula)
  H: 15,    // altura da célula no jogo (px)

  load() {
    const im = new Image();
    im.onload = () => {
      for (const R of [this.ROW1, this.ROW2]) for (const [a, b] of R.x) {
        const cx = (a + b) / 2, w = this.CELL, h = R.y[1] - R.y[0], c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(im, Math.round(cx - w / 2), R.y[0], w, h, 0, 0, w, h);
        this.f.push(c);
      }
      this.ready = true;
    };
    im.src = 'img/particulas.png?v=1';
  },
  put(c, i, x, y, k = 1, a = 1) {
    const im = this.f[i]; if (!im) return;
    const h = this.H * k, w = im.width * h / im.height;
    c.globalAlpha = a;
    c.drawImage(im, x - w / 2, y - h / 2, w, h);
  },
  // fragmento voando: nasce (0-5) e depois tremula em voo (6-11)
  flame(c, X, Y, t, seed) {
    const i = t < 12 ? Math.floor(t / 2) : 6 + Math.floor((t + seed) / 4) % 6;
    c.save(); c.imageSmoothingEnabled = true;
    this.put(c, i, X + 2, Y + 1, .85);
    c.restore();
  },
  // pegou o fragmento: brilhos que somem no lugar
  pop(x, y) {
    if (!this.ready) return;
    this.pops.push({ x, y, t: 0 });
    if (this.pops.length > 24) this.pops.shift();
  },
  draw(ctx, cx, cy) {
    if (!this.pops.length) return;
    ctx.save(); ctx.imageSmoothingEnabled = true;
    for (const p of this.pops) {
      p.t++;
      const i = 12 + Math.floor(p.t / 2);
      if (i < this.f.length) this.put(ctx, i, Math.round(p.x - cx), Math.round(p.y - cy), .9);
    }
    ctx.restore();
    this.pops = this.pops.filter(p => 12 + Math.floor(p.t / 2) < this.f.length);
  },
};
Souls.load();
