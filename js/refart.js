'use strict';
// ============================================================
//  Visual das referências do usuário (Desktop: "ref plano de fundo",
//  "ref fundo" e "ref monstros"), convertidas por tools/mapa/build.js
//  em js/refart-data.js:
//   · fundo em 3 camadas (longe, meio, perto) em todas as áreas;
//   · chão, paredes, plataformas e enfeites do mapa;
//   · Besouro → gosma de caveira, Grilo → esqueleto de manto,
//     Golem → goblin de chifres (só a aparência; vida, dano e
//     comportamento continuam iguais).
//  Para voltar ao visual anterior, tire as tags deste arquivo e de
//  refart-data.js do index.html.
// ============================================================

const RefArt = {
  img: {}, ready: false,
  load() {
    const jobs = [];
    const add = (key, b64) => jobs.push(new Promise(res => { const im = new Image(); im.onload = () => { this.img[key] = im; res(); }; im.onerror = res; im.src = 'data:image/png;base64,' + b64; }));
    for (const [k, v] of Object.entries(REF_ART.bg)) add('bg_' + k, v);
    for (const [k, v] of Object.entries(REF_ART.tile)) add('tile_' + k, v);
    for (const [k, v] of Object.entries(REF_ART.deco)) add('deco_' + k, v.src);
    for (const [m, def] of Object.entries(REF_ART.mob)) for (const [a, list] of Object.entries(def.anim)) list.forEach((v, i) => add(`mob_${m}_${a}_${i}`, v.src));
    // pôr do sol com castelo e pontes (pedido do usuário, img/medio/por-do-sol-*): fundo das hunts do Normal em 3 faixas com parallax
    for (const n of [1, 2, 3]) jobs.push(new Promise(res => { const im = new Image(); im.onload = () => { this.img['bgN_p' + n] = im; res(); }; im.onerror = res; im.src = `img/medio/por-do-sol-${n}.webp?v=1`; }));
    // caverna aberta para o pôr do sol (pedido do usuário, img/medio/caverna-*): fundo das hunts do Médio em 3 camadas com parallax
    for (const n of [1, 2, 3]) jobs.push(new Promise(res => { const im = new Image(); im.onload = () => { this.img['bgM_p' + n] = im; res(); }; im.onerror = res; im.src = `img/medio/caverna-${n}.webp?v=1`; }));
    // enfeites de outono (pedido do usuário): também só nas hunts do Normal; cada item é recortado das pranchas
    for (const n of [1, 2]) jobs.push(new Promise(res => { const im = new Image(); im.onload = () => { this.cutDeco(im, 'N', n); res(); }; im.onerror = res; im.src = `img/deco-normal-${n}.webp?v=1`; }));
    // enfeites e plataformas da caverna de runas (pedido do usuário): hunts do Médio
    jobs.push(new Promise(res => { const im = new Image(); im.onload = () => { this.cutDeco(im, 'M', 1); res(); }; im.onerror = res; im.src = 'img/medio/atlas.png?v=1'; }));
    // caverna de lava com estátuas (pedido do usuário): fundo, enfeites e plataformas das hunts do Difícil
    for (const n of [1, 2, 3]) jobs.push(new Promise(res => { const im = new Image(); im.onload = () => { this.img['bgD_p' + n] = im; res(); }; im.onerror = res; im.src = n === 2 ? 'img/dificil/estatuas.webp?v=1' : `img/dificil/lava-${n}.webp?v=1`; })); // fundo em 3 camadas
    jobs.push(new Promise(res => { const im = new Image(); im.onload = () => { this.cutDeco(im, 'D', 1); res(); }; im.onerror = res; im.src = 'img/deco-dificil.webp?v=1'; }));
    Promise.all(jobs).then(() => { this.ready = true; this.refresh(); });
  },
  // corta a imagem nas 3 camadas (sem as linhas de emenda) e reduz para 1/3, como as outras referências
  sliceBg(im, pre, B) {
    const k = im.height / 1280;
    for (const [key, [y0, y1]] of Object.entries(B)) {
      const sc = 640 / im.width, w = 640, h = Math.round((y1 - y0) * k * sc), [c, g] = makeCanvas(w, h); // largura sempre 640 (meia faixa), sem distorcer
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(im, 0, y0 * k, im.width, (y1 - y0) * k, 0, 0, w, h);
      this.img[pre + key] = c;
    }
  },
  // ---------- enfeites de outono das hunts do Normal ----------
  // caixa [x0, y0, x1, y1] na prancha (1920x1280), altura final em meio-pixel, onde fica (chão/teto) e ponto da luz
  DECO_N: {
    leaves: { s: 1, b: [1297, 1030, 1572, 1205], h: 22 },
    crate: { s: 1, b: [349, 345, 626, 624], h: 34 },
    crate_broken: { s: 1, b: [1297, 663, 1572, 937], h: 32 },
    fence: { s: 1, b: [1611, 663, 1887, 937], h: 34 },
    bench: { s: 1, b: [33, 740, 310, 860], h: 18 },
    post: { s: 1, b: [665, 976, 942, 1250], h: 72, glow: '#ffb050', gx: .5, gy: .38 },
    flowers: { s: 1, b: [1611, 990, 1887, 1172], h: 22 },
    chest: { s: 2, b: [1540, 160, 1890, 520], h: 30 },
    sign: { s: 2, b: [410, 760, 750, 1120], h: 40 },
    flag: { s: 2, b: [40, 700, 370, 1130], h: 58, glow: '#ffb050', gx: .68, gy: .78 },
    hang: { s: 2, b: [1170, 645, 1500, 1110], h: 60, ceil: 1, glow: '#ffb050', gx: .5, gy: .78 },
    hang2: { s: 1, b: [665, 655, 942, 935], h: 62, ceil: 1, glow: '#ffb050', gx: .5, gy: .72 },
    spikes: { s: 1, b: [665, 380, 942, 580], h: 26, maxW: 34 }, // estacas de madeira no lugar dos espinhos de cristal (só aparência)
  },
  FLOOR_N: { leaves: 4, flowers: 3, crate: 2, crate_broken: 1, fence: 2, bench: 1, post: 2, chest: 1, sign: 1, flag: 1 },
  CEIL_N: ['hang', 'hang2', 'hang'],
  // Médio: atlas img/medio/atlas.png (1672x941, fundo já transparente); caixas no tamanho dele
  SHEET_M: 1672, ALPHA_M: true,
  DECO_M: {
    shrooms: { s: 1, b: [1030, 459, 1096, 524], h: 24, glow: '#5ad8ff', gx: .5, gy: .4 },
    crystal: { s: 1, b: [1362, 350, 1420, 429], h: 30, glow: '#5af0ff', gx: .5, gy: .5 },
    crystals: { s: 1, b: [867, 474, 1026, 596], h: 44, glow: '#5af0ff', gx: .55, gy: .5 },
    rock: { s: 1, b: [484, 432, 548, 493], h: 22 },
    bush: { s: 1, b: [252, 632, 328, 709], h: 26 },
    rocks: { s: 1, b: [13, 648, 116, 710], h: 20 },
    obelisk: { s: 1, b: [1109, 438, 1191, 588], h: 60, glow: '#5af0d0', gx: .5, gy: .45 },
    torch: { s: 1, b: [1479, 493, 1524, 622], h: 48, glow: '#ff9a40', gx: .5, gy: .1 },
    orb: { s: 1, b: [1533, 465, 1658, 628], h: 54, glow: '#5af0ff', gx: .5, gy: .3 },
    pillar: { s: 1, b: [1142, 320, 1186, 414], h: 40 },
    pillar2: { s: 1, b: [1202, 321, 1264, 414], h: 40 },
    tomb: { s: 1, b: [1280, 329, 1343, 418], h: 36 },
    runes: { s: 1, b: [774, 599, 1046, 713], h: 50, glow: '#5af0d0', gx: .6, gy: .5 },
    rubble: { s: 1, b: [1194, 222, 1323, 302], h: 30 },
    spire: { s: 1, b: [875, 112, 916, 228], h: 50 },
    banner: { s: 1, b: [1316, 98, 1361, 240], h: 60, ceil: 1, glow: '#5af0ff', gx: .5, gy: .5 },
    banner2: { s: 1, b: [1364, 120, 1406, 228], h: 56, ceil: 1, glow: '#5af0ff', gx: .5, gy: .5 },
    banner3: { s: 1, b: [1412, 109, 1461, 232], h: 58, ceil: 1, glow: '#ffb050', gx: .5, gy: .5 },
    lantern: { s: 1, b: [1317, 13, 1350, 86], h: 34, ceil: 1, glow: '#ffd080', gx: .5, gy: .8 },
    cage: { s: 1, b: [1621, 13, 1661, 184], h: 60, ceil: 1, glow: '#ffd080', gx: .5, gy: .85 },
    chain: { s: 1, b: [1489, 13, 1559, 194], h: 60, ceil: 1 },
    mace: { s: 1, b: [658, 567, 717, 704], h: 58, ceil: 1 },
    moss: { s: 1, b: [731, 595, 773, 687], h: 40, ceil: 1 },
    crate: { s: 1, b: [1131, 864, 1210, 917], h: 30 },         // baú no lugar do cristal quebrável
    spikes: { s: 1, b: [562, 428, 665, 494], h: 26, maxW: 30 }, // espinhos de cristal azul
    plank: { s: 1, b: [13, 285, 148, 342], h: 26 },            // laje de pedra com musgo das plataformas
  },
  FLOOR_M: { shrooms: 3, crystal: 2, crystals: 1, rock: 2, bush: 2, rocks: 3, obelisk: 1, torch: 1, orb: 1, pillar: 1, pillar2: 1, tomb: 1, runes: 1, rubble: 1, spire: 1 },
  CEIL_M: ['banner', 'lantern', 'chain', 'banner2', 'cage', 'moss', 'banner3', 'mace', 'lantern'],
  // Difícil: prancha img/deco-dificil.webp (1264x1264, caixas no tamanho dela); lava brilha laranja
  SHEET_D: 1264, TOL_D: [14, 6], // fundo quase preto e rocha escura: tolerância bem menor
  DECO_D: {
    mound: { s: 1, b: [8, 628, 192, 740], h: 22 },
    cone: { s: 1, b: [804, 632, 856, 728], h: 30 },
    cone2: { s: 1, b: [872, 632, 952, 728], h: 34, glow: '#ff7a2a', gx: .5, gy: .7 },
    pile: { s: 1, b: [976, 668, 1036, 724], h: 18 },
    runestone: { s: 1, b: [1140, 632, 1232, 728], h: 30, glow: '#ff7a2a', gx: .5, gy: .6 },
    obelisk: { s: 1, b: [996, 476, 1044, 652], h: 58, glow: '#ff7a2a', gx: .5, gy: .5 },
    obelisk2: { s: 1, b: [1068, 516, 1120, 708], h: 62, glow: '#ff7a2a', gx: .5, gy: .5 },
    lavapillar: { s: 1, b: [728, 572, 792, 728], h: 50, tol: [22, 8], glow: '#ff7a2a', gx: .5, gy: .5 },
    statue: { s: 1, b: [812, 468, 904, 608], h: 54, tol: [22, 8] },
    statue2: { s: 1, b: [284, 1060, 368, 1232], h: 56, tol: [22, 8], glow: '#ff7a2a', gx: .5, gy: .75 },
    eyerock: { s: 1, b: [380, 1064, 456, 1172], h: 32, glow: '#ffb040', gx: .5, gy: .5 },
    shrooms: { s: 1, b: [532, 1140, 732, 1232], h: 22, glow: '#ff9a3a', gx: .5, gy: .5, keep: .05 },
    lavarock: { s: 1, b: [1108, 252, 1256, 336], h: 22, glow: '#ff7a2a', gx: .5, gy: .6 },
    spire: { s: 1, b: [888, 40, 996, 176], h: 44, glow: '#ff7a2a', gx: .5, gy: .7 },
    stal: { s: 1, b: [852, 356, 1036, 540], h: 54, ceil: 1, glow: '#ff7a2a', gx: .5, gy: .5 },
    stal2: { s: 1, b: [796, 360, 840, 460], h: 34, ceil: 1 },
    drip: { s: 1, b: [716, 364, 780, 480], h: 40, ceil: 1, glow: '#ff7a2a', gx: .5, gy: .7 },
    hangrock: { s: 1, b: [456, 356, 700, 496], h: 40, ceil: 1, glow: '#ff7a2a', gx: .5, gy: .4 },
    crate: { s: 1, b: [1004, 156, 1112, 244], h: 30 },        // pedra de lava no lugar do cristal quebrável
    spikes: { s: 1, b: [872, 632, 952, 728], h: 26, maxW: 30 }, // cone de lava no lugar dos espinhos (só aparência)
    plank: { s: 1, b: [192, 856, 392, 924], h: 26 },           // laje de rocha com lava das plataformas
  },
  FLOOR_D: { mound: 3, cone: 2, cone2: 2, pile: 2, runestone: 1, obelisk: 1, obelisk2: 1, lavapillar: 1, statue: 1, statue2: 1, eyerock: 2, shrooms: 2, lavarock: 2, spire: 1 },
  CEIL_D: ['stal', 'drip', 'stal2', 'hangrock', 'drip', 'stal'],
  cutDeco(im, L, n) {
    const k = im.width / (this['SHEET_' + L] || 1920);
    for (const [key, D] of Object.entries(this['DECO_' + L])) if (D.s === n) { try { this.img['deco' + L + '_' + key] = this.cutItem(im, D.b.map(v => Math.round(v * k)), D.h, D.maxW, D.keep, D.tol || this['TOL_' + L], this['ALPHA_' + L]); } catch (e) { } }
  },
  // tira o fundo escuro (cor da borda), fica com a maior mancha, apara e reduz para a altura pedida
  cutItem(im, [x0, y0, x1, y1], h, maxW, keep = .12, tol = [46, 16], alpha = false) {
    const W = x1 - x0, H = y1 - y0, [c, g] = makeCanvas(W, H); g.drawImage(im, -x0, -y0);
    const id = g.getImageData(0, 0, W, H), d = id.data, N = W * H;
    const bord = []; for (let x = 0; x < W; x++) bord.push(x, (H - 1) * W + x); for (let y = 0; y < H; y++) bord.push(y * W, y * W + W - 1);
    const bg = [0, 1, 2].map(j => { const v = bord.map(p => d[p * 4 + j]).sort((a, b) => a - b); return v[v.length >> 1]; });
    const dist = p => Math.abs(d[p * 4] - bg[0]) + Math.abs(d[p * 4 + 1] - bg[1]) + Math.abs(d[p * 4 + 2] - bg[2]);
    const seen = new Uint8Array(N), q = alpha ? [] : bord.slice();
    if (alpha) for (let p = 0; p < N; p++) if (d[p * 4 + 3] < 128) seen[p] = 1; // atlas já transparente: só limpa o brilho em volta
    while (q.length) { const p = q.pop(); if (seen[p] || dist(p) > tol[0]) continue; seen[p] = 1; const x = p % W; if (x > 0) q.push(p - 1); if (x < W - 1) q.push(p + 1); if (p >= W) q.push(p - W); if (p < N - W) q.push(p + W); }
    for (let p = 0; p < N; p++) if (seen[p] || (!alpha && dist(p) < tol[1])) d[p * 4 + 3] = 0; else if (alpha) d[p * 4 + 3] = 255;
    // só a maior mancha e as que tiverem pelo menos 12% dela (some com folhas soltas e estrelinhas)
    const lab = new Int32Array(N), size = [0]; let m = 0;
    for (let p = 0; p < N; p++) if (d[p * 4 + 3] && !lab[p]) { m++; let cnt = 0; const st = [p]; lab[p] = m; while (st.length) { const v = st.pop(); cnt++; const x = v % W; for (const u of [v - 1, v + 1, v - W, v + W]) if (u >= 0 && u < N && Math.abs((u % W) - x) <= 1 && !lab[u] && d[u * 4 + 3]) { lab[u] = m; st.push(u); } } size.push(cnt); }
    const big = Math.max(0, ...size);
    let bx0 = W, by0 = H, bx1 = -1, by1 = -1;
    for (let p = 0; p < N; p++) { if (lab[p] && size[lab[p]] < big * keep) d[p * 4 + 3] = 0; if (d[p * 4 + 3]) { const x = p % W, y = (p / W) | 0; if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; } }
    g.putImageData(id, 0, 0);
    const tw = bx1 - bx0 + 1, th = by1 - by0 + 1; let ow = Math.max(1, Math.round(tw * h / th)); if (maxW && ow > maxW) { h = Math.max(1, Math.round(h * maxW / ow)); ow = maxW; }
    const [o, og] = makeCanvas(ow, h);
    og.imageSmoothingEnabled = true; og.imageSmoothingQuality = 'high';
    og.drawImage(c, bx0, by0, tw, th, 0, 0, ow, h);
    const od = og.getImageData(0, 0, ow, h); for (let i = 3; i < od.data.length; i += 4) od.data[i] = od.data[i] >= 110 ? 255 : 0; og.putImageData(od, 0, 0);
    return o;
  },
  // qual fundo a sala usa: 'N' = pôr do sol (hunts do Normal), 'M' = caverna de runas (hunts do Médio), '' = noite (Difícil, chefes e o resto)
  bgKey(id) {
    try {
      if (!HUNTS.includes(id)) return '';
      const d = id === S.hunt ? (S.huntD || 0) : 0;
      return d === 0 && this.img.bgN_p1 && this.img.bgN_p2 && this.img.bgN_p3 ? 'N' : d === 1 && this.img.bgM_p1 && this.img.bgM_p2 && this.img.bgM_p3 ? 'M' : d === 2 && this.img.bgD_p1 && this.img.bgD_p2 && this.img.bgD_p3 ? 'D' : '';
    } catch (e) { return ''; }
  },
  // quando as imagens terminam de carregar, refaz o fundo e o chão da sala atual
  refresh() {
    let def; try { def = World._bgDef; } catch (e) { return; } // o jogo ainda não começou
    if (!def || !World.grid) return;
    const seed = Object.keys(ROOMS).indexOf(World.id) * 1000 + 7;
    World.bg = def._bg = Art.buildBg(def.theme, seed, World.id);
    World.tiles = def._tiles = Art.buildTiles({ w: World.w, h: World.h, grid: World.grid, seed, id: World.id });
  },

  // ---------- chão, paredes, plataformas e enfeites (em meio-pixel) ----------
  // peso de cada enfeite por estilo de área (Scenery.ROOM_STYLE)
  FLOOR: {
    green: { mush_teal: 3, mush_purple: 2, mush_mix: 3, crystal_teal: 1, slime: 1 },
    stone: { orb: 1, crystal_purple: 2, spikes_purple: 1, mush_purple: 2, mush_teal: 1 },
    glow: { crystal_teal: 3, crystal_purple: 3, spikes_purple: 2, mush_teal: 1, orb: 1 },
  },
  GROUP: { forest: 'green', roots: 'green', canopy: 'green', swamp: 'green', lair: 'green', sky: 'green', ruins: 'stone', citadel: 'stone', cave: 'glow', crystal: 'glow', amber: 'glow', void: 'glow' },
  pick(table, r) { let s = 0; for (const v of Object.values(table)) s += v; r *= s; for (const [k, v] of Object.entries(table)) { r -= v; if (r <= 0) return k; } return Object.keys(table)[0]; },
  // ---------- chão medieval das hunts do Normal (pedido do usuário: combinar com o fundo de castelo e pontes) ----------
  // textura do penhasco (256x256, emenda em todos os lados): pedras arredondadas roxas, com a luz quente do pôr do sol em cima
  cliff() {
    if (this._cliff) return this._cliff;
    const N = 128, CX = 10, CY = 8, pts = [];
    for (let j = 0; j < CY; j++) for (let i = 0; i < CX; i++) pts.push([(i + .5 + (j % 2) * .4 + (hash(i, j, 801) - .5) * .6) * N / CX, (j + .5 + (hash(i, j, 802) - .5) * .5) * N / CY, hash(i, j, 803)]);
    const PAL = [[40, 29, 76], [56, 43, 102], [76, 59, 128], [98, 77, 148], [138, 100, 156], [206, 128, 124]];
    const [c, g] = makeCanvas(N, N), id = g.createImageData(N, N), wrap = v => v - N * Math.round(v / N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let d1 = 1e9, d2 = 1e9, P = null, px = 0, py = 0;
      for (const p of pts) { const dx = wrap(x - p[0]), dy = wrap(y - p[1]), d = Math.hypot(dx, dy * .62); if (d < d1) { d2 = d1; d1 = d; P = p; px = dx; py = dy; } else if (d < d2) d2 = d; }
      let col;
      if (d2 - d1 < 1.5) col = [20, 14, 38];
      else {
        let v = 2 - py * .17 - px * .08 + (P[2] - .5) * .9 + (hash(x >> 1, y >> 1, 804) - .5) * .7;
        if (d2 - d1 < 3.2 && py < -2) v += 1.3;
        if (d2 - d1 < 3 && py > 2) v -= 1;
        col = PAL[Math.max(0, Math.min(5, Math.round(v)))];
        if (py < -3 && hash(x >> 2, y >> 1, 805) < .13) col = [74, 92, 52]; // manchinha de musgo
      }
      const k = (y * N + x) * 4; id.data[k] = col[0]; id.data[k + 1] = col[1]; id.data[k + 2] = col[2]; id.data[k + 3] = 255;
    }
    g.putImageData(id, 0, 0);
    const [o, og] = makeCanvas(N * 2, N * 2); og.imageSmoothingEnabled = false; og.drawImage(c, 0, 0, N * 2, N * 2);
    return (this._cliff = o);
  },
  // ---------- caverna das hunts do Médio (pedido do usuário: combinar com o fundo da caverna) ----------
  // pedra arredondada azul-noite com trechos roxos e trechos quentes, iluminados pelo pôr do sol (256x256, emenda em todos os lados)
  caveRock() {
    if (this._cave) return this._cave;
    const N = 128, CX = 9, CY = 12, pts = [], w2 = 2 * Math.PI / N;
    for (let j = 0; j < CY; j++) for (let i = 0; i < CX; i++) pts.push([(i + .5 + (j % 2) * .5 + (hash(i, j, 811) - .5) * .7) * N / CX, (j + .5 + (hash(i, j, 812) - .5) * .6) * N / CY, hash(i, j, 813)]);
    const COLD = [[18, 20, 46], [28, 34, 68], [40, 50, 90], [56, 70, 114], [84, 100, 144]];
    const VIO = [[26, 18, 50], [42, 29, 76], [60, 42, 102], [80, 58, 126], [112, 84, 156]];
    const WARM = [[34, 19, 38], [58, 35, 54], [86, 53, 66], [118, 74, 74], [166, 106, 86]];
    const [c, g] = makeCanvas(N, N), id = g.createImageData(N, N), wrap = v => v - N * Math.round(v / N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let d1 = 1e9, d2 = 1e9, P = null, px = 0, py = 0;
      for (const p of pts) { const dx = wrap(x - p[0]), dy = wrap(y - p[1]), d = Math.hypot(dx * .72, dy); if (d < d1) { d2 = d1; d1 = d; P = p; px = dx; py = dy; } else if (d < d2) d2 = d; }
      let col;
      if (d2 - d1 < 1.3) col = [11, 10, 28];
      else {
        const z = Math.sin(P[0] * w2 + 1) + Math.sin(P[1] * w2 * 2 + P[0] * w2) * .7 + (P[2] - .5) * .5, PAL = z > .95 ? WARM : z > -.1 ? VIO : COLD;
        let v = 1.7 - py * .17 - px * .06 + (P[2] - .5) * .8 + (hash(x >> 1, y >> 1, 814) - .5) * .9;
        if (d2 - d1 < 2.8 && py < -1) v += 1.2;
        if (d2 - d1 < 2.8 && py > 1) v -= 1;
        col = PAL[Math.max(0, Math.min(4, Math.round(v)))];
        if (py < -1 && hash(x >> 2, y >> 1, 815) < .1) col = [52, 70, 40];
      }
      const k = (y * N + x) * 4; id.data[k] = col[0]; id.data[k + 1] = col[1]; id.data[k + 2] = col[2]; id.data[k + 3] = 255;
    }
    g.putImageData(id, 0, 0);
    const [o, og] = makeCanvas(N * 2, N * 2); og.imageSmoothingEnabled = false; og.drawImage(c, 0, 0, N * 2, N * 2);
    return (this._cave = o);
  },
  // parede da caverna: contorno irregular, com pedras saindo e musgo
  caveSide(g, X, Y, dir, x, y, seed) {
    const P = (c, px, py, w = 2, h = 2) => { g.fillStyle = c; g.fillRect(dir > 0 ? X + px : X - px - w, py, w, h); };
    for (let i = 0; i < 16; i++) {
      const wy = y * 16 + i, n = Math.sin(wy * .42 + x) + Math.sin(wy * .17 + seed) * .8, out = n > .7 ? 2 : n > -.4 ? 1 : 0, py = Y + i * 2; // meio-pixels para fora
      P('#34406e', -out * 2, py, out * 2 + 2); P('#0b0a1c', -out * 2 - 2, py); if (n > .2) P('#5a6ea0', -out * 2, py);
    }
    if (hash(x, y >> 1, 821 + seed) < .5) for (let i = 0; i < 10; i++) {
      const q = hash(x, y * 5 + i, 823), ox = Math.floor(q * 6) * 2 - 6, py = Y + Math.floor(hash(x * 7 + i, y, 822 + seed) * 15) * 2;
      P('#1a2420', ox, py + 2, 6, 4); P(q < .5 ? '#3c4a26' : '#56642c', ox, py, 6, 4); P('#8a9440', ox + 2, py, 2, 2);
    }
  },
  // teto da caverna: estalactites e musgo pingando
  caveUnder(g, X, Y, x, y, seed) {
    const P = (c, px, py, w = 2, h = 2) => { g.fillStyle = c; g.fillRect(px, py, w, h); };
    for (let i = 0; i < 16; i++) P('#0b0a1c', X + i * 2, Y, 2, 2 + Math.round(1 + Math.sin((x * 16 + i) * .6 + y)) * 2);
    for (let k = 0; k < 2; k++) {
      const r = hash(x * 3 + k, y, 825 + seed); if (r > .6) continue;
      const h = 4 + Math.floor(hash(x, y + k, 826) * 8), cx = X + 6 + k * 14 + Math.floor(r * 8) * 2;
      for (let j = 0; j < h; j++) { const w = Math.max(1, Math.round((1 - j / h) * 3)); P('#0b0a1c', cx - w * 2 - 2, Y + j * 2, w * 4 + 4); P('#2a3258', cx - w * 2, Y + j * 2, w * 4); P('#4a5a8c', cx - w * 2, Y + j * 2); }
    }
    if (hash(x, y, 827 + seed) < .45) { // musgo
      const a = Math.floor(hash(x, y, 828) * 8), w = 5 + Math.floor(hash(x, y, 829) * 6);
      for (let i = a; i < Math.min(16, a + w); i++) { const n = Math.round(Math.sin((i - a + .5) / Math.min(w, 16 - a) * Math.PI) * 2 + hash(x * 16 + i, y, 830) * 3.5) - 1; for (let j = -2; j < n; j++) P(j === -2 ? '#5f6e30' : j === n - 1 ? '#263220' : '#465628', X + i * 2, Y + j * 2); }
    }
  },
  // cristal azul que brilha
  caveCrystal(g, cx, by, r) {
    for (const [dx, h, w] of r < .5 ? [[-6, 5, 2], [6, 6, 2], [0, 9, 3]] : [[-4, 6, 2], [4, 4, 2]]) for (let j = 0; j < h; j++) {
      const ww = j >= h - 2 ? 1 : w, lean = Math.round(dx / 6 * j / 3) * 2, x = cx + dx + lean;
      g.fillStyle = '#0c2238'; g.fillRect(x - 2, by - j * 2 - 2, ww * 2 + 4, 2);
      g.fillStyle = j > h * .6 ? '#8ff4f0' : j > h * .3 ? '#42c4d4' : '#23809c'; g.fillRect(x, by - j * 2 - 2, ww * 2, 2);
      g.fillStyle = '#d4fffa'; if (j % 3 !== 0) g.fillRect(x, by - j * 2 - 2, 2, 2);
    }
  },
  // cogumelo claro da caverna
  caveShroom(g, cx, by, r) {
    const P = (c, px, py, w, h) => { g.fillStyle = c; g.fillRect(px, py, w, h); }, h = 4 + Math.floor(r * 3) * 2;
    P('#151428', cx - 4, by - h, 8, h); P('#8c94c4', cx - 2, by - h, 4, h); P('#c4ccec', cx - 2, by - h, 2, h);
    [[8, 0], [8, 1], [6, 2], [4, 3]].forEach(([w, j]) => { const y = by - h - j * 2; P('#151428', cx - w - 2, y, w * 2 + 4, 2); P(j === 0 ? '#3c5298' : j === 1 ? '#5a80c8' : '#8cbcec', cx - w, y, w * 2, 2); });
    P('#151428', cx - 4, by - h - 8, 8, 2); P('#dff6ff', cx - 4, by - h - 4, 2, 2); P('#dff6ff', cx + 2, by - h - 2, 2, 2);
  },
  // topo do chão da caverna: pedras gastas com musgo caindo, cristais e cogumelos
  caveTop(g, X, Y, x, y, seed, L0, R0, deco, lights) {
    const P = (c, px, py, w = 2, h = 2) => { g.fillStyle = c; g.fillRect(px, py, w, h); };
    const moss = wx => Math.sin(wx * .105 + seed * 2.1) + Math.sin(wx * .26 + y * 3 + seed) * .7;
    for (let i = L0 ? -1 : 0; i < (R0 ? 17 : 16); i++) {
      const wx = x * 16 + i, px = X + i * 2, m = moss(wx), b = Math.sin(wx * .7) + Math.sin(wx * .31 + 2) * .8, warm = Math.sin(wx * .045 + seed) > .25;
      const st = warm ? ['#b4806c', '#744c5e', '#48304e'] : ['#8492c4', '#4a5688', '#2c345c'];
      // pedrinhas arredondadas, cada uma com sua largura
      let q = ((wx % 64) + 64) % 64, k = 0, w = 0; for (; ;) { w = 5 + Math.floor(hash(k, (wx - ((wx % 64) + 64) % 64) / 64, 831 + seed) * 5); if (q < w) break; q -= w; k++; }
      const edge = q === 0 || q === w - 1, gap = q === w - 1, low = edge ? 1 : 0;
      P('#0b0a1c', px, Y - 2 + low * 2, 2, 14);
      if (!gap) { P(st[0], px, Y + low * 2); P(st[1], px, Y + 2 + low * 2, 2, 4); P(st[2], px, Y + 6, 2, b > 0 ? 4 : 2); if (hash(wx, k, 832) < .2) P(st[2], px, Y + 4); }
      if (m > -.55) {
        const n = 1 + Math.round((m + .55) * 1.9 + hash(wx, y, 833) * 4), up = hash(wx, y, 834) < .4 ? 1 : 0;
        P('rgba(6,5,20,.5)', px, Y + n * 2, 2, 4);
        if (up) { P('#1a2420', px, Y - 4); P('#8a9440', px, Y - 2); }
        for (let j = 0; j < n; j++) P(j === 0 ? '#b0b04c' : j === 1 ? '#7c8a38' : j >= n - 1 ? '#223020' : hash(wx, j, 835) < .35 ? '#5f6e30' : '#465628', px, Y + j * 2);
      }
    }
    if (!deco) return;
    const r = hash(x, y, 836 + seed), cx = X + 10 + Math.floor(hash(x, y, 837) * 6) * 2;
    if (r < .1) { this.caveCrystal(g, cx, Y, hash(x, y, 838)); lights.push({ x: cx / 2, y: Y / 2 - 5, r: 18, col: '#4ae0f0' }); }
    else if (r < .24) { this.caveShroom(g, cx, Y, hash(x, y, 839)); if (hash(x, y, 840) < .5) this.caveShroom(g, cx + 10, Y, .1); lights.push({ x: cx / 2, y: Y / 2 - 5, r: 11, col: '#90c0ff' }); }
  },
  // plataforma da caverna: laje de pedra com musgo pingando
  caveSlab(g, X, Y, x, y, seed, L0, R0, lights) {
    const P = (c, px, py, w = 2, h = 2) => { g.fillStyle = c; g.fillRect(px, py, w, h); };
    for (let i = 0; i < 16; i++) {
      const wx = x * 16 + i, e = L0 && R0 ? Math.min(i, 15 - i) : L0 ? i : R0 ? 15 - i : 9, h = Math.max(3, Math.min(9, 4 + e) + Math.round(Math.sin(wx * .55 + y) * 1.2));
      P('#0b0a1c', X + i * 2, Y - 2, 2, h * 2 + 4);
      if (e < 1) continue;
      g.drawImage(this.caveRock(), (wx * 2) % 256, (y * 32) % 256, 2, h * 2, X + i * 2, Y, 2, h * 2);
      P('rgba(8,6,22,.4)', X + i * 2, Y + h * 2 - 4, 2, 4);
    }
    this.caveTop(g, X, Y, x, y, seed, false, false, false, lights);
    if (L0) { P('#0b0a1c', X, Y - 2, 2, 8); g.clearRect(X, Y - 2, 2, 2); } if (R0) { P('#0b0a1c', X + 30, Y - 2, 2, 8); g.clearRect(X + 30, Y - 2, 2, 2); }
  },
  // ---------- caverna de lava das hunts do Difícil (pedido do usuário: combinar com o fundo) ----------
  // basalto cinza-azulado em blocos, com rachaduras de lava (256x256, emenda em todos os lados)
  lavaStone() {
    if (this._lava) return this._lava;
    const N = 128, CX = 9, CY = 9, pts = [], w2 = 2 * Math.PI / N;
    for (let j = 0; j < CY; j++) for (let i = 0; i < CX; i++) pts.push([(i + .5 + (j % 2) * .5 + (hash(i, j, 851) - .5) * .7) * N / CX, (j + .5 + (hash(i, j, 852) - .5) * .7) * N / CY, hash(i, j, 853)]);
    const PAL = [[19, 18, 25], [29, 29, 38], [40, 41, 53], [54, 56, 70], [76, 78, 94]];
    const [c, g] = makeCanvas(N, N), id = g.createImageData(N, N), wrap = v => v - N * Math.round(v / N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let d1 = 1e9, d2 = 1e9, P = null, px = 0, py = 0;
      for (const p of pts) { const dx = wrap(x - p[0]), dy = wrap(y - p[1]), d = Math.max(Math.abs(dx) * .95, Math.abs(dy) * .9) * .5 + Math.hypot(dx, dy) * .5; if (d < d1) { d2 = d1; d1 = d; P = p; px = dx; py = dy; } else if (d < d2) d2 = d; }
      const gap = d2 - d1, heat = Math.abs(Math.sin(x * w2 * .5 + y * w2 * .5 + Math.sin(y * w2 * 2) * .5 + Math.sin(x * w2 * 3) * .3)) < .13 && hash(Math.floor(x / 16), Math.floor(y / 16), 855) < .75 ? 2 : 0; // por onde a lava passa
      let col;
      if (heat > 1.05 && gap < 1.7) col = gap < .7 ? (hash(x >> 1, y >> 1, 856) < .5 ? [255, 186, 84] : [255, 134, 44]) : [206, 66, 22];
      else if (gap < 1.2) col = [10, 9, 14];
      else {
        let v = 1.7 - py * .15 - px * .07 + (P[2] - .5) * .9 + (hash(x >> 1, y >> 1, 854) - .5) * .8;
        if (gap < 2.8 && py < -1) v += 1.2;
        if (gap < 2.8 && py > 1) v -= 1;
        col = PAL[Math.max(0, Math.min(4, Math.round(v)))];
        if (heat > 1.05 && gap < 4) { const k = 1 - (gap - 1.7) / 2.3; col = [col[0] + 78 * k, col[1] + 16 * k, col[2] - 6 * k]; } // calor na beirada
      }
      const k = (y * N + x) * 4; id.data[k] = col[0]; id.data[k + 1] = col[1]; id.data[k + 2] = col[2]; id.data[k + 3] = 255;
    }
    g.putImageData(id, 0, 0);
    const [o, og] = makeCanvas(N * 2, N * 2); og.imageSmoothingEnabled = false; og.drawImage(c, 0, 0, N * 2, N * 2);
    return (this._lava = o);
  },
  lavaSide(g, X, Y, dir, x, y, seed, lights) {
    const P = (c, px, py, w = 2, h = 2) => { g.fillStyle = c; g.fillRect(dir > 0 ? X + px : X - px - w, py, w, h); };
    for (let i = 0; i < 16; i++) {
      const wy = y * 16 + i, n = Math.sin(wy * .5 + x) + Math.sin(wy * .19 + seed) * .8, out = n > .7 ? 2 : n > -.4 ? 1 : 0, py = Y + i * 2;
      P('#30313e', -out * 2, py, out * 2 + 2); P('#09080c', -out * 2 - 2, py); if (n > .2) P(Math.sin(wy * .06 + x) > .3 ? '#b8582c' : '#5c5e70', -out * 2, py);
    }
    if (hash(x, y >> 1, 861 + seed) < .16) { // fio de lava escorrendo na parede
      const ox = 2 + Math.floor(hash(x, y >> 1, 862) * 3) * 2;
      for (let i = 0; i < 16; i++) { const k = Math.sin((y * 16 + i) * .4) > .4 ? 2 : 0; P('#a83414', ox + k - 2, Y + i * 2, 6); P(hash(x, y * 16 + i, 863) < .4 ? '#ffc060' : '#ff8030', ox + k, Y + i * 2); }
      lights.push({ x: X / 2 + dir * 3, y: Y / 2 + 8, r: 16, col: '#ff6a20' });
    }
  },
  lavaUnder(g, X, Y, x, y, seed, lights) {
    const P = (c, px, py, w = 2, h = 2) => { g.fillStyle = c; g.fillRect(px, py, w, h); };
    for (let i = 0; i < 16; i++) P('#09080c', X + i * 2, Y, 2, 2 + Math.round(1 + Math.sin((x * 16 + i) * .6 + y)) * 2);
    for (let k = 0; k < 2; k++) {
      const r = hash(x * 3 + k, y, 865 + seed); if (r > .65) continue;
      const h = 4 + Math.floor(hash(x, y + k, 866) * 10), cx = X + 6 + k * 14 + Math.floor(r * 8) * 2, hot = r < .14;
      for (let j = 0; j < h; j++) { const w = Math.max(1, Math.round((1 - j / h) * 3)); P('#09080c', cx - w * 2 - 2, Y + j * 2, w * 4 + 4); P('#262732', cx - w * 2, Y + j * 2, w * 4); P(hot ? '#e0602a' : '#4c4e60', cx - w * 2, Y + j * 2); }
      if (hot) { P('#ffb050', cx - 2, Y + h * 2, 4, 4); lights.push({ x: cx / 2, y: (Y + h * 2) / 2, r: 12, col: '#ff7a2a' }); }
    }
  },
  // topo: blocos de basalto com lava acesa nas frestas
  lavaTop(g, X, Y, x, y, seed, L0, R0, lights) {
    const P = (c, px, py, w = 2, h = 2) => { g.fillStyle = c; g.fillRect(px, py, w, h); };
    const heat = wx => Math.sin(wx * .09 + seed * 1.3) + Math.sin(wx * .23 + y + seed) * .7;
    for (let i = L0 ? -1 : 0; i < (R0 ? 17 : 16); i++) {
      const wx = x * 16 + i, px = X + i * 2, hot = heat(wx) > .35;
      let q = ((wx % 64) + 64) % 64, k = 0, w = 0; for (; ;) { w = 5 + Math.floor(hash(k, Math.floor(wx / 64), 871 + seed) * 6); if (q < w) break; q -= w; k++; }
      const gap = q === w - 1, edge = q === 0 || q === w - 2, low = gap ? 0 : edge ? 1 : 0, H = 10 + Math.floor(hash(k, Math.floor(wx / 64), 872) * 3) * 2;
      P('#09080c', px, Y - 2 + low * 2, 2, H + 4);
      if (gap) { if (hot) { P('#c8431a', px, Y + 2, 2, H); P('#ff9a3c', px, Y + 2, 2, 4); P('#ffd27a', px, Y + 4); } continue; }
      P(hot ? '#c08468' : '#8a8c9e', px, Y + low * 2); P('#4e505f', px, Y + 2 + low * 2, 2, 4); P('#353642', px, Y + 6, 2, H - 8);
      if (hash(wx, k, 873) < .18) P('#282933', px, Y + 4);
      if (hot) { P('#d04c1c', px, Y + H - 2); P(hash(wx, y, 874) < .45 ? '#ffc060' : '#ff8430', px, Y + H); P('#8a2c14', px, Y + H + 2); if (hash(wx, y, 875) < .18) { const n = 1 + Math.floor(hash(wx, y, 876) * 4); P('#ff8430', px, Y + H + 2, 2, n * 2); P('#ffc060', px, Y + H + n * 2); } }
    }
    if (heat(x * 16 + 8) > .35 && x % 2 === 0) lights.push({ x: (X + 16) / 2, y: Y / 2 + 6, r: 18, col: '#ff6a20' });
  },
  lavaSlab(g, X, Y, x, y, seed, L0, R0, lights) {
    const P = (c, px, py, w = 2, h = 2) => { g.fillStyle = c; g.fillRect(px, py, w, h); };
    for (let i = 0; i < 16; i++) {
      const wx = x * 16 + i, e = L0 && R0 ? Math.min(i, 15 - i) : L0 ? i : R0 ? 15 - i : 9, h = Math.max(4, Math.min(10, 4 + e) + Math.round(Math.sin(wx * .55 + y) * 1.2));
      P('#09080c', X + i * 2, Y - 2, 2, h * 2 + 4);
      if (e < 1) continue;
      g.drawImage(this.lavaStone(), (wx * 2) % 256, (y * 32) % 256, 2, h * 2, X + i * 2, Y, 2, h * 2);
    }
    this.lavaTop(g, X, Y, x, y, seed, false, false, lights);
    if (L0) g.clearRect(X, Y - 2, 2, 2); if (R0) g.clearRect(X + 30, Y - 2, 2, 2);
  },
  // hera nas laterais das pedras
  ivy(g, X, Y, TT, dir, x, y, seed) {
    if (hash(x, y >> 1, 930 + seed) > .6) return;
    for (let i = 0; i < 9; i++) {
      const r = hash(x * 7 + i, y, 931 + seed), q = hash(x, y * 5 + i, 932), off = Math.floor(q * 5) * 2 - 2, lx = dir > 0 ? X + off : X - off - 4, ly = Y + Math.floor(r * 15) * 2;
      g.fillStyle = '#1c2a22'; g.fillRect(lx, ly + 2, 6, 2);
      g.fillStyle = q < .12 ? '#d8742e' : q < .5 ? '#3c5a2e' : '#587834'; g.fillRect(lx, ly, 4, 4);
      g.fillStyle = q < .12 ? '#f0a848' : '#8a9a40'; g.fillRect(lx, ly, 2, 2);
    }
  },
  // moita: folhagem arredondada, verde ou de outono, clara em cima e escura embaixo
  bush(g, cx, by, r, big) {
    const C = r < .45 ? ['#16241f', '#2c4a2e', '#4c6e32', '#8a9a40'] : r < .8 ? ['#3a1420', '#86301f', '#cc5a26', '#f09a3a'] : ['#33200f', '#7a4e1a', '#c4862a', '#ecc050'];
    const w = big ? 8 : 5, h = big ? 7 : 4;
    const inside = (x, y) => { const k = (x / w) ** 2 + ((y - .5) / h) ** 2; return y >= 0 && k < .78 + hash(x + cx, y + by, 970) * .34; };
    for (let y = -1; y <= h + 1; y++) for (let x = -w - 1; x <= w + 1; x++) {
      if (inside(x, y)) { const v = y / h * 2.2 - x / w * .5 + hash(x + cx, y * 3 + by, 971) * 1.5; g.fillStyle = C[v > 2.2 ? 3 : v > 1.2 ? 2 : v > .5 ? 1 : 0]; }
      else if (y >= 0 && (inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1))) g.fillStyle = '#120c1c';
      else continue;
      g.fillRect(cx + x * 2, by - y * 2, 2, 2);
    }
  },
  // topo do chão: grama caindo sobre a pedra e trechos de calçamento antigo
  meadow(g, X, Y, x, y, seed, L0, R0, deco) {
    const P = (c, px, py, w = 2, h = 2) => { g.fillStyle = c; g.fillRect(px, py, w, h); };
    const isPath = xx => Math.sin(xx * .62 + seed * 1.7) + Math.sin(xx * .23 + seed) * .6 > .75, path = isPath(x);
    for (let i = L0 ? -1 : 0; i < (R0 ? 17 : 16); i++) {
      const wx = x * 16 + i, px = X + i * 2, n = .5 + .28 * Math.sin(wx * .55 + y) + .22 * Math.sin(wx * 1.37 + seed), drop = Math.round((path ? 6 : 4) + n * 5 + (hash(wx, y, 940) < .25 ? 2 : 0));
      P('rgba(10,6,24,.55)', px, Y + drop * 2, 2, 4);
      for (let j = 0; j < drop; j++) P(j >= drop - 1 ? '#22382a' : j >= drop - 3 ? '#3a5830' : hash(wx, j, 941) < .3 ? '#6f8a38' : '#527034', px, Y + j * 2);
      if (!path) {
        P('#c2b850', px, Y); P(hash(wx, y, 942) < .5 ? '#93a342' : '#7a9238', px, Y + 2);
        const bl = hash(wx, y, 943 + seed), h = bl < .3 ? 0 : bl < .75 ? 1 : bl < .93 ? 2 : 3;
        P('#1a2420', px, Y - h * 2 - 1, 2, 1);
        for (let j = 1; j <= h; j++) P(j === h ? '#b4b04a' : '#6f8a38', px, Y - j * 2);
      }
    }
    if (path) { // lajes de pedra gastas
      const cut = 8 + Math.floor(hash(x, y, 944 + seed) * 8) * 2;
      P('#150e24', X, Y - 1, 32, 14);
      for (const [a, b] of [[0, cut], [cut, 32]]) {
        const w = b - a - 2, t = hash(x + a, y, 945), c = t < .5 ? ['#a0715f', '#7c5557', '#553c4e'] : ['#8e6a68', '#6e5060', '#4a3850'];
        P(c[1], X + a, Y, w, 10); P('#e0a878', X + a + 2, Y, w - 4, 2); P(c[0], X + a, Y + 2, w, 2); P(c[2], X + a, Y + 8, w, 2);
        P('#150e24', X + a + w - 2, Y + 8); P('#150e24', X + a, Y + 8);
        if (t < .4 && w > 10) { P(c[2], X + a + 4, Y + 4, 4, 2); P(c[2], X + a + 8, Y + 6); }
        if (hash(x + a, y, 946) < .4) { P('#6f8a38', X + a + w - 2, Y - 2, 4, 4); P('#b4b04a', X + a + w - 2, Y - 2); } // matinho na fresta
      }
    }
    for (let i = Math.floor(hash(x, y, 913 + seed) * 3); i > 0; i--) { const lx = X + Math.floor(hash(x + i, y, 914) * 14) * 2; P(['#d8642a', '#e89a3a', '#b8402a', '#f0b850'][Math.floor(hash(x, y + i, 915) * 4)], lx, Y - 1 + (i % 2) * 4, 4, 2); } // folhas caídas
    if (deco && !path && hash(x, y, 947 + seed) < .45) this.bush(g, X + 10 + Math.floor(hash(x, y, 948) * 6) * 2, Y, hash(x, y, 949 + seed), hash(x, y, 950 + seed) < .45);
  },
  // plataforma: ponte de madeira com corda e musgo
  bridge(g, X, Y, x, y, seed, L0, R0) {
    const P = (c, px, py, w, h) => { g.fillStyle = c; g.fillRect(px, py, w, h); };
    P('#170d16', X, Y - 2, 32, 14);
    for (let i = 0; i < 4; i++) { // tábuas
      const a = X + i * 8, t = hash(x * 4 + i, y, 960 + seed), h = t < .3 ? 8 : 10, c = t < .5 ? ['#b0704a', '#7e4a38', '#55302e'] : ['#9c6044', '#6e4034', '#4a2a2c'];
      P(c[1], a, Y, 6, h); P('#dc9a60', a, Y, 6, 2); P(c[0], a, Y + 2, 2, h - 4); P(c[2], a, Y + h - 2, 6, 2);
      P('#2a1818', a + 2, Y + 4, 2, 2);
    }
    P('#4a2c2c', X, Y + 12, 32, 4); P('#8a5640', X, Y + 12, 32, 1); P('#170d16', X, Y + 16, 32, 2); // viga
    if (hash(x, y, 961 + seed) < .5) { const mx = X + Math.floor(hash(x, y, 962) * 10) * 2, w = 8 + Math.floor(hash(x, y, 963) * 4) * 2; P('#3a5830', mx, Y + 2, w, 2); P('#7f9a3c', mx, Y - 2, w, 4); P('#b4b04a', mx + 2, Y - 2, w - 6, 2); P('#527034', mx + 2, Y + 4, 2, 6); P('#527034', mx + w - 4, Y + 4, 2, 4); }
    const end = ex => { P('#170d16', ex - 1, Y - 2, 8, 24); P('#7e4a38', ex, Y - 1, 6, 21); P('#b0704a', ex, Y - 1, 2, 21); P('#c8a468', ex, Y + 6, 6, 2); P('#8a6a44', ex, Y + 8, 6, 2); };
    if (L0) end(X + 1); if (R0) end(X + 25);
  },
  buildTiles(room) {
    const K = 2, TT = T * K, W = room.w, H = room.h, st = Scenery.style(room.id), seed = room.seed, I = this.img;
    // só a sala atual guarda o chão em meio-pixel (ocupa 4x mais memória)
    if (this._tilesId && this._tilesId !== room.id && ROOMS[this._tilesId]) delete ROOMS[this._tilesId]._tiles;
    this._tilesId = room.id;
    const [c, g] = makeCanvas(W * TT, H * TT); g.imageSmoothingEnabled = false;
    const lights = [];
    const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? '#' : room.grid[y][x];
    const solid = (x, y) => at(x, y) === '#', air = (x, y) => !solid(x, y) && at(x, y) !== '=';
    const depth = (x, y) => { for (let r = 1; r <= 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && !solid(x + dx, y + dy) && x + dx >= 0 && y + dy >= 0 && x + dx < W && y + dy < H) return r - 1; return 3; };
    const sub = (im, sx, sy, sw, sh, X, Y) => g.drawImage(im, sx, sy, sw, sh, X, Y, sw, sh);
    const BK = this.bgKey(room.id), NK = BK === 'N' && !!I.decoN_crate;
    const DL = NK ? 'N' : (BK === 'M' || BK === 'D') && I['deco' + BK + '_crate'] ? BK : ''; // qual prancha de enfeites usar
    // hunts do Normal (superfície, pedido do usuário): o teto e os cantos de cima não são desenhados, o céu aparece; as paredes laterais ficam.
    // Continuam sólidos (limite invisível), então nada muda no jogo. Some o que não tem nenhum espaço livre acima na coluna
    // e fica acima do chão mais baixo da sala.
    const hid = new Uint8Array(W * H);
    if (NK) {
      let floorY = 0;
      for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) if (solid(x, y) && !solid(x, y - 1)) floorY = Math.max(floorY, y);
      // só some a pedra do alto da sala (o teto): colunas cujo primeiro espaço livre fica perto do topo do mapa.
      // Paredes laterais e paredes de corredores continuam aparecendo (pedido do usuário). Portas contam como parede.
      const open1 = (x, y) => !solid(x, y) && !(at(x, y) >= '1' && at(x, y) <= '9');
      let top = H; for (let y = 0; y < H && top === H; y++) for (let x = 0; x < W; x++) if (open1(x, y)) { top = y; break; }
      for (let x = 0; x < W; x++) {
        let f = -1; for (let y = 0; y < floorY; y++) if (open1(x, y)) { f = y; break; }
        if (f < 0 || f > top + 5) continue;
        for (let y = 0; y < f; y++) if (solid(x, y)) hid[y * W + x] = 1;
      }
    }
    const shown = (x, y) => solid(x, y) && !(x >= 0 && y >= 0 && x < W && y < H && hid[y * W + x]);
    // hunts do Difícil: basalto com lava, igual ao fundo
    const DK = BK === 'D', MK = BK === 'M'; // Médio: caverna igual à do fundo
    // 1) por dentro: pedra com musgo (noite) ou penhasco de pedra roxa (Normal), escurecendo longe da borda
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (shown(x, y)) {
      const X = x * TT, Y = y * TT;
      if (DK) {
        sub(this.lavaStone(), (x % 8) * TT, (y % 8) * TT, TT, TT, X, Y);
        const d = depth(x, y); if (d) { g.fillStyle = `rgba(8,7,11,${[0, .32, .6, .8][d]})`; g.fillRect(X, Y, TT, TT); }
        if (!solid(x - 1, y)) this.lavaSide(g, X, Y, 1, x, y, seed, lights);
        if (!solid(x + 1, y)) this.lavaSide(g, X + TT, Y, -1, x, y, seed, lights);
        if (!solid(x, y + 1)) this.lavaUnder(g, X, Y + TT - 2, x, y, seed, lights);
        continue;
      }
      if (MK) {
        sub(this.caveRock(), (x % 8) * TT, (y % 8) * TT, TT, TT, X, Y);
        const d = depth(x, y); if (d) { g.fillStyle = `rgba(9,8,24,${[0, .3, .56, .78][d]})`; g.fillRect(X, Y, TT, TT); }
        if (!solid(x - 1, y)) this.caveSide(g, X, Y, 1, x, y, seed);
        if (!solid(x + 1, y)) this.caveSide(g, X + TT, Y, -1, x, y, seed);
        if (!solid(x, y + 1)) this.caveUnder(g, X, Y + TT - 2, x, y, seed);
        continue;
      }
      if (NK) {
        // penhasco de pedra roxa, como o do fundo; escurece longe da borda
        sub(this.cliff(), (x % 8) * TT, (y % 8) * TT, TT, TT, X, Y);
        const d = depth(x, y); if (d) { g.fillStyle = `rgba(12,8,28,${[0, .28, .52, .72][d]})`; g.fillRect(X, Y, TT, TT); }
      } else {
        sub(I.tile_wall, (x % 2) * TT, (y % 2) * TT, TT, TT, X, Y);
        const d = depth(x, y); if (d) { g.fillStyle = `rgba(6,5,12,${[0, .3, .55, .78][d]})`; g.fillRect(X, Y, TT, TT); }
      }
      if (NK) {
        if (!shown(x - 1, y)) { g.fillStyle = '#120c22'; g.fillRect(X, Y, 2, TT); g.fillStyle = 'rgba(255,170,120,.3)'; g.fillRect(X + 2, Y, 2, TT); this.ivy(g, X, Y, TT, 1, x, y, seed); }
        if (!shown(x + 1, y)) { g.fillStyle = '#120c22'; g.fillRect(X + TT - 2, Y, 2, TT); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(X + TT - 6, Y, 4, TT); this.ivy(g, X + TT, Y, TT, -1, x, y, seed); }
        if (!shown(x, y + 1)) {
          g.fillStyle = '#120c22'; g.fillRect(X, Y + TT - 2, TT, 2);
          if (hash(x, y, 920 + seed) < .5) { // cipó pendurado
            const n = 3 + Math.floor(hash(x, y, 921) * 8), vx = X + 4 + Math.floor(hash(x, y, 922) * 11) * 2;
            for (let j = 0; j < n; j++) { const ox = j % 4 === 2 ? 2 : 0; g.fillStyle = '#2f4a2c'; g.fillRect(vx + ox, Y + TT + j * 2, 2, 2); if (j % 2) { g.fillStyle = j > n - 3 ? '#8a9a3c' : '#56752f'; g.fillRect(vx + (j % 4 === 1 ? -2 : 4), Y + TT + j * 2, 2, 2); } }
          }
        }
        continue;
      }
      if (!solid(x - 1, y)) { g.fillStyle = '#0c0910'; g.fillRect(X, Y, 2, TT); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(X + 2, Y, 1, TT); }
      if (!solid(x + 1, y)) { g.fillStyle = '#0c0910'; g.fillRect(X + TT - 2, Y, 2, TT); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(X + TT - 5, Y, 3, TT); }
      if (!solid(x, y + 1)) {
        g.fillStyle = '#0c0910'; g.fillRect(X, Y + TT - 2, TT, 2);
        if (hash(x, y, 7 + seed) < .45) { // musgo pendurado
          const len = 4 + Math.floor(hash(x, y, 8) * 18), rx = X + 3 + Math.floor(hash(x, y, 9) * 26);
          for (let j = 0; j < len; j++) { g.fillStyle = j % 5 === 4 ? '#2f5a26' : '#4f8a34'; g.fillRect(rx + (Math.sin(j * .5) > .6 ? 1 : 0), Y + TT + j, 2, 1); }
          g.fillStyle = '#7ab84a'; g.fillRect(rx - 1, Y + TT + len, 3, 2);
        }
      }
    }
    // 2) borda de cima: pedra com musgo da referência (noite) ou grama com calçamento de pedra antiga (Normal)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (shown(x, y) && air(x, y - 1)) {
      const X = x * TT, Y = y * TT;
      if (DK) {
        this.lavaTop(g, X, Y, x, y, seed, !solid(x - 1, y), !solid(x + 1, y), lights);
        continue;
      }
      if (MK) {
        this.caveTop(g, X, Y, x, y, seed, !solid(x - 1, y), !solid(x + 1, y), at(x, y - 1) !== '^', lights);
        continue;
      }
      if (NK) {
        this.meadow(g, X, Y, x, y, seed, !shown(x - 1, y), !shown(x + 1, y), at(x, y - 1) !== '^');
      } else {
        const th = I.tile_top.height;
        sub(I.tile_top, (x % 2) * TT, 0, TT, th, X, Y - 6);
      }
    }
    // 3) plataformas de madeira e espinhos (no Normal, estacas de madeira)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = at(x, y), X = x * TT, Y = y * TT;
      if (t === '=' && MK) {
        this.caveSlab(g, X, Y, x, y, seed, at(x - 1, y) !== '=' && !solid(x - 1, y), at(x + 1, y) !== '=' && !solid(x + 1, y), lights);
      } else if (t === '=' && DK) {
        this.lavaSlab(g, X, Y, x, y, seed, at(x - 1, y) !== '=' && !solid(x - 1, y), at(x + 1, y) !== '=' && !solid(x + 1, y), lights);
      } else if (t === '=' && DL && DL !== 'N' && I['deco' + DL + '_plank']) {
        // tábua com musgo (Médio) ou laje de lava (Difícil): ponta esquerda, meio e ponta direita da mesma peça
        const P = I['deco' + DL + '_plank'], pw = P.width, L0 = at(x - 1, y) !== '=', R0 = at(x + 1, y) !== '=';
        const sx = L0 ? 0 : R0 ? pw - TT : Math.floor((pw - TT) / 2);
        sub(P, sx, 0, TT, P.height, X, Y - 3);
      } else if (t === '=' && NK) {
        this.bridge(g, X, Y, x, y, seed, at(x - 1, y) !== '=' && !shown(x - 1, y), at(x + 1, y) !== '=' && !shown(x + 1, y));
      } else if (t === '=') {
        const ph = I.tile_plank.height;
        sub(I.tile_plank, (x % 2) * TT, 0, TT, ph, X, Y - 3);
        if (at(x - 1, y) !== '=') { g.fillStyle = '#0c0910'; g.fillRect(X, Y - 1, 2, ph - 4); }
        if (at(x + 1, y) !== '=') { g.fillStyle = '#0c0910'; g.fillRect(X + TT - 2, Y - 1, 2, ph - 4); }
      } else if (t === '^') {
        const sp = DL && I['deco' + DL + '_spikes'] || I.tile_spikes; g.drawImage(sp, X + (TT - sp.width) / 2, Y + TT - sp.height);
        if (!DL) lights.push({ x: x * T + T / 2, y: y * T + T - 4, r: 16, col: '#c080ff' });
      }
    }
    // 4) enfeites: no chão (cogumelos, cristais...) e no teto (lanternas); nas hunts do Normal, os de outono
    const pre = DL ? 'deco' + DL + '_' : 'deco_', meta = key => DL ? this['DECO_' + DL][key] : REF_ART.deco[key];
    const table = DL ? this['FLOOR_' + DL] : this.FLOOR[this.GROUP[Scenery.ROOM_STYLE[room.id]] || 'green'];
    const glowAt = (D, im, dx, dy, fy) => ({ x: (dx + im.width * (D.gx ?? .5)) / K, y: (dy + im.height * (D.gy ?? fy)) / K });
    let skip = 0;
    const fR = DL === 'M' || DL === 'D' ? .26 : .16, cR = DL === 'M' || DL === 'D' ? .92 : .955; // caverna do Médio: mais enfeites
    for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) {
      if (skip > 0) { skip--; continue; }
      const X = x * TT, Y = y * TT, r = hash(x, y, 600 + seed);
      if (solid(x, y) && air(x, y - 1) && air(x, y - 2) && at(x, y - 1) !== '^' && at(x, y - 2) !== '^' && r < fR) { // nada de enfeite (lanterna, cristal...) dentro dos espinhos
        const key = this.pick(table, hash(x, y, 601 + seed)), im = I[pre + key], D = meta(key);
        if (!im) continue;
        let fits = true; for (let r2 = 3; r2 <= Math.ceil(im.height / TT); r2++) if (!air(x, y - r2)) fits = false; // itens altos precisam de espaço
        if (!fits) continue;
        const flip = hash(x, y, 602) < .5, dx = X + TT / 2 - im.width / 2 + Math.round((hash(x, y, 603) - .5) * 10), dy = Y - im.height + 6;
        if (flip) { g.save(); g.translate(dx + im.width, dy); g.scale(-1, 1); g.drawImage(im, 0, 0); g.restore(); } else g.drawImage(im, dx, dy);
        if (D.glow) lights.push({ ...glowAt(D, im, dx, dy, .45), r: 22 + im.height / 4, col: D.glow });
        skip = 2;
      } else if (shown(x, y) && air(x, y + 1) && air(x, y + 2) && air(x, y + 3) && r > cR) {
        const CL = DL ? this['CEIL_' + DL] : ['lantern_teal', 'lantern_gold', 'lantern_teal'], key = CL[Math.floor(hash(x, y, 604) * CL.length)], im = I[pre + key], D = meta(key);
        if (!im) continue;
        const dx = X + TT / 2 - im.width / 2, dy = Y + TT - 2;
        g.drawImage(im, dx, dy);
        if (D.glow) lights.push({ ...glowAt(D, im, dx, dy, .7), r: 34, col: D.glow });
        skip = 3;
      }
    }
    // leve tom da área, para cada lugar manter a sua cara
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = Scenery.rgba(st.mist, .07); g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over';
    c.k = K; c.lights = lights; c.key = this.bgKey(room.id);
    return c;
  },

  // ---------- fundo ----------
  LW: 1280, LH: 330,
  // desenha a faixa e a mesma faixa espelhada ao lado, para emendar sem costura
  strip(g, im, y) {
    g.drawImage(im, 0, y);
    g.save(); g.translate(im.width * 2, 0); g.scale(-1, 1); g.drawImage(im, 0, y); g.restore();
  },
  // some a borda de cima da camada aos poucos (névoa)
  fadeTop(g, y, h) {
    g.save(); g.globalCompositeOperation = 'destination-out';
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, this.LW, y + h); g.restore();
  },
  avg(im, y) { // cor média de uma linha da imagem
    const [c, g] = makeCanvas(im.width, 1); g.drawImage(im, 0, -y); const d = g.getImageData(0, 0, im.width, 1).data;
    let r = 0, gg = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; } const n = d.length / 4;
    return [r / n, gg / n, b / n].map(Math.round);
  },
  tint(g, st, a) { // leve tom de cada área por cima, para cada lugar manter a sua cara
    g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = Scenery.rgba(st.mist, a); g.fillRect(0, 0, this.LW, this.LH); g.restore();
  },
  // Médio e Difícil: 3 camadas do mesmo tamanho (2576x976), em resolução cheia; espelhadas ao desenhar, como no Normal
  buildBgM(base, L) {
    const p1 = this.img[`bg${L}_p1`], p2 = this.img[`bg${L}_p2`], p3 = this.img[`bg${L}_p3`], LH = this.LH, K = RS, W = Math.round(p1.width * LH / p1.height);
    const put = (im, cut = 0) => { // cut: parte de cima vazia, que não precisa ser guardada (a frente desce 12 px para esconder a borda de baixo)
      const [c, g] = makeCanvas(W * K, (LH - cut) * K); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(im, 0, -cut * K, W * K, LH * K);
      if (L === 'D' && im !== p2) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .6; g.drawImage(im, 0, -cut * K, W * K, LH * K); } // cena escura: um pouco mais de luz
      return { img: c, y: cut, h: LH - cut };
    };
    return { far: put(p1), mid: put(p2), near: { ...put(p3, 140), y: 152 }, rays: null, LW: W * 2, LH, style: base.style, key: L };
  },
  // Normal: 3 faixas em resolução cheia (3200 px = 800 px lógicos); cada uma guarda só a sua altura e é espelhada ao desenhar
  buildBgN(base) {
    const I = this.img, W = 800, LH = this.LH, K = RS;
    const put = (im, y, sky) => {
      const ih = im.height / 4, h = sky ? LH : ih, [c, g] = makeCanvas(W * K, Math.round(h * K));
      g.scale(K, K); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      if (sky) { const gr = g.createLinearGradient(0, 0, 0, LH); for (const [p, col] of sky) gr.addColorStop(p, col); g.fillStyle = gr; g.fillRect(0, 0, W, LH); }
      if (sky) { // a base da faixa some na névoa
        const [t, tg] = makeCanvas(im.width, im.height); tg.drawImage(im, 0, 0); tg.globalCompositeOperation = 'destination-out';
        const gr = tg.createLinearGradient(0, im.height - 110, 0, im.height); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); tg.fillStyle = gr; tg.fillRect(0, im.height - 110, im.width, 110);
        im = t;
      }
      g.drawImage(im, 0, sky ? y : 0, W, ih);
      return { img: c, y: sky ? 0 : y, h };
    };
    const far = put(I.bgN_p1, 0, [[0, '#3b2f74'], [.2, '#7a4488'], [.36, '#d06a78'], [.46, '#f0a078'], [.58, '#7a5c90'], [1, '#1c1840']]);
    const m = I.bgN_p2, n = I.bgN_p3;
    return { far, mid: put(m, LH - 20 - m.height / 4), near: put(n, LH - n.height / 4), rays: null, LW: W * 2, LH, style: base.style, key: 'N' };
  },
  buildBg(theme, seed, id) {
    const hk = this.bgKey(id);
    if (hk) { // hunts: o mesmo fundo serve para todas as salas da dificuldade; guarda pronto para não remontar a cada mapa
      const style = Scenery.style(id), tag = hk + RS;
      if (this._bgTag !== tag) { this._bgc = null; this._bgc = hk === 'N' ? this.buildBgN({ style }) : this.buildBgM({ style }, hk); this._bgTag = tag; }
      return { ...this._bgc, style };
    }
    const base = Scenery.buildBg(theme, seed, id), st = base.style, key = this.bgKey(id), P = key ? 'bg' + key + '_' : 'bg_', I = this.img, tk = key ? .45 : 1;
    const LW = this.LW, LH = this.LH, [far, gf] = makeCanvas(LW, LH), [mid, gm] = makeCanvas(LW, LH), [near, gn] = makeCanvas(LW, LH);
    // longe: céu com lua e castelo; embaixo continua na cor da névoa
    const F = I[P + 'far'], fogC = this.avg(F, F.height - 1), skyC = this.avg(F, 0);
    const gr = gf.createLinearGradient(0, 0, 0, LH); gr.addColorStop(0, `rgb(${skyC})`); gr.addColorStop(F.height / LH, `rgb(${fogC})`); gr.addColorStop(1, `rgb(${fogC.map(v => v * .55 | 0)})`);
    gf.fillStyle = gr; gf.fillRect(0, 0, LW, LH);
    this.strip(gf, F, 0);
    this.tint(gf, st, .1 * tk);
    // meio: floresta com ilhas, cristais e cogumelos
    const M = I[P + 'mid'], my = LH - M.height - 58;
    this.strip(gm, M, my); this.fadeTop(gm, my, 34);
    this.tint(gm, st, .08 * tk);
    // perto: cogumelos e cristais grandes brilhando
    const N = I[P + 'near'], ny = LH - N.height;
    this.strip(gn, N, ny); this.fadeTop(gn, ny, 40);
    this.tint(gn, st, .06 * tk);
    return { far, mid, near, rays: base.rays, LW, LH, style: st, key };
  },
};

// ---------- monstros ----------
Object.assign(RefArt, {
  cache: {},
  // versão do quadro: normal, tingida pela força (tier) ou branca (piscar ao levar dano)
  frame(mob, anim, i, mode, col) {
    const key = `${mob}_${anim}_${i}_${mode}_${col || ''}`;
    if (this.cache[key]) return this.cache[key];
    const im = this.img[`mob_${mob}_${anim}_${i}`];
    if (!im || mode === 'plain') return im;
    const [c, g] = makeCanvas(im.width, im.height); g.drawImage(im, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    if (mode === 'white') { g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); }
    else { g.globalCompositeOperation = 'color'; g.globalAlpha = .3; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0); }
    return (this.cache[key] = c);
  },
  // desenha com os pés na base da caixa do inimigo, virado para onde ele anda
  drawMob(c, e, X, Y, mob, anim, t, tint, air) {
    const def = REF_ART.mob[mob], list = def.anim[anim] || def.anim.walk, i = ((t % list.length) + list.length) % list.length;
    const mode = e.flash > 0 ? 'white' : tint ? 'tint' : 'plain', im = this.frame(mob, anim, i, mode, tint);
    if (!im) return false;
    const w = im.width / 2, h = im.height / 2, face = (e.facing ?? e.dir ?? (e.vx < 0 ? -1 : 1)) < 0 ? -1 : 1, dx = (list[i].dx || 0) / 2;
    const bx = Math.round((X + (e.w || 14) / 2 + dx * face) * 2) / 2, by = Math.round((air ? Y + (e.h || 10) / 2 + h / 2 : Y + (e.h || 10) + 1) * 2) / 2; // voadores: centro da caixa
    if (face > 0) c.drawImage(im, bx - w / 2, by - h, w, h);
    else { c.save(); c.translate(bx, 0); c.scale(-1, 1); c.drawImage(im, -w / 2, by - h, w, h); c.restore(); }
    return true;
  },
  // cor de cada força (tier), a mesma paleta que os besouros usavam; a força 1 fica com a cor original
  tierCol(e) { if (!e.tier || e.tier <= 1 || typeof CRAWLER_PAL === 'undefined') return null; const p = CRAWLER_PAL[e.tier - 1]; return p ? p[1] : null; },
});

(() => {
  const orig = { crawler: Art.crawler, hopper: Art.hopper, golem: Art.golem, flyer: Art.flyer, wasp: Art.wasp };
  // metade das áreas usa a versão alternativa (pedido do usuário): zumbi de máscara no lugar da gosma, golem-cogumelo no lugar do goblin
  const ALT = { crawler: ['trilha', 'abismo', 'copa', 'ruinas', 'pantano'], golem: ['pantano', 'cristal'] };
  const alt = k => { try { return ALT[k].includes(World.id); } catch (e) { return false; } };
  const ok = () => RefArt.ready && RefArt.img.mob_slime_walk_0;
  // Besouro → gosma de caveira (anda sempre)
  Art.crawler = function (c, e, X, Y, frame) {
    if (!ok()) return orig.crawler.call(Art, c, e, X, Y, frame);
    const anim = e.kbT > 0 ? 'hurt' : 'walk';
    RefArt.drawMob(c, e, X, Y, alt('crawler') ? 'zombie' : 'slime', anim, Math.floor((frame + (e.seed || 0) * 13) / 6), RefArt.tierCol(e));
  };
  // Grilo-Saltador → esqueleto de manto (parado, agachado para saltar ou no ar)
  Art.hopper = function (c, e, X, Y, frame) {
    if (!ok()) return orig.hopper.call(Art, c, e, X, Y, frame);
    const anim = e.kbT > 0 ? 'hurt' : !e.onGround ? 'jump' : e.crouch ? 'crouch' : 'idle';
    const t = anim === 'jump' ? (e.vy < 0 ? 0 : 1) : anim === 'crouch' ? Math.min(2, Math.floor((14 - (e.cd || 0)) / 5)) : Math.floor(frame / 20);
    RefArt.drawMob(c, e, X, Y, 'skeleton', anim, t, RefArt.tierCol(e));
  };
  // Golem de Musgo → goblin de chifres (anda devagar)
  Art.golem = function (c, e, X, Y, frame) {
    if (!ok()) return orig.golem.call(Art, c, e, X, Y, frame);
    const anim = e.kbT > 0 ? 'hurt' : 'walk';
    RefArt.drawMob(c, e, X, Y, alt('golem') ? 'mushroom' : 'goblin', anim, Math.floor((frame + (e.seed || 0) * 7) / 8), RefArt.tierCol(e));
  };
  // Morcego → morcego-mosquito (bate as asas)
  Art.flyer = function (c, e, X, Y, frame) {
    if (!ok() || !RefArt.img.mob_mosquito_fly_0) return orig.flyer.call(Art, c, e, X, Y, frame);
    const anim = e.kbT > 0 ? 'hurt' : 'fly';
    RefArt.drawMob(c, e, X, Y, 'mosquito', anim, Math.floor((frame + (e.t || 0)) / 3), RefArt.tierCol(e), true);
  };
  // Vespa-Lança → o mesmo mosquito, com o ferrão para a frente na investida
  Art.wasp = function (c, e, X, Y, frame) {
    if (!ok() || !RefArt.img.mob_mosquito_fly_0) return orig.wasp.call(Art, c, e, X, Y, frame);
    const anim = e.state === 'dash' ? 'dash' : 'fly', jit = e.state === 'wind' ? (frame % 4 < 2 ? -.5 : .5) : 0;
    RefArt.drawMob(c, e, X + jit, Y, 'mosquito', anim, Math.floor((frame + (e.t || 0)) / (e.state === 'wind' ? 2 : 3)), RefArt.tierCol(e) || '#c8a040', true);
  };
})();

(() => {
  // cristal quebrável (soltam fragmentos): nas hunts do Normal vira a caixa da prancha; continua igual no jogo
  const bs = Art.stash;
  Art.stash = function (c, X, Y, frame) {
    const L = RefArt.bgKey(World.id), im = L && RefArt.img['deco' + L + '_crate'];
    if (!im) return bs.call(Art, c, X, Y, frame);
    const w = im.width / 2, h = im.height / 2;
    c.drawImage(im, Math.round((X + 8 - w / 2) * 2) / 2, Y + 16 - h, w, h);
    if (frame % 120 < 8) { c.fillStyle = 'rgba(255,220,150,.55)'; c.fillRect(Math.round(X + 3 + (frame % 120)), Y + 16 - h + 2, 1, 2); } // brilho passando
  };
  const bb = Art.buildBg;
  Art.bgKey = id => RefArt.ready ? RefArt.bgKey(id) : '';
  Art.buildBg = function (theme, seed, id) { return RefArt.ready && RefArt.img.bg_far ? RefArt.buildBg(theme, seed, id) : bb.call(Art, theme, seed, id); };
  const bt = Art.buildTiles;
  Art.buildTiles = function (room) { return RefArt.ready && RefArt.img.tile_wall ? RefArt.buildTiles(room) : bt.call(Art, room); };
  RefArt.load();
})();
