'use strict';
// ============================================================
//  Heróis (Andarilho, Arqueiro, Mago) desenhados a partir das
//  artes de referência do jogo (dados em hero-art.js).
//  A animação deforma a arte de forma contínua (cada pixel é
//  puxado por um campo suave), então o desenho nunca se separa:
//  pernas alternam e dobram, corpo quica e inclina, cabeça e capa
//  acompanham com atraso, braço/arma estica no ataque.
//  Os quadros são calculados uma vez e ficam em cache.
//  Unidade = meio pixel lógico; os pés ficam em y = 28.
// ============================================================
const Hero = {
  cache: {},
  PAD: 8,
  // hip/neck: linhas do quadril e do pescoço; split: coluna entre as pernas;
  // cape: capa/bolsa atrás (x até cape, entre as linhas y0..y1); arma: [x, y, w, h]
  rig: {
    andarilho: { hip: 40, neck: 29, split: 28, cape: [21, 17, 38], arma: [49, 27, 27, 16] },
    arqueiro: { hip: 41, neck: 26, split: 24, cape: [14, 22, 40], arma: [39, 4, 14, 42] },
    mago: { hip: 47, neck: 33, split: 22, cape: [10, 34, 46], arma: [30, 33, 21, 12] },
  },
  RUN: 8, IDLE: 8,
  portraitBox: { andarilho: [18, -1, 36], arqueiro: [8, 1, 38], mago: [3, 0, 46] },
  blade: { x: 40, y: -12 },

  sprite(cls, shadow) {
    const key = cls + (shadow ? ':s' : '');
    if (this.cache[key]) return this.cache[key];
    const A = HERO_ART[cls] || HERO_ART.andarilho, R = this.rig[cls] || this.rig.andarilho;
    const w = A.rows[0].length, h = A.rows.length, P = this.PAD, W = w + P * 2, H = h + P * 2;
    const rgb = {};
    for (const k in A.pal) {
      let v = [1, 3, 5].map(i => parseInt(A.pal[k].slice(i, i + 2), 16));
      if (shadow) { const l = (v[0] + v[1] + v[2]) / 3; v = l > 200 ? [232, 224, 255] : [10 + l * .08, 8 + l * .06, 20 + l * .14]; }
      rgb[k] = v;
    }
    // cores da arte original (com margem) em um vetor
    const src = new Int32Array(W * H).fill(-1), cols = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const ch = A.rows[y][x]; if (ch === '.') continue;
      let k = cols.indexOf(ch); if (k < 0) { k = cols.length; cols.push(ch); }
      src[(y + P) * W + x + P] = k;
    }
    const pal = cols.map(ch => rgb[ch]);
    const S = { cls, ax: A.ax + P, ay: A.ay + P, w: W, h: H, frames: {} };
    const make = f => this.warp(src, pal, W, H, P, R, h, f);
    S.frames.base = make(this.field(R, h, {}));
    S.frames.run = []; for (let i = 0; i < this.RUN; i++) S.frames.run.push(make(this.field(R, h, { run: i / this.RUN * Math.PI * 2 })));
    S.frames.idle = []; for (let i = 0; i < this.IDLE; i++) S.frames.idle.push(make(this.field(R, h, { idle: i / this.IDLE * Math.PI * 2 })));
    S.frames.up = make(this.field(R, h, { air: -1 }));
    S.frames.down = make(this.field(R, h, { air: 1 }));
    S.frames.atk = {};
    for (const dir of ['fwd', 'up', 'down']) { S.frames.atk[dir] = []; for (let i = 0; i < 6; i++) S.frames.atk[dir].push(make(this.field(R, h, { atk: i, dir, cls }))); }
    return (this.cache[key] = S);
  },

  // campo de deslocamento: devolve f(x, y) -> [dx, dy] em coordenadas da arte
  field(R, h, o) {
    const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    const foot = h - 1;
    const legW = y => sm(R.hip - 3, foot, y);                 // 0 no quadril, 1 nos pés
    const upW = y => 1 - sm(R.hip - 4, R.hip + 2, y);         // parte de cima
    const headW = y => 1 - sm(R.neck - 3, R.neck + 3, y);     // cabeça
    const backW = x => 1 - sm(R.split - 4, R.split + 4, x);   // perna de trás
    const capeW = (x, y) => (1 - sm(R.cape[0] - 5, R.cape[0] + 3, x)) * sm(R.cape[1] - 3, R.cape[1] + 3, y) * (1 - sm(R.cape[2] - 2, R.cape[2] + 4, y));
    const [ax, ay, aw, ah] = R.arma;
    const armW = (x, y) => sm(ax - 6, ax + 2, x) * sm(ay - 4, ay + 1, y) * (1 - sm(ay + ah - 1, ay + ah + 4, y));
    const lean = y => 1 - y / foot;                            // 1 no topo, 0 nos pés
    let L = 0, lift = [0, 0], bob = 0, head = 0, cape = [0, 0], arm = [0, 0], tilt = 0, breathe = 0, tuck = 0;
    if (o.run !== undefined) {
      const s = Math.sin(o.run), c = Math.sin(o.run - 1);
      L = 3.2 * s; lift = [-2.4 * Math.max(0, s), -2.4 * Math.max(0, -s)];
      bob = -1.8 * Math.abs(Math.sin(o.run)); head = .9 * Math.abs(c) - .4;
      cape = [-1.5 + 1.8 * c, 1.2 * Math.abs(c)]; arm = [.8 * c, 1.4 * Math.sin(o.run - .5)]; tilt = 1.6;
    } else if (o.idle !== undefined) {
      const s = Math.sin(o.idle);
      breathe = 1.1 * (s * .5 + .5); head = .6 * Math.sin(o.idle - .8);
      cape = [1.4 * Math.sin(o.idle + .4), .6 * Math.sin(o.idle + 1.4)]; arm = [0, 1.2 * Math.sin(o.idle + 1.2)];
    } else if (o.air) {
      tuck = 2.2; L = -1.2; cape = [-2, o.air < 0 ? 1.5 : -1.5]; head = o.air < 0 ? .8 : -.8; arm = [0, o.air < 0 ? 1 : -1];
    }
    if (o.atk !== undefined) {
      const i = o.atk, ranged = o.cls !== 'andarilho';
      if (!ranged) {
        arm = [[-2, 2, 5, 4.5, 3, 1][i], o.dir === 'up' ? -[1, 2, 3, 3, 2, 1][i] : o.dir === 'down' ? [1, 2, 3, 3, 2, 1][i] : 0];
        tilt = [0, 1.5, 3, 2.5, 1.5, .5][i]; L = [0, -1.5, -2.5, -2.5, -1.5, -.5][i]; cape = [-[0, 1, 2, 2, 1, .5][i], 0];
      } else if (o.cls === 'arqueiro') {
        arm = [[-1, -1.5, 1.5, 1, .5, 0][i], 0]; tilt = [-.5, -1, 1, .8, .4, 0][i]; cape = [[0, .5, -1, -1, -.5, 0][i], 0];
      } else {
        arm = [[-1, 2, 4, 3.5, 2.5, 1][i], [0, -1, -1.5, -1, -.5, 0][i]]; tilt = [0, 1, 2, 1.5, 1, .5][i]; cape = [-[0, 1, 1.5, 1.5, 1, .5][i], 0];
      }
    }
    return (x, y) => {
      const lw = legW(y), uw = upW(y), hw = headW(y), bw = backW(x), cw = capeW(x, y), aw2 = armW(x, y);
      let dx = 0, dy = 0;
      // pernas: a de trás e a da frente vão em sentidos opostos; o pé sobe na passada
      dx += lw * (bw * -L + (1 - bw) * L);
      dy += lw * (bw * lift[0] + (1 - bw) * lift[1]);
      dy -= lw * tuck * (bw * 1 + (1 - bw) * .6);
      // corpo: quica e inclina para a frente (cisalhamento contínuo a partir dos pés)
      dy += bob * uw;
      dx += tilt * lean(y);
      // respiração: estica o tronco de leve sem mover os pés
      dy -= breathe * (1 - sm(0, foot, y));
      dy += head * hw;
      dx += cape[0] * cw; dy += cape[1] * cw;
      dx += arm[0] * aw2; dy += arm[1] * aw2;
      return [dx, dy];
    };
  },

  // desenha a arte deformada: cada pixel de destino busca a cor na origem (nunca abre buracos)
  warp(src, pal, W, H, P, R, h, f) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'), img = g.createImageData(W, H), d = img.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const [dx, dy] = f(x - P, y - P);
      const sx = Math.round(x - dx), sy = Math.round(y - dy);
      if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
      const k = src[sy * W + sx]; if (k < 0) continue;
      const v = pal[k], i = (y * W + x) * 4; d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return cv;
  },

  // ----- animações quadro a quadro (Prancha A, em hero-anim.js) -----
  hasAnim(cls) { return typeof HERO_ANIM !== 'undefined' && !!HERO_ANIM[cls]; },
  anim(cls, shadow, outfit) {
    // outfit (visual alternativo, js/outfits.js): quadros repintados a partir dos normais; a sombra é a mesma
    if (!shadow && typeof Outfits !== 'undefined') {
      const o = Outfits.key(cls, outfit === undefined ? (cls === CLS ? Outfits.of() : '') : outfit);
      // os outfits continuam saindo dos quadros antigos da classe (_legacy), não dos quadros novos (HeroSheet.NOVO)
      if (o) { const k = 'anim:' + cls + '#' + o, B0 = this.cache[k] ? null : this.anim(cls, false, ''), b = this.cache[k] || Outfits.build(cls, o, B0._legacy || B0); if (b) return (this.cache[k] = b); }
    }
    const key = 'anim:' + cls + (shadow ? ':s' : '');
    if (this.cache[key]) return this.cache[key];
    const D = HERO_ANIM[cls], rgb = {};
    for (const k in D.pal) {
      let v = [1, 3, 5].map(i => parseInt(D.pal[k].slice(i, i + 2), 16));
      if (shadow) { const l = (v[0] + v[1] + v[2]) / 3; v = l > 200 ? [232, 224, 255] : [10 + l * .08, 8 + l * .06, 20 + l * .14]; }
      rgb[k] = v;
    }
    const out = {};
    for (const a in D.anims) out[a] = D.anims[a].map(f => {
      const w = f.rows[0].length, h = f.rows.length, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const g = cv.getContext('2d'), img = g.createImageData(w, h), d = img.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const ch = f.rows[y][x]; if (ch === '.') continue; const v = rgb[ch], i = (y * w + x) * 4; d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; d[i + 3] = 255; }
      g.putImageData(img, 0, 0);
      return { cv, ax: f.ax, ay: f.ay, w, h, rows: f.rows };
    });
    this.align(out);
    // efeitos da prancha (corte, magia, flecha) com transparência
    out._fx = {};
    for (const n in (D.fx || {})) {
      const X = D.fx[n], cv = document.createElement('canvas'); cv.width = X.w; cv.height = X.h;
      const g = cv.getContext('2d'), img = g.createImageData(X.w, X.h), raw = atob(X.rgba);
      for (let i = 0; i < raw.length; i++) img.data[i] = raw.charCodeAt(i);
      g.putImageData(img, 0, 0); out._fx[n] = cv;
    }
    return (this.cache[key] = out);
  },
  // alinha a cabeça/tronco de todos os quadros de parado, corrida e pulo ao 1º quadro parado,
  // para o corpo não "escorregar" de um lado para o outro entre os quadros
  align(out) {
    const ref = out.idle && out.idle[0]; if (!ref) return;
    const mask = q => { let top = 0; while (top < q.h && !/[^.]/.test(q.rows[top])) top++; return { q, top }; };
    const R = mask(ref), N = 20;
    const cost = (M, s) => { let c = 0; for (let k = 0; k < N; k++) { const ra = R.q.rows[R.top + k], rb = M.q.rows[M.top + k]; if (!ra || !rb) continue;
      for (let x = -4; x < ra.length + 4; x++) { const a = ra[x] !== undefined && ra[x] !== '.', b = rb[x + s] !== undefined && rb[x + s] !== '.'; if (a !== b) c++; } } return c; };
    for (const a of ['idle', 'run', 'jump', 'fall']) for (const q of out[a] || []) {
      if (q === ref) continue;
      const M = mask(q); let best = 0, bc = 1e9;
      for (let s = -14; s <= 14; s++) { const c = cost(M, s); if (c < bc) { bc = c; best = s; } }
      q.ax = ref.ax + best;
    }
    for (const L of Object.values(out)) for (const q of L) delete q.rows;
  },
  // quadro da animação para o estado atual
  // quadros de cada classe na Prancha B: pose dos ataques para cima/baixo, pouso e queda
  POSE: {
    andarilho: { up: ['jump', 1], down: ['fall', 0], land: ['fall', 3], fall: [0, 1, 2], rise: [0, 1], apex: [2, 3], row: 6 },
    mago: { up: ['jump', 1], down: ['fall', 3], land: ['fall', 2], fall: [0, 1, 3], rise: [0, 1], apex: [2, 3], row: 5 },
    arqueiro: { up: ['jump', 1], down: ['fall', 2], land: ['jump', 5], fall: [0, 1], rise: [0, 1], apex: [2, 3, 4], row: 5 },
  },
  animFrame(cls, p, shadow) {
    const F = this.anim(cls, shadow), t = p.anim || 0, P = F._pose || this.POSE[cls] || this.POSE.andarilho;   // outfit com desenho próprio pode trazer as suas poses
    const pick = (a, i) => { const L = F[a] || F.idle; return L[((i % L.length) + L.length) % L.length]; };
    const pickOf = (a, list, i) => pick(a, list[((i % list.length) + list.length) % list.length]);
    // parado: quadro fixo (os quadros de "parado" da prancha mexem as pernas e parecem passos; pedido do usuário)
    if (shadow) return pick('idle', 0);
    const air = !p.onGround, me = p === Game.player;
    // corrida: só quando anda de verdade no mapa (parado contra a parede = quadro parado)
    const run = !air && (me ? p._moving : Math.abs(p.vx) > .1);
    if (p.atkT > 0) {
      // golpe para cima / para baixo: pose própria (o efeito é desenhado girado por cima)
      if (p.atkDir === 'up') return pick(P.up[0], P.up[1]);
      if (p.atkDir === 'down') return pick(P.down[0], P.down[1]);
      // golpe para frente: alterna as 3 sequências de ataque da prancha
      const combos = ['atk0', 'atk1', 'atk2'].filter(a => F[a]);
      if (combos.length) {
        if (p.atkT > (p._lastAtkT || 0)) p._combo = ((p._combo || 0) + 1) % combos.length;
        const L = F[combos[p._combo || 0]];
        return L[Math.min(L.length - 1, Math.floor((1 - p.atkT / 12) * L.length))];
      }
    }
    if (air) {
      if (p.vy < -2.5) return pickOf('jump', P.rise, Math.floor(t / 6));
      if (p.vy < 1) return pickOf('jump', P.apex, Math.floor(t / 6));
      return pickOf('fall', P.fall, Math.floor(t / 8));
    }
    if (p._land > 0) return pick(P.land[0], P.land[1]);
    // os passos acompanham a distância percorrida: uma linha da prancha = dois passos (~26 px)
    if (run) return pick('run', me ? Math.floor((p._runD || 0) / (26 / P.row)) : Math.floor(t / (F._novo ? 2.5 : 4)));
    return pick('idle', 0);
  },

  // escolhe o quadro certo para o estado do personagem
  frame(S, p, shadow) {
    if (shadow) return S.frames.base;
    const t = p.anim || 0, air = !p.onGround, run = !air && Math.abs(p.vx) > .1 && !p.dashT;
    if (p.atkT > 0) {
      const i = Math.min(5, Math.floor((1 - p.atkT / 12) * 6));
      const dir = S.cls === 'andarilho' && !p.atkRanged ? (p.atkDir || 'fwd') : 'fwd';
      return S.frames.atk[dir][i];
    }
    if (air) return p.vy < 0 ? S.frames.up : S.frames.down;
    if (run) return S.frames.run[Math.floor(t / 4) % this.RUN];
    return S.frames.idle[Math.floor(t / 9) % this.IDLE];
  },
};

const HERO_ZOOM = 1.2; // tamanho dos heróis na tela (1 = original)
// heróis e outfits mais altos (pedido do usuário em 2026-12-11: +15% e depois mais 15% = 1,15 × 1,15). Entra na redução da prancha
// (HeroSheet.SIZE), então o pixel art continua nítido; a caixa de colisão não muda
const HERO_SIZE = 1.3225;
const HERO_LIFT = Math.round((HERO_ZOOM * HERO_SIZE - 1) * 26); // nome e barra de vida sobem junto com a cabeça
// quadro ampliado 3x sem misturar pixels: reduzido com suavização até o tamanho final,
// os pixels ficam do mesmo tamanho (sem a escada torta de uma escala quebrada)
Hero.zoom = 1; Hero._hi = new WeakMap();
Hero.hi = cv => {
  let h = Hero._hi.get(cv);
  if (!h) { h = document.createElement('canvas'); h.width = cv.width * 3; h.height = cv.height * 3; const g = h.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(cv, 0, 0, h.width, h.height); Hero._hi.set(cv, h); }
  return h;
};
Hero.blit = (c, cv, x, y) => {
  if (Hero.zoom === 1) return c.drawImage(cv, x, y);
  const sm = c.imageSmoothingEnabled, q = c.imageSmoothingQuality; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  c.drawImage(Hero.hi(cv), x, y, cv.width, cv.height);
  c.imageSmoothingEnabled = sm; c.imageSmoothingQuality = q;
};

Object.assign(Art, {
  player(c, p, X, Y, o = {}) {
    const shadow = !!o.shadow, cls = shadow ? 'andarilho' : (o.cls || CLS);
    const melee = p.atkT > 0 && !p.atkRanged;
    const S = Hero.hasAnim(cls) ? null : Hero.sprite(cls, shadow);
    // aterrissagem: amassa um pouco (só no personagem de verdade)
    let sx = 1, sy = 1;
    if (!shadow && p === Game.player) {
      if (p.onGround && p._wasAir && p._airT > 6) p._land = 6;
      else if (p._land > 0) p._land--;
      p._airT = p.onGround ? 0 : (p._airT || 0) + 1;
      p._wasAir = !p.onGround;
      const dx = Math.abs(p.x - (p._px === undefined ? p.x : p._px)); p._px = p.x;
      // passinhos curtos (o bot se ajeitando) não alternam parado/corrida a cada quadro (as pernas
      // "trepidavam"): só passa a correr depois de andar alguns quadros seguidos e só para depois de
      // alguns quadros parado
      const step = p.onGround && dx > .05 && dx < 40;
      p._movT = Math.max(0, Math.min(8, (p._movT || 0) + (step ? 2 : -1)));
      if (!p.onGround || dx >= 40) p._moving = false;
      else if (p._movT >= 4) p._moving = true;
      else if (p._movT === 0) p._moving = false;
      if (p._moving) p._runD = (p._runD || 0) + dx; else if (p.onGround) p._runD = 0;
      if (p._land > 0) { const k = p._land / 6; sx = 1 + .08 * k; sy = 1 - .08 * k; }
      else if (!p.onGround && p.vy < -2.5) { sx = .96; sy = 1.04; }
    }
    if (Hero.hasAnim(cls)) {
      const Q = Hero.animFrame(cls, p, shadow);
      p._lastAtkT = p.atkT;
      c.save();
      c.translate(Math.round((X + p.w / 2) * 2) / 2, Math.round(Y * 2) / 2);
      if (p.facing < 0) c.scale(-1, 1);
      c.scale(.5, .5);
      const ox = -Q.ax, oy = 28 - (Q.ay + 1);
      if (p.dashT) { c.globalAlpha *= .3; Hero.blit(c, Q.cv, ox - 14, oy); c.globalAlpha /= .3; }
      Hero.blit(c, Q.cv, ox, oy);
      // pulo duplo: o efeito (mortal / aura) da prancha, somado como luz por cima do boneco
      if (Q.glow) { c.globalCompositeOperation = 'lighter'; c.drawImage(Q.glow.cv, ox + Q.glow.dx, oy + Q.glow.dy); c.globalCompositeOperation = 'source-over'; }
      c.restore();
      // Mago: brilho da magia saindo do cajado no começo do ataque (efeito da prancha, sem anel)
      if (!shadow && (cls === 'mago' || cls === 'sacerdote') && p.atkRanged && p.atkT > 5 && !Rings.equipped()) {
        const B = Hero.anim(cls, false)._fx.blast;
        if (B) {
          const ang = p.atkDir === 'up' ? -Math.PI / 2 : p.atkDir === 'down' ? Math.PI / 2 : (p.facing > 0 ? 0 : Math.PI);
          const k = (p.atkT - 5) / 7, sc = .16 + .1 * (1 - k);
          c.save(); c.globalAlpha *= Math.min(1, k * 1.6); c.globalCompositeOperation = 'lighter';
          c.translate(X + p.w / 2 + Math.cos(ang) * 9, Y + 4 + Math.sin(ang) * 9); c.rotate(ang);
          c.drawImage(B, -B.width * sc * .55, -B.height * sc / 2, B.width * sc, B.height * sc); c.restore();
        }
      }
      return;
    }
    const F = Hero.frame(S, p, shadow);
    c.save();
    c.translate(Math.round((X + p.w / 2) * 2) / 2, Math.round(Y * 2) / 2);
    if (p.facing < 0) c.scale(-1, 1);
    c.scale(.5, .5);
    if (sx !== 1) { c.translate(0, 28); c.scale(sx, sy); c.translate(0, -28); }
    const ox = -S.ax, oy = 28 - (S.ay + 1);
    if (p.dashT) { c.globalAlpha *= .35; Hero.blit(c, F, ox - 16, oy); c.globalAlpha /= .35; }
    Hero.blit(c, F, ox, oy);
    if (cls === 'andarilho' && !shadow && melee) {
      const i = Math.min(5, Math.floor((1 - p.atkT / 12) * 6));
      const bx = Hero.blade.x + [-2, 2, 5, 4.5, 3, 1][i] + 2, by = 28 + Hero.blade.y + (p.atkDir === 'up' ? -3 : p.atkDir === 'down' ? 3 : 0);
      const gr = c.createRadialGradient(bx, by, 0, bx, by, 14);
      gr.addColorStop(0, 'rgba(255,240,170,.85)'); gr.addColorStop(.35, 'rgba(255,140,40,.55)'); gr.addColorStop(1, 'rgba(255,60,20,0)');
      c.globalCompositeOperation = 'lighter'; c.fillStyle = gr; c.fillRect(bx - 14, by - 14, 28, 28); c.globalCompositeOperation = 'source-over';
    }
    c.restore();
  },
  portrait(c, size, cls = CLS, outfit) {
    c.clearRect(0, 0, size, size);
    if (Hero.hasAnim(cls)) {
      const Q = Hero.anim(cls, false, outfit).idle[0], s = Math.min(Q.w, Math.round(34 * ((typeof HeroSheet !== 'undefined' && HeroSheet.SIZE) || 1)));   // mesmo recorte com o boneco maior
      c.save(); c.imageSmoothingEnabled = false;
      c.drawImage(Q.cv, Math.max(0, Q.ax - s / 2), -1, s, s, 0, 0, size, size);
      c.restore(); return;
    }
    const S = Hero.sprite(cls), [x, y, s] = Hero.portraitBox[cls] || Hero.portraitBox.andarilho;
    c.save(); c.imageSmoothingEnabled = false;
    c.drawImage(S.frames.base, x + Hero.PAD, y + Hero.PAD, s, s, 0, 0, size, size);
    c.restore();
  },
});
