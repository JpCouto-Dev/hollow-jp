'use strict';
// ============================================================
//  VFX: padrão de qualidade das partículas do jogo (pedido do usuário:
//  nenhuma partícula em pixel quadrado). As pranchas img/vfx/prancha-a.webp
//  e prancha-b.webp (fundo transparente) são recortadas na hora: cada
//  brilho/estrela/chama/fumaça vira uma sprite, separada pela cor
//  (fogo, gelo, elétrico, sombrio, branco, fumaça). Qualquer partícula
//  do jogo é desenhada com uma sprite da família da cor dela; cores
//  sem família (verde, marrom...) usam a estrela branca tingida.
// ============================================================
const VFX = {
  ready: false,
  fam: { fire: [], ice: [], volt: [], dark: [], white: [], smoke: [] },
  tints: new Map(),

  load() {
    let left = 2;
    const done = () => { if (--left === 0) this.finish(); };
    for (const n of ['a', 'b']) {
      const im = new Image();
      im.onload = () => { try { this.cutSheet(im, n); } catch (e) { console.warn('VFX', e); } done(); };
      im.onerror = done;
      im.src = `img/vfx/prancha-${n}.webp?v=1`;
    }
  },
  finish() {
    // nas partículas só entram as peças pequenas (estrelinhas, brilhos, chamas curtas);
    // luas, anéis e redemoinhos maiores ficam de fora
    const small = L => { const s = L.filter(c => Math.max(c.width, c.height) - 8 <= 22); return s.length >= 3 ? s : L; };
    // nuvens brancas de poeira vão para a fumaça; a estrela branca sai das estrelinhas de gelo sem cor
    this.fam.smoke.push(...this.fam.white);
    this.fam.white = small(this.fam.ice).slice(0, 14).map(c => this.gray(c));
    for (const k in this.fam) this.fam[k] = small(this.fam[k]);
    for (const k in this.fam) if (!this.fam[k].length) this.fam[k] = this.fam.white;
    this.ready = this.fam.white.length > 0;
  },
  // versão branca (sem cor) de uma peça, para ser tingida em qualquer cor
  gray(src) {
    const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    const g = c.getContext('2d'); g.drawImage(src, 0, 0);
    const id = g.getImageData(0, 0, c.width, c.height), d = id.data;
    for (let i = 0; i < d.length; i += 4) { const l = Math.min(255, Math.max(d[i], d[i + 1], d[i + 2]) * 1.05); d[i] = d[i + 1] = d[i + 2] = l; }
    g.putImageData(id, 0, 0);
    return c;
  },

  // acha cada peça (mancha brilhante), recorta com a aura em volta e separa pela cor
  cutSheet(im, sheet) {
    const W = im.width, H = im.height, c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, W, H).data, N = W * H;
    // pranchas com rótulos à esquerda (prancha B): ignora a coluna dos rótulos
    const x0 = sheet === 'b' ? 88 : 0;
    const on = new Uint8Array(N);
    for (let p = 0; p < N; p++) {
      if (p % W < x0) continue;
      const i = p * 4, a = d[i + 3], mx = Math.max(d[i], d[i + 1], d[i + 2]);
      if (a > 90 && mx > 110) on[p] = 1;
    }
    const lab = new Int32Array(N).fill(-1); let id = 0;
    for (let p0 = 0; p0 < N; p0++) {
      if (!on[p0] || lab[p0] >= 0) continue;
      let bx0 = 1e9, by0 = 1e9, bx1 = 0, by1 = 0, n = 0, sr = 0, sg = 0, sb = 0;
      const st = [p0]; lab[p0] = id;
      while (st.length) {
        const p = st.pop(), x = p % W, y = (p / W) | 0, i = p * 4; n++;
        sr += d[i]; sg += d[i + 1]; sb += d[i + 2];
        if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y;
        // vizinhos até 2 px (junta as pontas finas da mesma estrela)
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const q = ny * W + nx; if (on[q] && lab[q] < 0) { lab[q] = id; st.push(q); }
        }
      }
      id++;
      const bw = bx1 - bx0 + 1, bh = by1 - by0 + 1;
      // só peças de partícula (pequenas); efeitos grandes ficam para outros usos
      if (n < 12 || bw > 46 || bh > 46 || bw < 4 || bh < 4) continue;
      const fam = this.family(sr / n, sg / n, sb / n);
      if (!fam || this.fam[fam].length >= 40) continue;
      this.fam[fam].push(this.crop(d, W, H, bx0, by0, bx1, by1));
    }
  },
  crop(d, W, H, x0, y0, x1, y1) {
    const m = 4, X0 = Math.max(0, x0 - m), Y0 = Math.max(0, y0 - m), X1 = Math.min(W - 1, x1 + m), Y1 = Math.min(H - 1, y1 + m);
    const w = X1 - X0 + 1, h = Y1 - Y0 + 1, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), img = g.createImageData(w, h), o = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = ((Y0 + y) * W + X0 + x) * 4, k = (y * w + x) * 4;
      const r = d[i], gg = d[i + 1], b = d[i + 2], lum = Math.max(r, gg, b);
      // a névoa escura em volta das peças some; o brilho fica
      o[k] = r; o[k + 1] = gg; o[k + 2] = b; o[k + 3] = d[i + 3] * Math.min(1, Math.max(0, (lum - 40) / 80));
    }
    g.putImageData(img, 0, 0);
    return c;
  },
  // cor média da peça -> família
  family(r, g, b) {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), s = mx ? (mx - mn) / mx : 0;
    if (s < .18) return mx > 170 ? 'white' : 'smoke';
    let h;
    if (mx === r) h = ((g - b) / (mx - mn)) * 60; else if (mx === g) h = (2 + (b - r) / (mx - mn)) * 60; else h = (4 + (r - g) / (mx - mn)) * 60;
    if (h < 0) h += 360;
    if (h < 42 || h >= 340) return 'fire';
    if (h < 72) return 'volt';
    if (h < 170) return null; // verde: não tem na prancha (usa a estrela tingida)
    if (h < 255) return 'ice';
    return 'dark';
  },
  // cor da partícula do jogo -> família (null = estrela branca tingida na cor)
  famOf(col) {
    const c = this.rgb(col); if (!c) return 'white';
    // cores bem escuras (poeira do dash, fumaça) viram fumaça, qualquer que seja o tom
    if (Math.max(c[0], c[1], c[2]) < 60) return 'smoke';
    return this.family(c[0], c[1], c[2]);
  },
  rgb(col) {
    if (typeof col !== 'string') return null;
    if (col[0] === '#') {
      const h = col.length === 4 ? col.slice(1).split('').map(x => x + x).join('') : col.slice(1, 7);
      return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
    }
    const m = col.match(/rgba?\(([^)]+)\)/); return m ? m[1].split(',').slice(0, 3).map(Number) : null;
  },
  // estrela branca tingida numa cor (para cores sem família)
  tinted(col, i) {
    const key = col + '|' + i;
    let t = this.tints.get(key);
    if (!t) {
      const src = this.fam.white[i % this.fam.white.length], c = document.createElement('canvas');
      c.width = src.width; c.height = src.height;
      const g = c.getContext('2d'); g.drawImage(src, 0, 0);
      g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
      g.globalCompositeOperation = 'destination-in'; g.drawImage(src, 0, 0);
      if (this.tints.size > 200) this.tints.clear();
      this.tints.set(key, t = c);
    }
    return t;
  },
  // sprite de uma partícula (fica guardada nela para não trocar a cada quadro)
  spriteFor(pt) {
    if (pt._spr) return pt._spr;
    const f = this.famOf(pt.color), seed = (Math.random() * 1e6) | 0;
    if (f) { const L = this.fam[f]; pt._spr = L[seed % L.length]; pt._dark = f === 'smoke'; }
    else pt._spr = this.tinted(pt.color, seed % 6);
    return pt._spr;
  },
  // desenha uma sprite centrada, com tamanho (maior lado) em px do jogo
  put(c, im, x, y, size, alpha) {
    const k = size / Math.max(im.width, im.height);
    c.globalAlpha = alpha;
    c.drawImage(im, x - im.width * k / 2, y - im.height * k / 2, im.width * k, im.height * k);
  },
  // todas as partículas do jogo (FX.parts): fumaça antes da luz, o resto brilhando depois
  drawParts(c, parts, cx, cy, pass) {
    if (!this.ready) return false;
    c.save(); c.imageSmoothingEnabled = true;
    c.globalCompositeOperation = pass === 'dark' ? 'source-over' : 'lighter';
    for (const pt of parts) {
      const im = this.spriteFor(pt);
      if (!!pt._dark !== (pass === 'dark')) continue;
      const life = Math.min(1, pt.life / (pt.max * .5));
      const size = (pt.size >= 2 ? 8 : 6) * (pt.glow ? 1.2 : 1) * (pt._dark ? 1.4 : 1);
      this.put(c, im, pt.x - cx, pt.y - cy, size * (.7 + .3 * life), life * (pt._dark ? .7 : 1));
    }
    c.restore();
    return true;
  },
  // ponto de luz avulso (vagalumes, brasas, faíscas das auras)
  dot(c, x, y, col, size, alpha, seed = 0) {
    if (!this.ready) return false;
    const f = this.famOf(col), L = f ? this.fam[f] : null;
    const im = L ? L[Math.abs(seed | 0) % L.length] : this.tinted(col, Math.abs(seed | 0) % 6);
    const op = c.globalCompositeOperation, sm = c.imageSmoothingEnabled;
    c.imageSmoothingEnabled = true;
    if (f !== 'smoke') c.globalCompositeOperation = 'lighter';
    this.put(c, im, x, y, size, alpha);
    c.globalCompositeOperation = op; c.imageSmoothingEnabled = sm;
    return true;
  },
};
VFX.load();
