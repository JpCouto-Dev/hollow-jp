'use strict';
// Cores do andar em todas as poses das 4 classes (pedido do usuário, 2026-12-12). Roda uma vez, ao carregar
// (HeroSheet.applyNovo); as pranchas originais não mudam. Para voltar às cores antigas: Recor.ON = false.
// Passa as cores do andar (vídeo) para as outras poses: separa o boneco em partes (cabelo, pele, roupa, metal, couro...)
// e, em cada parte, troca a cor de cada ponto pela cor que o andar usa no mesmo grau de claro/escuro.
const Recor = {
  ON: true,
  hsv(r, g, b) { const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m; let h = 0; if (d) h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, M ? d / M : 0, M / 255]; },
  luz: (r, g, b) => .3 * r + .59 * g + .11 * b,
  // parte do boneco a que o ponto pertence (null = não mexe). x, y = posição em relação à cabeça; tipo = andar | novo | dj | atk
  parte(cls, tipo, r, g, b, x, y) {
    const [h, s, v] = this.hsv(r, g, b), dj = tipo === 'dj', atk = tipo === 'atk';
    if (v < .13) return null;
    const quente = h <= 62 || h >= 335, rosto = atk && Math.abs(x - 2) <= 17 && y >= 12 && y <= (cls === 'mago' ? 47 : 42) && h >= 6 && h <= (cls === 'mago' ? 46 : 40) && v >= .52 && s >= .2 && s <= .74 && !(h > 33 && s > (cls === 'mago' ? .62 : .5)),
      pele = rosto || (h >= 8 && h <= 36 && s >= .24 && s <= (atk ? .66 : .62) && v >= .74);
    if (cls === 'andarilho') {
      if (atk && x > -12 && x < 24 && y >= 12 && y <= 42 && h >= 4 && h <= 46 && v >= .46 && s >= .15 && s <= .8) return 'pele';
      const cabeca = atk ? Math.abs(x) <= 19 && y <= 27 : true;
      if (dj && s < .3 && v > .7) return null;
      if (h >= 195 && h <= 300) {
        if (atk) return cabeca && (s > .28 && v < .68 || y < 18) ? 'cabelo' : x < -5 && y < 44 && !(x > -24 && y > 36 && s < .5) ? 'capa' : s > .7 && h >= 219 && v > .3 && x < 12 && y < 36 ? 'capa' : 'metal';
        return s > .62 && h < 240 && v > .2 ? 'capa' : s >= .27 && h >= 236 ? 'cabelo' : 'metal';
      }
      if (s < .2) return atk && x < -14 && y < 36 ? 'capa' : 'metal';
      return pele ? 'pele' : quente ? 'couro' : 'metal';
    }
    if (cls === 'arqueiro') {
      if (dj && (s < .35 && v > .6)) return null;
      if (h >= 200 && h <= 300) return atk && (x > 13 || y > 36) ? 'couro' : 'cabelo';
      if (h > 62 && h < 175) return 'pano';
      if (s < .2) return 'branco';
      return pele ? 'pele' : h >= 36 && h <= 62 && v > .45 ? 'ouro' : 'couro';
    }
    if (cls === 'mago') {
      if (atk && x > 18 && y > 16 && h >= 190 && h < 250 && s > .45) return null;
      if (atk && h >= 190 && h < 229 && s > .45) return 'pano';
      if (h >= 190 && h < (atk ? 229 : 226)) return s > .5 && v > .35 ? null : 'cabelo';
      if (h >= 226 && h < 335) { if (dj && v > .72) return null; return s < .45 && v < .5 ? 'cabelo' : 'pano'; }
      if (s < .2) return v > .6 ? null : 'cabelo';
      return pele ? 'pele' : h >= 34 && h <= 62 && s > .5 && v > .5 ? 'ouro' : 'couro';
    }
    if (cls === 'sacerdote') {
      if (h >= 195 && h <= 320) return 'cabelo';
      if (dj && h >= 34 && h <= 62 && s > .45 && v > .4) return null;
      if (v > .5 && (s < .3 || (h > 36 && s < .5 && v > .6))) return 'manto';
      if (s < .12) return 'cabelo';
      return pele ? 'pele' : 'couro';
    }
    return null;
  },
  ler(q) { return q.cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, q.w, q.h); },
  cada(cls, tipo, q, f) { const im = this.ler(q), d = im.data; for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) { const i = (y * q.w + x) * 4; if (d[i + 3] < 100) continue; const p = this.parte(cls, tipo, d[i], d[i + 1], d[i + 2], x - q.ax, y); if (p) f(p, d, i); } return im; },
  // paleta do andar: cores de cada parte, do mais escuro para o mais claro (64 degraus)
  rampa(cls, run) {
    const A = {}; for (const q of run) this.cada(cls, 'andar', q, (p, d, i) => (A[p] = A[p] || []).push([this.luz(d[i], d[i + 1], d[i + 2]), d[i], d[i + 1], d[i + 2]]));
    const R = {}; for (const p in A) { const L = A[p].sort((a, b) => a[0] - b[0]), n = 64; if (L.length < 60) continue; R[p] = [];
      for (let k = 0; k < n; k++) { const a = Math.floor(L.length * Math.max(0, k - 1.5) / n), b = Math.max(a + 1, Math.floor(L.length * Math.min(n, k + 2.5) / n)); const m = [0, 0, 0]; for (let j = a; j < b; j++) for (let c = 0; c < 3; c++) m[c] += L[j][c + 1]; R[p].push(m.map(v => v / (b - a))); } }
    return R;
  },
  // claro/escuro de cada parte nas poses de origem (posição de cada tom na fila)
  fila(cls, tipo, L) {
    const H = {}; for (const q of L) this.cada(cls, tipo, q, (p, d, i) => { const h = H[p] = H[p] || new Float64Array(256); h[Math.round(this.luz(d[i], d[i + 1], d[i + 2]))]++; });
    for (const p in H) { const h = H[p]; let t = 0, s = 0; for (const v of h) t += v; for (let k = 0; k < 256; k++) { const v = h[k]; h[k] = (s + v / 2) / t; s += v; } }
    return H;
  },
  pintar(cls, tipo, q, R, F) {
    const im = this.cada(cls, tipo, q, (p, d, i) => { if (!R[p] || !F[p]) return; const k = F[p][Math.round(this.luz(d[i], d[i + 1], d[i + 2]))] * 63, a = Math.floor(k), b = Math.min(63, a + 1), f = k - a; for (let c = 0; c < 3; c++) d[i + c] = R[p][a][c] * (1 - f) + R[p][b][c] * f; });
    const cv = document.createElement('canvas'); cv.width = q.w; cv.height = q.h; cv.getContext('2d').putImageData(im, 0, 0);
    const o = Object.assign({}, q, { cv }); delete o._orb; return o;
  },
  // buracos que ficaram nos quadros de ataque quando o efeito da prancha foi tirado: voltam com o desenho original
  tampar(cls, box, q) {
    const H = HeroSheet, C = cls === 'sacerdote' ? H.SAC : H.CLS[cls], s = C.h * H.SIZE / (C.idle[0][3] - C.idle[0][1]), full = H.frame(H._src.d, H._src.W, box, s, false, true);
    const w = q.w, h = q.h, im = this.ler(q), d = im.data, fd = this.ler(full).data, ox = q.l - full.l, oy = q.t - full.t, op = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 99;
    // fora = alcançado pela borda passando só por vãos largos
    const livre = (x, y) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (op(x + a, y + b)) return false; return true; };
    const M = 3, W = w + 2 * M, Hh = h + 2 * M, out = new Uint8Array(W * Hh), st = [0]; out[0] = 1;
    while (st.length) { const p = st.pop(), x = p % W, y = (p / W) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= Hh) continue; const k = Y * W + X; if (!out[k] && livre(X - M, Y - M)) { out[k] = 1; st.push(k); } } }
    const fora = (x, y) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const X = x + a + M, Y = y + b + M; if (X >= 0 && Y >= 0 && X < W && Y < Hh && out[Y * W + X]) return true; } return false; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (op(x, y) || fora(x, y)) continue; const X = x + ox, Y = y + oy; if (X < 0 || Y < 0 || X >= full.w || Y >= full.h) continue; const k = (Y * full.w + X) * 4, i = (y * w + x) * 4; if (fd[k + 3] < 100) continue; d[i] = fd[k]; d[i + 1] = fd[k + 1]; d[i + 2] = fd[k + 2]; d[i + 3] = 254; }
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').putImageData(im, 0, 0);
    const o = Object.assign({}, q, { cv }); delete o._orb; return o;
  },
  ATK: ['atk0', 'atk1', 'atk2', 'up', 'down', 'land'], NOVO: ['idle', 'lookUp', 'lookDown', 'jump'],
  classe(cls) {
    const F = Hero.cache['anim:' + cls], C = cls === 'sacerdote' ? HeroSheet.SAC : HeroSheet.CLS[cls], R = this.rampa(cls, F.run), o = {};
    const fn = this.fila(cls, 'novo', this.NOVO.flatMap(a => F[a])), cheio = {}; for (const a of this.ATK) if (F[a]) cheio[a] = F[a].map((q, i) => this.tampar(cls, C[a][i], q));
    const fa = this.fila(cls, 'atk', Object.values(cheio).flat());
    for (const a of this.NOVO) o[a] = F[a].map(q => this.pintar(cls, 'novo', q, R, fn)); o.fall = [o.jump[1]];
    o.dj = F.dj.map(q => this.pintar(cls, 'dj', q, R, fn)); o.dj._t = F.dj._t;
    for (const a in cheio) o[a] = cheio[a].map(q => this.pintar(cls, 'atk', q, R, fa));
    return o;
  },
};
