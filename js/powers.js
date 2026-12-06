'use strict';
// ============================================================
//  Poderes (prancha do usuário, img/poderes/poderes.webp, 843x562,
//  fundo transparente): golpe da espada, disparo do arqueiro e magia
//  do mago para cada elemento de anel. Cada raridade usa uma peça
//  maior/mais forte da mesma linha. Sem anel: as mesmas formas,
//  recoloridas no branco-azulado de antes.
// ============================================================
const Powers = {
  ready: false, img: {}, booms: [],
  // caixas [x0, y0, x1, y1] na prancha; 4 peças por tipo = Normal, Rara, Ultra Rara, Lendária
  // s = corte da espada, a = disparo (flecha), m = magia (orbe em voo), b = explosão da magia
  BOX: {
    fogo: {
      s: [[232, 22, 278, 71], [286, 17, 332, 71], [443, 16, 494, 70], [586, 18, 670, 70]],
      a: [[282, 134, 331, 152], [416, 131, 485, 161], [495, 131, 580, 165], [670, 134, 750, 162]],
      m: [[116, 80, 148, 117], [157, 82, 196, 119], [116, 80, 148, 117], [157, 82, 196, 119]],
      b: [[284, 76, 333, 121], [284, 76, 333, 121], [543, 76, 597, 124], [543, 76, 597, 124]],
    },
    gelo: {
      s: [[234, 177, 278, 220], [286, 170, 336, 219], [449, 178, 501, 219], [682, 180, 757, 217]],
      a: [[166, 283, 194, 296], [301, 281, 336, 301], [347, 281, 436, 304], [667, 279, 774, 305]],
      m: [[119, 231, 158, 270], [169, 231, 207, 272], [119, 231, 158, 270], [283, 224, 334, 272]],
      b: [[542, 228, 595, 276], [542, 228, 595, 276], [542, 228, 595, 276], [542, 228, 595, 276]],
    },
    eletrico: {
      s: [[240, 321, 280, 358], [290, 321, 338, 358], [452, 317, 507, 357], [584, 320, 668, 357]],
      a: [[290, 411, 342, 439], [404, 413, 452, 437], [470, 413, 606, 439], [681, 414, 752, 438]],
      m: [[118, 362, 150, 406], [118, 362, 150, 406], [392, 362, 455, 403], [392, 362, 455, 403]],
      b: [[531, 368, 588, 404], [531, 368, 588, 404], [595, 367, 670, 407], [595, 367, 670, 407]],
    },
    sombrio: {
      s: [[246, 444, 288, 478], [301, 446, 337, 482], [456, 442, 522, 479], [676, 444, 766, 480]],
      a: [[237, 533, 261, 549], [268, 531, 338, 552], [353, 531, 460, 552], [505, 532, 593, 554]],
      m: [[119, 486, 158, 525], [119, 486, 158, 525], [291, 482, 333, 525], [291, 482, 333, 525]],
      b: [[527, 482, 580, 527], [527, 482, 580, 527], [674, 487, 766, 526], [674, 487, 766, 526]],
    },
  },
  // sem anel: cores de antes (branco com brilho azul claro)
  NONE: [[40, 90, 220], [126, 200, 255], [223, 244, 255], [255, 255, 255]],

  load() {
    const im = new Image();
    im.onload = () => {
      for (const el in this.BOX) {
        this.img[el] = {};
        for (const t in this.BOX[el]) this.img[el][t] = this.BOX[el][t].map(b => this.cut(im, b));
      }
      // sem anel: formas do fogo recoloridas pelo brilho
      this.img.none = {};
      for (const t in this.img.fogo) this.img.none[t] = this.img.fogo[t].map(c => this.recolor(c, this.NONE));
      this.ready = true;
    };
    im.src = 'img/poderes/poderes.webp?v=1';
  },
  cut(im, [x0, y0, x1, y1]) {
    const m = 2, w = x1 - x0 + m * 2, h = y1 - y0 + m * 2, c = document.createElement('canvas');
    c.width = w; c.height = h; c.getContext('2d').drawImage(im, x0 - m, y0 - m, w, h, 0, 0, w, h);
    return c;
  },
  recolor(src, P) {
    const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    const g = c.getContext('2d'); g.drawImage(src, 0, 0);
    const id = g.getImageData(0, 0, c.width, c.height), d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const l = Math.min(1, (d[i] * .45 + d[i + 1] * .45 + d[i + 2] * .1) / 230) * (P.length - 1), j = Math.min(P.length - 2, Math.floor(l)), t = l - j;
      for (let q = 0; q < 3; q++) d[i + q] = P[j][q] + (P[j + 1][q] - P[j][q]) * t;
    }
    g.putImageData(id, 0, 0);
    return c;
  },
  // peça do anel equipado (ou a versão sem anel)
  pick(t) {
    const r = typeof Rings !== 'undefined' && Rings.equipped(), set = r ? this.img[r.el] : this.img.none;
    const k = r ? r.r : 1;
    return set && set[t] ? { im: set[t][k], k, el: r ? r.el : 'none' } : null;
  },
  // desenha a peça com altura h (px do jogo), ponto (ax, ay) da peça no lugar (0, 0)
  put(c, im, h, ax = .5, ay = .5) {
    const s = h / im.height, w = im.width * s;
    c.drawImage(im, -w * ax, -h * ay, w, h);
  },

  // ---------- golpe da espada ----------
  slash(c, p, X, Y) {
    const P = this.pick('s'); if (!P) return false;
    const dur = 12, prog = 1 - p.atkT / dur, f = p.facing;
    const cx = X + p.w / 2, cy = Y + p.h / 2;
    const ang = p.atkDir === 'up' ? -Math.PI / 2 : p.atkDir === 'down' ? Math.PI / 2 : 0;
    const H = (26 + P.k * 4) * (.75 + .25 * Math.min(1, prog * 2.5));
    c.save();
    c.globalAlpha = (p.atkT > 4 ? 1 : p.atkT / 4) * Math.min(1, prog * 4);
    c.translate(cx + (p.atkDir === 'fwd' ? f * 8 : 0), cy + (p.atkDir === 'up' ? -8 : p.atkDir === 'down' ? 9 : 0));
    if (p.atkDir === 'fwd' && f < 0) c.scale(-1, 1);
    c.rotate(ang);
    c.globalCompositeOperation = P.el === 'sombrio' ? 'source-over' : 'lighter';
    c.imageSmoothingEnabled = true;
    this.put(c, P.im, H, .3, .5);
    c.restore();
    return true;
  },

  // ---------- flecha e orbe ----------
  shot(c, s, X, Y, f) {
    const arrow = s.kind === 'arrow', P = this.pick(arrow ? 'a' : 'm'); if (!P) return false;
    c.save(); c.translate(X, Y);
    c.globalCompositeOperation = P.el === 'sombrio' ? 'source-over' : 'lighter';
    c.imageSmoothingEnabled = true;
    if (arrow) {
      c.rotate(Math.atan2(s.vy, s.vx));
      const L = [18, 22, 28, 34][P.k], h = Math.min(14, P.im.height * L / P.im.width);
      if (this.VORTEX) this.vortex(c, L, f, P, false); // metade de trás do redemoinho
      c.drawImage(P.im, -L * .85, -h / 2, L, h);
      if (this.VORTEX) this.vortex(c, L, f, P, true);  // metade da frente, por cima da flecha
    } else {
      const h = (13 + P.k * 2) * (1 + Math.sin(f * .45) * .06);
      this.put(c, P.im, h, .5, .5);
    }
    c.restore();
    return true;
  },
  // redemoinho em volta da flecha (TESTE: VORTEX = false desliga tudo)
  // fios em espiral que giram ao redor da flecha, abrindo da ponta para trás, nas cores do anel
  VORTEX: true,
  VCOL_NONE: ['#4a8cff', '#7ec8ff', '#dff4ff'],
  vortex(c, L, f, P, front) {
    const col = P.el === 'none' || typeof RING_ELEMENTS === 'undefined' ? this.VCOL_NONE : RING_ELEMENTS[P.el].colors;
    const big = 1 + P.k * .15, x0 = L * .1, x1 = -L * 1.25, N = 3, spin = f * .32;
    c.lineCap = 'round';
    for (let s = 0; s < N; s++) {
      const ph = spin + s * Math.PI * 2 / N;
      c.strokeStyle = col[s % col.length];
      // cada fio em pedaços: a profundidade (cos) decide se o pedaço fica atrás ou na frente da flecha
      for (let x = x0; x > x1; x -= 1.5) {
        const xb = x - 1.5, t = (x0 - x) / (x0 - x1), tb = (x0 - xb) / (x0 - x1);
        const a = ph + x * .42, ab = ph + xb * .42;
        const fr = Math.cos((a + ab) / 2) > 0;
        if (fr !== front) continue;
        const r = (1.2 + t * 4.2) * big, rb = (1.2 + tb * 4.2) * big;
        c.globalAlpha = (1 - t) * (fr ? .95 : .45);
        c.lineWidth = (fr ? 1.3 : .9) * (1 - t * .5);
        c.beginPath(); c.moveTo(x, Math.sin(a) * r); c.lineTo(xb, Math.sin(ab) * rb); c.stroke();
      }
    }
    // anéis de vento que correm da ponta para trás
    if (front) {
      c.strokeStyle = col[2] || col[0]; c.lineWidth = .8;
      for (let i = 0; i < 2; i++) {
        const t = ((f * .06) + i * .5) % 1, x = x0 + (x1 - x0) * t, r = (1.5 + t * 4.5) * big;
        c.globalAlpha = .7 * (1 - t);
        c.beginPath(); c.ellipse(x, 0, r * .3, r, 0, -Math.PI / 2, Math.PI / 2); c.stroke();
      }
    }
    c.globalAlpha = 1;
  },
  // explosão da magia (desenhada por cima, depois da luz)
  boom(x, y) {
    const P = this.pick('b'); if (!P) return;
    this.booms.push({ x, y, im: P.im, k: P.k, dark: P.el === 'sombrio', t: 0, max: 20 });
    if (this.booms.length > 12) this.booms.shift();
  },
  draw(ctx, cx, cy) {
    if (!this.booms.length) return;
    ctx.save(); ctx.imageSmoothingEnabled = true;
    for (const b of this.booms) {
      b.t++;
      const q = b.t / b.max, h = (26 + b.k * 5) * (.6 + .4 * Math.min(1, q * 3));
      ctx.globalAlpha = q < .6 ? 1 : (1 - q) / .4;
      ctx.globalCompositeOperation = b.dark ? 'source-over' : 'lighter';
      ctx.save(); ctx.translate(Math.round(b.x - cx), Math.round(b.y - cy)); this.put(ctx, b.im, h, .5, .62); ctx.restore();
    }
    ctx.restore();
    this.booms = this.booms.filter(b => b.t < b.max);
  },
};
Powers.load();
