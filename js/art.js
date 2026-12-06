'use strict';
// ============================================================
//  Arte procedural em pixel art (tudo desenhado em código)
// ============================================================
const T = 16;

function hash(x, y, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

function rect(c, col, x, y, w = 1, h = 1) {
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  return [c, g];
}

const CRAWLER_PAL = [
  ['#8a3f1e', '#b45a2a', '#d98a4a', '#6a2e14'], ['#2a5a8a', '#3a7ab4', '#7ab0e0', '#1e3e64'], ['#5a2a7a', '#7a3ab4', '#b07ae0', '#3e1e5a'],
  ['#1e6a5a', '#2a9a7a', '#7ae0c0', '#144a3e'], ['#7a1e1e', '#b42a2a', '#e07a6a', '#5a1414'], ['#7a6a1e', '#b4a02a', '#f0e07a', '#5a4a14'],
  // tiers 7–13 (áreas além das copas)
  ['#2a6a8a', '#3a9ac4', '#9ad8f0', '#1e4a64'], ['#5a5a7a', '#8080a8', '#c8c8e8', '#3a3a54'], ['#1a7a7a', '#2ab4b0', '#a0fff4', '#105454'],
  ['#4a5a1e', '#6a8a2a', '#b4d06a', '#2e3a12'], ['#8a4a0a', '#c8761a', '#ffc060', '#5a2e06'], ['#3a4a5a', '#5a7088', '#a8c0d8', '#243040'],
  ['#2a1040', '#4a1a6a', '#a060e0', '#160828'],
];
const FLYER_PAL = [
  ['#6a3f98', '#a77ad8', '#e0c0ff'], ['#2f5f98', '#6a9ad8', '#c0e0ff'], ['#98306a', '#d86aa7', '#ffc0e0'],
  ['#2a7a6a', '#5ac8b0', '#c0fff0'], ['#984a20', '#d8843a', '#ffd0a0'], ['#8a7a3a', '#d8c87a', '#fff8d0'],
  ['#3a7aa8', '#7ac0e8', '#d8f4ff'], ['#6a5a98', '#a89ad8', '#ece0ff'], ['#1a8a8a', '#4ae0d0', '#d0fff8'],
  ['#5a6a2a', '#9ab44a', '#e0f0a0'], ['#a85a10', '#e8943a', '#ffe0a0'], ['#4a5a7a', '#7a94b8', '#d0e0f4'],
  ['#3a1458', '#7a3ac0', '#e0b0ff'],
];

// ---------- camada de tiles (pré-renderizada por sala) ----------
const Art = {
  buildTiles(room) {
    const W = room.w, H = room.h;
    const [c, g] = makeCanvas(W * T, H * T);
    const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? '#' : room.grid[y][x];
    const solid = (x, y) => at(x, y) === '#';
    const air = (x, y) => !solid(x, y) && at(x, y) !== '=';
    const seed = room.seed;

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const t = at(x, y), X = x * T, Y = y * T;
        if (t === '#') {
          let deep = true;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!solid(x + dx, y + dy)) deep = false;
          rect(g, deep ? '#1a120b' : '#3a2716', X, Y, T, T);
          for (let i = 0; i < 6; i++) {
            const r = hash(x, y, i + seed);
            const col = deep ? (r < .5 ? '#20170e' : '#150e08') : (r < .5 ? '#4a321c' : '#2c1d10');
            rect(g, col, X + Math.floor(hash(x, y, i + 10) * 14), Y + Math.floor(hash(x, y, i + 20) * 15), 2, 1);
          }
          if (!deep && hash(x, y, 99 + seed) < .22) {
            const px = X + 2 + Math.floor(hash(x, y, 98) * 10), py = Y + 5 + Math.floor(hash(x, y, 97) * 8);
            rect(g, '#6b5a48', px, py, 3, 2); rect(g, '#8a7660', px, py, 1, 1);
          }
          if (!solid(x - 1, y)) { rect(g, '#24180d', X, Y, 2, T); if (hash(x, y, 5) < .5) rect(g, '#3f7a24', X, Y + 2, 1, 5); }
          if (!solid(x + 1, y)) { rect(g, '#24180d', X + T - 2, Y, 2, T); if (hash(x, y, 6) < .5) rect(g, '#3f7a24', X + T - 1, Y + 3, 1, 4); }
          if (!solid(x, y + 1)) {
            rect(g, '#160e07', X, Y + T - 2, T, 2);
            if (hash(x, y, 7 + seed) < .45) { // raízes / cipós pendurados
              const len = 3 + Math.floor(hash(x, y, 8) * 13);
              const rx = X + 1 + Math.floor(hash(x, y, 9) * 13);
              for (let j = 0; j < len; j++) rect(g, j % 4 === 3 ? '#2d5a1c' : '#3f7a24', rx + (Math.sin(j * .6) > .6 ? 1 : 0), Y + T + j);
              rect(g, '#5fa535', rx - 1, Y + T + len, 3, 2);
            }
          }
          if (air(x, y - 1)) { // topo com grama
            rect(g, '#2a5219', X, Y, T, 6);
            rect(g, '#4c8a2c', X, Y, T, 4);
            rect(g, '#6fb43a', X, Y, T, 1);
            for (let i = 0; i < 7; i++) {
              const bx = X + Math.floor(hash(x, y, 30 + i) * 16);
              const bh = 1 + Math.floor(hash(x, y, 40 + i) * 4);
              rect(g, hash(x, y, 50 + i) < .5 ? '#5fa535' : '#3f7a24', bx, Y - bh, 1, bh);
            }
            for (let i = 0; i < 3; i++) // musgo escorrendo
              if (hash(x, y, 60 + i) < .5) rect(g, '#3f7a24', X + Math.floor(hash(x, y, 70 + i) * 15), Y + 4, 1, 1 + Math.floor(hash(x, y, 80 + i) * 4));
          }
        } else if (t === '=') {
          rect(g, '#3a2414', X, Y + 1, T, 6);
          rect(g, '#5a3b22', X, Y + 1, T, 4);
          rect(g, '#7a5232', X, Y + 2, T, 1);
          rect(g, '#4c8a2c', X, Y, T, 2);
          rect(g, '#6fb43a', X + Math.floor(hash(x, y, 1) * 10), Y, 4, 1);
          if (at(x - 1, y) !== '=') { rect(g, '#2a180c', X, Y + 1, 2, 6); }
          if (at(x + 1, y) !== '=') { rect(g, '#2a180c', X + T - 2, Y + 1, 2, 6); }
          if (hash(x, y, 2) < .4) { // folhinhas penduradas
            const lx = X + Math.floor(hash(x, y, 3) * 13);
            rect(g, '#4c8a2c', lx, Y + 7, 2, 2); rect(g, '#6fb43a', lx, Y + 7);
          }
        } else if (t === '^') {
          rect(g, '#2a0f22', X, Y + T - 3, T, 3);
          for (let i = 0; i < 4; i++) {
            const tx = X + 2 + i * 4, top = Y + 5 + Math.floor(hash(x, y, i) * 4);
            g.fillStyle = '#5c2240';
            g.beginPath(); g.moveTo(tx - 2, Y + T); g.lineTo(tx, top); g.lineTo(tx + 2, Y + T); g.fill();
            rect(g, '#a8486e', tx, top + 1, 1, 3);
            rect(g, '#e8d8c0', tx, top);
          }
        }
      }
    }

    // decorações sobre a grama
    for (let y = 1; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (!(solid(x, y) && at(x, y - 1) === '.')) continue;
        const X = x * T, Y = y * T, r = hash(x, y, 500 + seed);
        if (r < .11) this.bush(g, X + 8, Y, hash(x, y, 501));
        else if (r < .19) this.fern(g, X + 8, Y, hash(x, y, 502));
        else if (r < .26) this.flower(g, X + 4 + Math.floor(hash(x, y, 503) * 8), Y, hash(x, y, 504));
        else if (r < .30) this.rock(g, X + 3, Y);
        else if (r < .335) this.mushroom(g, X + 6, Y);
      }
    }
    return c;
  },

  bush(g, cx, by, r) {
    const cols = ['#1f4a18', '#2d6a22', '#3f8a2c', '#5fae3a'];
    const n = 6 + Math.floor(r * 4);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI, rad = 4 + ((i * 7) % 4);
      const x = cx + Math.cos(a) * 9 * (r + .6), y = by - 3 - Math.sin(a) * 8;
      g.fillStyle = cols[i % 3];
      g.beginPath(); g.arc(Math.round(x), Math.round(y), rad, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 5; i++) rect(g, cols[3], cx - 8 + ((i * 37) % 16), by - 12 + ((i * 13) % 8));
    if (r > .6) { rect(g, '#d8344a', cx - 3, by - 9, 2, 2); rect(g, '#d8344a', cx + 4, by - 6, 2, 2); }
  },

  fern(g, cx, by, r) {
    g.strokeStyle = r < .5 ? '#3f8a2c' : '#4f9a34';
    g.lineWidth = 1;
    for (let i = -2; i <= 2; i++) {
      g.beginPath(); g.moveTo(cx, by);
      g.quadraticCurveTo(cx + i * 4, by - 10, cx + i * 7, by - 6 - Math.abs(i));
      g.stroke();
    }
  },

  flower(g, x, by, r) {
    const cols = ['#e2344a', '#ff6fa8', '#f2c94c', '#b07cff'];
    const col = cols[Math.floor(r * cols.length)];
    rect(g, '#3f7a24', x + 1, by - 5, 1, 5);
    rect(g, '#4c8a2c', x + 2, by - 3);
    rect(g, col, x, by - 8, 3, 3);
    rect(g, '#fff2b0', x + 1, by - 7);
  },

  rock(g, x, by) {
    rect(g, '#4a4f4a', x, by - 6, 10, 6);
    rect(g, '#6a706a', x + 1, by - 7, 7, 2);
    rect(g, '#8a908a', x + 2, by - 7, 3, 1);
    rect(g, '#3f7a24', x, by - 7, 4, 2);
    rect(g, '#2e322e', x, by - 1, 10, 1);
  },

  mushroom(g, x, by) {
    rect(g, '#d8d0b8', x + 1, by - 4, 2, 4);
    rect(g, '#3ac8c8', x - 1, by - 7, 6, 3);
    rect(g, '#9af4f0', x, by - 7, 2, 1);
  },

  // ---------- fundo em camadas (parallax) ----------
  buildBg(theme, seed) {
    const LW = 640, LH = 360;
    const [far, gf] = makeCanvas(LW, LH);
    const [mid, gm] = makeCanvas(LW, LH);
    // camada distante: troncos finos e névoa
    for (let i = 0; i < 14; i++) {
      const x = Math.floor(hash(i, 1, seed) * LW), w = 6 + Math.floor(hash(i, 2, seed) * 14);
      gf.fillStyle = theme.far;
      gf.fillRect(x, 0, w, LH);
      gf.fillRect(x - 2, LH - 30, w + 4, 30);
      for (let j = 0; j < 4; j++) { // galhos
        const by = 40 + Math.floor(hash(i, j + 3, seed) * 220), dir = hash(i, j + 9, seed) < .5 ? -1 : 1;
        gf.fillRect(dir > 0 ? x + w : x - 18, by, 18, 3);
      }
    }
    for (let i = 0; i < 26; i++) { // copas
      gf.fillStyle = theme.far;
      gf.beginPath();
      gf.arc(hash(i, 30, seed) * LW, hash(i, 31, seed) * 40, 30 + hash(i, 32, seed) * 30, 0, Math.PI * 2);
      gf.fill();
    }
    // camada do meio: troncos grossos, cipós, folhas grandes
    for (let i = 0; i < 6; i++) {
      const x = Math.floor(hash(i, 100, seed) * LW), w = 18 + Math.floor(hash(i, 101, seed) * 22);
      gm.fillStyle = theme.tree;
      gm.fillRect(x, 0, w, LH);
      gm.fillRect(x - 6, LH - 24, w + 12, 24);
      gm.fillStyle = 'rgba(0,0,0,.25)';
      gm.fillRect(x + w - 5, 0, 5, LH);
    }
    for (let i = 0; i < 20; i++) { // cipós
      const x = Math.floor(hash(i, 200, seed) * LW), len = 40 + hash(i, 201, seed) * 160;
      gm.strokeStyle = theme.tree; gm.lineWidth = 2;
      gm.beginPath(); gm.moveTo(x, 0);
      gm.quadraticCurveTo(x + 12, len / 2, x - 4, len); gm.stroke();
      gm.fillStyle = theme.tree;
      gm.beginPath(); gm.ellipse(x - 4, len, 5, 3, .5, 0, Math.PI * 2); gm.fill();
    }
    for (let i = 0; i < 10; i++) { // folhas gigantes
      const x = hash(i, 300, seed) * LW, y = LH - 20 - hash(i, 301, seed) * 60;
      gm.fillStyle = theme.tree;
      gm.beginPath(); gm.ellipse(x, y, 26, 9, -0.6 + hash(i, 302, seed) * 1.2, 0, Math.PI * 2); gm.fill();
    }
    return { far, mid, LW, LH };
  },

  // ---------- personagens: desenhados em js/hero.js ----------
  slash(c, p, X, Y) {
    if (p.atkT <= 0) return;
    if (typeof Powers !== 'undefined' && Powers.ready && Powers.slash(c, p, X, Y)) return; // golpe da prancha de poderes (js/powers.js)
    const dur = 12, prog = 1 - p.atkT / dur;
    const sweep = Math.min(1, prog * 2.6);
    const alpha = p.atkT > 4 ? 1 : p.atkT / 4;
    const cx = X + p.w / 2, cy = Y + p.h / 2;
    let ox = 0, oy = 0, a0, a1;
    const f = p.facing;
    if (p.atkDir === 'up') { ox = 0; oy = -8; a0 = Math.PI * 1.1; a1 = Math.PI * 1.9; }
    else if (p.atkDir === 'down') { ox = 0; oy = 10; a0 = Math.PI * .9; a1 = Math.PI * .1; }
    else if (f > 0) { ox = 15; a0 = -Math.PI * .42; a1 = Math.PI * .42; }
    else { ox = -15; a0 = Math.PI * 1.42; a1 = Math.PI * .58; }
    const end = a0 + (a1 - a0) * sweep;
    const ccw = (p.atkDir === 'down') || (p.atkDir === 'fwd' && f < 0);
    const ring = Rings.equipped();
    c.save();
    c.globalAlpha = alpha;
    c.lineCap = 'round';
    if (ring) { this.ringSlash(c, ring, cx + ox, cy + oy, a0, end, ccw, alpha); c.restore(); return; }
    // Guerreiro: o corte em meia-lua da prancha, girado para frente, para cima ou para baixo
    const SL = CLS === 'andarilho' && Hero.hasAnim('andarilho') && Hero.anim('andarilho', false)._fx.slash;
    if (SL) {
      const ang = p.atkDir === 'up' ? -Math.PI / 2 : p.atkDir === 'down' ? Math.PI / 2 : 0;
      const sc = .5 * (.8 + .2 * sweep);
      c.globalAlpha = alpha * Math.min(1, prog * 4);
      c.translate(cx + (p.atkDir === 'fwd' ? f * 12 : 0), cy + (p.atkDir === 'up' ? -12 : p.atkDir === 'down' ? 12 : 0));
      if (p.atkDir === 'fwd' && f < 0) c.scale(-1, 1);
      c.rotate(ang);
      c.globalCompositeOperation = 'lighter';
      c.drawImage(SL, -SL.width * sc * .45, -SL.height * sc / 2, SL.width * sc, SL.height * sc);
      c.restore(); return;
    }
    // corte de fogo (sem anel): meia-lua grossa com línguas de chama e brasas
    const fx = cx + ox, fy = cy + oy, fr = Game.frame || 0;
    const moon = (col, R, T, lick) => {
      const N = 18, out = [], inn = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N, a = a0 + (end - a0) * t, th = T * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.15)), .8) + .3;
        const l = lick ? Math.max(0, Math.sin(t * 23 + fr * .9)) * lick * Math.sin(Math.PI * t) : 0;
        out.push([fx + Math.cos(a) * (R + l), fy + Math.sin(a) * (R + l)]);
        inn.push([fx + Math.cos(a) * (R - th), fy + Math.sin(a) * (R - th)]);
      }
      c.fillStyle = col; c.beginPath(); c.moveTo(out[0][0], out[0][1]);
      for (const q of out) c.lineTo(q[0], q[1]);
      for (let i = inn.length - 1; i >= 0; i--) c.lineTo(inn[i][0], inn[i][1]);
      c.closePath(); c.fill();
    };
    c.globalCompositeOperation = 'lighter';
    moon('rgba(200,30,10,.45)', 19, 12, 5);
    moon('rgba(255,100,20,.85)', 18, 9.5, 3.5);
    moon('#ffb030', 17.2, 6, 1.5);
    moon('#fff4c8', 16.6, 2.5);
    const tx = fx + Math.cos(end) * 16, ty = fy + Math.sin(end) * 16, g = c.createRadialGradient(tx, ty, 0, tx, ty, 8);
    g.addColorStop(0, 'rgba(255,242,176,.9)'); g.addColorStop(.5, 'rgba(255,120,30,.5)'); g.addColorStop(1, 'rgba(255,60,20,0)');
    c.fillStyle = g; c.fillRect(tx - 8, ty - 8, 16, 16);
    c.globalCompositeOperation = 'source-over';
    c.restore();
    // brasas soltas ao longo do corte
    if (p.atkT > 3 && p.emberF !== fr) {
      p.emberF = fr;
      for (let i = 0; i < 3; i++) {
        const a = a0 + (end - a0) * Math.random(), r = 12 + Math.random() * 7;
        FX.parts.push({ x: fx + Math.cos(a) * r - X + p.x, y: fy + Math.sin(a) * r - Y + p.y, vx: Math.cos(a) * (.4 + Math.random() * .8), vy: Math.sin(a) * .5 - .4, life: 18 + Math.random() * 14, max: 30, size: Math.random() < .3 ? 2 : 1, color: ['#ff6a1a', '#ffd060', '#e8401a'][i % 3], grav: -.02, drag: .95, glow: true });
      }
    }
  },
  // golpe com o elemento do anel: cores do elemento, maior e com mais camadas conforme a raridade
  ringSlash(c, ring, x, y, a0, end, ccw, alpha) {
    const k = ring.r, C = RING_ELEMENTS[ring.el].colors, R = 13 + k * 1.5, el = ring.el;
    const arc = (col, w, rad, ja) => {
      c.strokeStyle = col; c.lineWidth = w; c.beginPath();
      if (!ja) { c.arc(x, y, rad, a0, end, ccw); c.stroke(); return; }
      // traço irregular (raio elétrico / chama)
      const n = 10;
      for (let i = 0; i <= n; i++) {
        const a = a0 + (end - a0) * i / n, rr = rad + (Math.random() - .5) * ja;
        if (i) c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      c.stroke();
    };
    const hex = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
    c.globalCompositeOperation = el === 'sombrio' ? 'source-over' : 'lighter';
    // brilho largo (cresce com a raridade)
    arc(hex(C[0], .22 + k * .08), 6 + k * 3, R);
    if (el === 'sombrio') arc('rgba(20,0,40,.75)', 3 + k, R);
    // camada principal
    const jag = el === 'eletrico' ? 3 + k * 1.5 : el === 'fogo' && k >= 2 ? 2.5 : 0;
    arc(el === 'sombrio' ? C[0] : C[1], 2.5 + k * .5, R, jag);
    arc(C[2], 1, R - 3);
    // Ultra Rara e Lendária: segundo corte (eco) e brilho branco no centro
    if (k >= 2) { arc(hex(C[0], .5), 1.5, R + 4, el === 'eletrico' ? 5 : 0); }
    if (k >= 3) {
      arc('rgba(255,255,255,.85)', 1.2, R, el === 'eletrico' ? 4 : 0);
      arc(hex(C[1], .35), 10, R + 2);
      // ponta do golpe brilhando
      const tx = x + Math.cos(end) * R, ty = y + Math.sin(end) * R;
      const g = c.createRadialGradient(tx, ty, 0, tx, ty, 7);
      g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.4, hex(C[0], .6)); g.addColorStop(1, hex(C[0], 0));
      c.fillStyle = g; c.fillRect(tx - 7, ty - 7, 14, 14);
    }
    c.globalCompositeOperation = 'source-over';
  },

  // desenha uma grade de meio-pixels (cada caractere = 0,5 px lógico)
  grid(c, rows, ox, oy, pal, flash) {
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      for (let i = 0; i < row.length;) {
        const ch = row[i];
        let j = i + 1; while (j < row.length && row[j] === ch) j++;
        const col = pal[ch];
        if (col) { c.fillStyle = flash ? '#ffffff' : col; c.fillRect((ox + i) / 2, (oy + r) / 2, (j - i) / 2, .5); }
        i = j;
      }
    }
  },

  crawler(c, e, X, Y, frame) {
    const fl = e.flash > 0;
    c.save();
    c.translate(Math.round((X + e.w / 2) * 2) / 2, Math.round(Y * 2) / 2);
    if (e.dir < 0) c.scale(-1, 1);
    const t = (CRAWLER_PAL[(e.tier || 1) - 1] || CRAWLER_PAL[0]);
    const pal = { A: t[0], B: t[1], C: t[2], D: t[3], O: '#160c08', H: '#2a1a12', h: '#40281c', W: '#f4e9c0', L: '#2a1a12' };
    // patinhas (3 pares, alternando)
    const lf = Math.floor(frame / 8) % 2;
    for (const lx of [-10, -2, 6]) {
      Art.grid(c, ['L.', 'LL', '.L', '.L'], lx + lf, 14, pal, fl);
      Art.grid(c, ['.L', 'LL', 'L.', 'L.'], lx + 3 - lf, 14, pal, fl);
    }
    Art.grid(c, CRAWLER_SPR, -15, 0, pal, fl);
    c.restore();
  },

  flyer(c, e, X, Y, frame) {
    const fl = e.flash > 0;
    c.save();
    c.translate(Math.round((X + e.w / 2) * 2) / 2, Math.round(Y * 2) / 2);
    const t = FLYER_PAL[(e.tier || 1) - 1] || FLYER_PAL[0];
    const pal = { a: t[0], b: t[1], c: t[2], O: '#140c1e', K: '#2a1d36', k: '#3b2a4a', Y: '#ffe07a', E: '#c0a0e0', F: '#ffffff' };
    const a = Math.sin(frame * .45 + (e.seed || 0));
    const w = a > .35 ? FLYER_WING.up : a < -.35 ? FLYER_WING.down : FLYER_WING.mid;
    const wy = a > .35 ? 0 : a < -.35 ? 5 : 4;
    Art.grid(c, w, -17, wy, pal, fl);
    Art.grid(c, w.map(r => [...r].reverse().join('')), 5, wy, pal, fl);
    Art.grid(c, FLYER_BODY, -5, 1, pal, fl);
    c.restore();
  },

  hopper(c, e, X, Y, frame) {
    const fl = e.flash > 0;
    c.save();
    c.translate(Math.round((X + e.w / 2) * 2) / 2, Math.round(Y * 2) / 2);
    if (e.dir < 0) c.scale(-1, 1);
    const t = CRAWLER_PAL[(e.tier || 1) - 1] || CRAWLER_PAL[0];
    const pal = { A: t[0], B: t[1], C: t[2], D: t[3], O: '#160c08', H: '#2a1a12', W: '#f4e9c0', L: '#2a1a12' };
    const air = e.onGround === false && e.vy !== 0, cr = e.crouch ? 2 : 0;
    if (air) Art.grid(c, HOPPER_LEG_JUMP, -17, 13, pal, fl);
    else { Art.grid(c, ['L.', 'L.', 'LL'], 3, 17, pal, fl); Art.grid(c, ['L.', 'L.', 'LL'], 8, 17, pal, fl); }
    Art.grid(c, HOPPER_SPR, -12, 5 + cr, pal, fl);
    if (!air) Art.grid(c, HOPPER_LEG_CROUCH, -14, 3 + cr * 1.5, pal, fl);
    c.restore();
  },

  wasp(c, e, X, Y, frame) {
    const fl = e.flash > 0;
    c.save();
    const jit = e.state === 'wind' ? (frame % 4 < 2 ? -.5 : .5) : 0;
    c.translate(Math.round((X + e.w / 2 + jit) * 2) / 2, Math.round(Y * 2) / 2);
    if (e.facing < 0) c.scale(-1, 1);
    const t = FLYER_PAL[(e.tier || 1) - 1] || FLYER_PAL[0];
    const pal = { a: t[0], Y: '#ffd23a', K: '#1a1220', O: '#120a16', W: e.state === 'wind' || e.state === 'dash' ? '#ff5a3a' : t[2], c: 'rgba(225,240,255,.6)' };
    if (e.state === 'dash' && !fl) { c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(-14, 3, 6, .5); c.fillRect(-16, 4.5, 7, .5); }
    const flap = (frame + (e.t | 0)) % 4 < 2 || e.state === 'wind';
    Art.grid(c, flap ? WASP_WING.a : WASP_WING.b, -6, 0, pal, fl);
    Art.grid(c, WASP_SPR, -12, 7, pal, fl);
    Art.grid(c, flap ? WASP_WING.b : WASP_WING.a, -2, 1, pal, fl);
    Art.grid(c, ['.O', 'O.', 'O.'], 0, 15, pal, fl);
    Art.grid(c, ['.O', 'O.', 'O.'], 4, 15, pal, fl);
    c.restore();
  },

  golem(c, e, X, Y, frame) {
    const fl = e.flash > 0;
    c.save();
    c.translate(Math.round((X + e.w / 2) * 2) / 2, Math.round(Y * 2) / 2);
    if (e.dir < 0) c.scale(-1, 1);
    const t = CRAWLER_PAL[(e.tier || 1) - 1] || CRAWLER_PAL[0];
    const O = '#120c08', S0 = '#34343c', S1 = '#55555f', S2 = '#7a7a86', M0 = '#1f4a18', M1 = '#2d6a22', M2 = '#5fae3a';
    const R = (x, y, w, h, col) => { c.fillStyle = fl ? '#ffffff' : col; c.fillRect(x, y, w, h); };
    const step = Math.floor(frame / 14) % 2, bob = step ? .5 : 0;
    // pernas
    R(-6.5, 10.5 - step, 5, 5.5 + step, O); R(-6, 11 - step, 4, 4.5 + step, S0);
    R(1.5, 9.5 + step, 5, 6.5 - step, O); R(2, 10 + step, 4, 5.5 - step, S0);
    // tronco
    R(-8.5, 2.5 + bob, 17, 9.5, O); R(-8, 3 + bob, 16, 8.5, S1);
    R(-8, 9 + bob, 16, 2.5, S0); R(-7, 3.5 + bob, 6, 1.5, S2);
    R(-4, 5 + bob, .5, 3, S0); R(-3.5, 7.5 + bob, 2, .5, S0); R(-1, 4 + bob, .5, 2, S0);
    // cristal nas costas (cor do tier)
    R(-7.5, -.5 + bob, 3.5, 4, O); R(-7, 0 + bob, 2.5, 3.5, t[1]); R(-6.5, .5 + bob, 1, 1.5, t[2]);
    // cabeça
    R(2.5, -.5 + bob, 7, 7, O); R(3, 0 + bob, 6, 6, S1); R(3, 0 + bob, 6, 1.5, S2);
    R(6, 2.5 + bob, 2, 1.5, t[2]); if (!fl) { c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(6.5, 2.5 + bob, .5, .5); }
    // musgo no topo
    for (let i = -8; i < 2; i += 2) { R(i, 1.5 + bob + ((i / 2) % 2 ? .5 : 0), 2.5, 2, M1); R(i + .5, 1 + bob + ((i / 2) % 2 ? .5 : 0), 1.5, 1, M2); }
    R(-6, 3.5 + bob, 1, 2.5, M0); R(-2, 3.5 + bob, 1, 1.5, M0); R(3, -1 + bob, 3, 1.5, M1); R(3.5, -1.5 + bob, 1.5, 1, M2);
    // braço da frente (balança ao andar)
    const sw = step ? .5 : -.5;
    R(-1.5 + sw, 4.5 + bob, 5, 8, O); R(-1 + sw, 5 + bob, 4, 7, S1); R(-1 + sw, 5 + bob, 1.5, 7, S2);
    R(-2 + sw, 11.5 + bob, 6, 3.5, O); R(-1.5 + sw, 12 + bob, 5, 2.5, S0);
    c.restore();
  },

  // chefes: renderiza em 1x, aumenta com Scale2x (suaviza as bordas) e contorna em meio-pixel
  hires(c, X, Y, w, h, fn) {
    const PAD = 44, W = Math.ceil(w) + PAD * 2, H = Math.ceil(h) + PAD * 2;
    const A = Art._hiA || (Art._hiA = document.createElement('canvas'));
    const B = Art._hiB || (Art._hiB = document.createElement('canvas'));
    if (A.width !== W || A.height !== H) { A.width = W; A.height = H; B.width = W * 2; B.height = H * 2; }
    const a = A.getContext('2d', { willReadFrequently: true });
    a.setTransform(1, 0, 0, 1, 0, 0); a.clearRect(0, 0, W, H); a.imageSmoothingEnabled = false;
    const rx = Math.round(X), ry = Math.round(Y);
    fn(a, PAD, PAD);
    const src = new Uint32Array(a.getImageData(0, 0, W, H).data.buffer);
    const bctx = B.getContext('2d');
    const out = bctx.createImageData(W * 2, H * 2), dst = new Uint32Array(out.data.buffer);
    const W2 = W * 2;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const P = src[y * W + x];
      const Ab = y > 0 ? src[(y - 1) * W + x] : P, Bb = x < W - 1 ? src[y * W + x + 1] : P;
      const Cb = x > 0 ? src[y * W + x - 1] : P, Db = y < H - 1 ? src[(y + 1) * W + x] : P;
      let e0 = P, e1 = P, e2 = P, e3 = P;
      if (Ab !== Db && Cb !== Bb) {
        if (Cb === Ab) e0 = Ab;
        if (Ab === Bb) e1 = Bb;
        if (Db === Cb) e2 = Cb;
        if (Bb === Db) e3 = Db;
      }
      const o = y * 2 * W2 + x * 2;
      dst[o] = e0; dst[o + 1] = e1; dst[o + W2] = e2; dst[o + W2 + 1] = e3;
    }
    // volume (luz em cima, sombra embaixo) no padrão dos heróis: js/finish.js
    if (typeof Finish !== 'undefined') Finish.shade(out.data, W2, H * 2, false);
    // contorno escuro de meio-pixel em volta da silhueta
    const OUT = 0xe6100a0c; // ABGR (little-endian): rgba(12,10,16,.9)
    const alpha = i => (dst[i] >>> 24) > 40;
    const mark = new Uint8Array(W2 * H * 2);
    for (let y = 1; y < H * 2 - 1; y++) for (let x = 1; x < W2 - 1; x++) {
      const i = y * W2 + x;
      if (!alpha(i) && (alpha(i - 1) || alpha(i + 1) || alpha(i - W2) || alpha(i + W2))) mark[i] = 1;
    }
    for (let i = 0; i < mark.length; i++) if (mark[i]) dst[i] = OUT;
    bctx.putImageData(out, 0, 0);
    c.drawImage(B, 0, 0, W * 2, H * 2, rx - PAD + (X - rx), ry - PAD + (Y - ry), W, H);
  },

  boss(c, b, X, Y, frame) {
    const fl = b.flash > 0;
    const wind = b.state === 'windup' && Math.floor(frame / 3) % 2 === 0;
    c.save();
    c.translate(Math.round(X + b.w / 2), Math.round(Y));
    if (b.facing < 0) c.scale(-1, 1);
    const P = (col, x, y, w = 1, h = 1) => { c.fillStyle = fl ? '#ffffff' : wind ? '#ffb070' : col; c.fillRect(x, y, w, h); };
    const moving = Math.abs(b.vx) > .3 && b.onGround;
    const lf = moving ? Math.floor(frame / 4) % 2 : 0;
    // pernas
    for (const [lx, ph] of [[-13, 0], [-5, 1], [5, 0], [12, 1]]) P('#141a10', lx, 25 + ((ph ^ lf) ? -1 : 0), 4, 5);
    // corpo
    P('#1d2518', -17, 12, 34, 14);
    P('#26301f', -16, 8, 30, 16);
    P('#2f3d26', -14, 4, 24, 8);
    P('#3a4c2c', -11, 1, 18, 5);
    // musgo no topo
    P('#3f6a2a', -15, 6, 26, 3);
    P('#4c8a2c', -12, 2, 18, 3);
    P('#6fb43a', -9, 1, 10, 1);
    for (let i = 0; i < 6; i++) P('#5fa535', -14 + i * 5, 8 + (i % 2), 2, 3);
    // placas da armadura
    P('#141a10', -6, 9, 1, 14); P('#141a10', 3, 8, 1, 15); P('#141a10', -15, 18, 30, 1);
    // cabeça e chifres
    P('#1d2518', 12, 12, 8, 10);
    P('#2a3520', 13, 13, 6, 7);
    P('#d8cfb4', 15, 6, 3, 7); P('#d8cfb4', 17, 3, 3, 4); P('#f2ead2', 18, 2, 2, 2);
    P('#d8cfb4', 9, 7, 2, 6); P('#d8cfb4', 8, 4, 2, 3);
    const eye = b.state === 'stun' ? '#6a3a2a' : '#ff6a3a';
    P(eye, 16, 15, 3, 2);
    if (b.state !== 'stun') P('#ffd0a0', 17, 15);
    P('#0a0d08', 18, 19, 3, 2);
    c.restore();
  },

  // ---------- assets em meio-pixel com contorno (mesmo padrão dos monstros) ----------
  // desenha uma vez em 2x, deixa as bordas nítidas, contorna e guarda em cache
  spr(c, key, x0, y0, w, h, X, Y, fn) {
    let cv = Art._spr[key];
    if (!cv) {
      cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2;
      const g = cv.getContext('2d', { willReadFrequently: true });
      g.scale(2, 2); g.translate(-x0, -y0);
      const r = (col, x, y, ww = 1, hh = 1) => { g.fillStyle = col; g.fillRect(x, y, ww, hh); };
      const poly = (col, pts) => { g.fillStyle = col; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); };
      fn(r, poly, g);
      const W = w * 2, H = h * 2, img = g.getImageData(0, 0, W, H), d = img.data;
      for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 110 ? 255 : 0; // bordas nítidas
      const solid = i => d[i * 4 + 3] === 255, mark = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x; if (solid(i)) continue;
        if ((x > 0 && solid(i - 1)) || (x < W - 1 && solid(i + 1)) || (y > 0 && solid(i - W)) || (y < H - 1 && solid(i + W))) mark.push(i);
      }
      for (const i of mark) { d[i * 4] = 14; d[i * 4 + 1] = 11; d[i * 4 + 2] = 16; d[i * 4 + 3] = 235; }
      g.setTransform(1, 0, 0, 1, 0, 0); g.putImageData(img, 0, 0);
      Art._spr[key] = cv;
    }
    c.drawImage(cv, Math.round((X + x0) * 2) / 2, Math.round((Y + y0) * 2) / 2, w, h);
  },
  _spr: {},

  bench(c, X, Y, frame) {
    Art.spr(c, 'bench', -2, -16, 29, 33, X, Y, (r) => {
      // pernas
      r('#2e1c10', 1.5, 10, 1.5, 6); r('#2e1c10', 21, 10, 1.5, 6);
      r('#4a2e1a', 1.5, 10, .5, 6); r('#4a2e1a', 21, 10, .5, 6);
      // assento
      r('#6a4428', -1, 8, 26, 2.5); r('#9a6a3e', -1, 8, 26, .5); r('#3e2616', -.5, 10.5, 25, .5);
      r('#5a3a22', 4, 9, 5, .5); r('#5a3a22', 14, 9.5, 6, .5);
      r('#c9a24a', .5, 8.5, .5, .5); r('#c9a24a', 23.5, 8.5, .5, .5);
      // encosto e colunas
      r('#3a2414', 3, 3.5, 2, 4.5); r('#3a2414', 19, 3.5, 2, 4.5);
      r('#5a3a22', 3, 3.5, .5, 4.5); r('#5a3a22', 19, 3.5, .5, 4.5);
      r('#5a3a22', 1, 1, 22, 2.5); r('#7a5230', 1, 1, 22, .5); r('#4a2e1a', 6, 2, 8, .5); r('#4a2e1a', 16, 2.5, 4, .5);
      r('#4c8a2c', 2, .5, 4, .5); r('#4c8a2c', 15, .5, 5, .5); r('#7cc94a', 3, .5, 1.5, .5); r('#7cc94a', 16.5, .5, 1, .5);
      // lanterna
      r('#2a2a2a', 11, -9, 1, 10); r('#444', 11, -9, .5, 10);
      r('#1e1e22', 8.5, -14.5, 6, 1); r('#2a2a2a', 10.5, -15.5, 2, 1);
      r('#ffd36a', 9.5, -13.5, 4, 4.5);
      r('#2a2a2a', 9, -13.5, .5, 5); r('#2a2a2a', 13.5, -13.5, .5, 5); r('#2a2a2a', 9, -9, 5, .5); r('#2a2a2a', 11.25, -13.5, .5, 4.5);
    });
    const glow = .65 + Math.sin(frame * .08) * .3;
    c.globalAlpha = glow * .35; rect(c, '#ffd36a', X + 7.5, Y - 15.5, 8, 8.5);
    c.globalAlpha = glow; rect(c, '#fff4c0', X + 10, Y - 12.5, 1, 2.5); rect(c, '#fff4c0', X + 12, Y - 12.5, 1, 2.5);
    c.globalAlpha = 1;
  },

  tablet(c, X, Y, near, frame) {
    Art.spr(c, 'tablet', -2, -1, 20, 18, X, Y, (r) => {
      r('#3e423e', -1, 14, 18, 2); r('#50554f', -1, 14, 18, .5);
      r('#5b605a', 1, 1, 14, 14); r('#6e746c', 2, 0, 12, 1.5); r('#80867e', 1.5, 1.5, .5, 12.5);
      r('#474c46', 12.5, 1.5, 2.5, 13.5); r('#3e423e', 14.5, 2, .5, 12.5);
      r('#3e423e', 4, 12, .5, 2); r('#3e423e', 4.5, 11.5, 1, .5); r('#3e423e', 11, 3, .5, 1.5); r('#3e423e', 10.5, 4.5, .5, .5);
      r('#4a4f49', 4.5, 3.5, 7, 8); // painel da inscrição
      r('#3f7a24', 1, 0, 5, 1.5); r('#3f7a24', 10, 13, 5, 2); r('#3f7a24', .5, 1.5, 1, 2);
      r('#7cc94a', 2, 0, 1.5, .5); r('#7cc94a', 11, 13, 1.5, .5); r('#a5e06a', 4, 0, .5, .5);
    });
    const g = near ? .6 + Math.sin(frame * .15) * .4 : .35;
    c.globalAlpha = g;
    rect(c, '#7ff0e0', X + 5, Y + 4, 6, .5); rect(c, '#7ff0e0', X + 7.5, Y + 4.5, 1, 5.5); rect(c, '#7ff0e0', X + 5, Y + 10, 6, .5);
    rect(c, '#7ff0e0', X + 5, Y + 4.5, .5, 1); rect(c, '#7ff0e0', X + 10.5, Y + 9, .5, 1);
    c.globalAlpha = 1;
  },

  relic(c, X, Y, kind, frame) {
    const col = kind === 'dash' ? ['#4a2ab0', '#6a4ad8', '#b9a0ff', '#ffffff'] : ['#2a6a26', '#3f9a3a', '#a5e06a', '#ffffff'];
    const by = Y + Math.sin(frame * .06) * 3;
    c.save();
    c.globalAlpha = .3; c.fillStyle = col[2];
    c.beginPath(); c.arc(X, by, 10 + Math.sin(frame * .1) * 2, 0, Math.PI * 2); c.fill();
    c.restore();
    Art.spr(c, 'relic_' + kind, -7, -7, 14, 14, X, by, (r, poly, g) => {
      g.fillStyle = col[0]; g.beginPath(); g.arc(0, 0, 5, 0, Math.PI * 2); g.fill();
      g.fillStyle = col[1]; g.beginPath(); g.arc(-.5, -.5, 4, 0, Math.PI * 2); g.fill();
      g.fillStyle = col[2]; g.beginPath(); g.arc(-1.5, -1.5, 2, 0, Math.PI * 2); g.fill();
      r(col[3], -2.5, -3, 1, 1); r(col[3], 2, 2, .5, .5);
      // símbolo da habilidade
      if (kind === 'dash') { r(col[3], -2, .5, 3, .5); r(col[3], .5, 0, .5, 1.5); r(col[3], 1, .5, .5, .5); }
      else { r(col[3], -1, 1.5, .5, 1.5); r(col[3], -1.5, 1, 1.5, .5); r(col[3], 0, .5, 1.5, .5); }
    });
    if (Math.floor(frame / 8) % 4 === 0) { rect(c, '#ffffff', X + 3, by - 5, .5, 1.5); rect(c, '#ffffff', X + 2.5, by - 4.5, 1.5, .5); }
  },

  coin(c, X, Y, frame) {
    Art.grid(c, COIN_SPR, Math.round(X * 2), Math.round(Y * 2), COIN_PAL);
    if (Math.floor(frame / 6) % 4 === 0) { c.fillStyle = '#ffffff'; c.fillRect(Math.round(X * 2) / 2, Math.round(Y * 2) / 2, .5, .5); }
  },

  stash(c, X, Y, frame) {
    Art.spr(c, 'stash', 1, 0, 15, 17, X, Y, (r, poly) => {
      r('#3a3448', 2, 14.5, 13, 1.5); r('#4a4458', 2.5, 14.5, 12, .5);
      poly('#1f6a7a', [3, 15, 3, 8, 5, 5.5, 7, 8, 7, 15]); poly('#2a8aa8', [5, 5.5, 7, 8, 7, 15, 5, 15]);
      poly('#2a8aa8', [7, 15, 7, 4, 9, 1, 11, 4, 11, 15]); poly('#1f6a7a', [9, 1, 11, 4, 11, 15, 9.5, 15]);
      poly('#1f6a7a', [11, 15, 11, 9, 12.5, 7, 14, 9, 14, 15]); poly('#2a8aa8', [11, 15, 11, 9, 12.5, 7, 12.5, 15]);
      r('#7fe0ff', 8, 4, .5, 9); r('#7fe0ff', 4, 7.5, .5, 5.5); r('#7fe0ff', 11.5, 9.5, .5, 4);
      r('#c0f4ff', 8, 4, .5, 2); r('#c0f4ff', 4, 7.5, .5, 1.5);
    });
    if (Math.floor(frame / 10) % 3 === 0) { rect(c, '#ffffff', X + 8, Y + 3, .5, 2); rect(c, '#ffffff', X + 7.25, Y + 3.75, 2, .5); }
  },

  wave(c, w, X, Y, frame) {
    const k = Math.floor(frame / 3) % 3, c1 = w.c1 || '#4c8a2c', c2 = w.c2 || '#a5e06a';
    Art.spr(c, `wave_${c1}_${w.h}_${k}`, -1, -1, 11, w.h + 2, X, Y, (r) => {
      for (let i = 0; i < 3; i++) {
        const h = Math.round(w.h * (.5 + ((i + k) % 3) * .25));
        r(c1, i * 3, w.h - h, 3, h); r(c2, i * 3 + 1, w.h - h, 1, h - 2); r(c2, i * 3 + .5, w.h - h, 2, .5);
      }
    });
  },

  // flecha e orbe mágico do jogador
  // sem anel: flecha em chamas (rastro longo e ponta em chevron) e bola de fogo com cauda
  fireShot(c, s, X, Y, f) {
    const arrow = s.kind === 'arrow', ang = Math.atan2(s.vy, s.vx);
    // projéteis com o visual da prancha (flecha de luz e esfera azul)
    const FX = Hero.hasAnim(CLS) && Hero.anim(CLS, false)._fx, img = FX && (arrow ? FX.arrow : FX.blast);
    if (img) {
      c.save(); c.translate(X, Y); c.rotate(ang); c.globalCompositeOperation = 'lighter';
      if (arrow) { const sc = .42; c.drawImage(img, -img.width * sc * .85, -img.height * sc / 2, img.width * sc, img.height * sc); }
      else { const sc = .2 + Math.sin(f * .5) * .015; c.rotate(f * .15); c.drawImage(img, -img.width * sc / 2, -img.height * sc / 2, img.width * sc, img.height * sc); }
      c.restore(); return;
    }
    const tl = Math.min((s.t || 0) * 4 + 6, arrow ? 30 : 24);
    c.save(); c.translate(X, Y); c.rotate(ang); c.globalCompositeOperation = 'lighter';
    const tail = (col, len, w, wob) => {
      c.fillStyle = col; c.beginPath(); c.moveTo(0, -w);
      const N = 8;
      for (let i = 1; i <= N; i++) { const t = i / N; c.lineTo(-len * t, -w * (1 - t) + Math.sin(f * .7 + i * 1.7) * wob * t); }
      for (let i = N; i >= 1; i--) { const t = i / N; c.lineTo(-len * t, w * (1 - t) + Math.sin(f * .7 + i * 1.3 + 2) * wob * t); }
      c.lineTo(0, w); c.closePath(); c.fill();
    };
    const W = arrow ? 1 : 2.6;
    tail('rgba(200,30,10,.5)', tl, W * 2.4, 1.4);
    tail('rgba(255,110,20,.8)', tl * .8, W * 1.6, 1);
    tail('#ffc040', tl * .55, W * .9, .5);
    const R = arrow ? 6 : 9 + Math.sin(f * .5);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, R);
    g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(.35, 'rgba(255,160,40,.85)'); g.addColorStop(1, 'rgba(255,50,10,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.fill();
    if (arrow) {
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#3a2014'; c.fillRect(-8, -.5, 9, 1);
      // ponta de chama em chevron
      c.fillStyle = '#ff7a1a'; c.beginPath(); c.moveTo(6, 0); c.lineTo(0, -3.2); c.lineTo(1.5, 0); c.lineTo(0, 3.2); c.closePath(); c.fill();
      c.fillStyle = '#fff2b0'; c.beginPath(); c.moveTo(4.5, 0); c.lineTo(1.5, -1.4); c.lineTo(2.2, 0); c.lineTo(1.5, 1.4); c.closePath(); c.fill();
      c.fillStyle = '#ffb040'; c.fillRect(-9, -2, 2, 1); c.fillRect(-9, 1, 2, 1);
    } else {
      c.fillStyle = '#ff8a1a'; c.beginPath(); c.arc(0, 0, 4.2, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff6d0'; c.beginPath(); c.arc(.8, 0, 2.4, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  },
  shot(c, s, X, Y, f) {
    if (typeof Powers !== 'undefined' && Powers.ready && Powers.shot(c, s, X, Y, f)) return; // flecha e orbe da prancha de poderes
    const ring = Rings.equipped(), k = ring ? ring.r : -1, C = ring ? RING_ELEMENTS[ring.el].colors : null;
    // anel: brilho do elemento em volta do projétil (maior na Lendária)
    if (ring) {
      const rad = 4 + k * 2 + (k >= 3 ? Math.sin(f * .5) * 1.5 : 0);
      const g = c.createRadialGradient(X, Y, 0, X, Y, rad);
      g.addColorStop(0, C[2]); g.addColorStop(.35, C[0] + 'cc'); g.addColorStop(1, C[0] + '00');
      c.save(); c.globalCompositeOperation = ring.el === 'sombrio' ? 'source-over' : 'lighter';
      c.fillStyle = g; c.beginPath(); c.arc(X, Y, rad, 0, Math.PI * 2); c.fill(); c.restore();
    }
    if (!ring) { this.fireShot(c, s, X, Y, f); return; }
    if (s.kind === 'arrow') {
      c.save(); c.translate(X, Y); c.rotate(Math.atan2(s.vy, s.vx));
      c.fillStyle = '#c8a070'; c.fillRect(-7, -.5, 9, 1);
      c.fillStyle = ring ? C[k >= 2 ? 2 : 1] : '#ffd060'; c.fillRect(2, -1, 2, 2); c.fillRect(4, -.5, 1, 1);
      if (k >= 3) { c.fillStyle = C[0]; c.fillRect(-7, -1, 9, .5); c.fillRect(-7, .5, 9, .5); }
      c.fillStyle = '#d8344a'; c.fillRect(-8, -1.5, 2, 1); c.fillRect(-8, .5, 2, 1);
      c.restore();
    } else {
      const r = 3 + Math.sin(f * .4) * .6;
      c.save(); c.globalCompositeOperation = 'lighter';
      c.fillStyle = ring ? C[0] + '73' : 'rgba(255,90,20,.5)'; c.beginPath(); c.arc(X, Y, r + 2.5 + Math.max(0, k), 0, Math.PI * 2); c.fill();
      c.fillStyle = ring ? C[ring.el === 'sombrio' ? 2 : 1] : '#ff9a2a'; c.beginPath(); c.arc(X, Y, r, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(X, Y, r * .45, 0, Math.PI * 2); c.fill();
      c.restore();
    }
  },
};

// ---------- chefes semanais e projéteis ----------
Object.assign(Art, {
  rainha(c, b, X, Y, frame) {
    const fl = b.flash > 0;
    const tele = b.state === 'tele' && Math.floor(frame / 3) % 2 === 0;
    c.save();
    c.translate(Math.round(X + b.w / 2), Math.round(Y));
    if (b.facing < 0) c.scale(-1, 1);
    const P = (col, x, y, w = 1, h = 1) => { c.fillStyle = fl ? '#ffffff' : tele ? '#ffd0f0' : col; c.fillRect(Math.round(x), Math.round(y), w, h); };
    const rest = b.state === 'rest';
    const a = Math.sin(frame * (b.state === 'swoop' ? .6 : .3));
    const wh = rest ? 5 : 11 + Math.round(a * 5);
    const wy = 9 - wh / 2;
    for (const s of [-1, 1]) {
      const x0 = s < 0 ? -23 : 5;
      P('#3a2060', x0 + (s < 0 ? 5 : 1), 13, 12, rest ? 3 : 7);
      P('#4a2a78', x0, wy, 18, wh);
      P('#7a4ab8', x0 + 2, wy + 1, 14, Math.max(1, wh - 2));
      P('#b98ae8', x0 + (s < 0 ? 3 : 9), wy + 1, 6, 1);
      if (!rest) { P('#e0c0ff', x0 + 7, wy + wh / 2 - 1, 4, 3); P('#2a1d36', x0 + 8, wy + wh / 2, 2, 1); }
    }
    P('#2a1d36', -3, 4, 7, 15);
    P('#3b2a4a', -2, 5, 5, 13);
    for (const yy of [9, 12, 15]) P('#c79be8', -2, yy, 5, 1);
    P('#2a1d36', -3, 0, 7, 5);
    P('#ffe07a', -2, 2, 2, 1); P('#ffe07a', 2, 2, 2, 1);
    P('#c0a0e0', -5, -3, 1, 3); P('#c0a0e0', 5, -3, 1, 3); P('#c0a0e0', -6, -4); P('#c0a0e0', 6, -4);
    P('#f2c94c', -3, -1, 7, 1); P('#f2c94c', -3, -3, 1, 2); P('#f2c94c', 0, -4, 1, 3); P('#f2c94c', 3, -3, 1, 2);
    c.restore();
  },

  raiz(c, b, X, Y, frame) {
    if (b.state === 'under') return;
    const fl = b.flash > 0;
    const wind = (b.state === 'volleyWind' || b.state === 'slamWind') && Math.floor(frame / 3) % 2 === 0;
    const rise = b.rise ?? 1;
    c.save();
    c.translate(Math.round(X + b.w / 2), Math.round(Y));
    c.beginPath(); c.rect(-40, -20, 80, b.h + 20); c.clip();
    c.translate(0, Math.round(b.h * (1 - rise)));
    if (b.facing < 0) c.scale(-1, 1);
    const P = (col, x, y, w = 1, h = 1) => { c.fillStyle = fl ? '#ffffff' : wind ? '#ffb070' : col; c.fillRect(x, y, w, h); };
    const wig = Math.floor(frame / 6) % 2;
    P('#3a2414', -19, 28 + wig, 6, 6); P('#3a2414', -9, 30, 5, 4); P('#3a2414', 4, 30, 5, 4); P('#3a2414', 13, 28 + (1 - wig), 6, 6);
    P('#3a2414', -17, 6, 34, 27);
    P('#5a3b22', -15, 6, 30, 25);
    P('#7a5232', -12, 8, 2, 20); P('#7a5232', 8, 9, 2, 16);
    P('#3a2414', -7, 7, 1, 22); P('#3a2414', 0, 6, 1, 8); P('#3a2414', -4, 22, 1, 9);
    P('#140a04', 2, 12, 12, 10);
    const eye = b.state === 'stun' ? '#6a3a2a' : '#ff8a2a';
    P(eye, 4, 14, 3, 2); P(eye, 10, 14, 3, 2); P(eye, 6, 19, 5, 1);
    P('#2d5a1c', -21, 1, 42, 8);
    P('#4c8a2c', -18, -3, 36, 7);
    P('#6fb43a', -14, -4, 12, 2); P('#6fb43a', 4, -3, 8, 1);
    for (let i = 0; i < 7; i++) P('#3f7a24', -19 + i * 6, 8 + (i % 2) * 2, 2, 3 + (i % 3));
    P('#d8344a', -10, -2, 2, 2); P('#f2c94c', 10, -1, 2, 2);
    c.restore();
  },

  spore(c, s, X, Y, frame) {
    const k = Math.floor(frame / 5) % 2;
    Art.spr(c, 'spore_' + k, -1, -1, 7, 7, X, Y, (r) => {
      r('#7a3aa0', 0, 1, 5, 3); r('#7a3aa0', 1, 0, 3, 5);
      r('#b05ad8', .5, 1, 4, 3); r('#b05ad8', 1, .5, 3, 4);
      r(k ? '#ffc0ff' : '#e090ff', 1, 1, 2, 2); r('#ffffff', 1.5, 1.5, .5, .5);
    });
  },

  thorn(c, t, X, Y) {
    const a = Math.atan2(t.vy, t.vx);
    c.save(); c.translate(X + 3, Y + 3); c.rotate(a);
    const k = THORN_SKINS[t.skin] || THORN_SKINS.thorn;
    Art.spr(c, 'thorn_' + (t.skin || 'thorn'), -5, -2.5, 11, 5, 0, 0, (r, poly) => {
      poly(k[0], [-4, -1.5, 3, -.5, 5, 0, 3, .5, -4, 1.5]);
      r(k[1], -3, -.5, 5, .5); r(k[2], 3, -.25, 2, .5); r(k[3], -4, .5, 6, .5);
    });
    c.restore();
  },

  telegraph(c, z, X, Y, frame) {
    if (!z.active) {
      const k = Math.floor(frame / 4) % 2;
      rect(c, '#140a04', X, Y - 2, z.w, 2);
      for (let i = 0; i < 5; i++) rect(c, (i + k) % 2 ? '#6b5a48' : '#8a7660', X + 2 + i * (z.w - 4) / 5, Y - 3 - ((i + k) % 3), 2, 2);
    } else {
      for (let i = 0; i < 5; i++) {
        const hgt = z.h * (.6 + .4 * Math.sin(i * 1.7 + 1));
        const x = X + 2 + i * (z.w - 4) / 5;
        c.fillStyle = z.c1 || '#5a3b22';
        c.beginPath(); c.moveTo(x - 3, Y); c.lineTo(x + 1, Y - hgt); c.lineTo(x + 5, Y); c.fill();
        rect(c, z.c2 || '#7a5232', x, Y - hgt + 3, 1, hgt - 4);
        rect(c, '#e8d8c0', x + 1, Y - hgt);
      }
    }
  },
});

// sprites dos inimigos (meio-pixel)
const CRAWLER_SPR = [
  '........OOOOOOOOOO............',
  '......OOBBBBBBBBBBOO..........',
  '.....OBBCCCCCBBBBBBBO.........',
  '....OBBCCBBBBBBBBBBBBO........',
  '...OBBBBBBBBDBBBBBBBBBO.......',
  '..OABBBBBBBBDBBBBBBBBBAOOOO...',
  '..OAABBBBBBBDBBBBBBBBAAOHHHO..',
  '.OAAAABBBBBBDBBBBBBBAAAOHhHHO.',
  '.OAAAAAABBBBDBBBBBBAAAAOHWWHHO',
  '.OAAAAAAAAAADAAAAAAAAAAOHWHHHO',
  '.ODAAAAAAAAADAAAAAAAAADOHHHHO.',
  '.ODDDAAAAAAADAAAAAAADDDOHHHOHO',
  '..ODDDDDDDDDDDDDDDDDDDOOOOO.HO',
  '..OOOOOOOOOOOOOOOOOOOOO.....O.',
];
const FLYER_BODY = [
  '.E......E.',
  '.EE....EE.',
  '.OKKKKKKO.',
  'OKKKKKKKKO',
  'OKKYKKYKKO',
  'OKKYKKYKKO',
  'OKKKKKKKKO',
  '.OKFKKFKO.',
  '.OkkkkkkO.',
  '..OkkkkO..',
  '..OkkkkO..',
  '...OkkO...',
  '....OO....',
];
const FLYER_WING = {
  up: [
    'OO..........',
    'OaOO........',
    'ObaaOO......',
    '.ObbbaaOO...',
    '.ObcbbbbaaOO',
    '..ObO.ObbbaO',
    '...O...OaaaO',
    '........OOO.',
  ],
  mid: [
    '....OOOOOOO.',
    '..OOaaaaaaaO',
    '.OabbbbbbbaO',
    'ObbcbbcbbbaO',
    'ObO.ObO.OaaO',
    '.O...O...OO.',
  ],
  down: [
    '........OOO.',
    '......OOaaaO',
    '....OOabbbaO',
    '..OOabbcbbaO',
    '.ObbbaOaaaO.',
    'ObaOO..OOO..',
    'ObOO........',
    'OO..........',
  ],
};

// fragmento (cristal em meio-pixel)
const COIN_PAL = { O: '#0e3a4a', b: '#2a8aa8', C: '#7fe0ff', c: '#d8f8ff' };
const GOLD_COIN_PAL = { O: '#5a3a06', b: '#c8901a', C: '#ffd23a', c: '#fff6c8' };
const COIN_SPR = [
  '...OO...',
  '..OcCO..',
  '.OcCCbO.',
  'OcCCCbbO',
  'ObCCbbbO',
  '.ObbbbO.',
  '..ObbO..',
  '...OO...',
];

// ---------- criaturas das áreas altas ----------
const HOPPER_SPR = [
  '....................O...',
  '...................O....',
  '.........OOOOOOO..OOO...',
  '......OOOBBBBBBBOOHHHO..',
  '....OOBBCCCBBBBBBOHHHHO.',
  '...OBBCCBBBBBBBBBOHWWHHO',
  '..OABBBBBBBBBBBBBOHWOHHO',
  '.OAAABBBBBBBBBBBAOHHHHO.',
  'OAAAAAAABBBBBBAAAOHHHO..',
  'ODDAAAAAAAAAAAAAADOOOO..',
  '.ODDDDDDDDDDDDDDDO......',
  '..OOOOOOOOOOOOOOO.......',
];
const HOPPER_LEG_CROUCH = [
  '..OOOOOO..',
  '.OCBBBBBO.',
  'OBBOOOOBBO',
  'OBO....OBO',
  '.O.....OBO',
  '........OO',
];
const HOPPER_LEG_JUMP = [
  '....OOO.',
  '...OBBO.',
  '..OBBO..',
  '.OBBO...',
  'OBBO....',
  'OOO.....',
];
const WASP_SPR = [
  '.......OOOOOOO...OOOO...',
  '.....OOaYaYaYaOO.OKKKO..',
  '...OOaaYaYaYaYaaOKKKKKO.',
  'OOOaaaYaYaYaYaaaOKKWWKO.',
  '.OOaaaYaYaYaYaaaOKKKKKOO',
  '...OOaaYaYaYaYaaOKKKKO.O',
  '.....OOaYaYaYaOO.OOOO...',
  '.......OOOOOOO..........',
];
const WASP_WING = {
  a: [
    '...OOOO...',
    '..OccccO..',
    '.OcccccO..',
    '.OccccO...',
    '..OccO....',
    '...OO.....',
  ],
  b: [
    '..........',
    'OOOOO.....',
    'OcccccOO..',
    '.OOcccccO.',
    '...OOOOO..',
    '..........',
  ],
};

// cores dos espinhos/projéteis arremessados: [corpo, brilho, ponta, sombra]
const THORN_SKINS = {
  thorn: ['#5c2240', '#a8486e', '#e8d8c0', '#3a1428'],
  chirp: ['#1e6a8a', '#7ad8f0', '#e8fbff', '#123e52'],
  sting: ['#1a1208', '#f2c230', '#fff2b0', '#0c0804'],
  amber: ['#8a4a0a', '#ffb030', '#fff0a0', '#5a2e06'],
  rock: ['#6a5030', '#b08c50', '#f0e0a8', '#3a2a18'],
};

// ---------- chefes Nv 30–46 ----------
Object.assign(Art, {
  grilo(c, b, X, Y, frame) {
    const fl = b.flash > 0;
    const wind = (b.state === 'windup' || b.state === 'chirp') && Math.floor(frame / 3) % 2 === 0;
    c.save();
    c.translate(Math.round(X + b.w / 2), Math.round(Y));
    if (b.facing < 0) c.scale(-1, 1);
    const P = (col, x, y, w = 1, h = 1) => { c.fillStyle = fl ? '#ffffff' : wind ? '#ffd0a0' : col; c.fillRect(x, y, w, h); };
    const air = b.state === 'leap' && !b.onGround, crouch = b.state === 'windup' || b.state === 'summon' ? 2 : 0;
    const lf = b.state === 'charge' ? Math.floor(frame / 3) % 2 : 0;
    const D = '#123e52', M = '#1e6a8a', L = '#3a9ac4', H = '#9ad8f0', O = '#0a1a22';
    // perna traseira (gigante)
    if (air) { P(O, -22, 14, 5, 14); P(D, -21, 15, 3, 13); P(O, -24, 27, 6, 2); P(M, -19, 8, 8, 7); }
    else {
      P(O, -20, 3 + crouch, 16, 7); P(M, -19, 4 + crouch, 14, 5); P(H, -18, 4 + crouch, 10, 1);
      P(O, -22, 8 + crouch, 5, 20 - crouch); P(D, -21, 9 + crouch, 3, 18 - crouch); P(O, -25, 26, 8, 2);
      for (let i = 0; i < 3; i++) P('#d8cfb4', -21 + i * 0, 12 + i * 5 + crouch, 1, 1);
    }
    // patas da frente
    P(O, 3 + lf, 20, 2, 8); P(O, 9 - lf, 20, 2, 8); P(O, 14 + lf, 19, 2, 9);
    // abdômen
    P(O, -17, 9 + crouch, 26, 14); P(M, -16, 10 + crouch, 24, 12); P(D, -16, 18 + crouch, 24, 4);
    for (let i = 0; i < 5; i++) P(D, -14 + i * 5, 11 + crouch, 1, 10);
    // asas dobradas
    P(O, -16, 6 + crouch, 25, 5); P(H, -15, 7 + crouch, 23, 3); P('#e8fbff', -13, 7 + crouch, 14, 1);
    // tórax e cabeça
    P(O, 6, 6 + crouch, 10, 16); P(L, 7, 7 + crouch, 8, 14);
    P(O, 13, 3 + crouch, 11, 14); P(L, 14, 4 + crouch, 9, 12); P(H, 14, 4 + crouch, 9, 2);
    const eye = b.state === 'stun' ? '#6a5a3a' : '#ffb347';
    P(O, 17, 7 + crouch, 5, 5); P(eye, 18, 8 + crouch, 3, 3); P('#ffffff', 18, 8 + crouch, 1, 1);
    P(O, 22, 13 + crouch, 3, 3); P('#d8cfb4', 23, 14 + crouch, 2, 2);
    // antenas
    P(O, 16, crouch, 1, 4); P(O, 13, -4 + crouch, 1, 5); P(O, 7, -6 + crouch, 6, 1); P(O, 2, -5 + crouch, 5, 1);
    P(O, 20, crouch - 1, 1, 5); P(O, 22, -5 + crouch, 1, 5); P(O, 23, -7 + crouch, 4, 1);
    // coroa
    P('#b8860b', 14, 1 + crouch, 9, 3); P('#f2c94c', 14, 1 + crouch, 9, 1);
    P('#f2c94c', 14, -1 + crouch, 1, 2); P('#f2c94c', 18, -2 + crouch, 1, 3); P('#f2c94c', 22, -1 + crouch, 1, 2);
    P('#d8344a', 18, 2 + crouch, 1, 1);
    c.restore();
  },

  imperatriz(c, b, X, Y, frame) {
    const fl = b.flash > 0;
    const tele = b.state === 'tele' && Math.floor(frame / 3) % 2 === 0;
    c.save();
    c.translate(Math.round(X + b.w / 2), Math.round(Y));
    if (b.facing < 0) c.scale(-1, 1);
    const P = (col, x, y, w = 1, h = 1) => { c.fillStyle = fl ? '#ffffff' : tele ? '#ffe080' : col; c.fillRect(Math.round(x), Math.round(y), w, h); };
    const rest = b.state === 'rest', O = '#0c0804', K = '#1a1208', Y1 = '#f2c230', Y2 = '#fff2b0';
    const a = Math.sin(frame * (b.state === 'swoop' ? .9 : .7));
    // asas (zunindo)
    const wh = rest ? 4 : 8 + Math.round(a * 4);
    // asa oval inclinada para trás (contorno, membrana e nervura)
    const wing = (x0, y0, len, hg, light) => {
      for (let r = 0; r < hg; r++) {
        const k = (r + .5 - hg / 2) / (hg / 2), half = Math.sqrt(Math.max(0, 1 - k * k));
        const w = Math.max(2, Math.round(len * half)), x = Math.round(x0 - (hg - r) * .8 + (len - w) / 2);
        P('#5a7a98', x - 1, y0 + r, w + 2, 1);
        P(light ? '#d8ecfa' : '#a8c8e4', x, y0 + r, w, 1);
      }
      P('#f4faff', Math.round(x0 - hg * .4), y0 + Math.floor(hg / 2), Math.round(len * .6), 1);
    };
    wing(-6, 3 - wh, 16, wh + 2, false);
    wing(0, 4 - wh, 15, wh + 1, true);
    // abdômen listrado + ferrão
    P(O, -18, 8, 17, 13);
    for (let i = 0; i < 5; i++) P(i % 2 ? K : Y1, -17 + i * 3, 9, 3, 11);
    P(Y2, -14, 9, 2, 1); P(Y2, -8, 9, 2, 1);
    P(O, -23, 13, 6, 3); P('#d8d0c0', -22, 14, 5, 1); P('#ffffff', -25, 14, 3, 1);
    // tórax
    P(O, -2, 5, 11, 13); P(K, -1, 6, 9, 11); P(Y1, 0, 7, 7, 2); P('#4a3410', 0, 11, 7, 1);
    // cabeça
    P(O, 7, 3, 10, 11); P(K, 8, 4, 8, 9);
    const eye = b.state === 'tele' || b.state === 'swoop' ? '#ff2a1a' : '#ff6a3a';
    P(eye, 11, 5, 4, 5); P('#ffc0a0', 12, 5, 1, 1);
    P(Y1, 15, 11, 3, 2); P(O, 17, 12, 1, 2);
    // antenas e coroa
    P(O, 10, -1, 1, 4); P(O, 8, -3, 3, 1); P(O, 14, 0, 1, 3); P(O, 15, -2, 3, 1);
    P('#b8860b', 8, 1, 8, 2); P('#f2c94c', 8, 1, 8, 1); P('#f2c94c', 9, -1, 1, 2); P('#f2c94c', 12, -2, 1, 3); P('#f2c94c', 15, -1, 1, 2);
    // patas
    const lg = rest ? 0 : 1;
    P(O, -1, 17, 1, 5 + lg); P(O, 3, 17, 1, 6 + lg); P(O, 7, 16, 1, 5 + lg);
    c.restore();
  },

  colosso(c, b, X, Y, frame) {
    const fl = b.flash > 0;
    const wind = (b.state === 'volleyWind' || b.state === 'slamWind' || b.state === 'quakeWind') && Math.floor(frame / 3) % 2 === 0;
    c.save();
    c.translate(Math.round(X + b.w / 2), Math.round(Y));
    if (b.facing < 0) c.scale(-1, 1);
    const P = (col, x, y, w = 1, h = 1) => { c.fillStyle = fl ? '#ffffff' : wind ? '#ffd08a' : col; c.fillRect(x, y, w, h); };
    const O = '#120c08', S0 = '#2a2428', S1 = '#4a4048', S2 = '#6a5e66', A0 = '#8a4a0a', A1 = '#ffb030', A2 = '#fff0a0';
    const step = Math.abs(b.vx) > .1 ? Math.floor(frame / 12) % 2 : 0;
    const raise = b.state === 'slamWind' || b.state === 'quakeWind';
    // pernas
    P(O, -17, 29 - step, 12, 11 + step); P(S0, -16, 30 - step, 10, 10 + step);
    P(O, 5, 29 - (1 - step), 12, 11 + (1 - step)); P(S0, 6, 30 - (1 - step), 10, 10 + (1 - step));
    // tronco
    P(O, -21, 7, 42, 25); P(S1, -20, 8, 40, 23); P(S0, -20, 24, 40, 7); P(S2, -18, 9, 14, 3);
    P(O, -10, 12, 1, 8); P(O, -9, 19, 4, 1); P(O, 12, 10, 1, 6); P(O, 8, 22, 6, 1);
    // núcleo de âmbar
    const pulse = b.state === 'volleyWind' ? 1 : Math.floor(frame / 10) % 2;
    P(O, -5, 13, 11, 10); P(A0, -4, 14, 9, 8); P(A1, -3, 15, 7, 6); P(pulse ? A2 : A1, -1, 16, 3, 3);
    // cabeça
    P(O, -7, -1, 15, 10); P(S1, -6, 0, 13, 8); P(S2, -6, 0, 13, 2);
    P(A1, -3, 3, 3, 2); P(A1, 3, 3, 3, 2); P(A2, -3, 3, 1, 1); P(A2, 3, 3, 1, 1);
    // cristais nos ombros
    P(O, -23, -1, 6, 10); P(A0, -22, 0, 4, 9); P(A1, -21, 0, 2, 7); P(A2, -21, 0, 1, 2);
    P(O, -18, -5, 5, 8); P(A0, -17, -4, 3, 7); P(A1, -16, -4, 1, 5);
    P(O, 15, -2, 6, 11); P(A0, 16, -1, 4, 10); P(A1, 17, -1, 2, 7); P(A2, 17, -1, 1, 2);
    P(O, 20, 2, 5, 7); P(A0, 21, 3, 3, 6); P(A1, 22, 3, 1, 4);
    // braços (sobem no aviso do pisão/tremor)
    const ay = raise ? -8 : 0;
    P(O, -29, 9 + ay, 9, 21); P(S1, -28, 10 + ay, 7, 19); P(S2, -28, 10 + ay, 2, 19);
    P(O, -30, 27 + ay, 11, 9); P(S0, -29, 28 + ay, 9, 7); P(A1, -27, 29 + ay, 2, 2);
    P(O, 20, 9 + ay, 9, 21); P(S1, 21, 10 + ay, 7, 19); P(S2, 21, 10 + ay, 2, 19);
    P(O, 19, 27 + ay, 11, 9); P(S0, 20, 28 + ay, 9, 7); P(A1, 26, 29 + ay, 2, 2);
    c.restore();
  },
});

// ---------- aura da Transformação ----------
// Dourada (pedido do usuário, imagem de referência, sem a auréola): raios de luz subindo do chão,
// chamas douradas nos pés, duas espirais de luz girando em volta do corpo, brasas subindo e
// estrelinhas de 4 pontas piscando. back = atrás do boneco, front = na frente (metade da espiral e estrelas).
Object.assign(Art, {
  goldAura(c, p, X, Y, f, front) {
    const cx = X + p.w / 2, base = Y + p.h + 1, mid = base - p.h * .55;
    const rnd = k => { const s = Math.sin(k * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
    c.save();
    c.globalCompositeOperation = 'lighter';
    // espiral: duas fitas que sobem girando; a metade de trás fica atrás do boneco
    const spiral = (ph, r0, rise, turns) => {
      const N = 40, rot = f * .09 + ph;
      for (let i = 0; i < N; i++) {
        const t0 = i / N, t1 = (i + 1) / N, a0 = rot + t0 * turns * Math.PI * 2, a1 = rot + t1 * turns * Math.PI * 2;
        const isFront = Math.sin((a0 + a1) / 2) > 0;
        if (isFront !== front) continue;
        const r = q => r0 * (.75 + .5 * q);
        const x0 = cx + Math.cos(a0) * r(t0), y0 = base - 3 - t0 * rise + Math.sin(a0) * r(t0) * .28;
        const x1 = cx + Math.cos(a1) * r(t1), y1 = base - 3 - t1 * rise + Math.sin(a1) * r(t1) * .28;
        const fade = Math.sin(Math.PI * t0); // some nas pontas
        c.strokeStyle = `rgba(255,${200 + 40 * fade | 0},${90 + 90 * fade | 0},${(isFront ? .85 : .45) * fade})`;
        c.lineWidth = (isFront ? 1.4 : 1) * (.4 + fade);
        c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      }
    };
    // estrela de 4 pontas
    const star = (x, y, s, a) => {
      if (s < .3) return;
      c.fillStyle = `rgba(255,240,190,${a})`;
      c.beginPath();
      c.moveTo(x, y - s * 2.6); c.lineTo(x + s * .45, y - s * .45); c.lineTo(x + s * 2.6, y); c.lineTo(x + s * .45, y + s * .45);
      c.lineTo(x, y + s * 2.6); c.lineTo(x - s * .45, y + s * .45); c.lineTo(x - s * 2.6, y); c.lineTo(x - s * .45, y - s * .45);
      c.closePath(); c.fill();
      c.fillStyle = `rgba(255,255,255,${a})`; c.fillRect(x - s * .4, y - s * .4, s * .8, s * .8);
    };
    if (!front) {
      // brilho quente de fundo
      const g = c.createRadialGradient(cx, mid, 1, cx, mid, 40);
      g.addColorStop(0, 'rgba(255,215,110,.7)'); g.addColorStop(.45, 'rgba(255,160,40,.3)'); g.addColorStop(1, 'rgba(255,120,20,0)');
      c.fillStyle = g; c.fillRect(cx - 42, mid - 42, 84, 84);
      // chão iluminado
      const gg = c.createRadialGradient(cx, base, 1, cx, base, 26);
      gg.addColorStop(0, 'rgba(255,230,140,.55)'); gg.addColorStop(1, 'rgba(255,150,30,0)');
      c.save(); c.translate(cx, base); c.scale(1, .22); c.translate(-cx, -base); c.fillStyle = gg; c.fillRect(cx - 26, base - 26, 52, 52); c.restore();
      // raios de luz subindo do chão (colunas finas e largas, de alturas diferentes, tremulando)
      for (let i = 0; i < 22; i++) {
        const off = (rnd(i) - .5) * 50 * (.5 + .5 * (1 - Math.abs(rnd(i + 9) - .5))), w = .6 + rnd(i + 3) * (i < 6 ? 5 : 2.6);
        const h = (34 + rnd(i + 5) * 52) * (.7 + .3 * Math.sin(f * (.08 + rnd(i + 7) * .1) + i * 2.1));
        const near = 1 - Math.min(1, Math.abs(off) / 26);
        const lg = c.createLinearGradient(0, base, 0, base - h);
        lg.addColorStop(0, `rgba(255,250,215,${.7 + .3 * near})`); lg.addColorStop(.4, `rgba(255,205,90,${.45 + .3 * near})`); lg.addColorStop(1, 'rgba(255,150,30,0)');
        c.fillStyle = lg; c.fillRect(cx + off - w / 2, base - h, w, h);
      }
      // chamas douradas nos pés (pontas que sobem e mudam de altura)
      const flame = (w, h, col, ph) => {
        c.beginPath(); c.moveTo(cx - w, base + 1);
        const n = 9;
        for (let i = 0; i <= n; i++) {
          const x = cx - w + (2 * w) * i / n, k = 1 - Math.abs(i - n / 2) / (n / 2) * .55;
          const tip = h * k * (.55 + .45 * Math.abs(Math.sin(f * .22 + i * 1.9 + ph)));
          c.lineTo(x - w / n * .5, base - tip); c.lineTo(x, base - tip * .35);
        }
        c.lineTo(cx + w, base + 1); c.closePath(); c.fillStyle = col; c.fill();
      };
      flame(22, 28, 'rgba(255,140,30,.5)', 0);
      flame(17, 21, 'rgba(255,200,70,.6)', 2);
      flame(10, 13, 'rgba(255,245,200,.7)', 4);
      // brasas e pedrinhas subindo
      for (let i = 0; i < 14; i++) {
        const life = 70 + rnd(i + 20) * 50, t = ((f + rnd(i + 30) * life) % life) / life;
        const x = cx + (rnd(i + 40) - .5) * 40 + Math.sin(t * 6 + i) * 2, y = base - t * (40 + rnd(i + 50) * 25);
        const a = Math.sin(Math.PI * t);
        if (i % 4 === 0) { c.globalCompositeOperation = 'source-over'; c.fillStyle = `rgba(40,30,50,${a * .8})`; c.beginPath(); c.moveTo(x, y - 1); c.lineTo(x + .9, y + .6); c.lineTo(x - .8, y + .5); c.closePath(); c.fill(); c.globalCompositeOperation = 'lighter'; }
        else if (!(typeof VFX !== 'undefined' && VFX.dot(c, x, y, '#ffb030', 4, a, i))) { c.fillStyle = `rgba(255,${210 + rnd(i) * 40 | 0},120,${a})`; c.fillRect(x - .25, y - .25, .8, .8); }
      }
      spiral(0, 30, 34, 1.6);
      spiral(Math.PI, 24, 46, 1.3);
    } else {
      spiral(0, 30, 34, 1.6);
      spiral(Math.PI, 24, 46, 1.3);
      // estrelinhas de 4 pontas piscando em volta
      for (let i = 0; i < 16; i++) {
        const per = 50 + rnd(i + 60) * 60, t = ((f + rnd(i + 70) * per) % per) / per;
        const x = cx + (rnd(i + 80 + Math.floor((f + rnd(i + 70) * per) / per) * 13) - .5) * 70;
        const y = base - 6 - rnd(i + 90 + Math.floor((f + rnd(i + 70) * per) / per) * 7) * 70;
        const s = (rnd(i + 100) < .35 ? 2 : 1.1) * Math.sin(Math.PI * t);
        star(x, y, s, .95);
      }
    }
    c.restore();
  },
  // Azul (pedido do usuário, imagem de referência): relâmpagos grandes em zigue-zague subindo
  // em volta, riscos de luz azul subindo do chão, chamas azuis nos pés, pedras flutuando e um
  // anel de luz no chão. front = faíscas e relâmpagos pequenos por cima do boneco.
  blueAura(c, p, X, Y, f, front) {
    const cx = X + p.w / 2, base = Y + p.h + 1, mid = base - p.h * .55;
    const rnd = k => { const s = Math.sin(k * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round'; c.lineJoin = 'round';
    // relâmpago: zigue-zague com galhos; muda de forma a cada poucos quadros
    const bolt = (x0, y0, x1, y1, seed, wide, steps) => boltPath(t => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t], seed, wide, steps);
    // relâmpago seguindo um caminho (t de 0 a 1); o zigue-zague é para os lados do caminho
    const boltPath = (P, seed, wide, steps) => {
      const pts = [P(0)];
      for (let i = 1; i < steps; i++) {
        const t = i / steps, [x, y] = P(t), [xa, ya] = P(Math.max(0, t - .01)), [xb, yb] = P(Math.min(1, t + .01));
        const dx = xb - xa, dy = yb - ya, L = Math.hypot(dx, dy) || 1, j = (rnd(seed + i * 3.7) - .5) * wide;
        pts.push([x - dy / L * j, y + dx / L * j]);
      }
      pts.push(P(1));
      const path = () => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const q of pts) c.lineTo(q[0], q[1]); };
      path(); c.strokeStyle = 'rgba(40,90,255,.35)'; c.lineWidth = 3.2; c.stroke();
      path(); c.strokeStyle = 'rgba(90,170,255,.8)'; c.lineWidth = 1.3; c.stroke();
      path(); c.strokeStyle = 'rgba(235,248,255,.95)'; c.lineWidth = .5; c.stroke();
      // galhos
      for (let i = 2; i < pts.length - 1; i += 2) {
        if (rnd(seed + i * 9.3) < .45) continue;
        const [bx, by] = pts[i], dir = rnd(seed + i * 2.2) < .5 ? -1 : 1, L = 4 + rnd(seed + i) * 7;
        const ex = bx + dir * L, ey = by - L * (.3 + rnd(seed + i * 4.4) * .6);
        c.beginPath(); c.moveTo(bx, by); c.lineTo((bx + ex) / 2 + dir * 1.5, (by + ey) / 2 + 1); c.lineTo(ex, ey);
        c.strokeStyle = 'rgba(120,190,255,.7)'; c.lineWidth = .8; c.stroke();
      }
    };
    const tick = Math.floor(f / 4);
    if (!front) {
      // brilho azul de fundo
      const g = c.createRadialGradient(cx, mid, 1, cx, mid, 42);
      g.addColorStop(0, 'rgba(90,160,255,.6)'); g.addColorStop(.45, 'rgba(40,90,255,.25)'); g.addColorStop(1, 'rgba(20,40,200,0)');
      c.fillStyle = g; c.fillRect(cx - 44, mid - 44, 88, 88);
      // anel de luz no chão
      c.save(); c.translate(cx, base); c.scale(1, .2);
      const gr = c.createRadialGradient(0, 0, 4, 0, 0, 30);
      gr.addColorStop(0, 'rgba(160,215,255,.65)'); gr.addColorStop(.7, 'rgba(60,130,255,.35)'); gr.addColorStop(1, 'rgba(30,70,255,0)');
      c.fillStyle = gr; c.fillRect(-30, -30, 60, 60);
      c.strokeStyle = `rgba(150,210,255,${.5 + .2 * Math.sin(f * .2)})`; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 24, 0, Math.PI * 2); c.stroke();
      c.restore();
      // riscos de luz azul subindo do chão (finos, muitos)
      for (let i = 0; i < 24; i++) {
        const off = (rnd(i + 200) - .5) * 46, w = .5 + rnd(i + 210) * (i < 5 ? 3.5 : 1.6);
        const h = (26 + rnd(i + 220) * 44) * (.65 + .35 * Math.sin(f * (.1 + rnd(i + 230) * .12) + i * 1.7));
        const near = 1 - Math.min(1, Math.abs(off) / 24);
        const lg = c.createLinearGradient(0, base, 0, base - h);
        lg.addColorStop(0, `rgba(200,235,255,${.55 + .35 * near})`); lg.addColorStop(.4, `rgba(70,140,255,${.4 + .3 * near})`); lg.addColorStop(1, 'rgba(30,60,255,0)');
        c.fillStyle = lg; c.fillRect(cx + off - w / 2, base - h, w, h);
      }
      // chamas azuis nos pés
      const flame = (w, h, col, ph) => {
        c.beginPath(); c.moveTo(cx - w, base + 1);
        const n = 10;
        for (let i = 0; i <= n; i++) {
          const x = cx - w + (2 * w) * i / n, k = 1 - Math.abs(i - n / 2) / (n / 2) * .5;
          const tip = h * k * (.5 + .5 * Math.abs(Math.sin(f * .25 + i * 2.3 + ph)));
          c.lineTo(x - w / n * .5, base - tip); c.lineTo(x, base - tip * .3);
        }
        c.lineTo(cx + w, base + 1); c.closePath(); c.fillStyle = col; c.fill();
      };
      flame(22, 26, 'rgba(40,90,255,.5)', 0);
      flame(16, 19, 'rgba(90,170,255,.6)', 2);
      flame(9, 12, 'rgba(220,245,255,.7)', 4);
      // relâmpagos que sobem e voltam para baixo em volta do boneco (pedido do usuário):
      // arcos por cima da cabeça e laços dos lados
      {
        // arco grande por cima da cabeça, de um lado ao outro
        for (let i = 0; i < 2; i++) {
          if (rnd(tick * 7 + i * 31) < .15) continue;
          const R = 15 + rnd(tick * 2 + i * 5) * 9 + i * 5, H = 40 + rnd(tick * 3 + i * 7) * 16 + i * 6, dir = (tick + i) % 2 ? 1 : -1;
          boltPath(t => [cx - dir * R * Math.cos(Math.PI * t), base - 2 - H * Math.sin(Math.PI * t)], tick * 17 + i * 101, 7, 14);
        }
        // laços dos lados: sobem e descem de novo no chão
        for (let i = 0; i < 4; i++) {
          if (rnd(tick * 5 + i * 47) < .2) continue;
          const side = i % 2 ? 1 : -1, a = 9 + rnd(i + 300) * 5 + (i > 1 ? 7 : 0), w = 9 + rnd(tick + i * 13) * 8, H = 22 + rnd(tick * 3 + i) * 22;
          boltPath(t => [cx + side * (a + w * t), base - 2 - H * Math.sin(Math.PI * t)], tick * 29 + i * 61, 6, 10);
        }
      }
      // pedras flutuando
      c.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 8; i++) {
        const per = 120 + rnd(i + 400) * 80, t = ((f + rnd(i + 410) * per) % per) / per;
        const side = i % 2 ? 1 : -1, x = cx + side * (16 + rnd(i + 420) * 16), y = base - 4 - t * 46;
        const a = Math.sin(Math.PI * t), s = 1.2 + rnd(i + 430) * 1.6;
        c.fillStyle = `rgba(28,26,44,${a})`; c.beginPath(); c.moveTo(x, y - s * .7); c.lineTo(x + s * .6, y + s * .4); c.lineTo(x - s * .6, y + s * .5); c.closePath(); c.fill();
        c.strokeStyle = `rgba(90,110,170,${a * .8})`; c.lineWidth = .4; c.beginPath(); c.moveTo(x - s * .5, y + s * .3); c.lineTo(x, y - s * .6); c.stroke();
      }
    } else {
      // faíscas e relâmpagos pequenos passando por cima do corpo
      for (let i = 0; i < 2; i++) {
        if (rnd(tick * 5 + i * 77) < .5) continue;
        const x0 = cx + (rnd(tick + i * 9) - .5) * 14, y0 = base - 2 - rnd(tick * 2 + i) * 8;
        bolt(x0, y0, x0 + (rnd(tick * 3 + i) - .5) * 14, y0 - 12 - rnd(tick + i * 5) * 12, tick * 23 + i * 57, 6, 4);
      }
      for (let i = 0; i < 10; i++) {
        const life = 30 + rnd(i + 500) * 30, t = ((f + rnd(i + 510) * life) % life) / life;
        const x = cx + (rnd(i + 520 + Math.floor((f + rnd(i + 510) * life) / life)) - .5) * 40, y = base - 2 - t * 40;
        if (!(typeof VFX !== 'undefined' && VFX.dot(c, x, y, '#5ab0ff', 4, Math.sin(Math.PI * t), i))) { c.fillStyle = `rgba(190,230,255,${Math.sin(Math.PI * t)})`; c.fillRect(x - .3, y - .3, .7, .7); }
      }
    }
    c.restore();
  },
  // Instinto Superior + Kaioken (imagem do usuário): torre de labaredas prateadas abrindo em V para cima,
  // cheia de estilhaços escuros voando, relâmpagos brancos, energia vermelha saindo do corpo (riscos,
  // faíscas e um raio vermelho por cima) e o contorno colado no boneco pulsando vermelho/branco.
  kaiokenAura(c, p, X, Y, f, front) {
    const cx = X + p.w / 2, base = Y + p.h + 1, mid = base - p.h * .5;
    const rnd = k => { const s = Math.sin(k * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
    const pul = .5 + .5 * Math.sin(f * .2); // pulsação do contorno (vermelho <-> branco)
    const H = 78, W = 40; // altura da torre e meia-largura no topo
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round'; c.lineJoin = 'round';
    // caminho de uma labareda: nasce no pé, sobe abrindo para o lado (V) e ondulando
    const tongue = (i, seed) => {
      const side = rnd(i + seed) < .5 ? -1 : 1, x0 = rnd(i + seed + 1) * 9, sp = .35 + rnd(i + seed + 2) * .65, ph = rnd(i + seed + 3) * 6.28;
      const hh = H * (.55 + .45 * rnd(i + seed + 4)) * (.85 + .15 * Math.sin(f * .13 + ph));
      return u => [cx + side * (x0 + Math.pow(u, 1.25) * W * sp) + Math.sin(u * 7 + f * .16 + ph) * 2.2 * u, base - 1 - u * hh];
    };
    const vbody = (k, col, ph) => {
      const n = 12, L = [], R = [];
      for (let j = 0; j <= n; j++) {
        const u = j / n, w = 5 + Math.pow(u, 1.15) * W * k, jl = Math.sin(f * .21 + j * 2.3 + ph) * 3 * u, jr = Math.sin(f * .19 + j * 1.7 + ph + 2) * 3 * u;
        L.push([cx - w + jl, base - u * H * k * .8]); R.push([cx + w + jr, base - u * H * k * .8]);
      }
      c.beginPath(); c.moveTo(L[0][0], L[0][1]);
      for (const q of L) c.lineTo(q[0], q[1]);
      // topo: línguas de fogo subindo
      const m = 9, xl = L[n][0], xr = R[n][0], yt = L[n][1];
      for (let j = 1; j < m * 2; j++) {
        const x = xl + (xr - xl) * j / (m * 2), tip = j % 2 === 1, h = tip ? H * k * (.12 + .22 * Math.abs(Math.sin(f * .17 + j * 1.9 + ph))) * (1 - Math.abs(j / m - 1) * .5) : 0;
        c.lineTo(x, yt - h + (tip ? 0 : 4));
      }
      for (let j = n; j >= 0; j--) c.lineTo(R[j][0], R[j][1]);
      c.closePath(); c.fillStyle = col; c.fill();
    };
    const strokePath = (P, u0, u1, n) => { c.beginPath(); for (let k = 0; k <= n; k++) { const [x, y] = P(u0 + (u1 - u0) * k / n); k ? c.lineTo(x, y) : c.moveTo(x, y); } };
    // relâmpago em zigue-zague ao longo de um caminho
    const bolt = (P, seed, wide, steps, core, glow) => {
      const pts = [];
      for (let k = 0; k <= steps; k++) {
        const [x, y] = P(k / steps), j = k && k < steps ? (rnd(seed + k * 3.7) - .5) * wide : 0;
        pts.push([x + j, y + j * .3]);
      }
      const path = () => { c.beginPath(); pts.forEach((q, k) => k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); };
      path(); c.strokeStyle = glow; c.lineWidth = 2.6; c.stroke();
      path(); c.strokeStyle = core; c.lineWidth = .7; c.stroke();
    };
    // estilhaço escuro (losango comprido com borda clara), girando
    const shard = (x, y, s, ang, a) => {
      c.save(); c.translate(x, y); c.rotate(ang);
      c.beginPath(); c.moveTo(0, -s * 1.6); c.lineTo(s * .55, 0); c.lineTo(0, s * 1.2); c.lineTo(-s * .5, 0); c.closePath();
      c.fillStyle = 'rgba(22,18,30,' + a + ')'; c.fill();
      c.strokeStyle = 'rgba(150,150,185,' + (a * .6) + ')'; c.lineWidth = .4; c.stroke();
      c.restore();
    };
    const shards = (n, seed, a0) => {
      c.globalCompositeOperation = 'source-over';
      for (let i = 0; i < n; i++) {
        const per = 60 + rnd(i + seed) * 70, t = ((f + rnd(i + seed + 1) * per) % per) / per, cyc = Math.floor((f + rnd(i + seed + 1) * per) / per);
        const side = rnd(cyc * 3.1 + i + seed) < .5 ? -1 : 1, sp = .2 + rnd(cyc * 5.7 + i + seed) * .9;
        const x = cx + side * (4 + Math.pow(t, 1.1) * W * 1.15 * sp), y = base - 4 - t * H * (.5 + .5 * rnd(cyc + i + seed + 9)) + Math.sin(t * 3.14) * 4;
        const s = 1.2 + rnd(i + seed + 7) * 2.4, a = Math.min(1, Math.sin(Math.PI * t) * 1.6) * a0;
        shard(x, y, s, side * (.4 + t * 2.5) + rnd(i + seed) * 3, a);
      }
      c.globalCompositeOperation = 'lighter';
    };
    if (!front) {
      // brilho prateado alto atrás de tudo
      c.save(); c.translate(cx, base - H * .42); c.scale(1, 1.6);
      const g = c.createRadialGradient(0, 0, 2, 0, 0, W * 1.25);
      g.addColorStop(0, 'rgba(230,230,255,.42)'); g.addColorStop(.55, 'rgba(160,155,210,.18)'); g.addColorStop(1, 'rgba(110,90,170,0)');
      c.fillStyle = g; c.fillRect(-W * 1.3, -W * 1.3, W * 2.6, W * 2.6); c.restore();
      // chão iluminado
      c.save(); c.translate(cx, base); c.scale(1, .2);
      const gr = c.createRadialGradient(0, 0, 3, 0, 0, W * 1.3);
      gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(.4, 'rgba(210,205,245,.35)'); gr.addColorStop(1, 'rgba(170,170,230,0)');
      c.fillStyle = gr; c.fillRect(-W * 1.3, -W * 1.3, W * 2.6, W * 2.6); c.restore();
      // corpo da labareda em V, em camadas
      vbody(1.05, 'rgba(150,145,205,.16)', 0);
      vbody(.85, 'rgba(200,200,240,.16)', 2);
      vbody(.6, 'rgba(235,235,255,.18)', 4);
      vbody(.35, 'rgba(255,255,255,.22)', 6);
      // labaredas curtas tremulando por todo o volume
      for (let i = 0; i < 46; i++) {
        const per = 18 + rnd(i + 1100) * 16, cyc = Math.floor((f + rnd(i + 1110) * per) / per), t = ((f + rnd(i + 1110) * per) % per) / per;
        const u = rnd(cyc * 3.3 + i + 1120), side = rnd(cyc * 1.7 + i) < .5 ? -1 : 1, w = (5 + Math.pow(u, 1.15) * W) * rnd(cyc * 2.9 + i + 1130);
        const x = cx + side * w, y = base - u * H * .8 - t * 10, len = 6 + rnd(i + 1140) * 8, a = Math.sin(Math.PI * t) * (1 - u * .4);
        const ex = x + side * len * (.15 + u * .35), ey = y - len;
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - side * 2, y - len * .5, ex, ey);
        c.strokeStyle = 'rgba(180,180,235,' + (a * .25) + ')'; c.lineWidth = 3; c.stroke();
        c.strokeStyle = 'rgba(255,255,255,' + (a * .8) + ')'; c.lineWidth = .9; c.stroke();
      }
      // labaredas longas: cada uma corre de baixo para cima pelo seu caminho
      for (let i = 0; i < 26; i++) {
        const P = tongue(i, 700), per = 30 + rnd(i + 760) * 26, t = ((f + rnd(i + 770) * per) % per) / per;
        const u0 = Math.max(0, t * 1.2 - .45), u1 = Math.min(1, t * 1.2), a = Math.sin(Math.PI * t);
        strokePath(P, u0, u1, 7);
        c.strokeStyle = 'rgba(170,170,225,' + (a * .22) + ')'; c.lineWidth = 4.5 - u1 * 2.5; c.stroke();
        c.strokeStyle = 'rgba(250,250,255,' + (a * .85) + ')'; c.lineWidth = 1.5 - u1 * .9; c.stroke();
      }
      // relâmpagos brancos subindo dentro da torre (mudam de forma a cada poucos quadros)
      const tick = Math.floor(f / 5);
      for (let i = 0; i < 4; i++) {
        if (rnd(tick * 7 + i) < .35) continue;
        bolt(tongue(tick * 3 + i, 40), tick * 13 + i * 31, 6, 11, 'rgba(255,255,255,.95)', 'rgba(190,190,240,.35)');
      }
      // energia vermelha atrás do corpo (pintada por cima do branco, para o vermelho não sumir)
      c.globalCompositeOperation = 'source-over';
      const rg = c.createRadialGradient(cx, mid - 4, 1, cx, mid - 4, 30);
      rg.addColorStop(0, 'rgba(235,20,40,' + (.5 + .2 * pul) + ')'); rg.addColorStop(.45, 'rgba(200,0,35,' + (.22 + .1 * pul) + ')'); rg.addColorStop(1, 'rgba(160,0,30,0)');
      c.fillStyle = rg; c.fillRect(cx - 32, mid - 36, 64, 64);
      // riscos vermelhos saindo do corpo (para cima e para os lados)
      for (let i = 0; i < 24; i++) {
        const per = 14 + rnd(i + 500) * 14, cyc = Math.floor((f + rnd(i + 510) * per) / per), t = ((f + rnd(i + 510) * per) % per) / per;
        const ang = -Math.PI / 2 + (rnd(cyc * 4.3 + i) - .5) * Math.PI * 1.5, r0 = 5 + t * 14, r1 = r0 + 6 + rnd(cyc + i) * 14;
        const a = Math.sin(Math.PI * t);
        c.beginPath(); c.moveTo(cx + Math.cos(ang) * r0, mid + Math.sin(ang) * r0 * 1.2); c.lineTo(cx + Math.cos(ang) * r1, mid + Math.sin(ang) * r1 * 1.2);
        c.strokeStyle = 'rgba(230,20,45,' + (a * .45) + ')'; c.lineWidth = 2; c.stroke();
        c.strokeStyle = 'rgba(255,70,80,' + (a * .95) + ')'; c.lineWidth = .7; c.stroke();
      }
      c.globalCompositeOperation = 'lighter';
      // raio vermelho por cima do boneco, de vez em quando
      if (rnd(Math.floor(f / 6) * 3.3) < .55) {
        const sd = Math.floor(f / 6) * 17, s0 = rnd(sd) < .5 ? -1 : 1, x1 = cx + s0 * (8 + rnd(sd + 1) * 14), y1 = base - H * (.5 + rnd(sd + 2) * .35);
        bolt(u => [cx + (x1 - cx) * u, mid - 6 + (y1 - mid + 6) * u], sd, 5, 9, 'rgba(255,150,150,.95)', 'rgba(255,20,40,.45)');
      }
      // estilhaços escuros voando dentro da aura
      shards(38, 800, .95);
      // contorno colado no boneco (pulsa vermelho <-> branco)
      c.globalCompositeOperation = 'source-over';
      this.redOutline(c, p, X, Y, pul);
    } else {
      // algumas labaredas e estilhaços passam na frente do corpo
      for (let i = 0; i < 8; i++) {
        const P = tongue(i, 900), per = 28 + rnd(i + 960) * 20, t = ((f + rnd(i + 970) * per) % per) / per;
        strokePath(P, Math.max(0, t * 1.2 - .4), Math.min(1, t * 1.2), 6);
        c.strokeStyle = 'rgba(245,245,255,' + (Math.sin(Math.PI * t) * .45) + ')'; c.lineWidth = .9; c.stroke();
      }
      shards(6, 990, .9);
      // faíscas vermelhas e brancas em volta do corpo
      for (let i = 0; i < 10; i++) {
        const per = 24 + rnd(i + 1000) * 24, cyc = Math.floor((f + rnd(i + 1010) * per) / per), t = ((f + rnd(i + 1010) * per) % per) / per;
        const x = cx + (rnd(cyc * 7 + i + 1020) - .5) * 30, y = mid + 8 - t * 26 - rnd(cyc + i + 1030) * 10, a = Math.sin(Math.PI * t);
        const col = i % 3 ? '#ff3040' : '#ffffff';
        if (!(typeof VFX !== 'undefined' && VFX.dot(c, x, y, col, 4, a, i))) { c.fillStyle = col; c.globalAlpha = a; c.beginPath(); c.arc(x, y, .6, 0, 6.3); c.fill(); c.globalAlpha = 1; }
      }
    }
    c.restore();
  },
  // silhueta do quadro atual do boneco (vermelha e branca), desenhada em volta para virar contorno fino
  redSil: new WeakMap(), whiteSil: new WeakMap(),
  redOutline(c, p, X, Y, pul) {
    if (typeof Hero === 'undefined' || !Hero.hasAnim(CLS)) return;
    const Q = Hero.animFrame(CLS, p, false); if (!Q || !Q.cv) return;
    const sil = (M, col) => {
      let R = M.get(Q.cv);
      if (!R) {
        R = document.createElement('canvas'); R.width = Q.w; R.height = Q.h;
        const g = R.getContext('2d'); g.drawImage(Q.cv, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, Q.w, Q.h);
        M.set(Q.cv, R);
      }
      return R;
    };
    const R = sil(this.redSil, '#ff2a2a'), Wh = sil(this.whiteSil, '#ffffff');
    c.save();
    c.translate(Math.round((X + p.w / 2) * 2) / 2, Math.round(Y * 2) / 2);
    if (p.facing < 0) c.scale(-1, 1);
    c.scale(.5, .5);
    const ox = -Q.ax, oy = 28 - (Q.ay + 1);
    // linha fina (1 meio-pixel) + halo bem leve; pulsa do vermelho para o branco
    const ring = (im, alpha, d, n) => { c.globalAlpha = alpha; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; c.drawImage(im, ox + Math.cos(a) * d, oy + Math.sin(a) * d); } };
    ring(R, (.25 + .1 * pul) * (1 - pul), 1.6 + .6 * pul, 8);
    ring(Wh, (.25 + .1 * pul) * pul, 1.6 + .6 * pul, 8);
    ring(R, 1 - pul, 1, 8);
    ring(Wh, pul, 1, 8);
    c.restore();
  },
  aura(c, p, X, Y, f) {
    if (!(S.transformLv || 0)) return this.goldAura(c, p, X, Y, f, false);
    if (S.transformLv === 3) return this.kaiokenAura(c, p, X, Y, f, false);
    if (S.transformLv === 1) return this.blueAura(c, p, X, Y, f, false);
    const cx = X + p.w / 2, base = Y + p.h + 1, A = Transform.cur().aura, big = [1, 1.8, 2.2, 1.1][S.transformLv || 0], gs = [1, 1.5, 2, 1][S.transformLv || 0] /* pedidos do usuário: Azul 1,5x, Instinto Superior 2x */, K = Transform.cur().kaio;
    c.save();
    c.globalCompositeOperation = 'lighter';
    // brilho de fundo
    const g = c.createRadialGradient(cx, base - 9 * gs, 1, cx, base - 9 * gs, 20 * gs);
    g.addColorStop(0, `rgba(${A[3]},.55)`); g.addColorStop(.6, `rgba(${A[4]},.22)`); g.addColorStop(1, `rgba(${A[0]},0)`);
    c.fillStyle = g; c.fillRect(cx - 22 * gs, base - 34 * gs, 44 * gs, 38 * gs);
    // chamas subindo em volta do corpo
    const flame = (col, w, h, ph, line) => {
      c.beginPath(); c.moveTo(cx - w, base);
      const n = 7;
      for (let i = 0; i <= n; i++) {
        const x = cx - w + (2 * w) * i / n;
        const tip = h * (.6 + .4 * Math.abs(Math.sin(f * .25 + i * 1.7 + ph)));
        c.lineTo(x - w / n / 2, base - tip * (1 - Math.abs(i - n / 2) / n));
        c.lineTo(x, base - tip * .55);
      }
      c.lineTo(cx + w, base);
      if (line) { c.strokeStyle = col; c.lineWidth = line; c.stroke(); } else { c.fillStyle = col; c.closePath(); c.fill(); }
    };
    flame(`rgba(${A[0]},.45)`, 12 * big, 30 * big, 0);
    flame(`rgba(${A[1]},.55)`, 9 * big, 24 * big, 2);
    flame(`rgba(${A[2]},.5)`, 5 * big, 16 * big, 4);
    // Kaioken: por cima da aura prateada (igual à do Instinto Superior), uma chama vermelha maior pulsando
    if (K) {
      const pul = 1 + .1 * Math.sin(f * .3);
      // alterna devagar entre vermelho e branco (m = 0 vermelho, 1 branco)
      const m = .5 + .5 * Math.sin(f * .07), mix = (a, b) => Math.round(a + (b - a) * m);
      const KC = `255,${mix(30, 255)},${mix(30, 255)}`, K2 = `255,${mix(110, 255)},${mix(90, 255)}`;
      c.globalCompositeOperation = 'source-over';
      const gk = c.createRadialGradient(cx, base - 14, 2, cx, base - 14, 30 * pul);
      gk.addColorStop(0, `rgba(${KC},0)`); gk.addColorStop(.55, `rgba(${KC},.12)`); gk.addColorStop(1, `rgba(${KC},0)`);
      c.fillStyle = gk; c.fillRect(cx - 32, base - 50, 64, 54);
      // véu vermelho translúcido (a aura prateada continua aparecendo por baixo) com contorno forte
      flame(`rgba(${KC},.2)`, 19 * pul, 48 * pul, 1);
      flame(`rgba(${KC},.85)`, 19 * pul, 48 * pul, 1, 1.2);
      flame(`rgba(${K2},.12)`, 16 * pul, 42 * pul, 3.5);
      flame(`rgba(${K2},.6)`, 16 * pul, 42 * pul, 3.5, .8);
      c.globalCompositeOperation = 'lighter';
    }
    // faíscas elétricas de vez em quando
    if (f % (S.transformLv ? 5 : 9) < 2) {
      c.strokeStyle = '#ffffff'; c.lineWidth = .6; c.beginPath();
      let x = cx + (Math.random() - .5) * 16 * gs, y = base - 4 - Math.random() * 20 * gs; c.moveTo(x, y);
      for (let i = 0; i < 3; i++) { x += (Math.random() - .5) * 6; y -= 2 + Math.random() * 3; c.lineTo(x, y); }
      c.stroke();
    }
    c.restore();
  },
});

// ---------- Tarasca Dourada (Nv 54) ----------
Object.assign(Art, {
  tarasca(c, b, X, Y, frame) {
    const fl = b.flash > 0;
    const wind = (b.state === 'quakeWind' || b.state === 'rockWind' || b.state === 'slamWind' || b.state === 'rollWind') && Math.floor(frame / 3) % 2 === 0;
    c.save();
    c.translate(Math.round(X + b.w / 2), Math.round(Y));
    if (b.facing < 0) c.scale(-1, 1);
    const P = (col, x, y, w = 1, h = 1) => { c.fillStyle = fl ? '#ffffff' : wind ? '#fff2b0' : col; c.fillRect(x, y, w, h); };
    const O = '#1a1006', G0 = '#8a5a10', G1 = '#d8a020', G2 = '#ffd84a', G3 = '#fff0a0', B0 = '#c8a060', B1 = '#f0d890';
    // espinho em degraus (ponta para cima)
    const spike = (x, y, h, w = 5) => {
      for (let i = 0; i < h; i++) { const ww = Math.max(1, Math.round(w * (1 - i / h))); P(O, x - Math.floor(ww / 2) - 1, y - i, ww + 2, 1); }
      for (let i = 0; i < h - 1; i++) { const ww = Math.max(1, Math.round((w - 1) * (1 - i / h))); P(i > h - 3 ? G3 : G1, x - Math.floor(ww / 2), y - i, ww, 1); }
    };
    if (b.state === 'charge' || b.state === 'rollWind' || b.rolled) {
      // enrolada: bola de casco com espinhos girando
      const r = 12, cy = b.h - r - 1, rot = b.state === 'charge' ? frame * .35 : frame * .05;
      for (let k = 0; k < 8; k++) {
        const a = rot + k * Math.PI / 4, sx = Math.cos(a) * (r + 3), sy = cy + Math.sin(a) * (r + 3);
        P(O, sx - 2, sy - 2, 4, 4); P(G2, sx - 1, sy - 1, 2, 2);
      }
      c.fillStyle = fl ? '#ffffff' : O; c.beginPath(); c.arc(0, cy, r + 1, 0, Math.PI * 2); c.fill();
      c.fillStyle = fl ? '#ffffff' : G0; c.beginPath(); c.arc(0, cy, r, 0, Math.PI * 2); c.fill();
      c.fillStyle = fl ? '#ffffff' : G1; c.beginPath(); c.arc(-1, cy - 1, r - 2, 0, Math.PI * 2); c.fill();
      for (let k = 0; k < 3; k++) { const a = rot + k * 2.1; P(G0, Math.cos(a) * 6 - 1, cy + Math.sin(a) * 6 - 1, 3, 3); }
      P(G3, -6, cy - 8, 3, 2);
      if (b.state === 'stun') { P('#3a1a08', -3, cy - 2, 2, 2); P('#3a1a08', 2, cy - 2, 2, 2); }
      c.restore(); return;
    }
    const step = Math.abs(b.vx) > .1 ? Math.floor(frame / 10) % 2 : 0;
    const raise = b.state === 'slamWind' || b.state === 'quakeWind';
    // cauda com espinhos
    P(O, -27, 24, 9, 7); P(G0, -26, 25, 8, 5); P(G1, -26, 25, 7, 2); spike(-25, 23, 4, 3);
    // pernas grossas com garras
    P(O, -17, 29 - step, 11, 11 + step); P(G0, -16, 30 - step, 9, 10 + step); P(G1, -16, 30 - step, 3, 8);
    P(O, 6, 29 - (1 - step), 11, 11 + (1 - step)); P(G0, 7, 30 - (1 - step), 9, 10 + (1 - step)); P(G1, 7, 30 - (1 - step), 3, 8);
    P(G3, -17, 38, 2, 2); P(G3, -13, 38, 2, 2); P(G3, 14, 38, 2, 2); P(G3, 17, 38, 2, 2);
    // corpo/casco
    P(O, -21, 12, 38, 22); P(G0, -20, 13, 36, 20); P(G1, -19, 13, 33, 14); P(G2, -17, 14, 20, 3); P(G3, -15, 14, 6, 1);
    // placas do casco
    P(G0, -12, 17, 1, 9); P(G0, -3, 16, 1, 10); P(G0, 6, 17, 1, 8); P(G0, -18, 26, 30, 1);
    // barriga clara com faixas
    P(O, 2, 21, 16, 13); P(B0, 3, 22, 14, 11); P(B1, 4, 22, 12, 3);
    P(B0, 4, 26, 12, 1); P(B0, 4, 29, 12, 1);
    // espinhos do casco
    spike(-15, 12, 8); spike(-7, 11, 10, 6); spike(1, 11, 9); spike(8, 12, 7, 4); spike(-20, 15, 6, 4);
    // braço da frente (sobe no aviso)
    const ay = raise ? -7 : 0;
    P(O, 15, 19 + ay, 8, 12); P(G0, 16, 20 + ay, 6, 10); P(G1, 16, 20 + ay, 2, 9);
    P(G3, 16, 30 + ay, 2, 2); P(G3, 20, 30 + ay, 2, 2);
    // cabeça grande com chifres
    P(O, 6, 2, 22, 18); P(G1, 7, 3, 20, 16); P(G2, 8, 3, 14, 4); P(G3, 10, 3, 5, 1);
    P(G0, 7, 15, 20, 4);
    spike(10, 2, 7, 4); spike(17, 1, 9, 5); spike(23, 3, 6, 3);
    // olho bravo
    const blink = Math.floor(frame / 90) % 12 === 0;
    P(O, 18, 7, 6, 4); P(blink ? G0 : '#ff4a1a', 19, 8, 4, 2); P(G0, 17, 6, 8, 1); if (!blink) P('#fff2b0', 21, 8, 1, 1);
    // focinho e boca (abre no aviso)
    const mouth = raise || b.state === 'rockWind';
    P(O, 22, 12, 8, mouth ? 8 : 6); P(G1, 23, 13, 6, mouth ? 3 : 4);
    if (mouth) { P('#5a1a08', 23, 16, 6, 3); P(G3, 24, 16, 1, 2); P(G3, 27, 16, 1, 2); }
    P(O, 27, 13, 1, 1);
    c.restore();
  },
});

// ---------- criatura dourada e Fragmento Dourado ----------
Object.assign(Art, {
  rareAura(c, e, X, Y, frame) {
    const cx = X + e.w / 2, cy = Y + e.h / 2, r = Math.max(e.w, e.h) * .9 + 3 + Math.sin(frame * .12) * 1.5;
    const g = c.createRadialGradient(cx, cy, 1, cx, cy, r);
    const R = RARE_TYPES[e.rare] || RARE_TYPES.ouro;
    g.addColorStop(0, `rgba(${R.glow[0]},.6)`); g.addColorStop(.6, `rgba(${R.glow[1]},.28)`); g.addColorStop(1, `rgba(${R.glow[1]},0)`);
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
    // coroinha flutuando acima
    const y0 = Math.round(Y - 7 + Math.sin(frame * .1) * 1);
    c.fillStyle = R.crown[0]; c.fillRect(Math.round(cx) - 3, y0 - .5, 6, 3.5);
    c.fillStyle = R.crown[1]; c.fillRect(Math.round(cx) - 2.5, y0 + 1, 5, 1.5);
    c.fillRect(Math.round(cx) - 2.5, y0, 1, 1); c.fillRect(Math.round(cx) - .5, y0 - .5, 1, 1.5); c.fillRect(Math.round(cx) + 1.5, y0, 1, 1);
    c.fillStyle = '#ffffff'; c.fillRect(Math.round(cx) - .5, y0 + 1, .5, .5);
  },
  goldCoin(c, X, Y, frame) {
    Art.grid(c, COIN_SPR, Math.round(X * 2), Math.round(Y * 2), GOLD_COIN_PAL);
    if (Math.floor(frame / 5) % 3 === 0) { c.fillStyle = '#ffffff'; c.fillRect(Math.round(X * 2) / 2 + .5, Math.round(Y * 2) / 2, .5, .5); }
  },
});
