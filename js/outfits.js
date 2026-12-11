'use strict';
// ============================================================
//  Outfits (visuais alternativos) do Guerreiro (andarilho) e do Mago.
//  O outfit é guardado em cada personagem (Slots.list[i].outfit) e escolhido
//  na tela de entrada. Os quadros do outfit são gerados a partir dos quadros
//  normais da prancha, repintando cada parte (cabelo, roupa, botas, detalhes),
//  então todas as animações (parado, correndo, golpes, pulo) acompanham.
// ============================================================
const Outfits = {
  LIST: {
    andarilho: [
      { id: '', name: 'Padrão', desc: 'Cabelo azul-escuro, armadura clara e capa azul' },
      { id: 'cavaleira', name: 'Cavaleira Real', desc: 'Cabelo loiro, vestido azul-real sob a armadura prateada e botas de aço' },
    ],
    arqueiro: [
      { id: '', name: 'Padrão', desc: 'Capuz verde, túnica e arco curto' },
      { id: 'verde', name: 'Capuz da Mata', desc: 'Capuz verde com borda dourada, capa esvoaçante e arco longo' },
    ],
    mago: [
      { id: '', name: 'Padrão', desc: 'Chapéu e manto azul-índigo, cajado de madeira' },
      { id: 'estelar', name: 'Feiticeira Estelar', desc: 'Cabelo longo rosa-lilás, chapéu e manto perolados com dourado e joias roxas' },
    ],
  },
  // outfit do personagem atual (ou de um personagem do título)
  of(slot) { const sl = slot || (typeof Slots !== 'undefined' && Slots.get()); return (sl && sl.outfit) || ''; },
  key(cls, outfit) { return outfit && this.LIST[cls] && this.LIST[cls].some(o => o.id === outfit) ? outfit : ''; },

  // ---------- outfits com desenho próprio (tira de quadros em img/herois) ----------
  // Capuz da Mata: o melhor das duas referências (GIFs de 12 quadros). Do 2º GIF: parado, corrida (a mais
  // limpa), pulo, soltar a flecha, pouso agachado e mirar para cima/baixo. Do 1º: puxar e mirar o arco e a
  // queda com a capa subindo. Quadros da tira (largura variável, boxes): 0 parado, 1-3 corrida, 4 subindo,
  // 5 no alto, 6 mirando, 7 flecha solta, 8 pouso, 9 mira p/ cima, 10 mira p/ baixo, 11 queda (1º GIF),
  // 12 puxando o arco (1º), 13 mirando (1º). sc = ajuste de escala dos quadros do 1º GIF (boneco 2% maior).
  // pose = qual quadro o jogo usa em cada situação (no lugar de Hero.POSE da classe).
  // Segurando cima/baixo (parado ou no ar) usa os quadros 9 (mira para cima) e 10 (olha para baixo).
  // Olhar para cima no chão (pedido do usuário): o quadro parado com só a cabeça inclinada para trás
  // (look; vira o quadro 14). O corpo, o arco e a aljava ficam iguais
  SHEET: {
    verde: { cls: 'arqueiro', src: 'img/herois/arqueiro-verde.png?v=2', h: 43,
      boxes: [[0, 0, 110, 146], [110, 0, 239, 146], [239, 0, 365, 146], [365, 0, 507, 146], [507, 0, 624, 146], [624, 0, 749, 146], [749, 0, 895, 146], [895, 0, 1080, 146], [1080, 0, 1207, 146], [1207, 0, 1310, 146], [1310, 0, 1417, 146], [1417, 0, 1525, 146], [1525, 0, 1684, 146], [1684, 0, 1878, 146]],
      sc: { 11: 123 / 126, 12: 123 / 126, 13: 123 / 126 },
      poses: { idle: [0], run: [1, 2, 3], atk0: [12, 13, 7], atk1: [12, 6, 7], jump: [4, 5], fall: [11], land: [8], up: [9], down: [10], lookUp: [14], lookDown: [10], jumpUp: [9], jumpDown: [10] },
      // cabeça: o que está acima do pescoço (ny) entre x0 e x1 gira ang em volta de (px, ny); aljava (x < L)
      // e ponta do arco (x > R, y > RY), marrons/brancas com o contorno, ficam paradas. Medidas no quadro 0
      look: { from: 0, ang: -0.2, x0: 24, x1: 100, ny: 79, px: 62, L: 44, R: 80, RY: 66 },
      pose: { up: ['up', 0], down: ['down', 0], land: ['land', 0], fall: [0], rise: [0], apex: [1], row: 4 },
      hood: { half: [9] } },   // alinha os quadros pelo capuz verde (o 9, inclinado para trás, só pela metade)
  },
  img: {},
  load() {
    for (const id in this.SHEET) {
      const S = this.SHEET[id], im = new Image();
      im.onload = () => {
        this.img[id] = im;
        for (const k in Hero.cache) if (k.startsWith('anim:' + S.cls + '#' + id)) delete Hero.cache[k];
        // retratos da tela de entrada que já estavam desenhados com o visual padrão
        document.querySelectorAll('canvas[data-out="' + id + '"]').forEach(cv => Art.portrait(cv.getContext('2d'), cv.width, S.cls, id));
        if (typeof UI !== 'undefined') UI.dirty = true;
      };
      im.src = S.src;
    }
  },
  buildSheet(outfit, base) {
    const S = this.SHEET[outfit], im = this.img[outfit]; if (!im) return null;
    const fh = im.height, [c, g] = HeroSheet.canvas(im.width, fh);
    g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, im.width, fh).data;
    const B = S.boxes || Array.from({ length: S.n }, (_, i) => [Math.round(i * im.width / S.n), 0, Math.round((i + 1) * im.width / S.n), fh]);
    // escala: a altura do boneco no 1º quadro vira S.h (meio-pixels, como os outros heróis)
    let t = fh, b = 0; for (let y = 0; y < fh; y++) for (let x = B[0][0]; x < B[0][2]; x++) if (d[(y * im.width + x) * 4 + 3] > 128) { if (y < t) t = y; if (y > b) b = y; }
    const s = S.h * HeroSheet.SIZE / Math.max(1, b - t + 1);
    const frames = B.map((bx, i) => HeroSheet.frame(d, im.width, bx, s * ((S.sc && S.sc[i]) || 1), false, false));
    if (S.hood) this.alignHood(frames, S.hood.half || []);
    if (S.look) { const q = this.lookHead(d, im.width, B[S.look.from], S.look, s * ((S.sc && S.sc[S.look.from]) || 1), frames[S.look.from]); if (q) frames.push(q); }
    const o = { _fx: base._fx };
    if (S.pose) o._pose = S.pose;
    for (const a in S.poses) o[a] = S.poses[a].map(i => frames[i]);
    for (const a in base) if (!(a in o)) o[a] = base[a];
    return o;
  },

  // cada quadro do GIF tem o ponto de apoio num lugar do corpo; sem alinhar, o boneco pula de lado ao trocar
  // de pose. Põe o meio do capuz (12 linhas de cima do verde) no mesmo lugar do 1º quadro (parado)
  alignHood(frames, half) {
    const hx = Q => {
      const d = Q.cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, Q.w, Q.h).data, W = Q.w;
      const gr = (x, y) => { const i = (y * W + x) * 4; return d[i + 3] > 128 && d[i + 1] > d[i] + 15 && d[i + 1] > d[i + 2] + 10; };
      let top = -1; for (let y = 0; y < Q.h && top < 0; y++) for (let x = 0; x < W; x++) if (gr(x, y)) { top = y; break; }
      let sx = 0, n = 0; for (let y = Math.max(0, top); y < top + 12 && y < Q.h; y++) for (let x = 0; x < W; x++) if (gr(x, y)) { sx += x; n++; }
      return n ? sx / n : null;
    };
    const ref = hx(frames[0]); if (ref === null) return;
    const r = ref - frames[0].ax;
    frames.forEach((Q, i) => { if (!i) return; const h = hx(Q); if (h === null) return; const want = Math.round(h - r); Q.ax = half.includes(i) ? Math.round((Q.ax + want) / 2) : want; });
  },

  // olhar para cima com só a cabeça: gira a cabeça na prancha grande (antes de reduzir, o rosto não deforma)
  lookHead(d, W, [bx0, by0, bx1, by1], o, s, ref) {
    const w = bx1 - bx0, h = by1 - by0, N = w * h, src = new Uint8ClampedArray(N * 4);
    for (let y = 0; y < h; y++) src.set(d.subarray(((by0 + y) * W + bx0) * 4, ((by0 + y) * W + bx1) * 4), y * w * 4);
    const side = (x, y) => x < o.L || (x > o.R && y > o.RY), prop = new Uint8Array(N);
    for (let p = 0; p < N; p++) {
      const i = p * 4; if (!src[i + 3]) continue;
      const x = p % w, y = (p / w) | 0; if (!side(x, y)) continue;
      const r = src[i], g = src[i + 1], b = src[i + 2], mn = Math.min(r, g, b), mx = Math.max(r, g, b);
      if ((mn > 150 && mx - mn < 60) || (r > g && g >= b && r - b > 35 && r < 230 && !(r > 200 && g > 150))) prop[p] = 1;   // penas brancas, madeira marrom
    }
    for (let k = 0; k < 2; k++) {   // + o contorno escuro em volta
      const add = [];
      for (let p = 0; p < N; p++) {
        if (prop[p] || !src[p * 4 + 3] || Math.max(src[p * 4], src[p * 4 + 1], src[p * 4 + 2]) > 80 || !side(p % w, (p / w) | 0)) continue;
        for (const q of [p - 1, p + 1, p - w, p + w]) if (q >= 0 && q < N && prop[q]) { add.push(p); break; }
      }
      for (const p of add) prop[p] = 1;
    }
    const head = new ImageData(w, h), body = new ImageData(w, h);
    for (let p = 0; p < N; p++) {
      const x = p % w, y = (p / w) | 0, T = y < o.ny && x >= o.x0 && x < o.x1 && !prop[p] ? head : body;
      for (let k = 0; k < 4; k++) T.data[p * 4 + k] = src[p * 4 + k];
    }
    const [hc, hg] = HeroSheet.canvas(w, h); hg.putImageData(head, 0, 0);
    const [c, g] = HeroSheet.canvas(w, h); g.putImageData(body, 0, 0);
    g.drawImage(hc, o.x0, o.ny - 3, o.x1 - o.x0, 3, o.x0, o.ny - 3, o.x1 - o.x0, 3);   // gola: sem buraco no pescoço
    g.save(); g.translate(o.px, o.ny); g.rotate(o.ang); g.drawImage(hc, -o.px, -o.ny); g.restore();
    const pd = new ImageData(w, h); for (let p = 0; p < N; p++) if (prop[p] && ((p / w) | 0) < o.ny + 2) for (let k = 0; k < 4; k++) pd.data[p * 4 + k] = src[p * 4 + k];
    const [pc, pg] = HeroSheet.canvas(w, h); pg.putImageData(pd, 0, 0); g.drawImage(pc, 0, 0);   // aljava e arco por cima, parados
    const q = HeroSheet.frame(g.getImageData(0, 0, w, h).data, w, [0, 0, w, h], s, false, false);
    // pés no mesmo lugar do quadro de origem (meio das 10 linhas de baixo)
    const foot = Q => { const dd = Q.cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, Q.w, Q.h).data; let sx = 0, n = 0; for (let y = Q.h - 10; y < Q.h; y++) for (let x = 0; x < Q.w; x++) if (dd[(y * Q.w + x) * 4 + 3] > 128) { sx += x; n++; } return n ? sx / n : Q.ax; };
    if (ref) q.ax = Math.round(ref.ax + foot(q) - foot(ref));
    return q;
  },

  // ---------- pintura ----------
  hsl(r, g, b) {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), s = mx - mn, l = (mx + mn) / 2; let h = 0;
    if (s) { if (mx === r) h = ((g - b) / s) % 6; else if (mx === g) h = (b - r) / s + 2; else h = (r - g) / s + 4; h = (h * 60 + 360) % 360; }
    return [h, s, l];
  },
  ramp(st, t) {
    t = Math.max(0, Math.min(1, t)) * (st.length - 1);
    const i = Math.min(st.length - 2, Math.floor(t)), f = t - i;
    return st[i].map((v, k) => Math.round(v + (st[i + 1][k] - v) * f));
  },
  PAL: {
    cavaleira: {
      hair: [[46, 26, 8], [128, 80, 22], [206, 156, 52], [246, 216, 120], [255, 242, 196]],
      blue: [[10, 16, 50], [22, 42, 128], [40, 78, 196], [96, 136, 238], [186, 206, 255]],
      steel: [[22, 24, 32], [66, 72, 90], [126, 134, 154], [188, 194, 210]],
      gold: [[255, 214, 96], [200, 140, 30]],
    },
    estelar: {
      hair: [[70, 26, 66], [168, 84, 150], [232, 150, 210], [255, 206, 238], [255, 240, 250]],
      cloth: [[46, 30, 72], [128, 104, 160], [204, 188, 226], [242, 234, 250], [255, 252, 255]],
      gold: [[70, 40, 8], [168, 112, 26], [236, 186, 70], [255, 232, 150]],
      gem: [[110, 20, 80], [220, 80, 170], [255, 150, 220], [255, 225, 245]],   // orbe do cajado: rosa
    },
  },
  // rosto: a maior mancha de pele do quadro → [x0, y0, x1, y1]
  face(d, w, h, F) {
    const N = w * h, skin = new Uint8Array(N);
    for (let p = 0; p < N; p++) { const i = p * 4; if (!d[i + 3]) continue; const [hh, s, l] = this.hsl(d[i], d[i + 1], d[i + 2]); if (hh >= 8 && hh <= 45 && s >= 30 && l >= 150) skin[p] = 1; }
    const lab = new Int32Array(N).fill(-1); let best = null, bn = 0, lid = 0;
    for (let p0 = 0; p0 < N; p0++) {
      if (!skin[p0] || lab[p0] >= 0) continue;
      const st = [p0]; lab[p0] = lid; let n = 0, x0 = w, y0 = h, x1 = 0, y1 = 0;
      while (st.length) {
        const p = st.pop(); n++; const x = p % w, y = (p / w) | 0;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (x > 0 && skin[p - 1] && lab[p - 1] < 0) { lab[p - 1] = lid; st.push(p - 1); }
        if (x < w - 1 && skin[p + 1] && lab[p + 1] < 0) { lab[p + 1] = lid; st.push(p + 1); }
        if (y > 0 && skin[p - w] && lab[p - w] < 0) { lab[p - w] = lid; st.push(p - w); }
        if (y < h - 1 && skin[p + w] && lab[p + w] < 0) { lab[p + w] = lid; st.push(p + w); }
      }
      if (n > bn) { bn = n; best = [x0, y0, x1, y1]; } lid++;
    }
    return best || [F.ax - 5, 4, F.ax + 5, 14];
  },
  // repinta uma região (caixa de um quadro na prancha): lê de d, escreve em d2
  paintBox(d, d2, W, [x0, y0, x1, y1], outfit) {
    const w = x1 - x0, h = y1 - y0, P = this.PAL[outfit], src = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) src.set(d.subarray(((y0 + y) * W + x0) * 4, ((y0 + y) * W + x1) * 4), y * w * 4);
    const out = new Uint8ClampedArray(src), fb = this.face(src, w, h, { ax: w / 2 });
    this['paint_' + outfit]({ d: src, out, w, h, fb, P, fcx: (fb[0] + fb[2]) / 2, fw: fb[2] - fb[0] + 1, fh: fb[3] - fb[1] + 1 });
    for (let y = 0; y < h; y++) d2.set(out.subarray(y * w * 4, (y + 1) * w * 4), ((y0 + y) * W + x0) * 4);
  },
  // repinta um quadro já reduzido (usado só se a prancha grande não estiver disponível)
  paint(F, outfit) {
    const P = this.PAL[outfit]; if (!P || !F || !F.cv) return F;
    const w = F.cv.width, h = F.cv.height;
    const d = F.cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    const fb = this.face(d, w, h, F), out = new Uint8ClampedArray(d);
    this['paint_' + outfit]({ d, out, w, h, fb, P, fcx: (fb[0] + fb[2]) / 2, fw: fb[2] - fb[0] + 1, fh: fb[3] - fb[1] + 1 });
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    cv.getContext('2d').putImageData(new ImageData(out, w, h), 0, 0);
    return Object.assign({}, F, { cv });
  },
  set(o, i, c) { o[i] = c[0]; o[i + 1] = c[1]; o[i + 2] = c[2]; o[i + 3] = 255; },

  // Guerreiro → Cavaleira Real
  paint_cavaleira({ d, out, w, h, fb, P, fcx, fw, fh }) {
    const N = w * h;
    for (let p = 0; p < N; p++) {
      const i = p * 4; if (!d[i + 3]) continue;
      const x = p % w, y = (p / w) | 0, r = d[i], gg = d[i + 1], b = d[i + 2];
      const [hh, s, l] = this.hsl(r, gg, b), lum = (r * .3 + gg * .59 + b * .11) / 255;
      const blue = (s >= 22 && hh >= 195 && hh <= 275) || (l < 60 && b > r + 6);
      const inFace = x >= fb[0] && x <= fb[2] && y > fb[1] + fh * .3 && y <= fb[3];          // olhos ficam azuis
      const head = y <= fb[3] + 1 && Math.abs(x - fcx) < (y < fb[1] ? fw * 1.7 : fw * 1.25);   // tudo acima do rosto é cabelo
      let c = null;
      if (blue && head && !inFace) c = this.ramp(P.hair, lum * 1.9);
      else if (blue && !inFace) c = this.ramp(P.blue, lum * 1.6);
      else if (hh >= 10 && hh <= 45 && s >= 20 && l < 110) c = this.ramp(P.steel, lum * 2.2);   // botas e cinto: aço
      if (c) this.set(out, i, c);
    }
    // filetes dourados: a beirada clara da armadura que encosta no azul do vestido
    for (let p = w; p < N - w; p++) {
      const i = p * 4; if (!d[i + 3]) continue;
      const r = d[i], gg = d[i + 1], b = d[i + 2], mn = Math.min(r, gg, b), mx = Math.max(r, gg, b);
      if (mn < 150 || mx - mn > 60) continue;
      if (((p / w) | 0) <= fb[3] + 1) continue;
      let nb = 0;
      for (const q of [p - 1, p + 1, p - w, p + w]) { const k = q * 4; if (!d[k + 3]) continue; const [qh, qs] = this.hsl(d[k], d[k + 1], d[k + 2]); if (qs >= 40 && qh >= 205 && qh <= 260 && d[k + 2] < 160) nb++; }
      if (nb >= 2) this.set(out, i, mn > 205 ? P.gold[0] : P.gold[1]);
    }
  },

  // Mago → Feiticeira Estelar
  paint_estelar({ F, d, out, w, h, fb, P, idx, n, fcx, fw, fh }) {
    const N = w * h, hair = new Uint8Array(N), cloth = new Uint8Array(N);
    for (let p = 0; p < N; p++) {
      const i = p * 4; if (!d[i + 3]) continue;
      const x = p % w, y = (p / w) | 0, r = d[i], gg = d[i + 1], b = d[i + 2];
      const [hh, s, l] = this.hsl(r, gg, b), lum = (r * .3 + gg * .59 + b * .11) / 255;
      const blue = (s >= 18 && hh >= 200 && hh <= 290) || (l < 50 && b > r + 4);
      const inFace = x >= fb[0] && x <= fb[2] && y > fb[1] + fh * .3 && y <= fb[3];
      // cabelo: o azul escuro dos lados do rosto, do topo do rosto para baixo (o que está acima é o chapéu)
      const isHair = blue && !inFace && l < 95 && y >= fb[1] - 1 && y <= fb[3] + fh * .7 && Math.abs(x - fcx) < fw * 1.15;
      let c = null;
      if (isHair) { c = this.ramp(P.hair, .42 + lum * 2.2); hair[p] = 1; }
      else if (blue && !inFace) {
        // orbe/brilho azul claro e saturado → joia roxa; o resto (chapéu e manto) → perolado
        if (b >= 180 && gg >= 90 && s >= 90) c = this.ramp(P.gem, (l - 60) / 190);
        else { c = this.ramp(P.cloth, lum * 2.1); cloth[p] = 1; }
      }
      else if (hh >= 35 && hh <= 65 && s >= 60 && l >= 90) c = this.ramp(P.gold, lum * 1.15);           // faixa dourada: mais viva
      else if (hh >= 10 && hh <= 40 && s >= 20 && l < 140 && !inFace && y > fb[3]) c = this.ramp(P.gold, lum * 1.7);   // cajado e botas → dourado
      if (c) this.set(out, i, c);
    }
  },

  // cabelo longo da Feiticeira, desenhado no tamanho do jogo depois de reduzir: o MESMO desenho em todos
  // os quadros, preso na nuca, com volume (mechas, brilho, pontas e contorno) e balanço leve no passo.
  // Fica atrás do boneco; por cima do manto só nas costas (acima da cintura), nunca nas pernas.
  // F = quadro repintado, F0 = o mesmo quadro com as cores originais (dele sai onde é manto)
  hair_estelar(F, F0, idx, n) {
    const P = this.PAL.estelar.hair, w = F.cv.width, h = F.cv.height;
    const d0 = F0.cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    const fb = this.face(d0, w, h, F0);
    const PAD = 9, L = 24, W = 9, ph = idx / Math.max(1, n) * Math.PI * 2;
    const xN = Math.round(F.ax - 2) + PAD, y0 = fb[1], waist = y0 + 14;
    const isCloth = (x, y) => { if (x < 0 || x >= w || y < 0 || y >= h) return false; const i = (y * w + x) * 4; if (!d0[i + 3]) return false; const [hh, s, l] = this.hsl(d0[i], d0[i + 1], d0[i + 2]); return (s >= 18 && hh >= 200 && hh <= 290) || (l < 50 && d0[i + 2] > d0[i] + 4); };
    const back = document.createElement('canvas'); back.width = w + PAD; back.height = h;
    const over = document.createElement('canvas'); over.width = w + PAD; over.height = h;
    const bi = back.getContext('2d').createImageData(w + PAD, h), oi = over.getContext('2d').createImageData(w + PAD, h);
    const put = (im, x, y, c) => { if (x < 0 || y < 0 || x >= w + PAD || y >= h) return; const i = (y * (w + PAD) + x) * 4; im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = 255; };
    for (let j = 0; j < L; j++) {
      const q = j / (L - 1);
      // largura: cheia na nuca, um pouco mais larga no meio (volume) e afinando nas pontas
      let wd = W * (.78 + .3 * Math.sin(Math.PI * Math.min(1, q * 1.15)));
      if (q > .78) wd *= 1 - (q - .78) / .22 * .55;
      const sh = Math.round(Math.sin(ph) * q * q * 1.6);              // balanço: só a parte de baixo
      const xl = Math.round(xN - wd) + sh, xr = xN + (q > .5 ? sh : 0);
      for (let x = xl; x <= xr; x++) {
        const u = (x - xl) / Math.max(1, xr - xl);                   // 0 = beirada de fora, 1 = nuca
        // pontas recortadas em 3 mechas
        if (q > .82 && ((x - xl) % 3 === 0) && q > .9) continue;
        let t = .5 + .18 * u - q * .22;
        if ((x + Math.floor(j / 6)) % 3 === 0) t -= .12;               // fios
        if (Math.abs(j - 5) <= 1 && u > .15 && u < .85) t += j === 5 ? .32 : .18;   // faixa de brilho
        let col = this.ramp(P, t);
        if (x === xl || j === L - 1 || (q > .82 && (x - xl) % 3 === 1 && j >= L - 2)) col = P[0];   // contorno
        put(bi, x, y0 + j, col);
        const ox = x - PAD, y = y0 + j;
        if (y < waist && isCloth(ox, y)) put(oi, x, y, col);
      }
    }
    back.getContext('2d').putImageData(bi, 0, 0); over.getContext('2d').putImageData(oi, 0, 0);
    const cv = document.createElement('canvas'); cv.width = w + PAD; cv.height = h;
    const g = cv.getContext('2d'); g.drawImage(back, 0, 0); g.drawImage(F.cv, PAD, 0); g.drawImage(over, 0, 0);
    return Object.assign({}, F, { cv, w: w + PAD, ax: F.ax + PAD });
  },

  // gera (uma vez) o conjunto de animações do outfit. Com a prancha grande carregada, repinta nela
  // (sombreado suave) e só depois reduz, como os quadros normais; senão, repinta os quadros já reduzidos
  build(cls, outfit, base) {
    if (this.SHEET[outfit]) return this.buildSheet(outfit, base);   // null enquanto a imagem não carregou
    let fr = null;
    const S = typeof HeroSheet !== 'undefined' && HeroSheet._src, C = S && HeroSheet.CLS[cls];
    if (C) {
      const d2 = new Uint8ClampedArray(S.d);
      for (const a in C) if (a !== 'h') for (const b of C[a]) this.paintBox(S.d, d2, S.W, b, outfit);
      fr = HeroSheet.framesFrom(cls, d2);
    }
    const o = {};
    for (const a in base) {
      if (a === '_fx') { o._fx = base._fx; continue; }
      if (!Array.isArray(base[a])) { o[a] = base[a]; continue; }
      o[a] = base[a].map((F0, i, L) => {
        const F = fr && fr[a] && fr[a][i] ? fr[a][i] : this.paint(F0, outfit);
        return this['hair_' + outfit] ? this['hair_' + outfit](F, F0, i, L.length) : F;
      });
    }
    return o;
  },
};
Outfits.load();
