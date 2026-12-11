'use strict';
// ============================================================
//  Habilidades e barra de habilidades (pedido do usuário em 2026-12-10, arquivo message.txt
//  + exemplo_barra_habilidades_arqueiro). Cada personagem tem:
//   - Q: habilidade da classe (gasta Essência e tem recarga);
//   - E: habilidade da arma (ainda não existe: slot travado com cadeado);
//   - Passiva: o anel equipado (só exibe; sem recarga e sem tecla).
//  Na hunt, com o AUTO ligado, o jogo usa a Q sozinho quando tem Essência, a recarga acabou e há alvo;
//  com o AUTO desligado ou no chefe, quem decide é o jogador (tecla Q ou clique no slot). Valores são exemplo, não balanceamento final.
// ============================================================

const SKILLS = {
  andarilho: {
    id: 'corte', name: 'Corte Giratório', cost: 20, cd: 10, icon: 'img/skills/corte-giratorio.png',
    tip: {
      forca: 'gira a espada: 2x o dano em cada alvo e +40% de defesa por 5 s',
      alcance: 'em volta do Andarilho', atinge: 'todos os inimigos ao redor',
    },
  },
  mago: {
    id: 'arcana', name: 'Explosão Arcana', cost: 30, cd: 12, icon: 'img/skills/explosao-arcana.png',
    tip: {
      forca: 'explosão em área, o maior dano das 4 classes (3,2x)',
      alcance: 'à distância, no inimigo mais perto', atinge: 'todos na área da explosão',
    },
  },
  arqueiro: {
    id: 'chuva', name: 'Chuva de Flechas', cost: 25, cd: 10, icon: 'img/skills/chuva-de-flechas.png',
    tip: {
      forca: 'várias flechas em área, alto crítico',
      alcance: 'área à frente do Arqueiro', atinge: 'vários alvos em volta',
    },
  },
  sacerdote: {
    id: 'bencao', name: 'Bênção da Luz', cost: 25, cd: 15, icon: 'img/skills/bencao-da-luz.png',
    tip: {
      forca: 'cura 30% da vida máxima e +30% de dano por 8 s',
      alcance: 'o próprio Sacerdote', atinge: 'só quem lança',
    },
  },
};
// ============================================================
//  Habilidade E (slot da arma). Por enquanto só o Mago tem (pedido do usuário em 2026-12-10, referência
//  gif_mago-explosao-arcana1.gif): o mago carrega o cajado com um círculo mágico nos pés, solta uma explosão à
//  frente e cria uma esfera de energia ligada ao cajado por raios, que explode no fim (o portal de runas da
//  1ª versão virou esfera a pedido do usuário).
//  As outras classes continuam com o slot E travado.
// ============================================================
const SKILLS2 = {
  mago: {
    id: 'portal', name: 'Esfera Arcana', cost: 40, cd: 18, icon: null, // ícone desenhado quando a prancha carrega
    tip: {
      forca: 'cria uma esfera de energia ligada ao cajado por raios: explosão ao surgir, 5 pulsos e explode no fim (5,6x no total)',
      alcance: 'à frente do Mago, no inimigo mais perto', atinge: 'todos dentro da esfera',
    },
  },
};

// reserva: só se alguma classe ficar sem arquivo de ícone (em 2026-12-10 as 4 já têm o seu em img/skills)
const SKILL_ICON_FALLBACK = { andarilho: 'sword', mago: 'orb', sacerdote: 'spark', arqueiro: 'bow' };

// ============================================================
//  Efeito visual das skills Q (pedido do usuário em 2026-12-10): peças recortadas da prancha
//  img/vfx/prancha-b.webp. Só desenho: dano, cura e recarga continuam como antes.
//   - Corte Giratório (Andarilho): dois cortes de fogo girando em volta do herói + faísca em quem apanha
//   - Explosão Arcana (Mago): círculo rúnico roxo no chão do alvo, depois a explosão roxa
//   - Bênção da Luz (Sacerdote): círculo rúnico dourado nos pés + coluna de luz subindo
//  O Arqueiro (Chuva de Flechas) não usa nada daqui.
// ============================================================
const SkillFX = {
  ready: false, pc: {}, list: [],
  BOX: {
    cut1: [478, 184, 545, 262], cut2: [231, 189, 291, 246], star: [184, 341, 247, 377],
    boom1: [234, 422, 300, 482], boom2: [737, 414, 834, 489], runeP: [653, 495, 713, 555],
    runeB: [464, 495, 528, 555], pillar: [777, 494, 834, 555],
  },
  FIRE: [[120, 30, 0], [255, 110, 20], [255, 200, 90], [255, 255, 230]],
  GOLD: [[140, 80, 10], [255, 190, 60], [255, 236, 160], [255, 255, 240]],
  // anel equipado: o efeito ganha a cor do elemento (sem anel: fogo no Corte, roxo na Explosão, dourado na Bênção)
  EL: {
    fogo: [[120, 30, 0], [255, 110, 20], [255, 200, 90], [255, 255, 230]],
    gelo: [[20, 60, 140], [80, 170, 255], [190, 235, 255], [255, 255, 255]],
    eletrico: [[110, 90, 0], [255, 225, 50], [255, 248, 160], [255, 255, 255]],
    sombrio: [[50, 10, 90], [150, 70, 240], [220, 170, 255], [255, 240, 255]],
  },
  cache: {},
  // peça k na cor do elemento el (ou a peça original/padrão, sem anel)
  get(k, el) {
    if (!el || !this.EL[el]) return this.pc[k];
    const key = k + ':' + el;
    return this.cache[key] || (this.cache[key] = Powers.recolor(this.pc[k], this.EL[el]));
  },
  ringEl() { const r = typeof Rings !== 'undefined' && Rings.equipped(); return r ? r.el : null; },
  load() {
    const im = new Image();
    im.onload = () => {
      const cut = ([x0, y0, x1, y1]) => { const c = document.createElement('canvas'); c.width = x1 - x0; c.height = y1 - y0; c.getContext('2d').drawImage(im, x0, y0, c.width, c.height, 0, 0, c.width, c.height); return c; };
      for (const k in this.BOX) this.pc[k] = cut(this.BOX[k]);
      const rc = (src, P) => typeof Powers !== 'undefined' ? Powers.recolor(src, P) : src;
      this.pc.starFire = rc(this.pc.star, this.FIRE);
      this.pc.starGold = rc(this.pc.star, this.GOLD);
      this.pc.runeGold = rc(this.pc.runeB, this.GOLD);
      this.pc.pillarGold = rc(this.pc.pillar, this.GOLD);
      this.ready = true;
      try { SKILLS2.mago.icon = this.portalIcon(); if (typeof Bar !== 'undefined') Bar._key = null; } catch (e) { console.warn('ícone do Portal', e); }
    };
    im.src = 'img/vfx/prancha-b.webp?v=1';
  },
  add(o) { if (!this.ready) return; o.t = 0; o.el = this.ringEl(); this.list.push(o); if (this.list.length > 24) this.list.shift(); },
  // avança no passo do jogo (acompanha a velocidade do ADMIN)
  update() { for (const o of this.list) o.t++; this.list = this.list.filter(o => o.t < o.max); },
  // desenha a peça centrada em (0, 0) com altura h; sy achata (círculo deitado no chão)
  put(c, im, h, sy = 1, ay = .5) { const w = im.width * h / im.height; c.drawImage(im, -w / 2, -h * ay * sy, w, h * sy); },
  // cores do portal: [escuro, meio, claro] (sem anel: roxo arcano, como na referência)
  PCOL: {
    none: ['#5a1fd0', '#b070ff', '#f2e0ff'], fogo: ['#c02800', '#ff8a20', '#fff0b0'], gelo: ['#1a5ad0', '#6cc8ff', '#e8faff'],
    eletrico: ['#b08a00', '#ffe040', '#fffbe0'], sombrio: ['#3a0a6a', '#9a40f0', '#e6c8ff'],
  },
  // ícone do slot E (pixel art, fundo transparente, no estilo dos ícones da Q): esfera de energia com o
  // plasma girando, raios saindo e o cajado do Mago com o orbe na frente. Desenhado em 64 px e ampliado 2x sem
  // suavizar, para ficar com cara de pixel.
  portalIcon() {
    const S = 64, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
    const ell = (rx, ry) => { g.beginPath(); g.ellipse(32, 30, rx, ry, 0, 0, Math.PI * 2); };
    // brilho de fundo
    let gr = g.createRadialGradient(32, 30, 2, 32, 30, 31); gr.addColorStop(0, '#d8b0ffaa'); gr.addColorStop(.6, '#7a3cff44'); gr.addColorStop(1, '#7a3cff00');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    // esfera de energia: contorno escuro, corpo com núcleo claro, plasma girando e reflexo
    g.fillStyle = '#12061f'; g.beginPath(); g.arc(34, 28, 21, 0, Math.PI * 2); g.fill();
    gr = g.createRadialGradient(29, 23, 0, 34, 28, 19); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.3, '#e6ccff'); gr.addColorStop(.7, '#9450ff'); gr.addColorStop(1, '#4a16b0');
    g.fillStyle = gr; g.beginPath(); g.arc(34, 28, 19, 0, Math.PI * 2); g.fill();
    g.save(); g.beginPath(); g.arc(34, 28, 19, 0, Math.PI * 2); g.clip();
    g.strokeStyle = '#f4e8ff'; g.lineWidth = 1.3;
    for (let i = 0; i < 3; i++) { g.beginPath(); for (let k = 0; k <= 10; k++) { const an = i * 2.09 + k * .42, r = k * 1.8; const x = 34 + Math.cos(an) * r, y = 28 + Math.sin(an) * r * .8; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    g.restore();
    g.lineWidth = 1.2; g.strokeStyle = '#d8b8ff'; g.beginPath(); g.arc(34, 28, 18.5, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#ffffffcc'; g.beginPath(); g.ellipse(27, 20, 4.5, 2.4, -.6, 0, Math.PI * 2); g.fill();
    // raios saindo da esfera
    const bolt = pts => { for (const [w, cl] of [[3, '#8a4cff'], [1.2, '#ffffff']]) { g.lineWidth = w; g.strokeStyle = cl; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); } };
    bolt([[46, 14], [52, 10], [50, 6], [58, 3]]);
    bolt([[48, 40], [54, 42], [52, 47], [60, 50]]);
    bolt([[18, 12], [13, 9], [15, 5], [8, 3]]);
    // cajado na diagonal (embaixo à esquerda) com o orbe brilhando
    g.lineCap = 'round';
    g.lineWidth = 5; g.strokeStyle = '#140a06'; g.beginPath(); g.moveTo(6, 60); g.lineTo(22, 40); g.stroke();
    g.lineWidth = 3; g.strokeStyle = '#7a4a22'; g.beginPath(); g.moveTo(6, 60); g.lineTo(22, 40); g.stroke();
    g.lineWidth = 1; g.strokeStyle = '#b07a3e'; g.beginPath(); g.moveTo(7, 58); g.lineTo(21, 41); g.stroke();
    gr = g.createRadialGradient(24, 37, 0, 24, 37, 9); gr.addColorStop(0, '#ffffffee'); gr.addColorStop(.5, '#b070ff88'); gr.addColorStop(1, '#7a3cff00');
    g.fillStyle = gr; g.beginPath(); g.arc(24, 37, 9, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#12061f'; g.beginPath(); g.arc(24, 37, 4.6, 0, Math.PI * 2); g.fill();
    gr = g.createRadialGradient(23, 36, 0, 24, 37, 4); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.5, '#c890ff'); gr.addColorStop(1, '#5a1fd0');
    g.fillStyle = gr; g.beginPath(); g.arc(24, 37, 3.6, 0, Math.PI * 2); g.fill();
    // estrelinhas
    g.fillStyle = '#ffffff';
    for (const [x, y] of [[9, 24], [55, 25], [42, 56], [28, 4]]) { g.fillRect(x, y - 2, 1, 5); g.fillRect(x - 2, y, 5, 1); }
    // ampliado 2x, sem suavizar
    const o = document.createElement('canvas'); o.width = o.height = 128; const og = o.getContext('2d');
    og.imageSmoothingEnabled = false; og.drawImage(c, 0, 0, 128, 128);
    return o.toDataURL();
  },
  // raio em zigue-zague de (x0, y0) até (x1, y1)
  bolt(ctx, x0, y0, x1, y1, seed, col) {
    const n = 7, pts = [[x0, y0]]; let r = seed;
    const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280 - .5;
    for (let i = 1; i < n; i++) { const q = i / n; pts.push([x0 + (x1 - x0) * q + rnd() * 10, y0 + (y1 - y0) * q + rnd() * 14]); }
    pts.push([x1, y1]);
    for (const [w, a, c] of [[3.5, .35, col[1]], [1.4, 1, col[2]]]) {
      ctx.globalAlpha *= a; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath();
      pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); ctx.globalAlpha /= a;
    }
  },
  drawPortal(ctx, o, cx, cy) {
    const p = Game.player, col = this.PCOL[o.el] || this.PCOL.none, t = o.t;
    const X = Math.round(o.x - cx), GY = Math.round(o.gy - cy), Y = GY - 26;
    const tipX = Math.round(p.cx + o.dir * 10 - cx), tipY = Math.round(p.y + 3 - cy);
    ctx.save(); ctx.globalCompositeOperation = o.el === 'sombrio' ? 'source-over' : 'lighter';
    // 1) círculo mágico nos pés do Mago (abre na carga, some quando o portal abre)
    if (t < 40) {
      const a = t < 8 ? t / 8 : t > 30 ? (40 - t) / 10 : 1;
      ctx.save(); ctx.translate(Math.round(p.cx - cx), Math.round(p.y + p.h - cy)); ctx.globalAlpha = a; ctx.scale(1, .3); ctx.rotate(t * .07);
      this.put(ctx, this.get('runeP', o.el), 62 * (.5 + .5 * Math.min(1, t / 10))); ctx.restore();
    }
    // 2) a ponta do cajado brilha (carga) e solta raios até o portal
    if (t < 96) {
      const gl = t < 24 ? 4 + t * .35 : 7 + Math.sin(t * .8) * 1.5, gr = ctx.createRadialGradient(tipX, tipY, 0, tipX, tipY, gl * 2);
      gr.addColorStop(0, col[2]); gr.addColorStop(.35, col[1] + 'cc'); gr.addColorStop(1, col[0] + '00');
      ctx.globalAlpha = t > 86 ? (96 - t) / 10 : 1; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(tipX, tipY, gl * 2, 0, Math.PI * 2); ctx.fill();
      if (t < 24) { ctx.save(); ctx.translate(tipX, tipY); ctx.rotate(t * .2); this.put(ctx, this.get('star', o.el), 10 + t * .7); ctx.restore(); }
      ctx.globalAlpha = 1;
    }
    // 3) explosão na abertura
    if (t >= 22 && t < 40) {
      const e = (t - 22) / 18; ctx.save(); ctx.translate(X, Y); ctx.globalAlpha = e < .4 ? 1 : (1 - e) / .6;
      this.put(ctx, this.get('boom1', o.el), 40 + 46 * Math.min(1, e * 2.2)); ctx.restore();
    }
    // 4) a esfera de energia (cresce, pulsa com o plasma girando dentro, raios na borda; fecha comprimindo e explode)
    //    (2026-12-10: o usuário pediu para trocar o portal de runas da 1ª versão por uma bola de energia)
    if (t >= 26) {
      const open = Math.min(1, (t - 26) / 10), shrink = t > 92 ? Math.min(1, (t - 92) / 8) : 0;
      const pulse = 1 + Math.sin(t * .55) * .06, R = 22 * open * pulse * (1 - shrink * .7), seed = Math.floor(t / 3) * 131 + 7;
      if (t < 100) {
        // brilho no chão embaixo da esfera
        ctx.save(); ctx.translate(X, GY); ctx.scale(1, .25); ctx.globalAlpha = .8 * open;
        let g = ctx.createRadialGradient(0, 0, 0, 0, 0, 46); g.addColorStop(0, col[1] + 'cc'); g.addColorStop(1, col[0] + '00');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        ctx.save(); ctx.translate(X, Y);
        // halo
        g = ctx.createRadialGradient(0, 0, R * .5, 0, 0, R * 2.1); g.addColorStop(0, col[1] + '99'); g.addColorStop(1, col[0] + '00');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 2.1, 0, Math.PI * 2); ctx.fill();
        // corpo da esfera (núcleo claro, borda na cor)
        g = ctx.createRadialGradient(-R * .25, -R * .25, 0, 0, 0, R); g.addColorStop(0, '#ffffff'); g.addColorStop(.3, col[2]); g.addColorStop(.7, col[1]); g.addColorStop(1, col[0]);
        ctx.globalAlpha = .9; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
        // plasma girando por dentro
        ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.clip();
        ctx.strokeStyle = col[2]; ctx.lineWidth = 1.4; ctx.globalAlpha = .75;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath(); const a0 = i * 2.09 + t * .2 * o.dir;
          for (let k = 0; k <= 12; k++) { const an = a0 + k * .38, r = R * k / 12; const x = Math.cos(an) * r, y = Math.sin(an) * r * .8; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
          ctx.stroke();
        }
        ctx.restore();
        // aro brilhante e reflexo
        ctx.globalAlpha = .9; ctx.strokeStyle = col[2]; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = .6; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(-R * .35, -R * .42, R * .22, R * .12, -.6, 0, Math.PI * 2); ctx.fill();
        // faíscas orbitando
        ctx.globalAlpha = open;
        for (let i = 0; i < 5; i++) {
          const an = i / 5 * Math.PI * 2 + t * .09 * o.dir, rr = R * 1.35 + Math.sin(t * .3 + i) * 3;
          ctx.save(); ctx.translate(Math.cos(an) * rr, Math.sin(an) * rr * .75); ctx.rotate(t * .2); this.put(ctx, this.get('star', o.el || 'sombrio'), 8); ctx.restore();
        }
        // raios estalando na borda
        if (t < 92) for (let i = 0; i < 3; i++) {
          if ((t + i * 2) % 7 > 4) continue;
          const an = ((seed + i * 97) % 628) / 100, an2 = an + .9 + i * .3;
          ctx.globalAlpha = .9; this.bolt(ctx, Math.cos(an) * R * .3, Math.sin(an) * R * .3, Math.cos(an2) * R * 1.6, Math.sin(an2) * R * 1.6, seed + i * 53, col);
        }
        ctx.restore();
      }
      // raios do cajado até a esfera
      if (t < 92) {
        ctx.globalAlpha = Math.min(1, (t - 26) / 6);
        this.bolt(ctx, tipX, tipY, X - o.dir * R * .8, Y, seed, col);
        if (t % 5 < 3) this.bolt(ctx, tipX, tipY, X - o.dir * R * .5, Y - R * .6, seed + 29, col);
        ctx.globalAlpha = 1;
      }
      // fechando: explode
      if (t >= 98) {
        const e = (t - 98) / 14; ctx.save(); ctx.translate(X, Y); ctx.globalAlpha = e < .4 ? 1 : Math.max(0, (1 - e) / .6);
        this.put(ctx, this.get('boom1', o.el), 36 + 50 * Math.min(1, e * 2)); ctx.restore();
      }
    }
    ctx.restore();
  },
  draw(ctx, cx, cy) {
    if (typeof Skills !== 'undefined' && Skills.portals.length && this.ready) {
      ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      for (const o of Skills.portals) this.drawPortal(ctx, o, cx, cy);
      ctx.restore();
    }
    if (!this.list.length) return;
    const p = Game.player;
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.globalCompositeOperation = 'lighter';
    for (const o of this.list) {
      const q = o.t / o.max, P = this.pc, out = q > .7 ? (1 - q) / .3 : 1;
      ctx.save();
      // sombrio escuro e a Bênção (dourado sobre o céu claro) em cor cheia; o resto soma luz
      ctx.globalCompositeOperation = o.el === 'sombrio' || o.k === 'bencao' ? 'source-over' : 'lighter';
      if (o.k === 'corte') {
        // dois cortes opostos dando 2 voltas em volta do herói
        const x = p.cx - cx, y = p.cy - cy, a = q * Math.PI * 4 * o.dir, grow = Math.min(1, q * 5);
        ctx.translate(Math.round(x), Math.round(y)); ctx.globalAlpha = out;
        for (let i = 0; i < 2; i++) {
          ctx.save(); ctx.rotate(a + i * Math.PI); ctx.translate(14, 0); this.put(ctx, this.get(i ? 'cut2' : 'cut1', o.el), 54 * (.6 + .4 * grow)); ctx.restore();
        }
      } else if (o.k === 'faisca') {
        ctx.translate(Math.round(o.x - cx), Math.round(o.y - cy)); ctx.globalAlpha = out; ctx.rotate(o.rot);
        this.put(ctx, o.el ? this.get('star', o.el) : P.starFire, 30 * (.5 + .5 * Math.min(1, q * 3)));
      } else if (o.k === 'arcana') {
        const x = Math.round(o.x - cx), y = Math.round(o.y - cy), gy = Math.round(o.gy - cy);
        // círculo rúnico deitado no chão: abre, gira e some
        const rq = Math.min(1, o.t / 8);
        ctx.save(); ctx.translate(x, gy); ctx.globalAlpha = (o.t < 26 ? 1 : Math.max(0, 1 - (o.t - 26) / 10)) * .95;
        ctx.scale(1, .32); ctx.rotate(o.t * .08); this.put(ctx, this.get('runeP', o.el), 80 * (.4 + .6 * rq)); ctx.restore();
        // explosão: primeiro a nuvem roxa, depois a grande com o anel no chão
        if (o.t >= 6) {
          const e = (o.t - 6) / (o.max - 6);
          ctx.save(); ctx.translate(x, y); ctx.globalAlpha = e < .5 ? 1 : Math.max(0, 1 - (e - .5) / .3);
          this.put(ctx, this.get('boom1', o.el), 34 + 30 * Math.min(1, e * 3)); ctx.restore();
        }
        if (o.t >= 10) {
          const e = (o.t - 10) / (o.max - 10);
          ctx.save(); ctx.translate(x, gy); ctx.globalAlpha = e < .55 ? 1 : (1 - e) / .45;
          this.put(ctx, this.get('boom2', o.el), 50 + 34 * Math.min(1, e * 2.5), 1, .82); ctx.restore();
        }
      } else if (o.k === 'bencao') {
        const x = Math.round(p.cx - cx), gy = Math.round(p.y + p.h - cy), rq = Math.min(1, o.t / 10);
        // círculo dourado nos pés
        ctx.save(); ctx.translate(x, gy); ctx.globalAlpha = out; ctx.scale(1, .3); ctx.rotate(-o.t * .05);
        this.put(ctx, o.el ? this.get('runeB', o.el) : P.runeGold, 76 * (.4 + .6 * rq)); ctx.restore();
        // coluna de luz subindo dos pés
        const ph = 84 * Math.min(1, o.t / 12);
        ctx.save(); ctx.translate(x, gy + 4); ctx.globalAlpha = out * .8;
        const pil = o.el ? this.get('pillar', o.el) : P.pillarGold, w = pil.width * 84 / pil.height;
        ctx.drawImage(pil, -w / 2, -ph, w, ph); ctx.restore();
        // brilho no peito no começo
        if (o.t < 16) { ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, Math.round(p.cy - cy)); ctx.globalAlpha = 1 - o.t / 16; this.put(ctx, o.el ? this.get('star', o.el) : P.starGold, 26 + o.t * 2.4); }
      }
      ctx.restore();
    }
    ctx.restore();
  },
};
SkillFX.load();

const Skills = {
  cdT: 0,          // recarga restante da Q, em quadros (60 por segundo de jogo)
  cd2T: 0,         // recarga restante da E
  portals: [],     // Esfera Arcana (Mago, E) ativas
  defT: 0,         // Corte Giratório: defesa ativa
  buffT: 0,        // Bênção da Luz: dano extra ativo
  rain: [],        // Chuva de Flechas: flechas que ainda vão cair
  def() { return SKILLS[CLS] || SKILLS.andarilho; },
  ready() { return this.cdT <= 0 && S.essence >= this.def().cost; },
  // usados por Stats.dmg e Game.hurtPlayer
  dmgMult() { return this.buffT > 0 ? 1.3 : 1; },
  defense() { return this.defT > 0 ? .4 : 0; },
  reset() { this.cdT = 0; this.cd2T = 0; this.defT = 0; this.buffT = 0; this.rain.length = 0; this.portals.length = 0; },
  def2() { return SKILLS2[CLS] || null; },
  ready2() { const d = this.def2(); return !!d && this.cd2T <= 0 && S.essence >= d.cost; },
  // E: tecla E ou clique no slot
  use2(manual) {
    const p = Game.player, d = this.def2();
    if (!d) { if (manual) UI.toast('Habilidade da arma: ainda não disponível para esta classe', 'warn'); return false; }
    if (Game.mode !== 'play' || !p || p.state !== 'normal') return false;
    if (this.cd2T > 0) { if (manual) UI.toast(`${d.name}: recarga ${(this.cd2T / 60).toFixed(1)} s`, 'warn'); return false; }
    if (S.essence < d.cost) { if (manual) UI.toast(`${d.name}: precisa de ${d.cost} de Essência`, 'warn'); return false; }
    S.essence -= d.cost; this.cd2T = d.cd * 60; UI.dirty = true;
    this['cast_' + d.id](p);
    Bar.flash('e');
    return true;
  },
  cast_portal(p) {
    const t = this.nearest(p, 200, true);
    const dir = t ? Math.sign(t.cx - p.cx) || p.facing : p.facing;
    p.facing = dir;
    const dist = t ? Math.max(56, Math.min(150, Math.abs(t.cx - p.cx))) : 84;
    this.portals.push({ x: p.cx + dir * dist, gy: p.y + p.h, dir, t: 0, el: SkillFX.ringEl() });
    if (this.portals.length > 3) this.portals.shift();
    Sfx.play('ui');
  },
  // golpe do portal em todos que estão dentro dele
  portalHit(o, mult) {
    let first = true; const y = o.gy - 26;
    for (const e of this.foes()) {
      if (Math.abs(e.cx - o.x) > 32 + e.w / 2 || Math.abs(e.cy - y) > 34 + e.h / 2) continue;
      Game.hitEnemy(e, { mult, dir: Math.sign(e.cx - o.x) || o.dir, ranged: true, noSoul: !first, angle: Math.atan2(e.cy - y, e.cx - o.x) });
      first = false;
    }
  },
  updatePortals() {
    for (const o of this.portals) {
      o.t++;
      const col = SkillFX.PCOL[o.el] || SkillFX.PCOL.none, y = o.gy - 26;
      if (o.t === 22) { this.portalHit(o, 1); Game.shake = Math.max(Game.shake, 6); Sfx.play('djump'); FX.burst(o.x, y, 30, [col[0], col[1], col[2], '#ffffff'], { speed: 3.4, life: 26, spread: Math.PI * 2, grav: 0, glow: true }); }
      if (o.t >= 36 && o.t <= 84 && (o.t - 36) % 12 === 0) this.portalHit(o, .6);
      if (o.t > 26 && o.t < 92 && o.t % 5 === 0) { const a = Math.random() * Math.PI * 2; FX.burst(o.x + Math.cos(a) * 30, y + Math.sin(a) * 46, 2, [col[1], col[2]], { speed: 1.2, life: 18, spread: Math.PI * 2, grav: 0, glow: true }); }
      if (o.t === 98) { this.portalHit(o, 1.6); Game.shake = Math.max(Game.shake, 5); Sfx.play('dash'); }
      if (o.t === 100) FX.burst(o.x, y, 22, [col[1], col[2], '#ffffff'], { speed: 2.6, life: 22, spread: Math.PI * 2, grav: 0, glow: true });
    }
    this.portals = this.portals.filter(o => o.t < 112);
  },

  inHunt() { return !Game.arena && HUNTS.includes(World.id); },
  foes() { return Game.enemies.filter(e => !e.dead && !e.untargetable); },
  nearest(p, R, los) {
    let best = null, bd = R;
    for (const e of this.foes()) {
      const d = Math.hypot(e.cx - p.cx, e.cy - p.cy);
      if (d < bd && (!los || Cls.los(p.cx, p.cy - 2, e.cx, e.y + e.h * .4))) { bd = d; best = e; }
    }
    return best;
  },

  // vale a pena usar agora? (só para o uso automático na hunt)
  worth(p) {
    switch (CLS) {
      case 'andarilho': return this.foes().some(e => Math.abs(e.cx - p.cx) < 52 && Math.abs(e.cy - p.cy) < 40);
      case 'mago': return !!this.nearest(p, 200, true);
      case 'arqueiro': return !!this.nearest(p, 170, true);
      case 'sacerdote': return p.hp < Stats.maxHp() * .6 || !!this.nearest(p, 150, false);
    }
    return false;
  },

  // manual: tecla Q ou clique no slot
  use(manual) {
    const p = Game.player, d = this.def();
    if (Game.mode !== 'play' || !p || p.state !== 'normal') return false;
    if (this.cdT > 0) { if (manual) UI.toast(`${d.name}: recarga ${(this.cdT / 60).toFixed(1)} s`, 'warn'); return false; }
    if (S.essence < d.cost) { if (manual) UI.toast(`${d.name}: precisa de ${d.cost} de Essência`, 'warn'); return false; }
    S.essence -= d.cost; this.cdT = d.cd * 60; UI.dirty = true;
    this['cast_' + d.id](p);
    Bar.flash();
    return true;
  },

  // ---------- efeitos ----------
  cast_corte(p) {
    for (const e of this.foes()) {
      if (Math.abs(e.cx - p.cx) > 56 || Math.abs(e.cy - p.cy) > 44) continue;
      SkillFX.add({ k: 'faisca', max: 14, x: e.cx, y: e.cy, rot: Math.random() * Math.PI });
      Game.hitEnemy(e, { mult: 2, dir: Math.sign(e.cx - p.cx) || p.facing, ranged: true, angle: Math.atan2(e.cy - p.cy, e.cx - p.cx) });
    }
    this.defT = 5 * 60;
    SkillFX.add({ k: 'corte', max: 24, dir: p.facing || 1 });
    FX.burst(p.cx, p.cy, 34, ['#e8f4ff', '#9ab0c8', '#ffffff', '#7ec8ff'], { speed: 3.4, life: 20, spread: Math.PI * 2, grav: 0, glow: true });
    FX.num(p.cx, p.y - 12, 'DEFESA +40%', '#bfe8ff');
    Game.shake = Math.max(Game.shake, 4); Sfx.play('dash');
  },
  cast_arcana(p) {
    const t = this.nearest(p, 220, true);
    const x = t ? t.cx : p.cx + p.facing * 90, y = t ? t.cy : p.cy - 4, R = 60;
    // efeito próprio da skill (círculo rúnico + explosão roxa, na cor do anel se houver); antes era a explosão comum da magia
    SkillFX.add({ k: 'arcana', max: 40, x, y, gy: t ? t.y + t.h : y + 12 });
    FX.burst(x, y, 46, ['#b07cff', '#7ec8ff', '#4a8cff', '#ffffff', '#e0b0ff'], { speed: 3.6, life: 30, spread: Math.PI * 2, grav: 0, glow: true });
    let first = true;
    for (const e of this.foes()) {
      if (Math.hypot(e.cx - x, e.cy - y) > R + e.w / 2) continue;
      Game.hitEnemy(e, { mult: 3.2, dir: Math.sign(e.cx - x) || p.facing, ranged: true, noSoul: !first, angle: Math.atan2(e.cy - y, e.cx - x) });
      first = false;
    }
    Game.shake = Math.max(Game.shake, 6); Sfx.play('djump');
  },
  cast_chuva(p) {
    const t = this.nearest(p, 190, false);
    if (t) p.facing = Math.sign(t.cx - p.cx) || p.facing;
    // 14 flechas caindo de cima ao longo de ~0,6 s, numa faixa à frente do Arqueiro (centrada no alvo, se houver)
    const mid = t ? t.cx : p.cx + p.facing * 100;
    for (let i = 0; i < 14; i++) this.rain.push({ t: i * 3 + Math.floor(Math.random() * 3), x: mid + (Math.random() - .5) * 90, y0: (t ? t.cy : p.cy) });
    Sfx.play('dash');
  },
  cast_bencao(p) {
    const mx = Stats.maxHp(), heal = Math.round(mx * .3);
    p.hp = Math.min(mx, p.hp + heal);
    this.buffT = 8 * 60;
    SkillFX.add({ k: 'bencao', max: 50 });
    FX.num(p.cx, p.y - 12, '+' + fmt(heal), '#7dff9a');
    FX.burst(p.cx, p.cy, 36, ['#ffd870', '#fff4c8', '#ffb030', '#ffffff'], { speed: 2.6, life: 30, spread: Math.PI * 2, grav: -.02, glow: true });
    Sfx.play('djump');
  },
  // uma flecha da chuva: nasce embaixo do teto (até 120 px acima do alvo) e cai reta
  drop(r) {
    let y = r.y0 - 120;
    for (let yy = r.y0 - 20; yy > r.y0 - 120; yy -= 4) if (World.isSolid(Math.floor(r.x / T), Math.floor(yy / T))) { y = yy + 6; break; }
    if (World.isSolid(Math.floor(r.x / T), Math.floor(y / T))) return;
    const s = new Shot('arrow', r.x, y, (Math.random() - .5) * .3, 7, null);
    s.mult = 1.2; s.critAdd = .5; s.life = 34;
    Game.shots.push(s);
  },

  // a cada quadro de jogo
  update() {
    SkillFX.update(); this.updatePortals();
    if (this.cdT > 0) this.cdT--;
    if (this.cd2T > 0) this.cd2T--;
    if (this.defT > 0) { this.defT--; if (this.defT % 12 === 0) FX.burst(Game.player.cx, Game.player.cy, 2, ['#bfe8ff', '#ffffff'], { speed: .8, life: 14, spread: Math.PI * 2, grav: 0, glow: true }); }
    if (this.buffT > 0) { this.buffT--; if (this.buffT % 12 === 0) FX.burst(Game.player.cx, Game.player.cy, 2, ['#ffd870', '#fff4c8'], { speed: .8, life: 14, spread: Math.PI * 2, grav: -.03, glow: true }); }
    for (let i = this.rain.length - 1; i >= 0; i--) if (--this.rain[i].t <= 0) { this.drop(this.rain[i]); this.rain.splice(i, 1); }
    if (Input.realHit('skill')) { this.use(true); return; }
    if (Input.realHit('skill2')) { this.use2(true); return; }
    // hunt com o AUTO ligado: usa sozinho. AUTO desligado ou chefe: só quando o jogador mandar (Q / clique)
    const p = Game.player;
    if (S.auto && this.inHunt() && Game.frame % 6 === 0 && p.state === 'normal') {
      if (this.ready() && this.worth(p)) this.use(false);
      else if (CLS === 'mago' && this.ready2() && this.nearest(p, 200, true)) this.use2(false);
    }
  },
};

// ============================================================
//  Barra de habilidades: embaixo, no centro da tela do jogo
// ============================================================
const Bar = {
  el: null, hidden: false, tipFor: null,
  build() {
    this.hidden = Store.get('musgo_skillbar') === 'off';
    const el = this.el = document.createElement('div');
    el.id = 'skillbar';
    el.innerHTML = `
      <div class="sb-tip"></div>
      <div class="sb-box">
        ${['q', 'e', 'p'].map(k => `<div class="sb-col" data-k="${k}">
          <div class="sb-slot ${k === 'e' ? 'locked' : ''}"><i class="dm tl"></i><i class="dm tr"></i><i class="dm bl"></i><i class="dm br"></i><img alt=""><b class="sb-cd"></b></div>
          <span class="sb-key">${k === 'q' ? 'Q' : k === 'e' ? 'E' : 'Passiva'}</span>
        </div>`).join('')}
      </div>
      <button class="sb-hide" title="Esconder / mostrar a barra"><svg viewBox="0 0 20 12"><path d="M3 3l7 6 7-6"/></svg></button>`;
    document.getElementById('stage').appendChild(el);
    el.addEventListener('pointerdown', e => e.stopPropagation());
    el.querySelector('.sb-hide').addEventListener('click', () => { this.hidden = !this.hidden; Store.set('musgo_skillbar', this.hidden ? 'off' : 'on'); this.tip(null); this.paint(); });
    el.querySelector('[data-k="q"] .sb-slot').addEventListener('click', () => Skills.use(true));
    el.querySelector('[data-k="e"] .sb-slot').addEventListener('click', () => { if (Skills.def2()) Skills.use2(true); });
    el.querySelectorAll('.sb-col').forEach(c => {
      c.addEventListener('mouseenter', () => this.tip(c.dataset.k));
      c.addEventListener('mouseleave', () => this.tip(null));
    });
    this.paint(true);
  },
  iconQ() { const d = SKILLS[CLS]; return d && d.icon ? d.icon : Icons.build(SKILL_ICON_FALLBACK[CLS] || 'sword').src; },
  // atualiza o que muda (recarga, anel, classe); barato: só mexe no DOM quando algo mudou
  paint(force) {
    const el = this.el; if (!el) return;
    const playing = typeof Game !== 'undefined' && Game.mode !== 'title';
    el.style.visibility = playing ? '' : 'hidden';
    if (SLOT !== this._slot) { this._slot = SLOT; Skills.reset(); force = true; } // trocou de personagem: recarga zerada
    el.classList.toggle('off', this.hidden);
    const r = Rings.equipped(), d2 = Skills.def2(), key = CLS + '|' + (r ? r.id + ':' + r.r + r.el : '-') + '|' + !!(d2 && d2.icon);
    if (force || key !== this._key) {
      this._key = key;
      const q = el.querySelector('[data-k="q"] img'); q.src = this.iconQ(); q.className = SKILLS[CLS] && SKILLS[CLS].icon ? 'art' : 'px';
      // E: liberada só para quem tem a habilidade (hoje o Mago); as outras classes seguem com o cadeado
      const es = el.querySelector('[data-k="e"] .sb-slot'), ei = es.querySelector('img');
      es.classList.toggle('locked', !d2);
      if (d2 && d2.icon) { ei.src = d2.icon; ei.className = 'art'; } else { ei.src = Icons.build(d2 ? 'orb' : 'lock').src; ei.className = 'px'; }
      const ps = el.querySelector('[data-k="p"] .sb-slot'), pi = ps.querySelector('img');
      pi.src = Icons.build('ring').src; pi.className = 'px';
      ps.classList.toggle('empty', !r);
      ps.style.setProperty('--rc', r ? RING_RARITIES[r.r].color : '#6b5530');
      if (this.tipFor) this.tip(this.tipFor);
    }
    const cd = Skills.cdT > 0 ? (Skills.cdT / 60).toFixed(1) : '';
    const qs = el.querySelector('[data-k="q"] .sb-slot');
    if (qs._cd !== cd) { qs._cd = cd; qs.querySelector('.sb-cd').textContent = cd; qs.classList.toggle('cd', !!cd); }
    const low = !cd && S.essence < Skills.def().cost;
    if (qs._low !== low) { qs._low = low; qs.classList.toggle('low', low); }
    const es = el.querySelector('[data-k="e"] .sb-slot');
    const cd2 = d2 && Skills.cd2T > 0 ? (Skills.cd2T / 60).toFixed(1) : '', low2 = !!d2 && !cd2 && S.essence < d2.cost;
    if (es._cd !== cd2) { es._cd = cd2; es.querySelector('.sb-cd').textContent = cd2; es.classList.toggle('cd', !!cd2); }
    if (es._low !== low2) { es._low = low2; es.classList.toggle('low', low2); }
  },
  flash(k = 'q') { const s = this.el && this.el.querySelector(`[data-k="${k}"] .sb-slot`); if (!s) return; s.classList.remove('fire'); void s.offsetWidth; s.classList.add('fire'); },
  // descrição do slot (modelo "Psy Impact"): card escuro, borda dourada, ícone e nome em cima
  tip(k) {
    this.tipFor = k;
    const box = this.el.querySelector('.sb-tip');
    if (!k || this.hidden) { box.classList.remove('on'); return; }
    const line = (a, b) => `<div class="tl"><b>${a}</b><span>${b}</span></div>`;
    let ico, name, sub, body;
    if (k === 'q') {
      const d = Skills.def();
      ico = `<img class="${d.icon ? 'art' : 'px'}" src="${this.iconQ()}">`; name = d.name;
      sub = `${CLASSES[CLS].name} • Habilidade de classe`;
      body = line('Recarga', `${d.cd} s • tempo até poder usar de novo`) + line('Custo', `${d.cost} Essência`) + line('Força', d.tip.forca) + line('Alcance', d.tip.alcance) + line('Atinge', d.tip.atinge);
    } else if (k === 'e' && Skills.def2()) {
      const d = Skills.def2();
      ico = `<img class="${d.icon ? 'art' : 'px'}" src="${d.icon || Icons.build('orb').src}">`; name = d.name;
      sub = `${CLASSES[CLS].name} • Habilidade da arma (E)`;
      body = line('Recarga', `${d.cd} s • tempo até poder usar de novo`) + line('Custo', `${d.cost} Essência`) + line('Força', d.tip.forca) + line('Alcance', d.tip.alcance) + line('Atinge', d.tip.atinge) + line('Anel', 'a esfera ganha a cor do elemento do anel equipado');
    } else if (k === 'e') {
      ico = `<img class="px lock" src="${Icons.build('lock').src}">`; name = 'Habilidade da arma';
      sub = 'Bloqueada • em breve';
      body = line('Como funciona', 'muda conforme a arma equipada') + line('Situação', 'ainda não disponível');
    } else {
      const r = Rings.equipped();
      ico = `<img class="px" src="${Icons.build('ring').src}">`;
      if (r) {
        const R = RING_RARITIES[r.r], E = RING_ELEMENTS[r.el];
        name = Rings.name(r); sub = `Passiva • Anel ${R.name}`;
        body = line('Recarga', 'nenhuma • sempre ativa') + line('Elemento', E.name) + line('Efeito', Rings.desc(r)) + line('Dano', `+${Math.round(R.dmg * 100)}% em todos os golpes`);
      } else {
        name = 'Sem anel'; sub = 'Passiva • anel equipado';
        body = line('Situação', 'nenhum anel equipado') + line('Como ter', 'invoque e equipe um anel no painel Anéis');
      }
    }
    box.innerHTML = `<div class="tt-head">${ico}<div><h4>${name}</h4><small>${sub}</small></div></div>${body}`;
    // alinhado com o slot, logo acima da barra (sem sair da tela do jogo)
    const col = this.el.querySelector(`[data-k="${k}"]`), bar = this.el.getBoundingClientRect(), c = col.getBoundingClientRect();
    box.classList.add('on');
    const g = document.getElementById('game').getBoundingClientRect(), w = box.offsetWidth;
    let left = c.left - 14 - bar.left;
    left = Math.max(g.left + 6 - bar.left, Math.min(left, g.right - 6 - w - bar.left));
    box.style.left = left + 'px';
    box.style.setProperty('--ax', (c.left + c.width / 2 - bar.left - left) + 'px');
  },
};

addEventListener('load', () => {
  Bar.build();
  setInterval(() => Bar.paint(), 100);
});
