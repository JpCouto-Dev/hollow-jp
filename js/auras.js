'use strict';
// ============================================================
//  Auras das transformações (prancha do usuário img/vfx/auras.webp):
//  4 linhas (Dourada, Azul, Instinto Superior, Kaioken) x 9 quadros, fundo
//  transparente, a aura crescendo do quadro 1 ao 9. Ao transformar, a aura
//  cresce do 1 ao 9 e depois fica pulsando nos últimos quadros.
//  A Dourada usa uma prancha própria (img/vfx/aura-dourada.webp, 5 x 9):
//  linha 1 = nascer, linhas 2 a 4 = loop, linha 5 = apagar no fim. A Azul usa
//  essa mesma prancha pintada de azul e o Instinto Superior em prateado (15% maior);
//  o Kaioken é a prateada com uma vermelha 15% maior atrás.
// ============================================================
const AURA_ALPHA = .75;
const AuraSheet = {
  ready: false,
  rows: [], // rows[lv] = [{cv, w, h}] (9 quadros, base no meio de baixo)
  load() {
    const im = new Image();
    im.onload = () => { try { this.cut(im); } catch (e) { console.warn('AuraSheet', e); } };
    im.src = 'img/vfx/auras.webp?v=1';
    const gd = new Image();
    gd.onload = () => { try { this.gold = this.cutGrid(gd, 9, 5); this.blue = this.recolor(this.gold); this.silver = this.recolor(this.gold, 'silver'); this.red = this.recolor(this.gold, 'red'); } catch (e) { console.warn('AuraSheet dourada', e); } };
    gd.src = 'img/vfx/aura-dourada.webp?v=1';
  },
  gold: null, // {frames: [{cv, w, h, ax, ab, ah}]} — ax/ab = meio e base do corpo de fogo dentro do quadro
  // prancha em grade (cols x nRows): cada aura é recortada pelo próprio corpo de fogo (a maior mancha forte
  // da célula) mais as faíscas e pedras em volta, sem pegar pedaços das vizinhas
  cutGrid(im, cols, nRows) {
    const W = im.width, H = im.height, c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, W, H).data, N = W * H;
    // manchas fortes (alfa alto) com 4 vizinhos
    const lab = new Int32Array(N).fill(-1), comps = [];
    for (let p0 = 0; p0 < N; p0++) {
      if (lab[p0] >= 0 || d[p0 * 4 + 3] <= 120) continue;
      const id = comps.length, st = [p0]; lab[p0] = id;
      let n = 0, sx = 0, sy = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      while (st.length) {
        const p = st.pop(), x = p % W, y = (p / W) | 0; n++; sx += x; sy += y;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1])
          if (q >= 0 && lab[q] < 0 && d[q * 4 + 3] > 120) { lab[q] = id; st.push(q); }
      }
      comps.push({ n, cx: sx / n, cy: sy / n, x0, y0, x1, y1 });
    }
    const cw = W / cols, rh = H / nRows, frames = [], R = 5; // R = folga (px) para o brilho fraco em volta
    for (let r = 0; r < nRows; r++) for (let k = 0; k < cols; k++) {
      const X0 = k * cw, X1 = (k + 1) * cw, Y0 = r * rh, Y1 = (r + 1) * rh;
      let main = null;
      for (const m of comps) if (m.cx >= X0 && m.cx < X1 && m.cy >= Y0 && m.cy < Y1 && (!main || m.n > main.n)) main = m;
      if (!main) { frames.push(null); continue; }
      const mx = (main.x0 + main.x1) / 2, base = main.y1;
      // caixa da aura: 140 px de largura em volta do corpo, até 135 px acima da base
      const bx0 = Math.max(0, Math.round(mx - 70)), bx1 = Math.min(W - 1, Math.round(mx + 70));
      const by0 = Math.max(0, Math.round(Math.min(main.y0 - 8, base - 135))), by1 = Math.min(H - 1, base + 6);
      const sel = new Set();
      comps.forEach((m, i) => { if (m.cx >= bx0 && m.cx <= bx1 && m.cy >= by0 && m.cy <= by1 && m.cy >= Y0 - 20) sel.add(i); });
      const fw = bx1 - bx0 + 1, fh = by1 - by0 + 1;
      // máscara: manchas escolhidas, alargadas R px (para levar junto o brilho fraco da borda)
      const m0 = new Uint8Array(fw * fh), m1 = new Uint8Array(fw * fh), m2 = new Uint8Array(fw * fh);
      for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) { const L = lab[(by0 + y) * W + bx0 + x]; if (L >= 0 && sel.has(L)) m0[y * fw + x] = 1; }
      for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) { let v = 0; for (let j = -R; j <= R && !v; j++) { const xx = x + j; if (xx >= 0 && xx < fw && m0[y * fw + xx]) v = 1; } m1[y * fw + x] = v; }
      for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) { let v = 0; for (let j = -R; j <= R && !v; j++) { const yy = y + j; if (yy >= 0 && yy < fh && m1[yy * fw + x]) v = 1; } m2[y * fw + x] = v; }
      const cv = document.createElement('canvas'); cv.width = fw; cv.height = fh;
      const cg = cv.getContext('2d'), out = cg.createImageData(fw, fh), o = out.data;
      for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
        const P = (by0 + y) * W + bx0 + x, L = lab[P], kk = (y * fw + x) * 4;
        if (!m2[y * fw + x] || (L >= 0 && !sel.has(L))) continue;
        o[kk] = d[P * 4]; o[kk + 1] = d[P * 4 + 1]; o[kk + 2] = d[P * 4 + 2]; o[kk + 3] = d[P * 4 + 3];
      }
      cg.putImageData(out, 0, 0);
      // âncora: meio do corpo de fogo, na base dele
      frames.push({ cv, w: fw, h: fh, ax: mx - bx0, ab: base - by0, ah: base - main.y0 + 1, row: r, by0, base });
    }
    // quadros quase apagados (só faíscas): usa a base das outras auras da mesma linha, para não pular de altura
    for (let r = 0; r < nRows; r++) {
      const B = frames.filter(q => q && q.row === r && q.ah >= 60).map(q => q.base).sort((a, b) => a - b);
      if (!B.length) continue;
      const med = B[B.length >> 1];
      for (const q of frames) if (q && q.row === r && q.ah < 60) q.ab = med - q.by0;
    }
    return { frames };
  },
  // Azul (pedido do usuário): a mesma animação da Dourada, pintada de azul. Troca só o tom de cada pixel
  // (brilho e saturação ficam): vermelho-laranja vira azul fundo, amarelo vira azul-claro, o branco continua branco
  // Instinto Superior (pedido do usuário): a mesma animação em prateado (quase sem cor, um leve tom azulado)
  // Kaioken (pedido do usuário): a prateada do Instinto Superior na frente e uma vermelha 15% maior atrás
  blue: null, silver: null, red: null,
  recolor(set, mode = 'blue') {
    const silver = mode === 'silver', red = mode === 'red';
    const frames = set.frames.map(q => {
      if (!q) return null;
      const cv = document.createElement('canvas'); cv.width = q.w; cv.height = q.h;
      const g = cv.getContext('2d'); g.drawImage(q.cv, 0, 0);
      const id = g.getImageData(0, 0, q.w, q.h), d = id.data;
      for (let i = 0; i < d.length; i += 4) {
        if (!d[i + 3]) continue;
        const r = d[i] / 255, gg = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), dd = mx - mn;
        let l = (mx + mn) / 2;
        if (dd < .02) continue;
        let sat = l > .5 ? dd / (2 - mx - mn) : dd / (mx + mn);
        let h = mx === r ? ((gg - b) / dd) % 6 : mx === gg ? (b - r) / dd + 2 : (r - gg) / dd + 4; h *= 60; if (h < 0) h += 360;
        if (h > 90 && h < 330) continue; // só mexe nos tons quentes
        const hw = h >= 330 ? h - 360 : h, nh = silver ? 228 / 360 : red ? ((352 + (hw - 15) * .3) % 360) / 360 : Math.max(190, Math.min(232, 225 - (hw - 15) * .6)) / 360;
        if (silver) { sat = sat * .14; l = Math.min(1, l * 1.04 + .03); }
        const q2 = l < .5 ? l * (1 + sat) : l + sat - l * sat, p2 = 2 * l - q2;
        const f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p2 + (q2 - p2) * 6 * t : t < .5 ? q2 : t < 2 / 3 ? p2 + (q2 - p2) * (2 / 3 - t) * 6 : p2; };
        d[i] = f(nh + 1 / 3) * 255; d[i + 1] = f(nh) * 255; d[i + 2] = f(nh - 1 / 3) * 255;
      }
      g.putImageData(id, 0, 0);
      return Object.assign({}, q, { cv });
    });
    return { frames };
  },
  // Dourada e Azul: nasce (linha 1), fica no loop (linhas 2 a 4) e apaga (linha 5) quando a transformação acaba
  goldFrame(el, rem, set = this.gold) {
    const F = set.frames, n = F.length, G = 3, L = 4; // quadros de jogo por quadro da prancha
    const grow = 9, end = n >= 45 ? n - 9 : n;
    let i;
    if (rem < (n - end) * L && n > end) i = end + Math.min(n - end - 1, Math.floor(((n - end) * L - rem) / L));
    else if (el < grow * G) i = Math.floor(el / G);
    else i = grow + Math.floor((el - grow * G) / L) % (end - grow);
    for (let k = i; k >= 0; k--) if (F[k]) return F[k];
    return null;
  },
  cut(im) {
    const W = im.width, H = im.height, c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, W, H).data;
    const X0 = Math.round(W * .12); // coluna dos rótulos à esquerda fica de fora
    // linhas: faixas com pixels visíveis
    const solid = p => d[p * 4 + 3] > 40;
    const band = (lenA, lenB, at) => { const v = new Int32Array(lenA); for (let a = 0; a < lenA; a++) for (let b = 0; b < lenB; b++) if (at(a, b)) v[a]++; return v; };
    const segs = (v, gap, minLen, minCnt) => {
      const S = []; let s0 = -1, last = -1;
      for (let a = 0; a < v.length; a++) if (v[a] >= minCnt) { if (s0 < 0) s0 = a; else if (a - last > gap) { S.push([s0, last]); s0 = a; } last = a; }
      if (s0 >= 0) S.push([s0, last]);
      return S.filter(s => s[1] - s[0] >= minLen);
    };
    // núcleo de cada linha (muitos pixels) e depois a faixa vai até o meio do vão com a vizinha (pega as faíscas soltas)
    const grow = (S, len) => S.map((q, i) => [i ? Math.ceil((S[i - 1][1] + q[0]) / 2) : 0, i < S.length - 1 ? Math.floor((q[1] + S[i + 1][0]) / 2) : len - 1]);
    const ry = grow(segs(band(H, W - X0, (y, x) => solid(y * W + X0 + x)), 4, 40, 25), H);
    if (ry.length < 4) throw new Error('linhas: ' + ry.length);
    const rowsY = ry.slice(0, 4);
    for (const [y0, y1] of rowsY) {
      const vx = band(W, y1 - y0 + 1, (x, y) => x >= X0 && solid((y0 + y) * W + x));
      let cs = grow(segs(vx, 3, 14, 6), W); if (cs.length) cs[0][0] = Math.max(cs[0][0], X0);
      if (cs.length !== 9) { // não separou certinho: divide o trecho em 9 colunas iguais
        const a = cs.length ? cs[0][0] : X0, b = cs.length ? cs[cs.length - 1][1] : W - 1, w = (b - a + 1) / 9;
        cs = []; for (let k = 0; k < 9; k++) cs.push([Math.round(a + k * w), Math.round(a + (k + 1) * w) - 1]);
      }
      const frames = [];
      for (const [x0, x1] of cs) {
        let bx0 = 1e9, by0 = 1e9, bx1 = -1, by1 = -1;
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (solid(y * W + x)) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
        if (bx1 < 0) continue;
        const fw = bx1 - bx0 + 1, fh = by1 - by0 + 1, cv = document.createElement('canvas'); cv.width = fw; cv.height = fh;
        cv.getContext('2d').drawImage(c, bx0, by0, fw, fh, 0, 0, fw, fh);
        frames.push({ cv, w: fw, h: fh });
      }
      this.rows.push(frames);
    }
    this.ready = this.rows.length === 4 && this.rows.every(r => r.length >= 6);
  },
  // quadro da animação: cresce do 1 ao 9 no começo, depois pulsa nos últimos
  frameIdx(el, n) {
    const grow = 4; // quadros de jogo por quadro da prancha no crescimento
    if (el < n * grow) return Math.min(n - 1, Math.floor(el / grow));
    const loop = [n - 4, n - 3, n - 2, n - 1, n - 2, n - 3], k = Math.floor((el - n * grow) / 6) % loop.length;
    return loop[k];
  },
  // desenha atrás do boneco: base no pé, aura cheia com FULL px de altura
  draw(c, p, X, Y, lv, el, f, alpha = 1, op = 'source-over') {
    // altura da aura cheia (maior chama do loop): GH px; Instinto Superior 15% maior
    const one = (set, GH) => {
      const q = set.frames.length ? this.goldFrame(el, S.transformT || 0, set) : null; if (!q) return false;
      const ref = set.ref || (set.ref = Math.max(...set.frames.slice(9, 36).filter(Boolean).map(z => z.ah)));
      const k = GH / ref, kx = k * (1 + .02 * Math.sin(f * .3)), cx = X + p.w / 2, base = Y + p.h + 3;
      // um pouco transparente (pedido do usuário: dá para ver o fundo através da aura)
      c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.globalCompositeOperation = op; c.globalAlpha = alpha * (op === 'source-over' ? AURA_ALPHA : 1);
      c.drawImage(q.cv, cx - q.ax * kx, base - q.ab * k, q.w * kx, q.h * k);
      c.restore();
      return true;
    };
    const SI = 66 * 1.15;
    if (lv === 3 && this.silver && this.red) { one(this.red, SI * 1.15); return one(this.silver, SI); } // vermelha atrás, 15% maior
    const set = lv === 0 ? this.gold : lv === 1 ? this.blue : lv === 2 ? this.silver : null;
    if (set) return one(set, lv === 2 ? SI : 66);
    const R = this.rows[lv]; if (!R || !R.length) return false;
    // tamanho: Instinto Superior +20% e Kaioken +30% (pedido do usuário)
    const FULL = 62 * [1, 1, 1.2, 1.3][lv], maxH = Math.max(...R.map(q => q.h)), k = FULL / maxH;
    const q = R[this.frameIdx(el, R.length)], sx = 1 + .025 * Math.sin(f * .3), sy = 1 + .02 * Math.sin(f * .23 + 1);
    const w = q.w * k * sx, h = q.h * k * sy, cx = X + p.w / 2, base = Y + p.h + 3;
    c.save(); c.imageSmoothingEnabled = true; c.globalCompositeOperation = op; c.globalAlpha = alpha;
    // base mais larga (pedido do usuário: Instinto Superior e Kaioken +20% na base): faixas horizontais
    // que vão da largura normal lá em cima até a mais larga embaixo
    const B = [1, 1, 1.2, 1.2][lv];
    if (B === 1) c.drawImage(q.cv, cx - w / 2, base - h, w, h);
    else {
      const n = 14, sh = q.h / n, dh = h / n;
      for (let i = 0; i < n; i++) {
        const t = (i + .5) / n, ww = w * (1 + (B - 1) * t * t);
        c.drawImage(q.cv, 0, i * sh, q.w, sh, cx - ww / 2, base - h + i * dh, ww, dh + .6);
      }
    }
    c.restore();
    return true;
  },
};
AuraSheet.load();
