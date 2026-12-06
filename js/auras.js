'use strict';
// ============================================================
//  Auras das transformações (prancha do usuário img/vfx/auras.webp):
//  4 linhas (Dourada, Azul, Instinto Superior, Kaioken) x 9 quadros, fundo
//  transparente, a aura crescendo do quadro 1 ao 9. Ao transformar, a aura
//  cresce do 1 ao 9 e depois fica pulsando nos últimos quadros.
// ============================================================
const AuraSheet = {
  ready: false,
  rows: [], // rows[lv] = [{cv, w, h}] (9 quadros, base no meio de baixo)
  load() {
    const im = new Image();
    im.onload = () => { try { this.cut(im); } catch (e) { console.warn('AuraSheet', e); } };
    im.src = 'img/vfx/auras.webp?v=1';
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
