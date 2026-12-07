'use strict';
// ============================================================
//  Repaginação dos heróis (prancha do usuário img/herois/prancha.webp,
//  1536x1024, fundo xadrez desenhado na imagem). Recorta os quadros na
//  hora, tira o xadrez e o brilho azul dos golpes (o efeito do golpe é o
//  do anel, desenhado por Powers) e troca os quadros de Hero.anim.
//  Enquanto a imagem não carrega, ficam os quadros antigos.
// ============================================================
const HeroSheet = {
  ready: false,
  // caixas [x0, y0, x1, y1] na prancha; h = altura do boneco parado (meio-pixels, igual à de antes)
  CLS: {
    andarilho: {
      h: 50,
      idle: [[186, 61, 255, 157], [262, 57, 331, 158], [338, 60, 407, 158]],
      run: [[179, 192, 265, 285], [264, 193, 340, 295], [344, 196, 414, 296], [416, 201, 496, 294], [496, 201, 573, 290], [576, 199, 650, 296], [655, 199, 736, 289], [738, 199, 819, 296]],
      atk0: [[863, 9, 1045, 139], [1033, 19, 1209, 129]],
      atk1: [[842, 187, 975, 277], [994, 166, 1152, 290]],
      jump: [[1239, 12, 1353, 124]],
      fall: [[1293, 204, 1384, 312]],
      up: [[1375, 32, 1528, 165]],
      down: [[1178, 171, 1277, 272]],
      land: [[1293, 204, 1384, 312]],
    },
    mago: {
      h: 52,
      idle: [[188, 376, 270, 480], [281, 375, 355, 480], [367, 376, 443, 480], [457, 374, 531, 480], [543, 376, 620, 480], [632, 379, 710, 480]],
      run: [[195, 612, 268, 694], [275, 615, 355, 694], [373, 615, 437, 698], [464, 615, 533, 696], [552, 615, 614, 699], [627, 616, 702, 698]],
      atk0: [[759, 372, 862, 458], [861, 366, 953, 452], [959, 364, 1044, 454]],
      atk1: [[767, 515, 847, 604], [862, 509, 968, 602]],
      atk2: [[763, 622, 841, 699], [854, 624, 944, 701]],
      jump: [[1171, 392, 1271, 496]],
      fall: [[1271, 405, 1371, 504]],
      land: [[1190, 541, 1260, 625]],
    },
    arqueiro: {
      h: 45,
      idle: [[181, 735, 253, 824], [272, 737, 341, 824], [360, 737, 429, 819], [444, 737, 515, 819], [530, 738, 600, 819], [613, 739, 688, 826]],
      run: [[175, 855, 250, 953], [255, 859, 328, 955], [334, 860, 404, 954], [411, 860, 481, 955], [488, 860, 555, 957], [558, 861, 625, 960], [628, 867, 696, 964]],
      atk0: [[712, 737, 806, 823], [821, 737, 932, 816], [940, 736, 1027, 817]],
      atk1: [[719, 870, 814, 958], [838, 865, 898, 947], [947, 852, 1025, 931]],
      jump: [[1138, 874, 1205, 982]],
      fall: [[1236, 862, 1309, 945]],
      land: [[1326, 882, 1412, 961]],
    },
  },

  // Prancha 2 (img/herois/prancha2.webp, 1536x1024): olhar para cima/baixo no chão e pulo olhando
  // para cima/baixo, 6 quadros cada; a altura é igual à do boneco parado
  CLS2: {
    andarilho: {
      lookUp: [[37, 29, 131, 161], [168, 30, 257, 161], [289, 32, 375, 161], [408, 31, 495, 161], [529, 31, 616, 161], [648, 32, 733, 161]],
      lookDown: [[803, 36, 897, 161], [925, 36, 1018, 161], [1047, 38, 1143, 161], [1165, 41, 1261, 161], [1287, 44, 1378, 161], [1404, 46, 1497, 161]],
      jumpUp: [[30, 181, 128, 319], [168, 186, 258, 323], [289, 184, 377, 308], [410, 178, 500, 311], [528, 181, 616, 315], [641, 188, 731, 314]],
      jumpDown: [[799, 193, 913, 307], [936, 199, 1033, 306], [1056, 194, 1153, 301], [1175, 200, 1267, 311], [1295, 203, 1387, 322], [1404, 220, 1500, 323]],
    },
    mago: {
      lookUp: [[38, 374, 142, 506], [175, 377, 265, 506], [293, 376, 380, 505], [412, 376, 507, 504], [530, 376, 623, 504], [653, 378, 745, 504]],
      lookDown: [[808, 374, 907, 505], [936, 373, 1030, 505], [1057, 377, 1149, 506], [1176, 379, 1271, 505], [1295, 383, 1389, 505], [1412, 382, 1511, 505]],
      jumpUp: [[33, 537, 146, 663], [175, 530, 273, 665], [300, 533, 394, 649], [422, 520, 518, 645], [532, 526, 630, 650], [651, 536, 750, 655]],
      jumpDown: [[804, 545, 907, 664], [933, 548, 1034, 661], [1058, 543, 1158, 655], [1181, 545, 1277, 653], [1304, 549, 1397, 655], [1415, 552, 1517, 664]],
    },
    arqueiro: {
      lookUp: [[25, 704, 132, 821], [167, 708, 258, 821], [284, 707, 377, 821], [407, 708, 497, 820], [522, 705, 615, 822], [646, 706, 736, 820]],
      lookDown: [[796, 703, 897, 821], [923, 708, 1021, 823], [1045, 707, 1147, 823], [1172, 708, 1258, 823], [1285, 709, 1377, 823], [1402, 710, 1495, 825]],
      jumpUp: [[16, 840, 145, 969], [159, 840, 273, 965], [279, 843, 390, 972], [409, 839, 515, 975], [520, 839, 623, 975], [634, 844, 743, 967]],
      jumpDown: [[790, 855, 905, 979], [931, 859, 1032, 962], [1047, 857, 1152, 970], [1175, 860, 1277, 980], [1293, 861, 1393, 980], [1404, 860, 1500, 979]],
    },
  },

  load() {
    const im = new Image();
    im.onload = () => {
      try { this.build(im); } catch (e) { console.warn('HeroSheet', e); }
    };
    im.src = 'img/herois/prancha.webp?v=1';
  },

  build(im) {
    const W = im.width, H = im.height, [c, g] = this.canvas(W, H);
    g.drawImage(im, 0, 0);
    const id = g.getImageData(0, 0, W, H), d = id.data;
    this.clearChecker(d, W, H);
    g.putImageData(id, 0, 0);
    for (const cls in this.CLS) {
      const C = this.CLS[cls], s = C.h / (C.idle[0][3] - C.idle[0][1]);
      const out = {};
      for (const a in C) if (a !== 'h') out[a] = C[a].map(b => this.frame(d, W, b, s, /^atk|^up$|^down$|^fall$|^jump$/.test(a)));
      // os golpes (3 sequências) usam os quadros de ataque que existirem
      for (const k of ['atk0', 'atk1', 'atk2']) if (!out[k]) delete out[k];
      // efeitos antigos (brilho da magia do mago sem anel etc.) continuam
      const old = Hero.hasAnim(cls) ? Hero.anim(cls, false) : null;
      out._fx = old ? old._fx : {};
      Hero.cache['anim:' + cls] = out;
      Hero.cache['anim:' + cls + ':s'] = this.shadowOf(out);
    }
    // quadros de pulo, queda, pouso e golpes para cima/baixo da prancha nova
    Object.assign(Hero.POSE, {
      andarilho: { up: ['up', 0], down: ['down', 0], land: ['land', 0], fall: [0], rise: [0], apex: [0], row: 8 },
      mago: { up: ['atk0', 2], down: ['fall', 0], land: ['land', 0], fall: [0], rise: [0], apex: [0], row: 6 },
      arqueiro: { up: ['atk0', 1], down: ['fall', 0], land: ['land', 0], fall: [0], rise: [0], apex: [0], row: 7 },
    });
    this.ready = true;
    if (typeof UI !== 'undefined') UI.dirty = true;
    const im2 = new Image();
    im2.onload = () => { try { this.build2(im2); } catch (e) { console.warn('HeroSheet2', e); } };
    im2.src = 'img/herois/prancha2.webp?v=1';
  },
  // olhar para cima/baixo e pulo olhando para cima/baixo (prancha 2)
  build2(im) {
    const W = im.width, H = im.height, [c, g] = this.canvas(W, H);
    g.drawImage(im, 0, 0);
    const id = g.getImageData(0, 0, W, H), d = id.data;
    this.clearChecker(d, W, H);
    for (const cls in this.CLS2) {
      const C = this.CLS2[cls], s = this.CLS[cls].h / (C.lookUp[0][3] - C.lookUp[0][1]);
      const out = Hero.cache['anim:' + cls], sh = Hero.cache['anim:' + cls + ':s'];
      if (!out) continue;
      const add = {};
      for (const a in C) add[a] = C[a].map(b => this.frame(d, W, b, s, false));
      Object.assign(out, add);
      if (sh) Object.assign(sh, this.shadowOf(add));
    }
    this.look = true;
  },

  canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; },

  // o xadrez (branco e cinza claro) vira transparente: tudo ligado à borda da imagem
  // e também as manchas fechadas grandes (vãos entre braço e corpo)
  clearChecker(d, W, H) {
    const N = W * H, bg = new Uint8Array(N);
    for (let p = 0; p < N; p++) { const r = d[p * 4], g = d[p * 4 + 1], b = d[p * 4 + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mn >= 218 && mx - mn < 14) bg[p] = 1; }
    const seen = new Uint8Array(N), list = [];
    for (let p0 = 0; p0 < N; p0++) {
      if (!bg[p0] || seen[p0]) continue;
      const st = [p0], comp = []; seen[p0] = 1; let edge = false;
      while (st.length) {
        const p = st.pop(); comp.push(p); const x = p % W, y = (p / W) | 0;
        if (x === 0 || y === 0 || x === W - 1 || y === H - 1) edge = true;
        if (x > 0 && bg[p - 1] && !seen[p - 1]) { seen[p - 1] = 1; st.push(p - 1); }
        if (x < W - 1 && bg[p + 1] && !seen[p + 1]) { seen[p + 1] = 1; st.push(p + 1); }
        if (y > 0 && bg[p - W] && !seen[p - W]) { seen[p - W] = 1; st.push(p - W); }
        if (y < H - 1 && bg[p + W] && !seen[p + W]) { seen[p + W] = 1; st.push(p + W); }
      }
      if (edge || comp.length > 40) for (const p of comp) d[p * 4 + 3] = 0;
    }
    // franja clara que sobra na beirada do boneco (mistura do xadrez com o contorno)
    for (let pass = 0; pass < 2; pass++) {
      const kill = [];
      for (let p = W; p < N - W; p++) {
        if (!d[p * 4 + 3]) continue;
        const r = d[p * 4], g = d[p * 4 + 1], b = d[p * 4 + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        if (mn < 185 || mx - mn > 24) continue;
        if (!d[(p - 1) * 4 + 3] || !d[(p + 1) * 4 + 3] || !d[(p - W) * 4 + 3] || !d[(p + W) * 4 + 3]) kill.push(p);
      }
      for (const p of kill) d[p * 4 + 3] = 0;
    }
  },

  // recorta um quadro: tira o brilho azul (golpes), fica com o boneco (maior mancha) e reduz
  frame(d, W, [x0, y0, x1, y1], s, fx) {
    const w = x1 - x0, h = y1 - y0, on = new Uint8Array(w * h), px = (x, y) => ((y0 + y) * W + x0 + x) * 4;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = px(x, y); if (d[i + 3] < 128) continue;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      // brilho dos efeitos: azul claro saturado / quase branco azulado (o efeito agora é o do anel)
      if (fx && ((b >= 200 && g >= 140 && b - r >= 45) || (b >= 235 && g >= 225 && r >= 200 && b > r + 8))) continue;
      on[y * w + x] = 1;
    }
    // maior mancha (8 vizinhos)
    const lab = new Int32Array(w * h).fill(-1); let best = -1, bestN = 0, id = 0;
    for (let p0 = 0; p0 < w * h; p0++) {
      if (!on[p0] || lab[p0] >= 0) continue;
      const st = [p0]; lab[p0] = id; let n = 0;
      while (st.length) {
        const p = st.pop(); n++; const x = p % w, y = (p / w) | 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const q = ny * w + nx; if (on[q] && lab[q] < 0) { lab[q] = id; st.push(q); }
        }
      }
      if (n > bestN) { bestN = n; best = id; } id++;
    }
    // reduz por média de área (só os pixels do boneco)
    const w2 = Math.max(1, Math.round(w * s)), h2 = Math.max(1, Math.round(h * s));
    const [cv, g] = this.canvas(w2, h2), img = g.createImageData(w2, h2), o = img.data;
    for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) {
      let r = 0, gg = 0, b = 0, n = 0, tot = 0;
      const ya = Math.floor(y / s), yb = Math.min(h, Math.max(ya + 1, Math.floor((y + 1) / s)));
      const xa = Math.floor(x / s), xb = Math.min(w, Math.max(xa + 1, Math.floor((x + 1) / s)));
      for (let yy = ya; yy < yb; yy++) for (let xx = xa; xx < xb; xx++) {
        tot++; const p = yy * w + xx; if (lab[p] !== best) continue;
        const i = px(xx, yy); r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++;
      }
      if (!tot || n / tot < .45) continue;
      const k = (y * w2 + x) * 4; o[k] = r / n; o[k + 1] = gg / n; o[k + 2] = b / n; o[k + 3] = 255;
    }
    // corta as bordas vazias
    let t = h2, bt = -1, l = w2, rt = -1;
    for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) if (o[(y * w2 + x) * 4 + 3]) { t = Math.min(t, y); bt = Math.max(bt, y); l = Math.min(l, x); rt = Math.max(rt, x); }
    if (bt < 0) return { cv, ax: w2 >> 1, ay: h2 - 1, w: w2, h: h2 };
    g.putImageData(img, 0, 0);
    const W2 = rt - l + 1, H2 = bt - t + 1, [cv2, g2] = this.canvas(W2, H2);
    g2.drawImage(cv, l, t, W2, H2, 0, 0, W2, H2);
    // âncora: x = centro da cabeça (30% de cima), y = pés (última linha)
    const hr = Math.max(1, Math.round(H2 * .3)); let sx = 0, n = 0;
    for (let y = t; y < t + hr; y++) for (let x = l; x <= rt; x++) if (o[(y * w2 + x) * 4 + 3]) { sx += x - l; n++; }
    return { cv: cv2, ax: Math.round(n ? sx / n : W2 / 2), ay: H2 - 1, w: W2, h: H2 };
  },

  // versão "sombra" (silhueta escura da tela de título), igual à de antes
  shadowOf(out) {
    const res = {};
    for (const a in out) {
      if (a === '_fx') { res._fx = out._fx; continue; }
      res[a] = out[a].map(q => {
        const [cv, g] = this.canvas(q.w, q.h); g.drawImage(q.cv, 0, 0);
        const id = g.getImageData(0, 0, q.w, q.h), d = id.data;
        for (let i = 0; i < d.length; i += 4) {
          if (!d[i + 3]) continue;
          const l = (d[i] + d[i + 1] + d[i + 2]) / 3, v = l > 200 ? [232, 224, 255] : [10 + l * .08, 8 + l * .06, 20 + l * .14];
          d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2];
        }
        g.putImageData(id, 0, 0);
        return { cv, ax: q.ax, ay: q.ay, w: q.w, h: q.h };
      });
    }
    return res;
  },
};
// olhar para cima/baixo (segurando a tecla) e pulo/queda com os quadros da prancha 2
(() => {
  const base = Hero.animFrame.bind(Hero);
  Hero.animFrame = function (cls, p, shadow) {
    const F = this.anim(cls, shadow);
    if (shadow || !HeroSheet.look || !F.lookUp) return base(cls, p, shadow);
    const t = p.anim || 0, air = !p.onGround, me = p === Game.player;
    const up = me && Input.held('up'), down = me && Input.held('down');
    const cyc = (L, sp) => L[Math.floor(t / sp) % L.length];
    if (p.atkT > 0) {
      if (p.atkDir === 'up') return air ? cyc(F.jumpUp, 4) : cyc(F.lookUp, 4);
      if (p.atkDir === 'down') return cyc(F.jumpDown, 4);
      return base(cls, p, shadow);
    }
    if (air) {
      // subindo olha para cima, caindo olha para baixo (segurar cima/baixo troca)
      if (up) return cyc(F.jumpUp, 5);
      if (down) return cyc(F.jumpDown, 5);
      return p.vy < .5 ? cyc(F.jumpUp, 5) : cyc(F.jumpDown, 5);
    }
    const run = me ? p._moving : Math.abs(p.vx) > .1;
    if (!run && !(p._land > 0)) {
      if (up) return cyc(F.lookUp, 8);
      if (down) return cyc(F.lookDown, 8);
    }
    return base(cls, p, shadow);
  };
})();
HeroSheet.load();
// Mago (pedido do usuário): a bolinha do cajado fica na cor do anel equipado
// (fogo, elétrico, gelo, sombrio). Cada quadro recolorido fica guardado.
const StaffOrb = {
  PAL: {
    fogo: ['#7a1606', '#ff4a1a', '#ffb020', '#fff0a0'],
    gelo: ['#1a5a8a', '#5ac8ff', '#c8f2ff', '#ffffff'],
    eletrico: ['#7a6a08', '#f5d21a', '#fff36a', '#ffffff'],
    sombrio: ['#2a0a4a', '#8a4aff', '#c080ff', '#f0d8ff'],
  },
  rgb: h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)),
  hue(r, g, b) {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx === mn) return -1;
    let h = mx === r ? ((g - b) / (mx - mn)) * 60 : mx === g ? (2 + (b - r) / (mx - mn)) * 60 : (4 + (r - g) / (mx - mn)) * 60;
    return h < 0 ? h + 360 : h;
  },
  // azul-ciano forte da bolinha (o chapéu e a roupa são roxos, ficam de fora)
  isOrb(r, g, b) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), h = this.hue(r, g, b); return mx >= 120 && (mx - mn) / mx >= .35 && h >= 185 && h <= 232; },
  isBlue(r, g, b) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), h = this.hue(r, g, b); return mx >= 50 && (mx - mn) / mx >= .25 && h >= 180 && h <= 240; },
  recolor(q, el) {
    const P = this.PAL[el].map(this.rgb), { w, h } = q;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(q.cv, 0, 0);
    const id = g.getImageData(0, 0, w, h), d = id.data, on = new Uint8Array(w * h);
    for (let p = 0; p < w * h; p++) { const i = p * 4; if (d[i + 3] && this.isOrb(d[i], d[i + 1], d[i + 2])) on[p] = 1; }
    // grupos de pixels da bolinha: fica o maior e os que estão perto dele
    const lab = new Int32Array(w * h).fill(-1), comps = [];
    for (let p0 = 0; p0 < w * h; p0++) {
      if (!on[p0] || lab[p0] >= 0) continue;
      const st = [p0], cp = { n: 0, x0: 1e9, y0: 1e9, x1: -1, y1: -1, px: [] }; lab[p0] = comps.length;
      while (st.length) {
        const p = st.pop(), x = p % w, y = (p / w) | 0; cp.n++; cp.px.push(p);
        cp.x0 = Math.min(cp.x0, x); cp.x1 = Math.max(cp.x1, x); cp.y0 = Math.min(cp.y0, y); cp.y1 = Math.max(cp.y1, y);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const k = ny * w + nx; if (on[k] && lab[k] < 0) { lab[k] = comps.length; st.push(k); }
        }
      }
      comps.push(cp);
    }
    if (!comps.length) return q;
    const big = comps.reduce((a, b) => b.n > a.n ? b : a), M = 4;
    const keep = new Uint8Array(w * h);
    for (const cp of comps) if (cp === big || (cp.x1 >= big.x0 - M && cp.x0 <= big.x1 + M && cp.y1 >= big.y0 - M && cp.y0 <= big.y1 + M)) for (const p of cp.px) keep[p] = 1;
    // borda escura azul colada na bolinha também troca de cor
    for (let y = big.y0 - M; y <= big.y1 + M; y++) for (let x = big.x0 - M; x <= big.x1 + M; x++) {
      if (x < 0 || y < 0 || x >= w || y >= h) continue; const p = y * w + x, i = p * 4;
      if (keep[p] || !d[i + 3] || !this.isBlue(d[i], d[i + 1], d[i + 2])) continue;
      let near = false; for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < w && ny < h && keep[ny * w + nx] === 1) { near = true; break; } }
      if (near) keep[p] = 2;
    }
    for (let p = 0; p < w * h; p++) {
      if (!keep[p]) continue; const i = p * 4;
      // brilho do pixel -> degradê da cor do anel (escuro, cor, claro, brilho)
      const t = Math.max(0, Math.min(1, (Math.max(d[i], d[i + 1], d[i + 2]) / 255 - .25) / .75)) * 3;
      const k = Math.min(2, Math.floor(t)), f = t - k, A = P[k], B = P[k + 1];
      d[i] = A[0] + (B[0] - A[0]) * f; d[i + 1] = A[1] + (B[1] - A[1]) * f; d[i + 2] = A[2] + (B[2] - A[2]) * f;
    }
    g.putImageData(id, 0, 0);
    return Object.assign({}, q, { cv: c });
  },
  frame(q, el) {
    if (!q || !q.cv || !this.PAL[el]) return q;
    const C = q._orb || (q._orb = {});
    return C[el] || (C[el] = this.recolor(q, el));
  },
};
(() => {
  const base = Hero.animFrame.bind(Hero);
  Hero.animFrame = function (cls, p, shadow) {
    const q = base(cls, p, shadow);
    if (cls !== 'mago' || shadow || !HeroSheet.ready || typeof Rings === 'undefined') return q;
    const r = Rings.equipped();
    return r ? StaffOrb.frame(q, r.el) : q;
  };
})();
