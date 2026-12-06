'use strict';
// ============================================================
//  Cenários modernizados (Etapa 1): fundo em camadas detalhadas,
//  chão/paredes/plataformas com volume e decoração por área.
//  Substitui Art.buildBg e Art.buildTiles. Para voltar ao visual
//  antigo, basta tirar a tag deste arquivo do index.html.
// ============================================================

const Scenery = {
  // ---------- cores ----------
  rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); },
  hex(c) { return '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); },
  mix(a, b, t) { const A = this.rgb(a), B = this.rgb(b); return this.hex(A.map((v, i) => v + (B[i] - v) * t)); },
  rgba(h, a) { const c = this.rgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; },

  // estilo de cada área: tipo de paisagem e paleta do chão
  STYLES: {
    forest: { flora: 'forest', grass: ['#21461a', '#3a7426', '#5ea33a', '#9ad860'], dirt: ['#3c2a18', '#2c1d10', '#4e3620', '#170f08'], wood: ['#3a2414', '#5a3b22', '#7a5232'], light: '#d8ffb0', mist: '#9ad4a8', decor: 'forest' },
    roots: { flora: 'forest', roots: true, grass: ['#1f4318', '#376e24', '#579a36', '#8ccf58'], dirt: ['#3a2616', '#2a1a0e', '#4c321c', '#150d06'], wood: ['#3a2414', '#5a3b22', '#7a5232'], light: '#e8ffb8', mist: '#8cc89c', decor: 'forest' },
    canopy: { flora: 'canopy', grass: ['#26501c', '#43862c', '#68b43e', '#b0ea70'], dirt: ['#3e2c18', '#2e1f10', '#524026', '#1a1209'], wood: ['#44301a', '#664826', '#8a6436'], light: '#f0ffc0', mist: '#b4e8b8', decor: 'forest' },
    ruins: { flora: 'ruins', stone: true, grass: ['#2a3e2a', '#3e5e3a', '#5e8a4e', '#9ac080'], dirt: ['#3a3646', '#2a2734', '#4e4a5e', '#16141c'], wood: ['#4a4658', '#625e74', '#8a86a0'], light: '#e0d8ff', mist: '#b8b0e0', decor: 'ruins' },
    cave: { flora: 'cave', grass: ['#14403a', '#1e6458', '#2e9480', '#6ad8c0'], dirt: ['#1e2c2c', '#141e1e', '#2c3e3c', '#0a1010'], wood: ['#2a3434', '#3e4c4a', '#5a6a66'], light: '#a0fff0', mist: '#6ac8b8', decor: 'cave', glow: '#5af0d0' },
    lair: { flora: 'forest', grass: ['#3a3418', '#5a4e22', '#82702e', '#c0a850'], dirt: ['#3e2216', '#2c160e', '#56301e', '#170a06'], wood: ['#3a1e12', '#5a2e1a', '#7a4426'], light: '#ffc890', mist: '#c89070', decor: 'lair' },
    sky: { flora: 'sky', grass: ['#3a6a2a', '#58963a', '#82c44e', '#c8f08a'], dirt: ['#5a4a36', '#463826', '#74604a', '#2a2016'], wood: ['#5a4430', '#7a5e40', '#a08058'], light: '#ffffff', mist: '#d8eaff', decor: 'sky' },
    crystal: { flora: 'crystal', grass: ['#1a4a4e', '#2a7478', '#44a8aa', '#8ef0e8'], dirt: ['#1c3036', '#122228', '#28424a', '#0a1418'], wood: ['#2a4248', '#3e5c64', '#5a8088'], light: '#c0fff8', mist: '#7ad8e0', decor: 'crystal', glow: '#8af8ff' },
    swamp: { flora: 'swamp', grass: ['#2a3214', '#40481c', '#5e6a28', '#94a048'], dirt: ['#2a2a18', '#1c1c10', '#3a3a22', '#0e0e08'], wood: ['#2e2a18', '#443e22', '#5e5630'], light: '#d8e8a0', mist: '#7a8a5a', decor: 'swamp' },
    amber: { flora: 'cave', grass: ['#4a2e0c', '#7a4a12', '#b0701c', '#f0b04a'], dirt: ['#3e2410', '#2c180a', '#58361a', '#160c04'], wood: ['#4a2e14', '#6a4420', '#906030'], light: '#ffd890', mist: '#d89a50', decor: 'amber', glow: '#ffb040' },
    citadel: { flora: 'ruins', stone: true, grass: ['#24302c', '#34463e', '#4e665a', '#82a08e'], dirt: ['#2c3038', '#1e2128', '#3e4450', '#101216'], wood: ['#3a3e48', '#525866', '#727a8a'], light: '#d0e0ff', mist: '#8a98b8', decor: 'ruins' },
    void: { flora: 'void', grass: ['#2a1640', '#42225e', '#64348a', '#a870e0'], dirt: ['#1e1428', '#140d1c', '#2c1e3a', '#08050c'], wood: ['#2a1e38', '#3e2c52', '#5a4274'], light: '#e0c0ff', mist: '#8a60c0', decor: 'void', glow: '#c080ff' },
  },
  ROOM_STYLE: {
    clareira: 'forest', trilha: 'roots', santuario: 'ruins', abismo: 'cave', covil: 'lair', copa: 'canopy',
    ventos: 'sky', ruinas: 'ruins', cristal: 'crystal', pantano: 'swamp', ambar: 'amber', cidadela: 'citadel', trono: 'void',
    arena_guardiao: 'lair', arena_rainha: 'ruins', arena_raiz: 'roots', arena_grilo: 'sky', arena_imperatriz: 'amber', arena_colosso: 'amber', arena_tarasca: 'amber',
  },
  style(id) { return this.STYLES[this.ROOM_STYLE[id]] || this.STYLES.forest; },

  // ---------- primitivas de pintura ----------
  // copa de folhagem: aglomerado de bolhas com sombra embaixo e luz no alto à esquerda
  foliage(g, cx, cy, r, cols, seed) {
    const [dk, md, lt] = cols, n = 5 + Math.floor(r / 4);
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = hash(i, 1, seed) * Math.PI * 2, d = hash(i, 2, seed) * r * .7;
      pts.push([cx + Math.cos(a) * d * 1.3, cy + Math.sin(a) * d * .7, r * (.35 + hash(i, 3, seed) * .3)]);
    }
    g.fillStyle = dk; for (const [x, y, s] of pts) { g.beginPath(); g.arc(x + 1, y + 2, s, 0, 7); g.fill(); }
    g.fillStyle = md; for (const [x, y, s] of pts) { g.beginPath(); g.arc(x, y, s * .92, 0, 7); g.fill(); }
    g.fillStyle = lt; for (const [x, y, s] of pts) { g.beginPath(); g.arc(x - s * .3, y - s * .35, s * .45, 0, 7); g.fill(); }
    // folhas soltas na borda (pixels)
    for (let i = 0; i < r * 1.5; i++) {
      const a = hash(i, 7, seed) * Math.PI * 2, d = r * (.8 + hash(i, 8, seed) * .5);
      g.fillStyle = hash(i, 9, seed) < .5 ? md : dk;
      g.fillRect(Math.round(cx + Math.cos(a) * d * 1.2), Math.round(cy + Math.sin(a) * d * .7), 2, 1);
    }
  },
  // tronco com casca, sombra à direita e luz de borda à esquerda
  trunk(g, x, w, top, bot, base, light, seed, roots) {
    const dk = this.mix(base, '#000000', .35), hl = this.mix(base, light, .22);
    g.fillStyle = base; g.fillRect(x, top, w, bot - top);
    g.fillStyle = dk; g.fillRect(x + w - Math.max(2, w * .3 | 0), top, Math.max(2, w * .3 | 0), bot - top);
    g.fillStyle = hl; g.fillRect(x + 1, top, 1, bot - top);
    // casca: riscos verticais e nós
    for (let i = 0; i < w; i++) {
      const bx = x + 2 + Math.floor(hash(i, 11, seed) * (w - 3)), by = top + Math.floor(hash(i, 12, seed) * (bot - top)), bl = 4 + Math.floor(hash(i, 13, seed) * 12);
      g.fillStyle = hash(i, 14, seed) < .75 ? this.mix(base, '#000000', .2) : this.mix(base, light, .12); g.fillRect(bx, by, 1, bl);
    }
    for (let i = 0; i < 3; i++) {
      const ny = top + 30 + hash(i, 15, seed) * (bot - top - 60), nx = x + 2 + hash(i, 16, seed) * (w - 6);
      g.fillStyle = dk; g.beginPath(); g.ellipse(nx + 2, ny, 2, 3, 0, 0, 7); g.fill();
      g.fillStyle = hl; g.fillRect(Math.round(nx), Math.round(ny - 3), 2, 1);
    }
    if (roots) for (let i = 0; i < 3; i++) { // raízes abertas no pé do tronco
      const dir = i === 0 ? -1 : i === 1 ? 1 : (hash(i, 17, seed) < .5 ? -1 : 1), len = 10 + hash(i, 18, seed) * 16;
      g.strokeStyle = i === 1 ? dk : base; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x + w / 2, bot - 18); g.quadraticCurveTo(x + w / 2 + dir * len * .6, bot - 6, x + w / 2 + dir * (w / 2 + len), bot); g.stroke();
    }
  },
  // coluna de pedra com capitel, blocos e luz
  column(g, x, w, top, bot, base, light, seed, broken) {
    const dk = this.mix(base, '#000000', .35), hl = this.mix(base, light, .25);
    const t = broken ? top + hash(1, 1, seed) * 80 : top;
    g.fillStyle = base; g.fillRect(x, t, w, bot - t);
    g.fillStyle = dk; g.fillRect(x + w - 3, t, 3, bot - t);
    g.fillStyle = hl; g.fillRect(x + 1, t, 1, bot - t);
    for (let y = t + 10; y < bot; y += 14) { g.fillStyle = dk; g.fillRect(x, y, w, 1); } // juntas
    for (let i = 1; i < 3; i++) { g.fillStyle = this.mix(base, '#000000', .2); g.fillRect(x + Math.round(w * i / 3), t, 1, bot - t); } // caneluras
    if (!broken) { g.fillStyle = hl; g.fillRect(x - 3, t, w + 6, 5); g.fillStyle = dk; g.fillRect(x - 3, t + 5, w + 6, 2); }
    else { g.fillStyle = base; for (let i = 0; i < w; i += 3) g.fillRect(x + i, t - Math.floor(hash(i, 3, seed) * 6), 3, 6); }
    g.fillStyle = hl; g.fillRect(x - 3, bot - 6, w + 6, 2); g.fillStyle = dk; g.fillRect(x - 3, bot - 4, w + 6, 4);
  },
  // estalactite / estalagmite / cristal (triângulo com face clara e escura)
  spike(g, x, y, w, h, base, light, up) {
    const dk = this.mix(base, '#000000', .35), hl = this.mix(base, light, .3), tip = up ? y - h : y + h;
    g.fillStyle = base; g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x, tip); g.lineTo(x + w / 2, y); g.fill();
    g.fillStyle = dk; g.beginPath(); g.moveTo(x + w * .1, y); g.lineTo(x, tip); g.lineTo(x + w / 2, y); g.fill();
    g.fillStyle = hl; g.beginPath(); g.moveTo(x - w / 2 + 1, y); g.lineTo(x, tip); g.lineTo(x - w / 2 + 3, y); g.fill();
  },
  crystal(g, x, by, w, h, cols, lean) {
    const [dk, md, lt] = cols;
    g.save(); g.translate(x, by); g.rotate(lean || 0);
    g.fillStyle = md; g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(-w / 2, -h * .75); g.lineTo(0, -h); g.lineTo(w / 2, -h * .75); g.lineTo(w / 2, 0); g.fill();
    g.fillStyle = dk; g.beginPath(); g.moveTo(w * .1, 0); g.lineTo(w * .1, -h * .8); g.lineTo(0, -h); g.lineTo(w / 2, -h * .75); g.lineTo(w / 2, 0); g.fill();
    g.fillStyle = lt; g.fillRect(-w / 2 + 1, -h * .7, 1, h * .6);
    g.restore();
  },
  cloud(g, x, y, r, col, hl) {
    g.fillStyle = col;
    for (let i = -2; i <= 2; i++) { g.beginPath(); g.arc(x + i * r * .7, y + Math.abs(i) * r * .15, r * (1 - Math.abs(i) * .18), 0, 7); g.fill(); }
    g.fillStyle = hl; for (let i = -1; i <= 1; i++) { g.beginPath(); g.arc(x + i * r * .6 - r * .2, y - r * .4, r * .45, 0, 7); g.fill(); }
  },
  vine(g, x, len, col, leaf, seed) {
    g.strokeStyle = col; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 10, len / 2, x - 3, len); g.stroke();
    for (let j = 8; j < len; j += 7) { // folhinhas pelo cipó
      const t = j / len, vx = x + 10 * 2 * t * (1 - t) - 3 * t * t;
      g.fillStyle = hash(j, 1, seed) < .5 ? leaf : col; g.fillRect(Math.round(vx + (j % 14 ? 1 : -3)), j, 3, 2);
    }
  },
  fog(g, W, H, col, y0, a) {
    const gr = g.createLinearGradient(0, y0, 0, H);
    gr.addColorStop(0, this.rgba(col, 0)); gr.addColorStop(1, this.rgba(col, a));
    g.fillStyle = gr; g.fillRect(0, y0, W, H - y0);
  },

  // ---------- fundo em camadas ----------
  buildBg(theme, seed, id) {
    const st = this.style(id), LW = 640, LH = 360;
    const [far, gf] = makeCanvas(LW, LH), [mid, gm] = makeCanvas(LW, LH), [near, gn] = makeCanvas(LW, LH), [rays, gr] = makeCanvas(LW, LH);
    const fc = theme.far, tc = theme.tree, L = st.light;
    const farHi = this.mix(fc, L, .1), farDk = this.mix(fc, theme.top, .35);
    const leafCols = c => [this.mix(c, '#000000', .3), this.mix(c, st.grass[1], .35), this.mix(c, st.grass[2], .45)];
    const nearCol = this.mix(tc, '#000000', .5);
    const F = st.flora;

    if (F === 'forest' || F === 'canopy' || F === 'swamp') {
      // longe: troncos claros na névoa e copas
      for (let i = 0; i < 16; i++) {
        const x = Math.floor(hash(i, 1, seed) * LW), w = 5 + Math.floor(hash(i, 2, seed) * 12);
        gf.fillStyle = hash(i, 3, seed) < .5 ? fc : farDk; gf.fillRect(x, 0, w, LH);
        gf.fillStyle = farHi; gf.fillRect(x, 0, 1, LH);
      }
      if (F !== 'swamp') for (let i = 0; i < 14; i++) this.foliage(gf, hash(i, 30, seed) * LW, 10 + hash(i, 31, seed) * 50, 22 + hash(i, 32, seed) * 20, [farDk, fc, farHi], seed + i);
      this.fog(gf, LW, LH, st.mist, LH * .45, .28);
      // meio: troncos grossos com casca, galhos e folhagem
      const nT = F === 'canopy' ? 5 : 6;
      for (let i = 0; i < nT; i++) {
        const x = Math.floor(hash(i, 100, seed) * LW), w = 16 + Math.floor(hash(i, 101, seed) * 20);
        if (F === 'swamp') { // árvore morta retorcida
          this.trunk(gm, x, w * .7 | 0, 60 + hash(i, 102, seed) * 60, LH, tc, L, seed + i * 7, true);
          gm.strokeStyle = tc; gm.lineWidth = 3;
          for (let b = 0; b < 4; b++) { const by = 70 + b * 40 + hash(i, b, seed) * 20, d = b % 2 ? 1 : -1; gm.beginPath(); gm.moveTo(x + w * .35, by); gm.quadraticCurveTo(x + w * .35 + d * 20, by - 20, x + w * .35 + d * 40, by - 10 - hash(b, i, seed) * 20); gm.stroke(); }
        } else {
          this.trunk(gm, x, w, 0, LH, tc, L, seed + i * 7, st.roots || i % 2 === 0);
          for (let b = 0; b < 2; b++) { // galho com tufo de folhas
            const by = 60 + hash(i, b + 3, seed) * 180, d = hash(i, b + 9, seed) < .5 ? -1 : 1, bx = d > 0 ? x + w : x;
            gm.strokeStyle = tc; gm.lineWidth = 3; gm.beginPath(); gm.moveTo(bx, by); gm.lineTo(bx + d * 26, by - 12); gm.stroke();
            this.foliage(gm, bx + d * 30, by - 14, 10, leafCols(tc), seed + i * 13 + b);
          }
        }
      }
      if (F !== 'swamp') for (let i = 0; i < 9; i++) this.foliage(gm, hash(i, 120, seed) * LW, hash(i, 121, seed) * 26, 26 + hash(i, 122, seed) * 16, leafCols(tc), seed + 50 + i);
      for (let i = 0; i < (F === 'swamp' ? 24 : 16); i++) this.vine(gm, Math.floor(hash(i, 200, seed) * LW), 40 + hash(i, 201, seed) * 150, F === 'swamp' ? this.mix(tc, st.grass[2], .3) : tc, this.mix(tc, st.grass[2], .5), seed + i);
      this.fog(gm, LW, LH, st.mist, LH * .7, F === 'swamp' ? .35 : .16);
      // perto: troncos escuros grandes
      for (let i = 0; i < 2; i++) { const x = Math.floor(hash(i, 400, seed) * LW), w = 30 + hash(i, 401, seed) * 16; gn.fillStyle = nearCol; gn.fillRect(x, 0, w, LH); gn.fillStyle = this.mix(nearCol, L, .08); gn.fillRect(x + 1, 0, 1, LH); }
      for (let i = 0; i < 3; i++) this.foliage(gn, hash(i, 410, seed) * LW, 6, 24, [nearCol, this.mix(nearCol, tc, .4), this.mix(nearCol, tc, .7)], seed + 90 + i);
    } else if (F === 'ruins') {
      for (let i = 0; i < 7; i++) { // torres e arcos distantes
        const x = hash(i, 1, seed) * LW, w = 20 + hash(i, 2, seed) * 30, h = 120 + hash(i, 3, seed) * 160;
        gf.fillStyle = fc; gf.fillRect(x, LH - h, w, h);
        gf.fillStyle = farHi; gf.fillRect(x, LH - h, 1, h);
        gf.fillStyle = farDk; for (let k = 0; k < 4; k++) gf.fillRect(x + w / 2 - 2, LH - h + 20 + k * 30, 4, 8); // janelas
        gf.fillStyle = fc; gf.beginPath(); gf.moveTo(x - 4, LH - h); gf.lineTo(x + w / 2, LH - h - 26); gf.lineTo(x + w + 4, LH - h); gf.fill();
      }
      for (let i = 0; i < 4; i++) { const x = hash(i, 9, seed) * LW; gf.strokeStyle = fc; gf.lineWidth = 8; gf.beginPath(); gf.arc(x, LH * .55, 34, Math.PI, 0); gf.stroke(); }
      this.fog(gf, LW, LH, st.mist, LH * .4, .3);
      for (let i = 0; i < 6; i++) this.column(gm, Math.floor(hash(i, 100, seed) * LW), 16 + Math.floor(hash(i, 101, seed) * 10), 30 + hash(i, 102, seed) * 40, LH, tc, L, seed + i, hash(i, 103, seed) < .4);
      for (let i = 0; i < 12; i++) this.vine(gm, Math.floor(hash(i, 200, seed) * LW), 30 + hash(i, 201, seed) * 120, this.mix(tc, st.grass[1], .5), st.grass[2], seed + i);
      this.fog(gm, LW, LH, st.mist, LH * .7, .14);
      for (let i = 0; i < 2; i++) this.column(gn, Math.floor(hash(i, 400, seed) * LW), 28, 0, LH, nearCol, L, seed + 40 + i, false);
    } else if (F === 'cave' || F === 'crystal') {
      const glow = st.glow || L;
      for (let i = 0; i < 22; i++) this.spike(gf, hash(i, 1, seed) * LW, 0, 14 + hash(i, 2, seed) * 26, 40 + hash(i, 3, seed) * 110, fc, L, false);
      for (let i = 0; i < 16; i++) this.spike(gf, hash(i, 4, seed) * LW, LH, 16 + hash(i, 5, seed) * 30, 40 + hash(i, 6, seed) * 90, fc, L, true);
      this.fog(gf, LW, LH, st.mist, LH * .4, .25);
      for (let i = 0; i < 12; i++) this.spike(gm, hash(i, 100, seed) * LW, 0, 22 + hash(i, 101, seed) * 26, 60 + hash(i, 102, seed) * 120, tc, L, false);
      for (let i = 0; i < 4; i++) { // pilares de rocha
        const x = Math.floor(hash(i, 110, seed) * LW), w = 22 + hash(i, 111, seed) * 20;
        this.trunk(gm, x, w | 0, 0, LH, tc, L, seed + 300 + i, false);
      }
      const cc = [this.mix(glow, '#000000', .55), this.mix(glow, '#000000', .25), this.mix(glow, '#ffffff', .5)];
      for (let i = 0; i < (F === 'crystal' ? 14 : 7); i++) { // cristais que brilham
        const x = hash(i, 130, seed) * LW, by = LH - 10 - hash(i, 131, seed) * 60, h = 14 + hash(i, 132, seed) * (F === 'crystal' ? 50 : 22);
        const gl = gm.createRadialGradient(x, by - h / 2, 0, x, by - h / 2, h);
        gl.addColorStop(0, this.rgba(glow, .25)); gl.addColorStop(1, this.rgba(glow, 0));
        gm.fillStyle = gl; gm.fillRect(x - h, by - h * 1.5, h * 2, h * 2);
        for (let k = -1; k <= 1; k++) this.crystal(gm, x + k * h * .25, by, h * .22, h * (k ? .7 : 1), cc, k * .3);
      }
      this.fog(gm, LW, LH, st.mist, LH * .65, .15);
      for (let i = 0; i < 5; i++) this.spike(gn, hash(i, 400, seed) * LW, 0, 30 + hash(i, 401, seed) * 20, 50 + hash(i, 402, seed) * 60, nearCol, L, false);
    } else if (F === 'sky') {
      for (let i = 0; i < 12; i++) this.cloud(gf, hash(i, 1, seed) * LW, 40 + hash(i, 2, seed) * 220, 16 + hash(i, 3, seed) * 18, this.mix(fc, '#ffffff', .25), this.mix(fc, '#ffffff', .45));
      for (let i = 0; i < 4; i++) { // ilhas flutuantes distantes
        const x = hash(i, 5, seed) * LW, y = 80 + hash(i, 6, seed) * 160, w = 30 + hash(i, 7, seed) * 40;
        gf.fillStyle = farDk; gf.beginPath(); gf.moveTo(x - w / 2, y); gf.lineTo(x + w / 2, y); gf.lineTo(x, y + w * .7); gf.fill();
        this.foliage(gf, x, y - 4, w * .35, [farDk, fc, farHi], seed + i);
      }
      for (let i = 0; i < 4; i++) {
        const x = Math.floor(hash(i, 100, seed) * LW), w = 14 + Math.floor(hash(i, 101, seed) * 14);
        this.trunk(gm, x, w, 0, LH, tc, L, seed + i * 7, false);
        this.foliage(gm, x + w / 2, 20 + hash(i, 102, seed) * 30, 30, leafCols(tc), seed + i);
      }
      for (let i = 0; i < 5; i++) { // ninhos de galhos
        const x = hash(i, 110, seed) * LW, y = 120 + hash(i, 111, seed) * 160;
        gm.strokeStyle = this.mix(tc, '#a08058', .4); gm.lineWidth = 2;
        for (let k = 0; k < 7; k++) { gm.beginPath(); gm.moveTo(x - 16 + k * 2, y + (k % 2) * 3); gm.lineTo(x + 16 - k, y + 4 - (k % 3)); gm.stroke(); }
      }
      for (let i = 0; i < 3; i++) this.foliage(gn, hash(i, 400, seed) * LW, 4, 26, [nearCol, this.mix(nearCol, tc, .4), this.mix(nearCol, tc, .7)], seed + 70 + i);
    } else if (F === 'void') {
      for (let i = 0; i < 160; i++) { // estrelas
        const s = hash(i, 1, seed) < .1 ? 2 : 1; gf.fillStyle = hash(i, 2, seed) < .3 ? L : this.mix(fc, '#ffffff', .4);
        gf.fillRect(Math.floor(hash(i, 3, seed) * LW), Math.floor(hash(i, 4, seed) * LH), s, s);
      }
      for (let i = 0; i < 5; i++) { // nebulosa
        const x = hash(i, 5, seed) * LW, y = hash(i, 6, seed) * LH, r = 60 + hash(i, 7, seed) * 70, gl = gf.createRadialGradient(x, y, 0, x, y, r);
        gl.addColorStop(0, this.rgba(st.glow, .18)); gl.addColorStop(1, this.rgba(st.glow, 0)); gf.fillStyle = gl; gf.fillRect(x - r, y - r, r * 2, r * 2);
      }
      for (let i = 0; i < 6; i++) { // pedaços de colunas flutuando
        const x = Math.floor(hash(i, 100, seed) * LW), y = 40 + hash(i, 101, seed) * 220, h = 30 + hash(i, 102, seed) * 50;
        this.column(gm, x, 14, y, y + h, tc, L, seed + i, true);
        this.spike(gm, x + 7, y + h, 16, 16 + hash(i, 103, seed) * 20, tc, L, false);
      }
      const cc = [this.mix(st.glow, '#000000', .55), this.mix(st.glow, '#000000', .25), this.mix(st.glow, '#ffffff', .5)];
      for (let i = 0; i < 6; i++) this.crystal(gm, hash(i, 130, seed) * LW, LH - hash(i, 131, seed) * 40, 8, 20 + hash(i, 132, seed) * 30, cc, (hash(i, 133, seed) - .5) * .5);
      for (let i = 0; i < 4; i++) this.spike(gn, hash(i, 400, seed) * LW, 0, 30, 40 + hash(i, 401, seed) * 50, nearCol, L, false);
    }

    // raios de luz (desenhados somando cor, com brilho pulsando de leve)
    if (F !== 'void') for (let i = 0; i < 5; i++) {
      const x = hash(i, 500, seed) * LW, w = 14 + hash(i, 501, seed) * 26, sk = 90 + hash(i, 502, seed) * 40;
      const gl = gr.createLinearGradient(0, 0, 0, LH);
      gl.addColorStop(0, this.rgba(L, F === 'cave' ? .05 : .1)); gl.addColorStop(1, this.rgba(L, 0));
      gr.fillStyle = gl; gr.beginPath(); gr.moveTo(x, 0); gr.lineTo(x + w, 0); gr.lineTo(x + w + sk, LH); gr.lineTo(x + sk, LH); gr.fill();
    }
    return { far, mid, near, rays, LW, LH, style: st };
  },

  // ---------- chão, paredes e plataformas ----------
  buildTiles(room) {
    const W = room.w, H = room.h, st = this.style(room.id), seed = room.seed;
    const [c, g] = makeCanvas(W * T, H * T);
    this._lights = []; // pontos de luz do cenário (cristais, cogumelos) para a luz colorida
    const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? '#' : room.grid[y][x];
    const solid = (x, y) => at(x, y) === '#';
    const air = (x, y) => !solid(x, y) && at(x, y) !== '=';
    const [dBase, dDeep, dHi, dVoid] = st.dirt, [gDk, gMd, gLt, gHi] = st.grass;
    // profundidade de cada bloco (distância até o ar, até 4): o interior escurece aos poucos
    const depth = (x, y) => { for (let r = 1; r <= 4; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && !solid(x + dx, y + dy) && x + dx >= 0 && y + dy >= 0 && x + dx < W && y + dy < H) return r - 1; return 4; };

    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = at(x, y), X = x * T, Y = y * T;
      if (t === '#') {
        const d = depth(x, y), k = d / 4, base = this.mix(dBase, dVoid, k), dark = this.mix(dDeep, dVoid, k), hi = this.mix(dHi, dVoid, k);
        rect(g, base, X, Y, T, T);
        if (st.stone && d < 3) { // blocos de pedra (ruínas)
          const off = (y % 2) * 8;
          for (let bx = -8; bx < T; bx += 16) { rect(g, dark, X + ((bx + off + 16) % 16), Y, 1, T); }
          rect(g, dark, X, Y + 7, T, 1); rect(g, dark, X, Y + 15, T, 1);
          rect(g, hi, X + 1 + off % 16, Y, 6, 1); rect(g, hi, X + 9 - off % 16 + (off ? 16 : 0), Y + 8, 6, 1);
        } else {
          // textura de terra: pontilhado claro/escuro e camadas horizontais
          for (let i = 0; i < 10; i++) {
            const r = hash(x, y, i + seed);
            rect(g, r < .45 ? dark : r < .75 ? this.mix(base, dark, .5) : hi, X + Math.floor(hash(x, y, i + 10) * 15), Y + Math.floor(hash(x, y, i + 20) * 15), r < .3 ? 2 : 1, 1);
          }
          if (hash(x, y, 33 + seed) < .3) rect(g, this.mix(base, dark, .6), X, Y + Math.floor(hash(x, y, 34) * 14), T, 1);
          if (d < 2 && hash(x, y, 99 + seed) < .12) { // pedra encravada com luz e sombra, no tom da terra
            const px = X + 2 + Math.floor(hash(x, y, 98) * 9), py = Y + 3 + Math.floor(hash(x, y, 97) * 8), sc = this.mix(this.mix(dHi, '#8a8478', .35), dVoid, k), sw = 3 + Math.floor(hash(x, y, 96) * 3);
            rect(g, this.mix(sc, '#000000', .45), px - 1, py, sw + 2, 3); rect(g, sc, px, py, sw, 2); rect(g, this.mix(sc, '#ffffff', .18), px, py, sw - 1, 1);
          }
          if (d === 1 && hash(x, y, 77 + seed) < .2) { // raiz atravessando a terra
            const ry = Y + 3 + Math.floor(hash(x, y, 76) * 10);
            for (let i = 0; i < T; i++) rect(g, i % 5 === 0 ? dark : this.mix(st.wood[0], base, .3), X + i, ry + Math.round(Math.sin((x * T + i) * .3) * 1.2));
          }
        }
        // contorno e volume nas bordas (como o contorno dos heróis)
        if (!solid(x - 1, y)) { rect(g, this.mix(base, '#000000', .45), X, Y, 1, T); rect(g, dark, X + 1, Y, 2, T); if (hash(x, y, 5) < .45) rect(g, gMd, X, Y + 2 + Math.floor(hash(x, y, 4) * 8), 1, 2 + Math.floor(hash(x, y, 3) * 5)); }
        if (!solid(x + 1, y)) { rect(g, this.mix(base, '#000000', .45), X + T - 1, Y, 1, T); rect(g, dark, X + T - 3, Y, 2, T); if (hash(x, y, 6) < .45) rect(g, gMd, X + T - 1, Y + 3 + Math.floor(hash(x, y, 2) * 8), 1, 2 + Math.floor(hash(x, y, 1) * 4)); }
        if (!solid(x, y + 1)) {
          rect(g, this.mix(base, '#000000', .5), X, Y + T - 1, T, 1); rect(g, dark, X, Y + T - 3, T, 2);
          if (hash(x, y, 7 + seed) < .5) { // raízes e cipós pendurados com folhas
            const len = 3 + Math.floor(hash(x, y, 8) * 14), rx = X + 1 + Math.floor(hash(x, y, 9) * 13);
            for (let j = 0; j < len; j++) rect(g, j % 4 === 3 ? gDk : gMd, rx + (Math.sin(j * .6) > .6 ? 1 : 0), Y + T + j);
            for (let j = 3; j < len; j += 4) rect(g, gLt, rx + (j % 8 ? 1 : -1), Y + T + j, 2, 1);
            rect(g, gLt, rx - 1, Y + T + len, 3, 2); rect(g, gHi, rx, Y + T + len, 1, 1);
          }
        }
        if (air(x, y - 1)) { // topo: grama em 4 tons com franja irregular por cima da terra
          rect(g, gDk, X, Y, T, 6);
          for (let i = 0; i < T; i++) rect(g, gDk, X + i, Y + 6, 1, Math.floor(hash(x * T + i, y, 41) * 3)); // franja
          rect(g, gMd, X, Y, T, 4);
          for (let i = 0; i < T; i += 2) rect(g, gMd, X + i, Y + 4, 1 + (hash(x * T + i, y, 42) < .5 ? 1 : 0), 1);
          rect(g, gLt, X, Y, T, 2);
          rect(g, gHi, X, Y, T, 1);
          if (!solid(x - 1, y - 1) && !solid(x - 1, y)) rect(g, gHi, X, Y, 2, 2);
          for (let i = 0; i < 8; i++) { // folhas de grama para cima
            const bx = X + Math.floor(hash(x, y, 30 + i) * 16), bh = 1 + Math.floor(hash(x, y, 40 + i) * 5);
            rect(g, hash(x, y, 50 + i) < .4 ? gLt : hash(x, y, 50 + i) < .8 ? gMd : gHi, bx, Y - bh, 1, bh);
          }
          for (let i = 0; i < 3; i++) if (hash(x, y, 60 + i) < .5) rect(g, gMd, X + Math.floor(hash(x, y, 70 + i) * 15), Y + 5, 1, 1 + Math.floor(hash(x, y, 80 + i) * 4)); // musgo escorrendo
        }
      } else if (t === '=') {
        const [wd, wm, wl] = st.wood;
        if (st.stone) { // laje de pedra
          rect(g, this.mix(wd, '#000000', .3), X, Y + 1, T, 7); rect(g, wm, X, Y + 1, T, 5); rect(g, wl, X, Y + 1, T, 1);
          if (at(x + 1, y) === '=') rect(g, wd, X + T - 1, Y + 2, 1, 4);
          rect(g, gMd, X, Y, T, 1); if (hash(x, y, 4) < .5) rect(g, gLt, X + Math.floor(hash(x, y, 5) * 10), Y, 4, 1);
        } else { // tábua de madeira com veios, pregos e musgo
          rect(g, this.mix(wd, '#000000', .35), X, Y + 1, T, 7); rect(g, wd, X, Y + 1, T, 6); rect(g, wm, X, Y + 1, T, 4); rect(g, wl, X, Y + 2, T, 1);
          for (let i = 0; i < 3; i++) rect(g, wd, X + Math.floor(hash(x, y, 10 + i) * 14), Y + 3 + (i % 2), 3, 1);
          if (at(x + 1, y) === '=' && x % 2) { rect(g, this.mix(wd, '#000000', .4), X + T - 1, Y + 1, 1, 6); rect(g, '#a8a090', X + T - 3, Y + 3, 1, 1); }
          rect(g, gMd, X, Y, T, 2); rect(g, gLt, X + Math.floor(hash(x, y, 1) * 10), Y, 4, 1); rect(g, gHi, X + Math.floor(hash(x, y, 6) * 14), Y, 1, 1);
        }
        if (at(x - 1, y) !== '=') rect(g, this.mix(wd, '#000000', .5), X, Y + 1, 2, 7);
        if (at(x + 1, y) !== '=') rect(g, this.mix(wd, '#000000', .5), X + T - 2, Y + 1, 2, 7);
        if (hash(x, y, 2) < .45) { const lx = X + Math.floor(hash(x, y, 3) * 13); rect(g, gMd, lx, Y + 8, 2, 2 + Math.floor(hash(x, y, 7) * 3)); rect(g, gLt, lx, Y + 8); }
      } else if (t === '^') {
        rect(g, '#2a0f22', X, Y + T - 3, T, 3);
        for (let i = 0; i < 4; i++) {
          const tx = X + 2 + i * 4, top = Y + 5 + Math.floor(hash(x, y, i) * 4);
          g.fillStyle = '#3e1430'; g.beginPath(); g.moveTo(tx - 2, Y + T); g.lineTo(tx, top); g.lineTo(tx + 2, Y + T); g.fill();
          g.fillStyle = '#6c2850'; g.beginPath(); g.moveTo(tx - 2, Y + T); g.lineTo(tx, top); g.lineTo(tx, Y + T); g.fill();
          rect(g, '#c05a84', tx - 1, top + 2, 1, 3); rect(g, '#f0e0c8', tx, top);
        }
      }
    }

    // decoração sobre o chão, conforme a área
    for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) {
      if (!(solid(x, y) && at(x, y - 1) === '.')) continue;
      const X = x * T, Y = y * T, r = hash(x, y, 500 + seed), q = hash(x, y, 501);
      if (r < .1) this.bush(g, X + 8, Y, q, st);
      else if (r < .17) this.fern(g, X + 8, Y, q, st);
      else if (r < .24) this.flower(g, X + 4 + Math.floor(hash(x, y, 503) * 8), Y, q, st);
      else if (r < .28) this.rock(g, X + 3, Y, st);
      else if (r < .31) this.special(g, X + 6, Y, q, st);
      else if (r < .42) this.tuft(g, X + Math.floor(q * 12), Y, st);
    }
    c.lights = this._lights;
    return c;
  },

  // ---------- decoração ----------
  bush(g, cx, by, r, st) {
    const [dk, md, lt, hi] = st.grass;
    const pts = []; const n = 6 + Math.floor(r * 4);
    for (let i = 0; i < n; i++) { const a = i / (n - 1) * Math.PI; pts.push([cx + Math.cos(a) * 8 * (r + .6), by - 3 - Math.sin(a) * 7, 3.5 + ((i * 7) % 3)]); }
    g.fillStyle = this.mix(dk, '#000000', .3); for (const [x, y, s] of pts) { g.beginPath(); g.arc(Math.round(x) + 1, Math.round(y) + 1, s, 0, 7); g.fill(); }
    g.fillStyle = md; for (const [x, y, s] of pts) { g.beginPath(); g.arc(Math.round(x), Math.round(y), s, 0, 7); g.fill(); }
    g.fillStyle = lt; for (const [x, y, s] of pts) { g.beginPath(); g.arc(Math.round(x - 1), Math.round(y - 1.5), s * .5, 0, 7); g.fill(); }
    for (let i = 0; i < 6; i++) rect(g, hi, cx - 8 + ((i * 37) % 16), by - 12 + ((i * 13) % 7));
    rect(g, this.mix(dk, '#000000', .4), cx - 9, by - 1, 18, 1);
    if (r > .6 && st.decor === 'forest') { rect(g, '#d8344a', cx - 3, by - 9, 2, 2); rect(g, '#ff8a8a', cx - 3, by - 9, 1, 1); rect(g, '#d8344a', cx + 4, by - 6, 2, 2); }
  },
  fern(g, cx, by, r, st) {
    const [, md, lt, hi] = st.grass;
    g.lineWidth = 1;
    for (let i = -2; i <= 2; i++) {
      g.strokeStyle = i % 2 ? md : lt;
      g.beginPath(); g.moveTo(cx, by); g.quadraticCurveTo(cx + i * 4, by - 10, cx + i * 7, by - 6 - Math.abs(i)); g.stroke();
      rect(g, hi, cx + i * 7, by - 6 - Math.abs(i));
    }
  },
  flower(g, x, by, r, st) {
    const sets = { forest: ['#e2344a', '#ff6fa8', '#f2c94c', '#b07cff'], ruins: ['#c8b0ff', '#ffffff', '#9ab0ff'], cave: ['#5af0d0', '#a0fff0'], crystal: ['#8af8ff', '#ffffff'], lair: ['#ff8a3a', '#ffd060'], sky: ['#ffffff', '#ffe07a', '#ff9ac8'], swamp: ['#c8d060', '#e0a0ff'], amber: ['#ffd060', '#ff8a2a'], void: ['#e0a0ff', '#8af0ff'] };
    const cols = sets[st.decor] || sets.forest, col = cols[Math.floor(r * cols.length)];
    rect(g, st.grass[1], x + 1, by - 5, 1, 5); rect(g, st.grass[2], x + 2, by - 3);
    rect(g, this.mix(col, '#000000', .35), x, by - 7, 3, 2); rect(g, col, x, by - 8, 3, 2); rect(g, '#fff2b0', x + 1, by - 7);
  },
  rock(g, x, by, st) {
    const b = this.mix(st.dirt[2], '#7a7a72', .5), dk = this.mix(b, '#000000', .45), hl = this.mix(b, '#ffffff', .3);
    rect(g, dk, x, by - 6, 10, 6); rect(g, b, x, by - 7, 9, 6); rect(g, hl, x + 1, by - 7, 5, 1); rect(g, hl, x + 1, by - 6, 1, 2);
    rect(g, st.grass[1], x, by - 7, 4, 2); rect(g, st.grass[2], x, by - 7, 2, 1);
    rect(g, this.mix(b, '#000000', .6), x, by - 1, 10, 1);
  },
  tuft(g, x, by, st) {
    const [dk, md, lt] = st.grass;
    for (let i = 0; i < 4; i++) rect(g, i % 2 ? lt : md, x + i, by - 2 - (i * 7 % 3), 1, 2 + (i * 7 % 3));
    rect(g, dk, x, by - 1, 4, 1);
  },
  special(g, x, by, r, st) {
    const d = st.decor;
    if (d === 'cave' || d === 'crystal' || d === 'void' || d === 'amber') { // cristalzinho com brilho
      const gl = st.glow || st.light, cc = [this.mix(gl, '#000000', .55), this.mix(gl, '#000000', .2), this.mix(gl, '#ffffff', .6)];
      const hg = g.createRadialGradient(x, by - 4, 0, x, by - 4, 9); hg.addColorStop(0, this.rgba(gl, .3)); hg.addColorStop(1, this.rgba(gl, 0));
      g.fillStyle = hg; g.fillRect(x - 9, by - 13, 18, 18);
      this.crystal(g, x, by, 3, 9, cc, -.25); this.crystal(g, x + 3, by, 3, 6, cc, .3);
      this._lights.push({ x, y: by - 4, r: 22, col: gl });
    } else if (d === 'ruins') { // pedaço de coluna caído
      const b = st.wood[1]; rect(g, this.mix(b, '#000000', .4), x - 4, by - 5, 10, 5); rect(g, b, x - 4, by - 6, 9, 5); rect(g, st.wood[2], x - 3, by - 6, 7, 1);
    } else if (d === 'swamp') { // juncos
      for (let i = 0; i < 4; i++) { rect(g, st.grass[1 + (i % 2)], x - 2 + i * 2, by - 8 - i % 3, 1, 8 + i % 3); }
      rect(g, '#5a3a1a', x - 1, by - 11, 2, 3);
    } else if (d === 'sky') { // pena caída
      rect(g, '#e8e8f0', x - 3, by - 2, 7, 1); rect(g, '#ffffff', x - 2, by - 3, 4, 1); rect(g, '#a0a0b0', x + 4, by - 1, 1, 1);
    } else { // cogumelo que brilha
      const hg = g.createRadialGradient(x + 1, by - 6, 0, x + 1, by - 6, 7); hg.addColorStop(0, 'rgba(90,240,230,.3)'); hg.addColorStop(1, 'rgba(90,240,230,0)');
      g.fillStyle = hg; g.fillRect(x - 6, by - 13, 14, 14);
      this._lights.push({ x: x + 1, y: by - 6, r: 16, col: '#5af0e6' });
      rect(g, '#b8b098', x + 1, by - 4, 2, 4); rect(g, '#d8d0b8', x + 1, by - 4, 1, 3);
      rect(g, '#1e8a8a', x - 1, by - 7, 6, 3); rect(g, '#3ac8c8', x - 1, by - 7, 5, 2); rect(g, '#9af4f0', x, by - 7, 2, 1);
    }
  },
};

// liga os cenários novos no lugar dos antigos
Art.buildBg = (theme, seed, id) => Scenery.buildBg(theme, seed, id);
Art.buildTiles = room => Scenery.buildTiles(room);
