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
  // prancha nova (pedido do usuário em 2026-12-10): img/herois/herois.webp, 1535x1024, já com fundo
  // transparente, com as 4 classes (Guerreiro = andarilho, Mago, Arqueiro, Sacerdote)
  SRC: 'img/herois/herois.webp?v=1',
  // tamanho de todos os heróis e outfits (HERO_SIZE em js/hero.js): entra na redução da prancha
  SIZE: typeof HERO_SIZE !== 'undefined' ? HERO_SIZE : 1,
  NEW: true,
  // ajuste de tamanho dos bonecos novos (pedido do usuário): o Mago ~5% mais baixo (MENOR) e ~10% mais estreito
  // (MENOR x LX). Os golpes, da prancha anterior, já eram menores e ficam como estão. _lx = largura usada em frame()
  MENOR: { mago: .95 }, LX: { mago: .945 }, _lx: 1,
  CLS: {
    andarilho: {
      h: 50,
      idle: [[175,49,250,141],[255,50,330,142],[335,50,405,145],[408,54,488,145],[496,52,573,146],[574,53,659,147],[661,54,751,147],[750,47,831,147]],
      run: [[163,158,251,248],[251,158,331,255],[333,159,407,254],[406,163,489,252],[490,165,572,251],[571,165,653,257],[652,164,737,251],[735,165,821,256]],
      atk0: [[856,9,1032,123],[1017,16,1193,121]],
      atk1: [[832,150,973,241],[981,133,1137,253]],
      jump: [[1210,5,1326,115]],
      fall: [[1266,155,1367,261]],
      up: [[1340,18,1505,151]],
      down: [[1154,136,1259,292]],
      land: [[1365,193,1512,260]],
    },
    mago: {
      h: 52,
      idle: [[187,385,262,479],[277,387,353,481],[364,388,437,481],[451,388,524,480],[543,389,615,481],[631,389,704,481]],
      run: [[175,279,259,375],[266,280,347,377],[360,281,435,377],[450,283,524,377],[537,284,612,377],[622,286,704,381]],
      atk0: [[751,283,839,367],[855,275,934,362],[949,270,1033,355]],
      atk1: [[760,395,844,483],[854,393,959,480],[958,383,1134,482]],
      atk2: [[757,490,838,563],[854,489,941,559],[949,488,1035,563]],
      jump: [[1161,296,1244,388]],
      fall: [[1261,304,1343,395]],
      down: [[1353,296,1506,392]],
      land: [[1166,417,1248,490]],
    },
    arqueiro: {
      h: 45,
      idle: [[172,562,245,646],[257,565,333,648],[347,566,422,645],[432,566,508,644],[519,567,594,645],[603,568,679,652]],
      run: [[161,650,239,740],[246,652,322,740],[324,653,399,740],[405,653,478,740],[482,653,553,743],[555,654,625,742],[625,656,698,750]],
      atk0: [[706,569,799,648],[815,570,925,646],[925,569,1015,647]],
      atk1: [[716,660,837,743],[833,656,937,739],[943,651,1026,727]],
      jump: [[1220,559,1305,638]],
      fall: [[1126,560,1198,662]],
      down: [[1219,649,1295,742]],
      land: [[1305,663,1394,743]],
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
    im.src = this.SRC;
  },

  build(im) {
    const W = im.width, H = im.height, [c, g] = this.canvas(W, H);
    g.drawImage(im, 0, 0);
    const id = g.getImageData(0, 0, W, H), d = id.data;
    this._src = { d, W, H };   // guardada para os outfits repintarem no tamanho original
    // a prancha nova já vem com fundo transparente (o clearChecker apagaria as partes claras da roupa)
    for (const cls in this.CLS) {
      const C = this.CLS[cls], s = C.h * this.SIZE / (C.idle[0][3] - C.idle[0][1]);
      const out = {};
      for (const a in C) if (a !== 'h') out[a] = C[a].map(b => this.frame(d, W, b, s, /^atk|^up$|^down$|^fall$|^jump$|^land$/.test(a)));
      // os golpes (3 sequências) usam os quadros de ataque que existirem
      for (const k of ['atk0', 'atk1', 'atk2']) if (!out[k]) delete out[k];
      // efeitos antigos (brilho da magia do mago sem anel etc.) continuam
      const old = Hero.hasAnim(cls) ? Hero.anim(cls, false) : null;
      out._fx = old ? old._fx : {};
      Hero.cache['anim:' + cls] = out;
      for (const k in Hero.cache) if (k.startsWith('anim:' + cls + '#')) delete Hero.cache[k];   // outfits refeitos com a prancha nova
      Hero.cache['anim:' + cls + ':s'] = this.shadowOf(out);
    }
    // quadros de pulo, queda, pouso e golpes para cima/baixo da prancha nova
    Object.assign(Hero.POSE, {
      andarilho: { up: ['up', 0], down: ['down', 0], land: ['land', 0], fall: [0], rise: [0], apex: [0], row: 8 },
      mago: { up: ['atk0', 2], down: ['down', 0], land: ['land', 0], fall: [0], rise: [0], apex: [0], row: 6 },
      arqueiro: { up: ['atk0', 1], down: ['down', 0], land: ['land', 0], fall: [0], rise: [0], apex: [0], row: 7 },
    });
    this.ready = true;
    if (this.applyNovo) this.applyNovo();
    if (typeof UI !== 'undefined') UI.dirty = true;
    // a prancha 2 (olhar para cima/baixo) era da arte antiga: com a prancha nova fica de fora, para não
    // misturar os dois desenhos (build2 continua aqui caso venha uma prancha nova dessas poses)
  },
  // quadros de uma classe com as cores de outra prancha (outfit): mesmas caixas, mesma máscara
  framesFrom(cls, d2) {
    const S = this._src, C = this.CLS[cls]; if (!S || !C) return null;
    const s = C.h * this.SIZE / (C.idle[0][3] - C.idle[0][1]), out = {};
    for (const a in C) if (a !== 'h') out[a] = C[a].map(b => this.frame(S.d, S.W, b, s, /^atk|^up$|^down$|^fall$|^jump$|^land$/.test(a), false, d2));
    return out;
  },
  // olhar para cima/baixo e pulo olhando para cima/baixo (prancha 2)
  build2(im) {
    const W = im.width, H = im.height, [c, g] = this.canvas(W, H);
    g.drawImage(im, 0, 0);
    const id = g.getImageData(0, 0, W, H), d = id.data;
    this.clearChecker(d, W, H);
    for (const cls in this.CLS2) {
      const C = this.CLS2[cls], s = this.CLS[cls].h * this.SIZE / (C.lookUp[0][3] - C.lookUp[0][1]);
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
  // d2 (opcional): a prancha com outras cores (outfit); o formato vem de d, as cores de d2
  frame(d, W, [x0, y0, x1, y1], s, fx, all, d2) {
    const dc = d2 || d, sw = s * this._lx;
    const w = x1 - x0, h = y1 - y0, on = new Uint8Array(w * h), fxm = new Uint8Array(w * h), px = (x, y) => ((y0 + y) * W + x0 + x) * 4;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = px(x, y); if (d[i + 3] < 128) continue;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      // brilho dos efeitos (o efeito agora é o do anel): azul claro saturado, quase branco azulado e,
      // na prancha nova, o branco puro e o azul forte da meia-lua do golpe
      if (fx && ((b >= 200 && g >= 140 && b - r >= 45) || (b >= 235 && g >= 225 && r >= 200 && b > r + 8) || (this.NEW && (Math.min(r, g, b) >= 215 || (b >= 200 && b - r >= 60))) || (fx === 'gold' && r >= 220 && g >= 160 && r - b >= 90))) { fxm[y * w + x] = 1; continue; }
      on[y * w + x] = 1;
    }
    // prancha nova: o branco/azul que está no meio do boneco (brilho dos olhos, da armadura) volta;
    // o que está solto (a meia-lua, a chama, a poeira) fica de fora
    if (fx && this.NEW) {
      const back = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (!fxm[y * w + x]) continue; let n = 0;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < w && ny < h && on[ny * w + nx]) n++; }
        if (n >= 12) back.push(y * w + x);
      }
      for (const p of back) on[p] = 1;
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
    const w2 = Math.max(1, Math.round(w * sw)), h2 = Math.max(1, Math.round(h * s));
    const [cv, g] = this.canvas(w2, h2), img = g.createImageData(w2, h2), o = img.data;
    for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) {
      let r = 0, gg = 0, b = 0, n = 0, tot = 0;
      const ya = Math.floor(y / s), yb = Math.min(h, Math.max(ya + 1, Math.floor((y + 1) / s)));
      const xa = Math.floor(x / sw), xb = Math.min(w, Math.max(xa + 1, Math.floor((x + 1) / sw)));
      for (let yy = ya; yy < yb; yy++) for (let xx = xa; xx < xb; xx++) {
        tot++; const p = yy * w + xx; if (all ? !on[p] : lab[p] !== best) continue;
        const i = px(xx, yy); r += dc[i]; gg += dc[i + 1]; b += dc[i + 2]; n++;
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
    return { cv: cv2, ax: Math.round(n ? sx / n : W2 / 2), ay: H2 - 1, w: W2, h: H2, l, t };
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
    if (shadow || (!F._pose && (!HeroSheet.look || !F.lookUp))) return base(cls, p, shadow);   // outfit com poses próprias não depende da prancha 2
    const t = p.anim || 0, air = !p.onGround, me = p === Game.player;
    const up = me && Input.held('up'), down = me && Input.held('down');
    const cyc = (L, sp) => L[Math.floor(t / sp) % L.length];
    // outfit com desenho próprio (Outfits.SHEET): golpes, pulo e queda seguem as poses dele (_pose);
    // daqui só sai olhar para cima/baixo segurando a tecla (parado ou no ar)
    if (F._pose) {
      if (!(p.atkT > 0) && !(p._land > 0)) {
        if (air) { if (up) return cyc(F.jumpUp, 5); if (down) return cyc(F.jumpDown, 5); }
        else if (!(me ? p._moving : Math.abs(p.vx) > .1)) { if (up) return cyc(F.lookUp, 8); if (down) return cyc(F.lookDown, 8); }
      }
      return base(cls, p, shadow);
    }
    // Sacerdote: no pulo duplo, encolhido girando (prancha 3)
    if (cls === 'sacerdote' && F.flip && air && !(p.atkT > 0) && p._djF !== undefined) {
      const k = Math.floor((Game.frame - p._djF) / 4);
      if (k >= 0 && k < F.flip.length) return F.flip[k];
    }
    if (p.atkT > 0) {
      if (cls === 'sacerdote') return base(cls, p, shadow);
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
// ---------- Sacerdote (prancha img/herois/sacerdote.webp, 960x600, já com fundo transparente) ----------
// Enquanto a prancha não carrega, fica um quadro vazio (nada de boneco errado aparecendo)
if (!HERO_ANIM.sacerdote) HERO_ANIM.sacerdote = { pal: { a: '#000000' }, anims: { idle: [{ ax: 0, ay: 0, rows: ['.'] }] }, fx: {} };
// prancha 2 (teste pedido pelo usuário em 2026-12-09): img/herois/sacerdote2.webp, 1015x245, recortada da
// prancha com os 4 heróis; as faíscas douradas dos ataques já saíram da imagem. Embaixo à esquerda fica o
// círculo com a cruz da prancha antiga (projétil). Para voltar à anterior: backup em backup-sacerdote-v1.
// prancha nova (2026-12-10): o Sacerdote também sai de img/herois/herois.webp (HeroSheet.SRC). A bolinha
// com a cruz (projétil) continua vindo da prancha antiga (SAC_FX em sacerdote2.webp).
HeroSheet.SAC = {
  h: 50,
  idle: [[176,774,252,872],[256,774,333,873],[336,776,415,876],[419,776,496,877],[497,775,577,876],[581,778,663,877],[664,779,746,879]],
  run: [[164,891,244,985],[248,892,330,985],[334,894,414,984],[413,896,492,987],[497,897,574,985],[576,897,651,988],[657,898,736,988]],
  atk0: [[753,778,851,880],[854,778,935,875],[941,773,1053,875]],
  atk1: [[742,901,843,996],[847,897,943,986],[947,898,1043,987]],
  atk2: [[1221,773,1309,882],[1307,773,1401,882]],
  jump: [[1123,898,1215,996]],
  fall: [[1223,901,1313,996]],
  land: [[1326,910,1405,998]],
  up: [[1050,777,1215,876]],
  down: [[1393,786,1523,887]],
};
// quadros soltos na prancha (livro longe da mão): ficam com todos os pedaços, não só a maior mancha
HeroSheet.SAC_ALL = {};
// círculo de luz (brilho da magia saindo do livro / projétil sem a prancha de poderes)
HeroSheet.SAC_FX = { blast: [0, 185, 51, 243] };
// projétil do Sacerdote (pedido do usuário): o círculo de luz com a cruz da prancha, reduzido a uma
// bolinha do tamanho do orbe do Mago. A cruz é reforçada para continuar legível bem pequena.
HeroSheet.sacOrb = function (src) {
  const N = 48, [c, g] = this.canvas(N, N), m = N / 2;
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  // brilho dourado em volta
  const gl = g.createRadialGradient(m, m, 0, m, m, m);
  gl.addColorStop(0, 'rgba(255,240,190,.55)'); gl.addColorStop(.6, 'rgba(255,200,90,.28)'); gl.addColorStop(1, 'rgba(255,170,40,0)');
  g.fillStyle = gl; g.fillRect(0, 0, N, N);
  // o desenho da prancha (moldura com os raios), um pouco menor que o brilho
  const k = 38 / Math.max(src.width, src.height), w = src.width * k, h = src.height * k;
  g.drawImage(src, m - w / 2, m - h / 2, w, h);
  // miolo claro e a cruz grossa por cima
  g.fillStyle = '#fff8e4'; g.beginPath(); g.arc(m, m, 11, 0, Math.PI * 2); g.fill();
  const cross = (wd, col) => { g.fillStyle = col; g.fillRect(m - wd / 2, m - 10 - (wd - 4) / 2, wd, 19 + (wd - 4)); g.fillRect(m - 7 - (wd - 4) / 2, m - 4 - wd / 2, 14 + (wd - 4), wd); };
  cross(8, '#ffe9a8'); cross(4, '#2a1a0c');
  return c;
};
// Passos do Sacerdote (pedido do usuário, na ideia da corrida do Mago): cada quadro da corrida fica com o
// corpo da prancha (túnica, capa e livro balançando) e ganha pernas novas. As duas botinhas são a bota do
// quadro parado; uma vai à frente apoiada enquanto a outra volta erguida, e o corpo sobe 1 px quando
// as pernas se cruzam. A bota de trás fica um pouco mais escura.
HeroSheet.sacLegs = function (frames, idle) {
  const data = q => q.cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, q.w, q.h).data;
  // barra da túnica: de baixo para cima, a 1ª linha com um trecho contínuo largo
  const hemOf = (d, w, h) => {
    for (let y = h - 1; y >= 0; y--) { let run = 0, best = 0; for (let x = 0; x < w; x++) { if (d[(y * w + x) * 4 + 3]) best = Math.max(best, ++run); else run = 0; } if (best >= Math.max(10, w * .4)) return y; }
    return h - 5;
  };
  // bota: a maior mancha abaixo da túnica no quadro parado
  const I = data(idle), ih = hemOf(I, idle.w, idle.h), cl = [];
  for (let y = ih + 1; y < idle.h; y++) for (let x = 0; x < idle.w; x++) {
    if (!I[(y * idle.w + x) * 4 + 3]) continue;
    const c = cl.find(c => c.some(q => Math.abs(q[0] - x) <= 1 && Math.abs(q[1] - y) <= 1)); if (c) c.push([x, y]); else cl.push([[x, y]]);
  }
  if (!cl.length) return frames;
  const big = cl.sort((a, b) => b.length - a.length)[0];
  const bx0 = Math.min(...big.map(p => p[0])), by0 = Math.min(...big.map(p => p[1])), BW = Math.max(...big.map(p => p[0])) - bx0 + 1, BH = Math.max(...big.map(p => p[1])) - by0 + 1;
  const [boot, bg] = this.canvas(BW, BH), bd = bg.createImageData(BW, BH);
  let leg = [0, 0, 0], ln = 0;
  for (const [x, y] of big) {
    const s = (y * idle.w + x) * 4, o = ((y - by0) * BW + x - bx0) * 4;
    for (let k = 0; k < 4; k++) bd.data[o + k] = I[s + k];
    if (I[s] + I[s + 1] + I[s + 2] < 240) { leg[0] += I[s]; leg[1] += I[s + 1]; leg[2] += I[s + 2]; ln++; }
  }
  bg.putImageData(bd, 0, 0);
  leg = ln ? leg.map(v => Math.round(v / ln)) : [60, 40, 28];
  const [dark, dg] = this.canvas(BW, BH); dg.drawImage(boot, 0, 0); dg.globalCompositeOperation = 'source-atop'; dg.fillStyle = 'rgba(10,6,4,.35)'; dg.fillRect(0, 0, BW, BH);
  // passo largo, pé que volta para a frente sobe bem (dá para ver), pernas 2 px mais compridas e
  // contorno escuro em volta de cada perna/bota para destacar do chão
  const N = frames.length, S = 7.5, LIFT = 4, gap = Math.max(BH, idle.h - 1 - ih) + 2, M = 6;
  const outline = (cv, col) => {
    const w = cv.width, h = cv.height, g = cv.getContext('2d', { willReadFrequently: true }), id = g.getImageData(0, 0, w, h), d = id.data, add = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3]) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < w && ny < h && d[(ny * w + nx) * 4 + 3] > 100) { add.push((y * w + x) * 4); break; } }
    }
    for (const i of add) { d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255; }
    g.putImageData(id, 0, 0);
    return cv;
  };
  return frames.map((q, i) => {
    const d = data(q), hem = hemOf(d, q.w, q.h);
    let hx0 = q.w, hx1 = 0; for (let x = 0; x < q.w; x++) if (d[(hem * q.w + x) * 4 + 3]) { hx0 = Math.min(hx0, x); hx1 = Math.max(hx1, x); }
    const hip = Math.round((hx0 + hx1) / 2) + 1, ph = i / N * Math.PI * 2, bob = Math.round(Math.abs(Math.sin(ph)) * 1.6);
    const W = q.w + M * 2, H = hem + 1 + gap + 1, [c, g] = this.canvas(W, H);
    // cada perna numa camada própria (contorno não invade a outra)
    const foot = (p, img, back) => {
      const [lc, lg] = this.canvas(W, H);
      // indo para a frente = no ar; indo para trás = apoiado no chão
      const fx = Math.cos(p), lift = Math.max(0, -Math.sin(p)) * LIFT;
      const x = M + hip + Math.round(S * fx) - Math.round(BW / 2) - (back ? 2 : 0), y = Math.round(H - 1 - BH - lift);
      const top = hem - bob, lx = x + Math.round(BW / 2) - 1;
      lg.fillStyle = 'rgb(' + leg.map(v => Math.round(v * (back ? .62 : 1))).join(',') + ')';
      // perna inclinada da túnica até a bota
      const hx = M + hip - (back ? 2 : 0) - 1, n = Math.max(1, y - top + 1);
      for (let k = 0; k <= n; k++) lg.fillRect(Math.round(hx + (lx - hx) * k / n), top + k, back ? 2 : 3, 1);
      lg.drawImage(img, x, y);
      return outline(lc, back ? [14, 9, 6] : [20, 12, 8]);
    };
    g.drawImage(foot(ph + Math.PI, dark, true), 0, 0);
    g.drawImage(q.cv, 0, 0, q.w, hem + 1, M, H - gap - 1 - (hem + 1) - bob, q.w, hem + 1);
    g.drawImage(foot(ph, boot, false), 0, 0);
    return { cv: c, ax: q.ax + M, ay: H - 1, w: W, h: H };
  });
};
HeroSheet.SAC_NECK = .4; HeroSheet.SAC_PIVOT = .45; // altura do pescoço e centro da cabeça (fração do quadro parado)
// cabeça inclinada: a parte de cima (cabeça e capuz) gira em volta do pescoço; o corpo fica parado
HeroSheet.sacTilt = function (im, [x0, y0, x1, y1], ang) {
  const w = x1 - x0, h = y1 - y0, P = 10, [c, g] = this.canvas(w + P * 2, h + P * 2), n = Math.round(h * (this.SAC_NECK || .46)), px = w * (this.SAC_PIVOT || .55);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(im, x0, y0 + n, w, h - n, P, P + n, w, h - n);
  g.drawImage(im, x0, y0 + n - 5, w, 5, P, P + n - 5, w, 5); // pescoço, tapa a fresta do giro
  g.save(); g.translate(P + px, P + n); g.rotate(ang); g.drawImage(im, x0, y0, w, n, -px, -n, w, n); g.restore();
  return c;
};
// olhar para cima (dir -1) / para baixo (dir 1) sem girar nada (girar deformava os olhos): no quadro
// final, a cabeça inteira sobe/desce 1 px, o cabelo vai 1 px para trás/frente e os olhos sobem/descem
// 1 px dentro do rosto. Cada pedaço anda inteiro, então nenhum pixel do rosto se deforma.
HeroSheet.SAC_HEAD = { neck: .42, hair: .25, face: [.26, .4], faceX: [.42, .84] };
HeroSheet.sacLook = function (q, dir) {
  const { w, h } = q, H = this.SAC_HEAD, src = q.cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  const W = w + 2, HH = h + 2, [c, g] = this.canvas(W, HH), img = g.createImageData(W, HH), o = img.data;
  const n = Math.round(h * H.neck), hair = Math.round(h * H.hair), fy0 = Math.round(h * H.face[0]), fy1 = Math.round(h * H.face[1]), fx0 = Math.round(w * H.faceX[0]), fx1 = Math.round(w * H.faceX[1]);
  const put = (x, y, sx, sy) => { if (sx < 0 || sy < 0 || sx >= w || sy >= h) return; const i = (sy * w + sx) * 4; if (!src[i + 3]) return; const k = ((y + 1) * W + x + 1) * 4; o[k] = src[i]; o[k + 1] = src[i + 1]; o[k + 2] = src[i + 2]; o[k + 3] = src[i + 3]; };
  // corpo (do pescoço para baixo) parado; a linha do pescoço fica embaixo para tapar a fresta
  for (let y = n - 1; y < h; y++) for (let x = 0; x < w; x++) put(x, y, x, y);
  // cabeça: sobe (dir -1) ou desce (dir 1) 1 px; cabelo vai para trás (-1) ou para a frente (+1)
  for (let y = 0; y < n; y++) for (let x = -1; x <= w; x++) {
    const ty = y + dir, inHair = y < hair, inFace = y >= fy0 && y <= fy1 && x >= fx0 && x <= fx1;
    // dentro do rosto os olhos andam 1 px a mais na mesma direção (lê a linha vizinha)
    const sy = inFace ? Math.min(fy1, Math.max(fy0, y - dir)) : y, sx = inHair ? x - dir : x;
    put(x, ty, sx, sy);
  }
  g.putImageData(img, 0, 0);
  // 1 px de margem em volta; os pés ficam no mesmo lugar
  return { cv: c, ax: q.ax + 1, ay: q.ay + 1, w: W, h: HH };
};
// bolinha com a cruz na cor do anel equipado (pedido do usuário): o brilho de cada pixel vira o degradê
// do elemento (escuro, cor, claro, brilho), o mesmo da bolinha do cajado do Mago. Fica guardada por elemento.
HeroSheet.sacOrbOf = function (el) {
  const A = Hero.cache['anim:sacerdote'], base = A && A._fx.orb, P = StaffOrb.PAL[el];
  if (!base || !P) return base;
  const C = A._fx.orbEl || (A._fx.orbEl = {});
  if (C[el]) return C[el];
  const rgb = P.map(StaffOrb.rgb), [c, g] = this.canvas(base.width, base.height);
  g.drawImage(base, 0, 0);
  const id = g.getImageData(0, 0, c.width, c.height), d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const l = Math.min(1, (d[i] * .4 + d[i + 1] * .45 + d[i + 2] * .15) / 255 * .8) * 3, k = Math.min(2, Math.floor(l)), f = l - k, a = rgb[k], z = rgb[k + 1];
    d[i] = a[0] + (z[0] - a[0]) * f; d[i + 1] = a[1] + (z[1] - a[1]) * f; d[i + 2] = a[2] + (z[2] - a[2]) * f;
  }
  g.putImageData(id, 0, 0);
  return (C[el] = c);
};
// olhar para cima/baixo mais natural (pedido do usuário): a cabeça inteira gira em volta do pescoço
// (ang > 0 = para trás, olhando para cima) e, olhando para cima, sobe um pouco mostrando o pescoço.
// O giro é o do RotSprite: amplia 8x com Scale2x (mantém as linhas do pixel art), gira pegando o pixel
// mais próximo e volta pegando o centro de cada bloco; assim os olhos não borram.
HeroSheet.SAC_NECKPT = [.62, .42]; // pescoço (fração da largura/altura do quadro parado)
HeroSheet.sacTurn = function (q, ang, lift, neckH) {
  const { w, h } = q, src = q.cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, U = new Uint32Array(src.buffer.slice(0));
  const n = Math.round(h * this.SAC_NECKPT[1]), px = Math.round(w * this.SAC_NECKPT[0]);
  let W = w, H = n, A = U.slice(0, w * n);
  const s2 = (A, W, H) => {
    const B = new Uint32Array(W * H * 4), g = (x, y) => A[Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const P = g(x, y), a = g(x, y - 1), b = g(x + 1, y), c = g(x - 1, y), d = g(x, y + 1), o = y * 2 * W * 2 + x * 2;
      B[o] = c === a && c !== d && a !== b ? a : P; B[o + 1] = a === b && a !== c && b !== d ? b : P;
      B[o + W * 2] = d === c && d !== b && c !== a ? c : P; B[o + W * 2 + 1] = b === d && b !== a && d !== c ? d : P;
    }
    return B;
  };
  for (let k = 0; k < 3; k++) { A = s2(A, W, H); W *= 2; H *= 2; }
  const out = new Uint32Array(w * h), co = Math.cos(ang), si = Math.sin(ang);
  for (let y = n; y < h; y++) for (let x = 0; x < w; x++) out[y * w + x] = U[y * w + x];
  if (neckH) {
    // cor da pele (a mais comum no rosto) e do contorno (o pixel mais escuro da cabeça)
    const cnt = {}; let dk = 0, dl = 1e9;
    for (let y = 0; y < n; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4; if (src[i + 3] < 200) continue;
      const l = src[i] + src[i + 1] + src[i + 2]; if (l < dl) { dl = l; dk = U[y * w + x]; }
      if (y > n * .55 && src[i] > 150 && src[i + 1] > 110 && src[i] > src[i + 2] + 40) cnt[U[y * w + x]] = (cnt[U[y * w + x]] || 0) + 1;
    }
    const sk = +(Object.entries(cnt).sort((a, b) => b[1] - a[1])[0] || [dk])[0];
    var neck = () => { for (let y = n - neckH; y <= n; y++) for (let x = px - 2; x <= px + 1; x++) if (!(out[y * w + x] >>> 24)) out[y * w + x] = x === px - 2 || x === px + 1 ? dk : sk; };
  }
  for (let y = 0; y < n + 2; y++) for (let x = 0; x < w; x++) {
    const cx = x + .5 - px, cy = y + .5 + lift - n, X = Math.floor((co * cx + si * cy + px) * 8), Y = Math.floor((-si * cx + co * cy + n) * 8);
    if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
    const v = A[Y * W + X]; if ((v >>> 24) > 100) out[y * w + x] = v;
  }
  // rosto (olhos) não gira: vai inteiro para onde o giro leva o centro dele, então não deforma
  {
    const H2 = this.SAC_HEAD, fy0 = Math.round(h * H2.face[0]), fy1 = Math.round(h * H2.face[1]), fx0 = Math.round(w * H2.faceX[0]), fx1 = Math.round(w * H2.faceX[1]);
    const sx = (fx0 + fx1 + 1) / 2 - px, sy = (fy0 + fy1 + 1) / 2 - n;
    const dx = Math.round(co * sx - si * sy + px - (fx0 + fx1 + 1) / 2), dy = Math.round(si * sx + co * sy + n - lift - (fy0 + fy1 + 1) / 2);
    for (let y = fy0; y <= fy1; y++) for (let x = fx0; x <= fx1; x++) {
      const v = U[y * w + x], X = x + dx, Y = y + dy;
      if ((v >>> 24) > 100 && X >= 0 && Y >= 0 && X < w && Y < n) out[Y * w + X] = v;
    }
  }
  // pescoço só na fresta entre o queixo e a gola (não pinta por cima do rosto)
  if (neckH) neck();
  // pixel solto (sem vizinho) na beirada da cabeça sai
  const op = i => (out[i] >>> 24) > 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!op(i)) continue; let nb = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < w && yy < h && op(yy * w + xx)) nb++; }
    if (nb <= 1) out[i] = 0;
  }
  const [c, g] = this.canvas(w, h), im = g.createImageData(w, h); new Uint32Array(im.data.buffer).set(out); g.putImageData(im, 0, 0);
  return { cv: c, ax: q.ax, ay: q.ay, w, h };
};
// prancha 3 do Sacerdote (enviada pelo usuário em 2026-12-09): img/herois/sacerdote3.webp, 1000x334, com
// olhando para cima (chão), pulando olhando para cima, olhando para baixo (chão), pulo duplo (encolhido)
// e pulando olhando para baixo. Substitui as cabeças inclinadas montadas no código (sacTurn).
HeroSheet.SAC3 = {
  lookUp: [[30, 6, 85, 90], [110, 7, 163, 89], [186, 10, 235, 89], [263, 11, 312, 89], [338, 12, 391, 88], [413, 11, 467, 87], [489, 9, 544, 87]],
  jumpUp: [[24, 104, 101, 177], [111, 105, 170, 177], [187, 103, 253, 176], [265, 103, 334, 177], [338, 106, 407, 178], [413, 104, 479, 176], [491, 104, 560, 179]],
  lookDown: [[17, 181, 86, 251], [99, 183, 167, 249], [176, 185, 239, 251], [254, 184, 317, 251], [333, 189, 396, 253], [411, 186, 469, 251]],
  flip: [[487, 190, 552, 249], [575, 191, 640, 250], [656, 197, 723, 249], [740, 198, 801, 251], [827, 201, 886, 253]],
  jumpDown: [[19, 258, 93, 330], [104, 259, 169, 331], [182, 263, 244, 332], [258, 263, 318, 331], [332, 263, 395, 332], [410, 264, 469, 331], [490, 262, 551, 331], [571, 265, 638, 330]],
  up: [[655, 11, 724, 86]],
};
HeroSheet.loadSac3 = function (out) {
  const im = new Image();
  im.onload = () => {
    try {
      const W = im.width, H = im.height, [c, g] = this.canvas(W, H);
      g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, W, H).data, C = this.SAC3, s = this.SAC.h * this.SIZE / (C.lookUp[0][3] - C.lookUp[0][1]), add = {};
      for (const a in C) add[a] = C[a].map(b => this.frame(d, W, b, s, false, false));
      Object.assign(out, add);
      const sh = Hero.cache['anim:sacerdote:s']; if (sh) Object.assign(sh, this.shadowOf(add));
      if (typeof UI !== 'undefined') UI.dirty = true;
    } catch (e) { console.warn('Sacerdote3', e); }
  };
  im.src = 'img/herois/sacerdote3.webp?v=1';
};
HeroSheet.loadSac = function () {
  const im = new Image(), old = new Image();
  let n = 0;
  const go = () => { if (++n === 2) done(); };
  im.onload = go; old.onload = go;
  const done = () => {
    try {
      const W = im.width, H = im.height, [c, g] = this.canvas(W, H);
      g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, W, H).data, C = this.SAC, s = C.h * this.SIZE / (C.idle[0][3] - C.idle[0][1]), out = {};
      // prancha nova: as faíscas douradas do livro nos golpes saem (o efeito é o do anel)
      for (const a in C) if (a !== 'h') out[a] = C[a].map(b => this.frame(d, W, b, s, this.NEW && /^atk|^up$|^down$/.test(a) ? 'gold' : false, !!this.SAC_ALL[a]));
      // corrida: as botinhas da prancha quase não mudam entre os quadros (parecia deslizar); refaz os passos
      // (a prancha 2 já tem as pernas andando na corrida; sacLegs fica para a prancha antiga)
      // olhar para cima/baixo (como o Mago, segurando cima/baixo parado): para cima = cabeça do quadro
      // parado inclinada para trás; para baixo = a mesma cabeça inclinada para a frente.
      // No ar: subindo usa o pulo, caindo usa a queda.
      // (sacTilt girava a cabeça e deformava os olhos; agora sacLook move os pedaços inteiros)
      const tf = (b, a) => { const tc = this.sacTilt(im, b, a), td = tc.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, tc.width, tc.height).data; return this.frame(td, tc.width, [0, 0, tc.width, tc.height], s, false, true); };
      // (olhar para cima/baixo montado no código era ajustado para a arte antiga: fica de fora com a prancha nova)
      out.jumpUp = out.jump; out.jumpDown = out.fall;
      out._fx = {};
      for (const n in this.SAC_FX) { const [x0, y0, x1, y1] = this.SAC_FX[n], [fc, fg] = this.canvas(x1 - x0, y1 - y0); fg.drawImage(old, x0, y0, x1 - x0, y1 - y0, 0, 0, x1 - x0, y1 - y0); out._fx[n] = fc; }
      out._fx.orb = this.sacOrb(out._fx.blast);
      Hero.cache['anim:sacerdote'] = out;
      Hero.cache['anim:sacerdote:s'] = this.shadowOf(out);
      Hero.POSE.sacerdote = { up: ['up', 0], down: ['down', 0], land: ['land', 0], fall: [0], rise: [0], apex: [0], row: 7 };
      this.sacReady = true; if (this.applyNovo) this.applyNovo();
      // prancha 3 (olhar/pulo para cima e para baixo, pulo duplo) era da arte antiga: fica de fora
      // retratos que já foram desenhados vazios (tela de título, perfil)
      document.querySelectorAll('canvas[data-por="sacerdote"]').forEach(cv => Art.portrait(cv.getContext('2d'), cv.width, 'sacerdote'));
      if (CLS === 'sacerdote' && typeof UI !== 'undefined') { UI.drawPortraits(); UI.dirty = true; }
    } catch (e) { console.warn('Sacerdote', e); }
  };
  im.src = this.SRC;
  old.src = 'img/herois/sacerdote2.webp?v=1';
};
HeroSheet.loadSac();
// ---------- Quadros novos das 4 classes (pranchas enviadas pelo usuário em 2026-12-12) ----------
// principais-andar.webp (corrida, 7 quadros), principais-olhar.webp (olhar para cima, parado, olhar para
// baixo) e principais-pulo.png (pulo simples: quadros 1-2; pulo duplo: 3-6, com mortal no Arqueiro e no
// Guerreiro e aura no Sacerdote e no Mago). O efeito do pulo duplo fica em principais-brilho.png (metade do
// tamanho), somado como luz por cima do boneco. A sombra escura da prancha do pulo já saiu da imagem.
// Golpes, pouso e golpes para cima/baixo continuam os da prancha herois.webp; os outfits continuam com os
// quadros antigos (_legacy). k = tamanho da cabeça na prancha de olhar em relação à parada antiga;
// k61 / k62 = tamanho da cabeça nas pranchas de corrida / pulo em relação à de olhar.
HeroSheet.NOVO = {
  SRC: { parado: 'img/herois/principais-parado.png?v=1', corrida: 'img/herois/principais-corrida.png?v=1', olhar: 'img/herois/principais-olhar.webp?v=1', pulo: 'img/herois/principais-pulo.png?v=1', brilho: 'img/herois/principais-brilho.png?v=1', mortalArq: 'img/herois/principais-mortal-arqueiro.png?v=2', mortalArqB: 'img/herois/principais-mortal-arqueiro-brilho.png?v=2', mortalGue: 'img/herois/principais-mortal-guerreiro.png?v=2', mortalGueB: 'img/herois/principais-mortal-guerreiro-brilho.png?v=2' },
  CLS: {
    // pulo duplo do Arqueiro e do Guerreiro: o mortal como nos GIFs enviados pelo usuário (6 quadros, volta inteira),
    // mas com o desenho da prancha do pulo (pedido do usuário): o quadro k da prancha girado 72°·k (0°, 72°, ...,
    // 288°, 0°), montado em principais-mortal-*.png; kd = tamanho da cabeça na tira (o mesmo da prancha do pulo)
    arqueiro: { k: .29, k61: .73, k62: .64, parado: [299, 10, 474, 212],
      mortal: { img: 'mortalArq', glow: 'mortalArqB', kd: .64, t: 4, boxes: [[70, 66, 206, 222], [328, 62, 476, 207], [607, 53, 759, 228], [901, 62, 1082, 233], [1225, 84, 1409, 311], [1567, 102, 1781, 299]] },
      look: [[78, 21, 293, 323], [86, 364, 294, 648], [63, 699, 304, 988]],
      // corrida sem os 2 últimos quadros da prancha (o Arqueiro agachado; pedido do usuário)
      run: [[15, 49, 209, 255], [238, 41, 413, 254], [428, 26, 605, 246], [634, 14, 807, 219], [834, 37, 1020, 250]],
      pulo: [[101, 78, 237, 234], [284, 81, 441, 225], [498, 79, 658, 246], [735, 58, 906, 225], [948, 41, 1169, 230], [1212, 27, 1426, 224]] },
    sacerdote: { k: .32, k61: .77, k62: .58, parado: [819, 10, 975, 226],
      look: [[490, 15, 687, 323], [488, 356, 664, 649], [467, 702, 676, 987]],
      run: [[14, 284, 188, 504], [222, 282, 400, 505], [426, 268, 591, 497], [631, 261, 802, 489], [841, 275, 1011, 502], [1050, 299, 1221, 507], [1300, 291, 1479, 506]],
      pulo: [[78, 535, 232, 729], [300, 529, 450, 708], [517, 529, 657, 740], [725, 513, 905, 746], [968, 513, 1170, 749], [1221, 510, 1430, 747]] },
    andarilho: { k: .32, k61: .76, k62: .57, parado: [39, 10, 196, 233],
      mortal: { img: 'mortalGue', glow: 'mortalGueB', kd: .57, t: 4, boxes: [[65, 59, 221, 236], [348, 75, 530, 231], [672, 65, 818, 219], [954, 66, 1134, 253], [1299, 69, 1471, 276], [1635, 96, 1848, 301]] },
      look: [[839, 20, 1039, 323], [851, 356, 1043, 649], [838, 697, 1054, 991]],
      run: [[13, 522, 187, 749], [211, 525, 397, 748], [404, 514, 594, 733], [619, 507, 802, 736], [828, 521, 1007, 748], [1041, 537, 1237, 754], [1289, 533, 1488, 751]],
      pulo: [[61, 307, 217, 484], [279, 307, 451, 473], [505, 299, 657, 451], [708, 300, 896, 469], [944, 299, 1154, 482], [1209, 279, 1422, 484]] },
    mago: { k: .31, k61: .71, k62: .60, parado: [561, 10, 742, 227],
      look: [[1206, 15, 1464, 323], [1223, 358, 1456, 649], [1213, 687, 1464, 990]],
      run: [[23, 769, 216, 1009], [230, 772, 414, 1008], [436, 753, 612, 995], [625, 755, 816, 995], [831, 768, 1034, 1001], [1063, 778, 1261, 1008], [1314, 778, 1510, 999]],
      pulo: [[85, 784, 257, 972], [295, 781, 462, 970], [528, 770, 694, 961], [733, 774, 936, 997], [978, 762, 1174, 996], [1214, 753, 1418, 996]] },
  },
  // andar (vídeo enviado pelo usuário, 2026-12-12): 20 quadros = dois passos, com os braços indo e voltando. A prancha
  // já está no tamanho do jogo: uma linha por classe, células W x H com o eixo do corpo em AX e o chão em AY.
  // KM = distância (px do mapa) do ciclo. O andar anterior continua guardado (principais-andar.webp e as caixas run acima)
  RUN: { W: 100, H: 84, AX: 62, AY: 80, N: 20, KM: 96, ROW: { andarilho: 0, arqueiro: 1, mago: 2, sacerdote: 3 } },
  DJ: 5, // tiques de jogo por quadro do pulo duplo
  img: null,
};
HeroSheet.loadNovo = function () {
  const N = this.NOVO, im = {}, tot = Object.keys(N.SRC).length; let n = 0;
  for (const k in N.SRC) { const i = new Image(); i.onload = () => { if (++n === tot) { N.img = im; this.applyNovo(); } }; i.onerror = () => console.warn('NOVO', k); i.src = N.SRC[k]; im[k] = i; }
};
// quadros do andar: recorta cada célula da prancha pronta
HeroSheet.runOf = function (S, cls) {
  const R = this.NOVO.RUN, oy = R.ROW[cls] * R.H, L = [];
  for (let i = 0; i < R.N; i++) {
    const ox = i * R.W; let l = R.W, t = R.H, r = -1, b = -1;
    for (let y = 0; y < R.H; y++) for (let x = 0; x < R.W; x++) if (S.d[((oy + y) * S.W + ox + x) * 4 + 3]) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
    const w = r - l + 1, h = b - t + 1, [cv, g] = this.canvas(w, h);
    g.drawImage(S.I, ox + l, oy + t, w, h, 0, 0, w, h);
    L.push({ cv, ax: R.AX - l, ay: R.AY - t, w, h, l, t });
  }
  return L;
};
HeroSheet.applyNovo = function () {
  const N = this.NOVO; if (!N.img) return;
  if (!N.px) { N.px = {}; for (const k in N.img) { const I = N.img[k], [c, g] = this.canvas(I.width, I.height); g.drawImage(I, 0, 0); N.px[k] = { d: g.getImageData(0, 0, I.width, I.height).data, W: I.width, I }; } }
  for (const cls in N.CLS) {
    const out = Hero.cache['anim:' + cls];
    if (!out || out._novo) continue;
    const old = cls === 'sacerdote' ? this.SAC : this.CLS[cls];
    if (!old || !this.ready || (cls === 'sacerdote' && !this.sacReady)) continue;
    try {
      const C = N.CLS[cls], P = N.px, s = old.h * this.SIZE / (old.idle[0][3] - old.idle[0][1]) * C.k * (this.MENOR[cls] || 1), s61 = s / C.k61, s62 = s / C.k62;
      const fr = (S, b, sc, all) => this.frame(S.d, S.W, b, sc, false, all);
      const leg = Object.assign({}, out), lx = this._lx = this.LX[cls] || 1;
      // parado em leve 3/4 (pedido do usuário): quadro de apoio da prancha de andar com a postura endireitada, em
      // principais-parado.png. O parado de perfil original continua guardado em C.look[1] / principais-olhar.webp
      const idle = fr(P.parado, C.parado, s61), up = fr(P.olhar, C.look[0], s), down = fr(P.olhar, C.look[2], s);
      const run = this.runOf(P.corrida, cls);
      const jump = C.pulo.slice(0, 2).map(b => fr(P.pulo, b, s62));
      // pulo duplo: o boneco com os pedaços do efeito; a âncora segue o centro do corpo (no mortal a cabeça
      // gira), na mesma posição que tem no 1º quadro do pulo
      // centro de massa do corpo (no mortal o giro fica no lugar, sem a capa puxar o centro)
      const mass = q => { const d = q.cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, q.w, q.h).data; let sx = 0, sy = 0, n = 0; for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) if (d[(y * q.w + x) * 4 + 3]) { sx += x; sy += y; n++; } return n ? [sx / n, sy / n] : [(q.w - 1) / 2, (q.h - 1) / 2]; };
      const j0 = jump[0], jm = mass(j0), jcx = j0.ax - jm[0], jcy = j0.ay - jm[1];
      // G = imagem do brilho, gk = quantas vezes menor ela é que a do desenho
      const djOf = (A, G, gk, boxes, s62) => boxes.map(b => {
        const body = fr(A, b, s62), q = fr(A, b, s62, true), bm = mass(body);
        const bx = body.l - q.l + bm[0], by = body.t - q.t + bm[1];
        q.ax = Math.round(bx + jcx); q.ay = Math.round(by + jcy);
        // brilho (metade do tamanho): a caixa com uma folga para o brilho suave
        const M = 16, [x0, y0, x1, y1] = b, gx0 = Math.floor(Math.max(0, x0 - M) / gk), gy0 = Math.floor(Math.max(0, y0 - M) / gk), gx1 = Math.floor((x1 + M) / gk), gy1 = Math.floor((y1 + M) / gk);
        const gw = Math.max(1, Math.round((gx1 - gx0) * gk * s62 * lx)), gh = Math.max(1, Math.round((gy1 - gy0) * gk * s62)), [gc, gg] = this.canvas(gw, gh);
        gg.imageSmoothingEnabled = true; gg.imageSmoothingQuality = 'high';
        gg.drawImage(G.I, gx0, gy0, gx1 - gx0, gy1 - gy0, 0, 0, gw, gh);
        q.glow = { cv: gc, dx: Math.round((gx0 * gk - x0) * s62 * lx) - q.l, dy: Math.round((gy0 * gk - y0) * s62) - q.t };
        return q;
      });
      const dj = C.mortal ? djOf(P[C.mortal.img], P[C.mortal.glow], 1, C.mortal.boxes, s / C.mortal.kd) : djOf(P.pulo, P.brilho, 2, C.pulo.slice(2), s62);
      if (C.mortal) dj._t = C.mortal.t;
      Object.assign(out, { idle: [idle], lookUp: [up], lookDown: [down], run, jump, fall: [jump[1]], dj, _legacy: leg, _novo: true });
      Hero.POSE[cls] = Object.assign({}, Hero.POSE[cls], { fall: [0], rise: [0], apex: [1], row: run.length * 26 / N.RUN.KM });
      // todas as poses com as cores do andar (js/hero-cores.js); se der erro, ficam as cores da prancha
      let cor = null;
      if (typeof Recor !== 'undefined' && Recor.ON) try { cor = Recor.classe(cls); Object.assign(out, cor); } catch (e) { console.warn('CORES', cls, e); }
      const sh = Hero.cache['anim:' + cls + ':s']; if (sh) Object.assign(sh, this.shadowOf(Object.assign({ idle: out.idle }, cor && Object.fromEntries(Recor.ATK.filter(a => cor[a]).map(a => [a, cor[a]])))));
      document.querySelectorAll('canvas[data-por="' + cls + '"]').forEach(cv => Art.portrait(cv.getContext('2d'), cv.width, cls));
      if (typeof CLS !== 'undefined' && CLS === cls && typeof UI !== 'undefined') { if (UI.drawPortraits) UI.drawPortraits(); UI.dirty = true; }
    } catch (e) { console.warn('NOVO', cls, e); } finally { this._lx = 1; }
  }
};
// quadros novos: pulo duplo (logo depois do 2º pulo, no ar) e olhar para cima/baixo parado no chão
(() => {
  const base = Hero.animFrame.bind(Hero);
  Hero.animFrame = function (cls, p, shadow) {
    const F = this.anim(cls, shadow);
    if (shadow || !F._novo) return base(cls, p, shadow);
    const air = !p.onGround, me = p === Game.player;
    if (!(p.atkT > 0)) {
      if (air && p._djF !== undefined && F.dj) {
        const k = Math.floor((Game.frame - p._djF) / (F.dj._t || HeroSheet.NOVO.DJ));
        if (k >= 0 && k < F.dj.length) return F.dj[k];
      }
      if (!air && !(p._land > 0) && me && !p._moving) {
        if (Input.held('up')) return F.lookUp[0];
        if (Input.held('down')) return F.lookDown[0];
      }
    }
    return base(cls, p, shadow);
  };
})();
HeroSheet.loadNovo();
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
