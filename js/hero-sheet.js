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
HeroSheet.load();
