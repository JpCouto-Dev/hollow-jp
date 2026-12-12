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
  // Mago com o outfit Feiticeira Estelar, sem anel: rosa
  ROSA: [[150, 30, 110], [255, 110, 200], [255, 200, 236], [255, 255, 255]],
  // Sacerdote sem anel: luz dourada
  LUZ: [[150, 90, 20], [255, 196, 70], [255, 238, 170], [255, 255, 255]],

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
      this.img.rosa = {};
      for (const t in this.img.fogo) this.img.rosa[t] = this.img.fogo[t].map(c => this.recolor(c, this.ROSA));
      this.img.luz = {};
      for (const t in this.img.fogo) this.img.luz[t] = this.img.fogo[t].map(c => this.recolor(c, this.LUZ));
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
    const r = typeof Rings !== 'undefined' && Rings.equipped(), set = r ? this.img[r.el] : CLS === 'sacerdote' ? this.img.luz : (CLS === 'mago' && typeof Outfits !== 'undefined' && Outfits.key(CLS, Outfits.of()) === 'estelar') ? this.img.rosa : this.img.none;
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
    // Sacerdote: bolinha com a cruz (com anel, fica na cor do elemento e ganha o brilho dele por trás)
    const SO = s.kind !== 'arrow' && CLS === 'sacerdote' && Hero.cache['anim:sacerdote'] && Hero.cache['anim:sacerdote']._fx.orb;
    if (SO) {
      const r = typeof Rings !== 'undefined' && Rings.equipped(), h = (12 + (r ? r.r * .7 : 0)) * (1 + Math.sin(f * .45) * .05);
      c.save(); c.translate(X, Y); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      if (r) {
        const col = RING_ELEMENTS[r.el].colors, gr = c.createRadialGradient(0, 0, 0, 0, 0, h * .85);
        gr.addColorStop(0, col[1] + 'aa'); gr.addColorStop(1, col[0] + '00');
        c.globalCompositeOperation = r.el === 'sombrio' ? 'source-over' : 'lighter'; c.fillStyle = gr; c.beginPath(); c.arc(0, 0, h * .85, 0, Math.PI * 2); c.fill();
        c.globalCompositeOperation = 'source-over';
      }
      c.drawImage(r ? HeroSheet.sacOrbOf(r.el) || SO : SO, -h / 2, -h / 2, h, h);
      c.restore();
      return true;
    }
    const arrow = s.kind === 'arrow', P = this.pick(arrow ? 'a' : 'm'); if (!P) return false;
    c.save(); c.translate(X, Y);
    c.globalCompositeOperation = P.el === 'sombrio' ? 'source-over' : 'lighter';
    c.imageSmoothingEnabled = true;
    if (arrow) {
      c.rotate(Math.atan2(s.vy, s.vx));
      const L = [18, 22, 28, 34][P.k], h = Math.min(14, P.im.height * L / P.im.width);
      c.drawImage(P.im, -L * .85, -h / 2, L, h);
    } else {
      const h = (13 + P.k * 2) * (1 + Math.sin(f * .45) * .06);
      this.put(c, P.im, h, .5, .5);
    }
    c.restore();
    return true;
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
