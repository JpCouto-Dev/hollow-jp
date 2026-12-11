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
//  Habilidade E (slot da arma). Todas as classes têm: Mago (Esfera Arcana), Andarilho (Impacto Esmagador), Arqueiro (Flecha Cristalina) e Sacerdote (Julgamento Sagrado) (pedido do usuário em 2026-12-10, referência
//  gif_mago-explosao-arcana1.gif): o mago carrega o cajado com um círculo mágico nos pés, solta uma explosão à
//  frente e cria uma esfera de energia ligada ao cajado por raios, que explode no fim (o portal de runas da
//  1ª versão virou esfera a pedido do usuário).
// ============================================================
const SKILLS2 = {
  mago: {
    id: 'portal', name: 'Esfera Arcana', cost: 40, cd: 18, icon: null, // ícone desenhado quando a prancha carrega
    tip: {
      forca: 'cria uma esfera de energia ligada ao cajado por raios: explosão ao surgir, 5 pulsos e explode no fim (5,6x no total)',
      alcance: 'à frente do Mago, no inimigo mais perto', atinge: 'todos dentro da esfera',
    },
  },
  andarilho: {
    // 2026-12-10 (referência gif_espada_impacto_esmagador.gif): ergue a espada, desce num golpe de fogo, crava no
    // chão e solta uma onda de fogo rasgando o chão para a frente (labaredas, pedras e poeira), que acerta cada
    // inimigo uma vez; no fim, uma explosão de brasas no herói
    id: 'impacto', name: 'Impacto Esmagador', cost: 35, cd: 16, icon: null,
    tip: {
      forca: 'crava a espada no chão: onda de fogo pelo chão, 2,6x em cada inimigo que ela passar',
      alcance: 'em linha reta pelo chão, à frente (até ~200 px)', atinge: 'todos no caminho da onda',
    },
  },
  arqueiro: {
    // 2026-12-10 (referência: vídeo do usuário com uma arqueira puxando uma flecha de cristal de gelo no arco).
    // Versão própria do jogo: carrega o arco com cristais e um círculo de gelo, solta uma flecha de cristal gigante
    // que atravessa todos no caminho e explode em gelo no fim, com cristais brotando do chão
    id: 'cristal', name: 'Flecha Cristalina', cost: 35, cd: 16, icon: null,
    tip: {
      forca: 'flecha de cristal de gelo gigante: 2,4x em cada inimigo que ela atravessa e explosão de gelo de 1,6x no fim',
      alcance: 'em linha reta à frente (até ~320 px)', atinge: 'todos no caminho + área da explosão',
    },
  },
  sacerdote: {
    // 2026-12-10 (referência gif_cajado_chuva_sagrada_v2.gif): ergue o cajado de cruz juntando luz, um raio desce do
    // céu no alvo com uma fita dourada girando, uma cruz gigante desce no raio e explode num clarão; a cruz fica
    // cravada no chão sobre um círculo sagrado com raios de luz subindo, pulsando dano e curando o Sacerdote
    id: 'julgamento', name: 'Julgamento Sagrado', cost: 40, cd: 18, icon: null,
    tip: {
      forca: 'cruz de luz do céu: 3x no clarão + 4 pulsos de 0,5x da cruz cravada; cura 10% da vida do Sacerdote',
      alcance: 'no inimigo mais perto (até ~240 px)', atinge: 'todos em volta da cruz',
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
    iceBoom: [308, 419, 393, 485], shard: [176, 270, 207, 326],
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
      try { SKILLS2.mago.icon = this.portalIcon(); SKILLS2.andarilho.icon = this.waveIcon(); SKILLS2.arqueiro.icon = this.arrowIcon(); SKILLS2.sacerdote.icon = this.holyIcon(); if (typeof Bar !== 'undefined') Bar._key = null; } catch (e) { console.warn('ícone do Portal', e); }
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
  // ---------- Impacto Esmagador (Andarilho, E) ----------
  // cores da onda: [escuro, meio, claro]; sem anel é fogo (como na referência)
  wcol(el) { return el && el !== 'none' ? this.PCOL[el] : this.PCOL.fogo; },
  // ícone do slot E do Andarilho (pixel art 64 px ampliada 2x): espada cravada no chão rachado com labaredas e pedras
  waveIcon() {
    const S = 64, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
    // brilho de fundo
    let gr = g.createRadialGradient(32, 46, 2, 32, 46, 34); gr.addColorStop(0, '#ffb04088'); gr.addColorStop(1, '#ff400000');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    // labaredas saindo do chão para os lados
    const flame = (x, w, h, lean) => {
      gr = g.createLinearGradient(0, 50, 0, 50 - h); gr.addColorStop(0, '#fff2a0'); gr.addColorStop(.35, '#ff9a20'); gr.addColorStop(.8, '#d83400'); gr.addColorStop(1, '#d8340000');
      g.fillStyle = gr; g.beginPath(); g.moveTo(x - w, 50); g.quadraticCurveTo(x - w * .7, 50 - h * .55, x + lean, 50 - h); g.quadraticCurveTo(x + w * .7, 50 - h * .55, x + w, 50); g.closePath(); g.fill();
    };
    flame(10, 5, 16, -3); flame(19, 6, 24, -2); flame(45, 6, 24, 2); flame(54, 5, 16, 3); flame(32, 9, 20, 0);
    // chão rachado
    g.fillStyle = '#3a2614'; g.fillRect(2, 50, 60, 10);
    g.fillStyle = '#6a4a2a'; g.fillRect(2, 50, 60, 2);
    g.strokeStyle = '#ffcf60'; g.lineWidth = 1.2; g.beginPath();
    g.moveTo(32, 51); g.lineTo(24, 55); g.lineTo(17, 54); g.lineTo(9, 58); g.moveTo(32, 51); g.lineTo(40, 56); g.lineTo(48, 54); g.lineTo(56, 58); g.moveTo(32, 51); g.lineTo(31, 59); g.stroke();
    // espada grande cravada (ponta para baixo)
    const sw = (col, x0, y0, x1, y1, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
    g.lineCap = 'butt';
    sw('#14100c', 32, 8, 32, 52, 11);           // contorno da lâmina
    sw('#9aa6b4', 32, 10, 32, 51, 8);            // lâmina
    sw('#e8f0f8', 30, 10, 30, 50, 2);            // fio claro
    sw('#5a6470', 34.5, 10, 34.5, 50, 1.5);      // sombra
    g.fillStyle = '#14100c'; g.fillRect(19, 5, 26, 7);   // guarda (contorno)
    g.fillStyle = '#c8962e'; g.fillRect(20, 6, 24, 5);   // guarda dourada
    g.fillStyle = '#ffe08a'; g.fillRect(20, 6, 24, 1);
    g.fillStyle = '#14100c'; g.fillRect(29, -1, 6, 7);   // cabo
    g.fillStyle = '#6a3a1a'; g.fillRect(30, 0, 4, 6);
    // pedras voando e brasas
    g.fillStyle = '#14100c'; for (const [x, y, s] of [[8, 38, 5], [55, 34, 5], [14, 28, 4], [50, 24, 4]]) g.fillRect(x - 1, y - 1, s + 2, s + 2);
    g.fillStyle = '#7a5a36'; for (const [x, y, s] of [[8, 38, 5], [55, 34, 5], [14, 28, 4], [50, 24, 4]]) g.fillRect(x, y, s, s);
    g.fillStyle = '#ffd060'; for (const [x, y] of [[22, 18], [43, 14], [6, 20], [58, 44], [40, 30]]) g.fillRect(x, y, 2, 2);
    const o = document.createElement('canvas'); o.width = o.height = 128; const og = o.getContext('2d');
    og.imageSmoothingEnabled = false; og.drawImage(c, 0, 0, 128, 128);
    return o.toDataURL();
  },
  // uma labareda (gota de fogo) com base no chão em (x, gy)
  flame(ctx, x, gy, w, h, lean, col) {
    if (h < 1) return;
    const gr = ctx.createLinearGradient(0, gy, 0, gy - h);
    gr.addColorStop(0, col[2]); gr.addColorStop(.35, col[1]); gr.addColorStop(.8, col[0] + 'cc'); gr.addColorStop(1, col[0] + '00');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x - w, gy);
    ctx.quadraticCurveTo(x - w * .7, gy - h * .55, x + lean, gy - h); ctx.quadraticCurveTo(x + w * .7, gy - h * .55, x + w, gy); ctx.closePath(); ctx.fill();
  },
  drawWave(ctx, o, cx, cy) {
    const p = Game.player, t = o.t, col = this.wcol(o.el), d = o.dir, GY = Math.round(o.gy - cy);
    const dark = o.el === 'sombrio';
    ctx.save();
    // poeira e pedras (cor de terra, por baixo do fogo)
    ctx.globalCompositeOperation = 'source-over';
    for (const q of o.dust) {
      const a = q.life / q.max; ctx.globalAlpha = a * .8;
      const g = ctx.createRadialGradient(q.x - cx, q.y - cy, 0, q.x - cx, q.y - cy, q.r);
      g.addColorStop(0, '#b09878'); g.addColorStop(.6, '#8a7458aa'); g.addColorStop(1, '#8a745800');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q.x - cx, q.y - cy, q.r, 0, Math.PI * 2); ctx.fill();
    }
    for (const r of o.rocks) {
      ctx.globalAlpha = Math.min(1, r.life / 8); const x = Math.round(r.x - cx), y = Math.round(r.y - cy);
      ctx.fillStyle = '#1a120a'; ctx.fillRect(x, y + 1, r.s, r.s);   // sombra embaixo
      ctx.fillStyle = r.c; ctx.fillRect(x, y, r.s, r.s);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = dark ? 'source-over' : 'lighter';
    // 1) carga: a espada erguida brilha
    if (t < 16) {
      const hx = Math.round(p.cx - d * 3 - cx), hy = Math.round(p.y - 10 - cy), r = 5 + t * .9;
      const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, r); g.addColorStop(0, col[2]); g.addColorStop(.4, col[1] + 'aa'); g.addColorStop(1, col[0] + '00');
      ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hx, hy, r, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(t * .25); this.put(ctx, this.get('star', o.el || 'fogo'), 8 + t * .8); ctx.restore();
    }
    // 2) o golpe descendo: corte de fogo de cima para a frente-baixo
    if (t >= 12 && t < 24) {
      const q = (t - 12) / 12; ctx.save(); ctx.translate(Math.round(p.cx - cx), Math.round(p.cy - 4 - cy)); if (d < 0) ctx.scale(-1, 1);
      ctx.rotate(-1.4 + q * 2.2); ctx.globalAlpha = q < .6 ? 1 : (1 - q) / .4; ctx.translate(16, 0);
      this.put(ctx, this.get('cut1', o.el || 'fogo'), 58); ctx.restore();
    }
    // 2b) lançado no ar / de cima de algo: o fogo cai do herói até o chão
    if (o.air > 14 && t >= 14 && t < 26) {
      const q = Math.min(1, (t - 14) / 6), ix = Math.round(o.x0 - cx), top = Math.round(p.cy - cy), bot = Math.round(o.gy0 - cy);
      const head = top + (bot - top) * q, tail = top + (bot - top) * Math.max(0, q - .55);
      ctx.globalAlpha = t < 20 ? 1 : Math.max(0, 1 - (t - 20) / 6);
      const g = ctx.createLinearGradient(0, tail, 0, head); g.addColorStop(0, col[0] + '00'); g.addColorStop(.6, col[1]); g.addColorStop(1, col[2]);
      ctx.fillStyle = g; ctx.fillRect(ix - 4, tail, 8, Math.max(1, head - tail));
      ctx.fillStyle = col[2]; ctx.fillRect(ix - 1, tail, 2, Math.max(1, head - tail));
      if (t < 20) { ctx.save(); ctx.translate(ix, head); ctx.rotate(t * .4); this.put(ctx, this.get('star', o.el || 'fogo'), 22); ctx.restore(); }
    }
    // 3) impacto da espada no chão: clarão + rachadura
    if (t >= 20 && t < 40) {
      const GY = Math.round(o.gy0 - cy), q = (t - 20) / 20, ix = Math.round(o.x0 - cx);
      ctx.save(); ctx.translate(ix, GY - 6); ctx.globalAlpha = q < .3 ? 1 : (1 - q) / .7;
      this.put(ctx, this.get('star', o.el || 'fogo'), 30 + 36 * Math.min(1, q * 3)); ctx.restore();
      ctx.save(); ctx.translate(ix, GY); ctx.scale(1, .3); ctx.globalAlpha = (1 - q) * .9;
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 40); g.addColorStop(0, col[2]); g.addColorStop(.5, col[1] + '99'); g.addColorStop(1, col[0] + '00');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    // rachadura brilhando no chão, do impacto até a frente da onda
    if (t >= 20) {
      const a = t < 90 ? 1 : Math.max(0, 1 - (t - 90) / 40);
      ctx.globalAlpha = a * .9; ctx.strokeStyle = col[2]; ctx.lineWidth = 1.5; ctx.beginPath();
      o.pts.forEach((q, i) => { const y = q.gy - 1 + ((i * 37) % 5 - 2) * .6; i ? ctx.lineTo(q.x - cx, y - cy) : ctx.moveTo(q.x - cx, y - cy); });
      ctx.stroke();
    }
    // 4) a onda: labaredas ao longo do rastro, mais altas perto da frente
    // (depois que a onda para, o rastro fica queimando no chão um tempo e vai apagando)
    if (t >= 20 && t < 130) {
      const fade = t < 90 ? 1 : Math.max(0, 1 - (t - 90) / 40);
      for (let i = 0; i < o.pts.length; i += 2) {
        const q = o.pts[i], s = Math.abs(q.x - o.x0), back = Math.abs(o.front - q.x);   // back = distância atrás da frente
        const near = Math.max(0, 1 - back / 120);               // perto da frente = mais forte
        const flick = .7 + .3 * Math.sin(t * .6 + s * .37);
        const h = (8 + 26 * near) * flick * fade * (o.stop && t > o.stopT + 6 ? Math.max(.4, 1 - (t - o.stopT) / 40) : 1);
        ctx.globalAlpha = Math.min(1, .45 + near);
        this.flame(ctx, Math.round(q.x - cx), Math.round(q.gy - cy), 5 + near * 3, h, d * (2 + near * 4) + Math.sin(t * .4 + s) * 2, col);
        // degrau: fogo escorrendo do chão de cima até o de baixo
        const nq = o.pts[i + 2];
        if (nq && nq.gy - q.gy > 6 && near > .25) {
          const gx = Math.round((q.x + nq.x) / 2 - cx), y0 = Math.round(q.gy - cy), y1 = Math.round(nq.gy - cy);
          const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, col[1] + 'cc'); g.addColorStop(1, col[2]);
          ctx.globalAlpha = fade * .85 * Math.min(1, (near - .25) * 2.5); ctx.fillStyle = g; ctx.fillRect(gx - 3 + Math.sin(t * .7), y0, 6, y1 - y0);
        }
      }
      // a ponta da onda: labareda grande
      if (!o.stop || t < o.stopT + 12) {
        ctx.globalAlpha = fade;
        const fx = Math.round(o.front - cx), hh = 42 + Math.sin(t * .9) * 5;
        this.flame(ctx, fx, GY, 11, hh, d * 7, col);
        this.flame(ctx, fx - d * 6, GY, 8, hh * .75, d * 4, col);
        ctx.save(); ctx.translate(fx, GY - 10); ctx.rotate(t * .3); this.put(ctx, this.get('star', o.el || 'fogo'), 18); ctx.restore();
      }
    }
    // 5) explosão final de brasas no herói
    if (t >= 74 && t < 96) {
      const q = (t - 74) / 22; ctx.save(); ctx.translate(Math.round(p.cx - cx), Math.round(p.cy - cy)); ctx.globalAlpha = q < .4 ? 1 : (1 - q) / .6;
      this.put(ctx, this.get('star', o.el || 'fogo'), 24 + 30 * Math.min(1, q * 2.5)); ctx.restore();
    }
    ctx.restore();
  },
  // ---------- Flecha Cristalina (Arqueiro, E) ----------
  acol(el) { return el && el !== 'none' ? this.PCOL[el] : this.PCOL.gelo; },
  // ícone do slot E do Arqueiro (64 px ampliado 2x): a flecha de cristal gigante na diagonal, com névoa e flocos
  arrowIcon() {
    const S = 64, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
    let gr = g.createRadialGradient(32, 32, 2, 32, 32, 34); gr.addColorStop(0, '#9ae0ffaa'); gr.addColorStop(1, '#3a8cff00');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.save(); g.translate(55, 9); g.rotate(-Math.PI / 4); this.crystalShape(g, 60, 13, this.PCOL.gelo); g.restore();
    g.strokeStyle = '#e8faff'; g.lineWidth = 1;
    for (const [x, y] of [[10, 12], [52, 50], [8, 40]]) for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; g.beginPath(); g.moveTo(x - Math.cos(a) * 3, y - Math.sin(a) * 3); g.lineTo(x + Math.cos(a) * 3, y + Math.sin(a) * 3); g.stroke(); }
    const o = document.createElement('canvas'); o.width = o.height = 128; const og = o.getContext('2d');
    og.imageSmoothingEnabled = false; og.drawImage(c, 0, 0, 128, 128);
    return o.toDataURL();
  },
  // a flecha de cristal gigante: ponta em (0, 0) virada para +x, comprimento L, meia-altura H
  crystalShape(g, L, H, col) {
    const dk = '#0b1e33', sh = H * .2;
    const poly = (pts, fill, line, lw = 1.5) => {
      g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
      if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); }
    };
    const grad = (y0, y1) => { const r = g.createLinearGradient(0, y0, 0, y1); r.addColorStop(0, '#ffffff'); r.addColorStop(.25, col[2]); r.addColorStop(.65, col[1]); r.addColorStop(1, col[0]); return r; };
    // penas: duas lâminas de cristal grandes, inclinadas para trás, com uma lasca menor dentro
    for (const s of [-1, 1]) {
      poly([[-L * .68, s * sh], [-L * .84, s * H * .92], [-L * 1.0, s * H], [-L * .9, s * sh]], grad(s * H, 0), dk, 1.6);
      poly([[-L * .72, s * sh], [-L * .85, s * H * .66], [-L * .88, s * sh]], '#ffffff66');
      poly([[-L * .9, s * sh], [-L * .97, s * H * .55], [-L * 1.04, s * H * .5], [-L * 1.0, s * sh * .5]], col[1], dk, 1.2);
    }
    // haste grossa com espiral de runas
    g.fillStyle = dk; g.fillRect(-L * .99, -sh - 1.5, L * .74, sh * 2 + 3);
    g.fillStyle = grad(-sh, sh); g.fillRect(-L * .99, -sh, L * .74, sh * 2);
    g.strokeStyle = '#ffffffb0'; g.lineWidth = Math.max(1, sh * .3); g.beginPath();
    for (let x = -L * .97, f = 1; x < -L * .27; x += 1.5, f = 0) { const y = Math.sin(x * .22) * sh * .55; f ? g.moveTo(x, y) : g.lineTo(x, y); }
    g.stroke();
    // barbas do meio
    for (const s of [-1, 1]) {
      poly([[-L * .4, s * sh], [-L * .53, s * H * .6], [-L * .58, s * H * .52], [-L * .5, s * sh]], grad(s * H * .6, 0), dk, 1.3);
    }
    // cristais crescendo pela haste e atrás da ponta (aglomerados de lascas)
    const spike = (x, y, ang, len, w) => {
      const dx = Math.cos(ang), dy = Math.sin(ang), px = -dy * w / 2, py = dx * w / 2;
      poly([[x + px, y + py], [x + dx * len, y + dy * len], [x - px, y - py]], grad(-len, len), dk, 1);
      g.strokeStyle = '#ffffff99'; g.lineWidth = .8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx * len * .85, y + dy * len * .85); g.stroke();
    };
    for (const [fx, s, a, l, w] of [[.62, -1, -2.2, H * .55, H * .22], [.6, 1, 2.3, H * .5, H * .2], [.33, -1, -2.5, H * .75, H * .26], [.36, 1, 2.6, H * .7, H * .24], [.3, -1, -1.9, H * .5, H * .2], [.31, 1, 1.95, H * .45, H * .18], [.76, -1, -2.0, H * .4, H * .16], [.5, 1, 1.7, H * .35, H * .15]]) {
      spike(-L * fx, s * sh * .6, a, l, w);
    }
    // a ponta: cristal grande com lascas serrilhadas
    for (const s of [-1, 1]) {
      poly([[-L * .13, s * H * .5], [-L * .1, s * H * .78], [-L * .2, s * H * .62]], col[2], dk, 1.2);
      poly([[-L * .24, s * H * .78], [-L * .26, s * H * 1.08], [-L * .32, s * H * .86]], col[2], dk, 1.2);
    }
    poly([[0, 0], [-L * .2, -H * .86], [-L * .36, -H * .92], [-L * .29, -sh], [-L * .29, sh], [-L * .36, H * .92], [-L * .2, H * .86]], grad(-H, H), dk, 2);
    poly([[0, 0], [-L * .2, -H * .86], [-L * .17, -H * .18]], '#ffffff88');
    poly([[-L * .17, -H * .18], [-L * .2, -H * .86], [-L * .33, -H * .86], [-L * .27, -sh]], '#ffffff33');
    poly([[0, 0], [-L * .17, H * .18], [-L * .2, H * .86], [-L * .1, H * .4]], col[0] + '88');
    g.strokeStyle = '#ffffffdd'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-2, 0); g.lineTo(-L * .28, 0); g.stroke();
    g.strokeStyle = '#ffffff99'; g.lineWidth = 1; g.beginPath();
    g.moveTo(-L * .2, -H * .86); g.lineTo(-L * .25, -sh); g.moveTo(-L * .2, H * .86); g.lineTo(-L * .25, sh);
    g.moveTo(-L * .84, -H * .92); g.lineTo(-L * .8, -sh); g.moveTo(-L * .84, H * .92); g.lineTo(-L * .8, sh); g.stroke();
    g.strokeStyle = '#ffffff77'; g.lineWidth = 1; g.beginPath();
    for (const s of [-1, 1]) { g.moveTo(0, 0); g.lineTo(-L * .34, s * H * .55); g.moveTo(-L * .1, s * H * .4); g.lineTo(-L * .29, s * H * .2); }
    g.stroke();
    // espirais de runa (ponta e penas)
    const curl = (x, y, r, turns, s) => {
      g.beginPath();
      for (let a = 0, f = 1; a < Math.PI * 2 * turns; a += .25, f = 0) { const rr = r * (1 - a / (Math.PI * 2 * turns)), px = x + Math.cos(a * s) * rr, py = y + Math.sin(a * s) * rr; f ? g.moveTo(px, py) : g.lineTo(px, py); }
      g.stroke();
    };
    g.strokeStyle = col[0]; g.lineWidth = 1.4; curl(-L * .22, -H * .3, H * .22, 1.3, 1); curl(-L * .22, H * .3, H * .22, 1.3, -1);
    g.strokeStyle = '#ffffffcc'; g.lineWidth = .8; curl(-L * .22, -H * .3, H * .22, 1.3, 1); curl(-L * .22, H * .3, H * .22, 1.3, -1);
    g.strokeStyle = col[0]; g.lineWidth = 1.2; curl(-L * .86, -H * .5, H * .18, 1.2, 1); curl(-L * .86, H * .5, H * .18, 1.2, -1);
    // brilhos
    g.fillStyle = '#ffffff';
    for (const [x, y] of [[-.08, -.2], [-.3, .6], [-.55, -.1], [-.82, .7], [-.9, -.75], [-.45, .35]]) { const X = L * x, Y = H * y; g.fillRect(X - 2, Y - .5, 4, 1); g.fillRect(X - .5, Y - 2, 1, 4); }
  },
  // a flecha já pronta numa imagem (por cor), desenhada em 2x para ficar nítida
  AL: 112, AH: 22, ASC: .4,   // ASC: escala da flecha no jogo (a imagem é feita grande para ter detalhe)
  arrowImg(el) {
    const k = 'arrow-' + (el || 'none'); this._img = this._img || {};
    if (this._img[k]) return this._img[k];
    const L = this.AL, H = this.AH, c = document.createElement('canvas');
    c.width = (L + 12) * 2; c.height = (H * 2 + 12) * 2;
    const g = c.getContext('2d'); g.scale(2, 2); g.translate(L + 6, H + 6); this.crystalShape(g, L, H, this.acol(el));
    return (this._img[k] = c);
  },
  putArrow(ctx, x, y, dir, sc, el) {
    const im = this.arrowImg(el), L = this.AL, H = this.AH;
    sc *= this.ASC;
    ctx.save(); ctx.translate(x, y); if (dir < 0) ctx.scale(-1, 1); ctx.scale(sc, sc);
    ctx.drawImage(im, -(L + 6), -(H + 6), L + 12, H * 2 + 12); ctx.restore();
  },
  snowflake(ctx, x, y, r, rot) {
    ctx.beginPath();
    for (let k = 0; k < 3; k++) { const a = rot + k * Math.PI / 3; ctx.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    ctx.stroke();
  },
  drawArrow(ctx, o, cx, cy) {
    const p = Game.player, t = o.t, col = this.acol(o.el), d = o.dir, dark = o.el === 'sombrio';
    const glow = dark ? 'source-over' : 'lighter';
    ctx.save();
    // névoa de gelo (atrás de tudo)
    ctx.globalCompositeOperation = glow;
    for (const m of o.mist) {
      const a = Math.min(1, m.life / 20) * (dark ? .3 : .22), x = m.x - cx, y = m.y - cy;
      const g = ctx.createRadialGradient(x, y, 0, x, y, m.r); g.addColorStop(0, col[2]); g.addColorStop(1, col[1] + '00');
      ctx.globalAlpha = a; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, m.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // 1) carga: cristais se juntando no arco e a flecha se formando
    if (o.phase === 'charge') {
      const bx = Math.round(p.cx + d * 10 - cx), by = Math.round(p.cy - 4 - cy), q = Math.min(1, t / 20);
      ctx.save(); ctx.translate(bx + d * 6, by); ctx.scale(.3, 1); ctx.rotate(t * .1); ctx.globalAlpha = q;
      this.put(ctx, this.get('runeB', o.el === 'none' ? null : o.el), 50 * (.4 + .6 * q)); ctx.restore();
      for (let i = 0; i < 7; i++) {
        const an = i / 7 * Math.PI * 2 + t * .15, r = 34 * (1 - q) + 4;
        ctx.save(); ctx.translate(bx + Math.cos(an) * r, by + Math.sin(an) * r); ctx.rotate(an); ctx.globalAlpha = .9;
        this.put(ctx, this.get('shard', o.el || 'gelo'), 10); ctx.restore();
      }
      const gl = ctx.createRadialGradient(bx, by, 0, bx, by, 8 + q * 14); gl.addColorStop(0, '#ffffff'); gl.addColorStop(.4, col[1] + 'cc'); gl.addColorStop(1, col[0] + '00');
      ctx.globalAlpha = 1; ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(bx, by, 8 + q * 14, 0, Math.PI * 2); ctx.fill();
      if (t > 6) { ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = q; this.putArrow(ctx, bx + d * 12, by, d, .55 + .35 * q, o.el); ctx.restore(); }
    }
    // 2) a flecha gigante voando
    if (o.phase === 'fly') {
      const x = Math.round(o.x - cx), y = Math.round(o.y - cy), sc = Math.min(1, .45 + o.ft * .11), L = this.AL * this.ASC * sc;
      // rastro de luz gelada atrás
      const len = Math.min(170, o.dist + L), tg = ctx.createLinearGradient(x - d * len, 0, x - d * L * .3, 0);
      tg.addColorStop(0, col[0] + '00'); tg.addColorStop(.6, col[1] + '66'); tg.addColorStop(1, col[2] + 'aa');
      ctx.fillStyle = tg; ctx.fillRect(Math.min(x - d * len, x - d * L * .3), y - 4 * sc, Math.abs(len - L * .3), 8 * sc);
      // halo
      const hx = x - d * L * .45, hg = ctx.createRadialGradient(hx, y, 0, hx, y, L * .7);
      hg.addColorStop(0, col[1] + '99'); hg.addColorStop(1, col[0] + '00');
      ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(hx, y, L * .75, this.AH * this.ASC * 2 * sc, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.globalCompositeOperation = 'source-over'; this.putArrow(ctx, x, y, d, sc, o.el); ctx.restore();
      // brilho correndo pela flecha
      ctx.globalAlpha = .5 + .5 * Math.sin(t * .9); ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.min(x, x - d * L * .3), y - 1, L * .3, 2); ctx.globalAlpha = 1;
    }
    // estilhaços de cristal voando
    ctx.globalCompositeOperation = 'source-over';
    for (const s of o.shards) { ctx.save(); ctx.translate(Math.round(s.x - cx), Math.round(s.y - cy)); ctx.rotate(s.r); ctx.globalAlpha = Math.min(1, s.life / 10); this.put(ctx, this.get('shard', o.el || 'gelo'), s.h); ctx.restore(); }
    // flocos de neve
    ctx.globalCompositeOperation = glow; ctx.strokeStyle = dark ? col[2] : '#e8faff'; ctx.lineWidth = 1;
    for (const f of o.snow) { ctx.globalAlpha = Math.min(1, f.life / 15); this.snowflake(ctx, Math.round(f.x - cx), Math.round(f.y - cy), f.s, f.r); }
    ctx.globalAlpha = 1;
    // 3) explosão: estouro de gelo + cristais brotando do chão
    if (o.phase === 'boom') {
      const b = o.bt, x = Math.round(o.bx - cx), y = Math.round(o.by - cy), q = b / 40;
      ctx.save(); ctx.translate(x, y); ctx.globalAlpha = q < .4 ? 1 : Math.max(0, (1 - q) / .6);
      this.put(ctx, this.get('iceBoom', o.el === 'none' ? null : o.el), 50 + 50 * Math.min(1, q * 3)); ctx.restore();
      if (b < 8) {
        const fl = ctx.createRadialGradient(x, y, 0, x, y, 40 + b * 6); fl.addColorStop(0, '#ffffff'); fl.addColorStop(.4, col[2] + 'aa'); fl.addColorStop(1, col[1] + '00');
        ctx.globalAlpha = 1 - b / 8; ctx.fillStyle = fl; ctx.beginPath(); ctx.arc(x, y, 40 + b * 6, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      }
      if (o.fy != null) {
        const gy = Math.round(o.fy - cy);
        ctx.save(); ctx.translate(x, gy); ctx.scale(1, .3); ctx.globalAlpha = Math.max(0, 1 - q) * .9;
        const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, 60); rg.addColorStop(0, col[2]); rg.addColorStop(.5, col[1] + '88'); rg.addColorStop(1, col[0] + '00');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, 60, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        ctx.globalCompositeOperation = 'source-over';
        for (const [dx, hh, rot] of [[-32, 16, -.45], [-20, 26, -.25], [-8, 36, -.08], [6, 40, .05], [19, 28, .22], [32, 18, .42]]) {
          const grow = Math.min(1, b / 6), h = hh * grow * (b > 28 ? Math.max(0, 1 - (b - 28) / 12) : 1);
          if (h < 1) continue;
          ctx.save(); ctx.translate(x + dx, gy); ctx.rotate(rot); ctx.globalAlpha = .95; this.put(ctx, this.get('shard', o.el || 'gelo'), h, 1, 1); ctx.restore();
        }
      }
    }
    ctx.restore();
  },
  // ---------- Julgamento Sagrado (Sacerdote, E) ----------
  // cores: sem anel é a luz dourada; com anel, a cor do elemento
  hcol(el) { return el && el !== 'none' ? this.PCOL[el] : ['#c07a10', '#ffc840', '#fff4c8']; },
  // cruz sagrada em pixel art (referência do usuário): pontas largas em degrau, contorno escuro, ouro com brilho no
  // centro, faixa clara no meio, faíscas e auréola em cima. Imagem 96x86; centro dos braços em (48, 38), base em (48, 84)
  crossImg(el) {
    const k = 'cross-' + (el || 'none'); this._img = this._img || {};
    if (this._img[k]) return this._img[k];
    const col = this.hcol(el), W = 96, H = 86;
    const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
    const R = [[42, 18, 12, 60], [38, 74, 20, 8], [41, 82, 14, 2], [38, 12, 20, 8], [41, 10, 14, 2], [22, 32, 52, 12], [16, 28, 8, 20], [14, 31, 2, 14], [72, 28, 8, 20], [80, 31, 2, 14]];
    const shape = (g, s, fill) => { g.fillStyle = fill; for (const [x, y, w, h] of R) if (w - 2 * s > 0 && h - 2 * s > 0) g.fillRect(x + s, y + s, w - 2 * s, h - 2 * s); };
    // contorno: a forma "engordada" 2 px em cor escura
    const m = mk(), mg = m.getContext('2d'); shape(mg, 0, '#000');
    const out = mk(), og = out.getContext('2d');
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) if (Math.abs(dx) + Math.abs(dy) <= 3) og.drawImage(m, dx, dy);
    og.globalCompositeOperation = 'source-in'; og.fillStyle = '#241a3a'; og.fillRect(0, 0, W, H); og.globalCompositeOperation = 'source-over';
    // borda de ouro escuro + miolo dourado com brilho radial a partir do centro
    shape(og, 0, col[0]);
    const rg = og.createRadialGradient(48, 38, 0, 48, 38, 46); rg.addColorStop(0, '#ffffff'); rg.addColorStop(.18, col[2]); rg.addColorStop(.6, col[1]); rg.addColorStop(1, col[0]);
    shape(og, 2, rg);
    // faixa clara no meio da haste e do braço
    og.fillStyle = col[2] + 'cc'; og.fillRect(46, 12, 4, 72); og.fillRect(16, 36, 64, 4);
    og.fillStyle = '#ffffffaa'; og.fillRect(47, 24, 2, 30); og.fillRect(32, 37, 32, 2);
    // relevo: luz em cima/esquerda, sombra embaixo/direita de cada peça
    for (const [x, y, w, h] of R) {
      if (w < 4 || h < 4) continue;
      og.fillStyle = '#ffffff55'; og.fillRect(x + 2, y + 2, w - 4, 1); og.fillRect(x + 2, y + 2, 1, h - 4);
      og.fillStyle = col[0] + 'aa'; og.fillRect(x + 2, y + h - 3, w - 4, 1); og.fillRect(x + w - 3, y + 2, 1, h - 4);
    }
    // faíscas (pontos brancos e estrelinhas em cruz) só dentro da cruz
    let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const inside = (x, y) => R.some(([rx, ry, w, h]) => x >= rx + 2 && x < rx + w - 2 && y >= ry + 2 && y < ry + h - 2);
    for (let n = 0; n < 60; n++) { const x = Math.floor(rnd() * W), y = Math.floor(rnd() * H); if (inside(x, y)) { og.fillStyle = rnd() < .5 ? '#ffffff' : col[2]; og.fillRect(x, y, 1, 1); } }
    og.fillStyle = '#ffffff';
    for (const [x, y] of [[48, 16], [20, 38], [76, 38], [48, 78], [48, 60], [34, 35], [62, 41]]) { og.fillRect(x - 2, y, 5, 1); og.fillRect(x, y - 2, 1, 5); }
    // auréola em cima
    og.lineWidth = 3; og.strokeStyle = col[0]; og.beginPath(); og.ellipse(48, 6, 12, 3.2, 0, 0, Math.PI * 2); og.stroke();
    og.lineWidth = 1.4; og.strokeStyle = col[2]; og.beginPath(); og.ellipse(48, 6, 12, 3.2, 0, 0, Math.PI * 2); og.stroke();
    og.fillStyle = '#ffffff'; for (const a of [0, 1.2, 2.4, 3.6, 4.8]) og.fillRect(Math.round(48 + Math.cos(a) * 12), Math.round(6 + Math.sin(a) * 3.2), 1, 1);
    return (this._img[k] = out);
  },
  // asas de anjo (penas creme com sombra arroxeada), imagem 150x84 com o centro da cruz em (75, 40)
  wingsImg() {
    if (this._img && this._img.wings) return this._img.wings;
    this._img = this._img || {};
    const W = 150, H = 84, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const feather = (bx, by, ang, len, w, fill) => {
      const dx = Math.cos(ang), dy = Math.sin(ang), px = -dy, py = dx;
      const pts = [[bx + px * w / 2, by + py * w / 2], [bx + dx * len * .78 + px * w * .45, by + dy * len * .78 + py * w * .45], [bx + dx * len, by + dy * len], [bx + dx * len * .8 - px * w * .38, by + dy * len * .8 - py * w * .38], [bx - px * w / 2, by - py * w / 2]];
      const path = (ox, oy) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x + ox, y + oy) : g.moveTo(x + ox, y + oy)); g.closePath(); };
      g.fillStyle = '#4a3c6e'; path(1.5, 2.5); g.fill();                                   // sombra
      g.fillStyle = fill; path(0, 0); g.fill();
      g.strokeStyle = '#241a3a'; g.lineWidth = 1.4; g.lineJoin = 'round'; path(0, 0); g.stroke();
      g.strokeStyle = '#ffffffaa'; g.lineWidth = 1; g.beginPath(); g.moveTo(bx + dx * 3, by + dy * 3); g.lineTo(bx + dx * len * .7, by + dy * len * .7); g.stroke();   // haste da pena
    };
    const ax = 75 - 14, ay = 40;
    for (let k = 6; k >= 0; k--) feather(ax - 4 - k * 2, ay - 8 + k * 4, Math.PI + .8 - k * .2, 52 - k * 4, 12, '#f2e4b4');     // penas grandes
    for (let k = 5; k >= 0; k--) feather(ax - 2 - k * 1.5, ay - 4 + k * 3.4, Math.PI + .72 - k * .2, 34 - k * 2.5, 11, '#fbf0cc'); // penas do meio
    for (let k = 3; k >= 0; k--) feather(ax, ay - 2 + k * 3, Math.PI + .6 - k * .22, 18 - k, 10, '#fff8e0');                         // penas pequenas
    // a direita é o espelho da esquerda
    g.save(); g.translate(W, 0); g.scale(-1, 1); g.drawImage(c, 0, 0, W / 2 + 1, H, 0, 0, W / 2 + 1, H); g.restore();
    return (this._img.wings = c);
  },
  // desenha a cruz (e as asas, se w > 0) com a base em (x, by)
  putHoly(ctx, x, by, sc, el, w, flap) {
    const ci = this.crossImg(el), cyy = by - 46 * sc;
    ctx.save(); ctx.imageSmoothingEnabled = false;
    if (w > 0) {
      const wi = this.wingsImg();
      ctx.save(); ctx.translate(x, cyy); ctx.scale(w * sc, sc * (1 + (flap || 0))); ctx.drawImage(wi, -75, -40); ctx.restore();
    }
    ctx.drawImage(ci, Math.round(x - 48 * sc), Math.round(by - 84 * sc), 96 * sc, 86 * sc);
    ctx.restore();
  },
  // raios dourados saindo do centro da cruz
  holyRays(ctx, x, y, a, t, col, len) {
    ctx.strokeStyle = col[1]; ctx.lineWidth = 1.5;
    for (let i = 0; i < 24; i++) {
      const an = i / 24 * Math.PI * 2 + t * .004, l = len * (.65 + (i % 3) * .18), r0 = 24;
      ctx.globalAlpha = a * (.45 + .35 * Math.sin(t * .15 + i * 1.7));
      ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); ctx.lineTo(x + Math.cos(an) * (r0 + l), y + Math.sin(an) * (r0 + l)); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  },
  // ícone do slot E do Sacerdote: a cruz com asas, auréola e raios
  holyIcon() {
    const S = 64, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
    const col = this.hcol(null);
    let gr = g.createRadialGradient(32, 30, 2, 32, 30, 32); gr.addColorStop(0, '#fff0b0cc'); gr.addColorStop(1, '#ffb02000');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    this.holyRays(g, 32, 28, .9, 20, col, 18);
    g.imageSmoothingEnabled = false;
    g.drawImage(this.wingsImg(), 32 - 75 * .42, 28 - 40 * .42, 150 * .42, 84 * .42);
    g.drawImage(this.crossImg(null), 32 - 48 * .66, 28 - 38 * .66, 96 * .66, 86 * .66);
    const o = document.createElement('canvas'); o.width = o.height = 128; const og = o.getContext('2d');
    og.imageSmoothingEnabled = false; og.drawImage(c, 0, 0, 128, 128);
    return o.toDataURL();
  },
  drawHoly(ctx, o, cx, cy) {
    const p = Game.player, t = o.t, col = this.hcol(o.el), dark = o.el === 'sombrio';
    const X = Math.round(o.x - cx), GY = Math.round(o.gy - cy), TOP = GY - 230;
    ctx.save(); ctx.globalCompositeOperation = dark ? 'source-over' : 'lighter';
    // 1) carga: luz se juntando na ponta do cajado
    if (t < 26) {
      const sx = Math.round(p.cx + p.facing * 6 - cx), sy = Math.round(p.y - 8 - cy), q = Math.min(1, t / 20);
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, 6 + q * 12); g.addColorStop(0, '#ffffff'); g.addColorStop(.4, col[1] + 'cc'); g.addColorStop(1, col[0] + '00');
      ctx.globalAlpha = t > 20 ? (26 - t) / 6 : 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, 6 + q * 12, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 5; i++) {
        const an = i / 5 * Math.PI * 2 - t * .2, r = 24 * (1 - q) + 4;
        ctx.save(); ctx.translate(sx + Math.cos(an) * r, sy + Math.sin(an) * r); ctx.rotate(t * .3); this.put(ctx, o.el ? this.get('star', o.el) : this.pc.starGold, 8); ctx.restore();
      }
    }
    // 2) o raio de luz descendo do céu (com a fita girando em volta)
    if (t >= 16 && t < 70) {
      const grow = Math.min(1, (t - 16) / 8), fall = Math.min(1, (t - 16) / 6), out = t > 58 ? (70 - t) / 12 : 1;
      const bot = TOP + (GY - TOP) * fall, w = (6 + 18 * grow) * (1 + Math.sin(t * .7) * .06);
      ctx.globalAlpha = out;
      const g = ctx.createLinearGradient(X - w, 0, X + w, 0); g.addColorStop(0, col[1] + '00'); g.addColorStop(.3, col[1] + 'aa'); g.addColorStop(.5, '#ffffff'); g.addColorStop(.7, col[1] + 'aa'); g.addColorStop(1, col[1] + '00');
      ctx.fillStyle = g; ctx.fillRect(X - w, TOP, w * 2, bot - TOP);
      ctx.strokeStyle = col[2]; ctx.lineWidth = 2; ctx.beginPath();
      for (let y = bot; y > TOP; y -= 3) { const ph = y * .07 + t * .35, x = X + Math.sin(ph) * (w + 6); y === bot ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
      ctx.stroke();
      ctx.save(); ctx.translate(X, GY); ctx.scale(1, .28);
      const gg = ctx.createRadialGradient(0, 0, 0, 0, 0, 60 * grow); gg.addColorStop(0, col[2]); gg.addColorStop(.5, col[1] + '88'); gg.addColorStop(1, col[0] + '00');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, 60 * grow, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    // 3) a cruz desce no raio (sem asas ainda)
    if (t >= 30 && t < 56) {
      const q = Math.min(1, (t - 30) / 26), e = q * q, y = TOP + 70 + (GY - TOP - 70) * e;
      ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(1, (t - 30) / 5);
      this.putHoly(ctx, X, Math.round(y), .8, o.el, 0); ctx.restore();
    }
    // 4) clarão do impacto
    if (t >= 56 && t < 74) {
      const q = (t - 56) / 18;
      const g = ctx.createRadialGradient(X, GY - 30, 0, X, GY - 30, 30 + q * 80); g.addColorStop(0, '#ffffff'); g.addColorStop(.35, col[2] + 'cc'); g.addColorStop(1, col[1] + '00');
      ctx.globalAlpha = 1 - q; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(X, GY - 30, 30 + q * 80, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(X, GY - 26); ctx.rotate(q); this.put(ctx, o.el ? this.get('star', o.el) : this.pc.starGold, 50 + 60 * q); ctx.restore();
    }
    // 5) a cruz cravada: círculo sagrado, raios dourados, asas abrindo, luz subindo e brilho pulsando no centro
    if (t >= 56) {
      const out = t > 108 ? Math.max(0, 1 - (t - 108) / 16) : 1, rq = Math.min(1, (t - 56) / 10), sc = .8, ccy = GY + 2 - 46 * sc;
      ctx.save(); ctx.translate(X, GY); ctx.scale(1, .3); ctx.rotate(t * .03); ctx.globalAlpha = out;
      this.put(ctx, o.el ? this.get('runeB', o.el) : this.pc.runeGold, 100 * (.5 + .5 * rq)); ctx.restore();
      this.holyRays(ctx, X, ccy, out * rq, t, col, 46);
      for (let i = 0; i < 5; i++) {
        const k = (t * 1.6 + i * 29) % 70, dx = Math.sin(i * 2.3) * 34, h = 30 + (i % 3) * 10;
        ctx.globalAlpha = out * Math.min(1, (70 - k) / 20) * .7;
        const g = ctx.createLinearGradient(0, GY - k - h, 0, GY - k); g.addColorStop(0, col[1] + '00'); g.addColorStop(1, col[2]);
        ctx.fillStyle = g; ctx.fillRect(X + dx - 1.5, GY - k - h, 3, h);
      }
      const pulse = 1 + Math.sin(t * .4) * .08, hg = ctx.createRadialGradient(X, ccy, 0, X, ccy, 44 * pulse);
      hg.addColorStop(0, col[2] + 'aa'); hg.addColorStop(1, col[1] + '00');
      ctx.globalAlpha = out; ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(X, ccy, 44 * pulse, 0, Math.PI * 2); ctx.fill();
      const wq = 1 - Math.pow(1 - rq, 3);
      ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = out;
      this.putHoly(ctx, X, GY + 2, sc, o.el, wq, Math.sin(t * .12) * .04); ctx.restore();
      // brilho em estrela no centro da cruz
      ctx.globalAlpha = out * (.7 + .3 * Math.sin(t * .3));
      ctx.save(); ctx.translate(X, ccy); ctx.rotate(Math.sin(t * .05) * .2); this.put(ctx, o.el ? this.get('star', o.el) : this.pc.starGold, 22 + 4 * Math.sin(t * .3)); ctx.restore();
    }
    ctx.restore();
  },
  draw(ctx, cx, cy) {
    if (typeof Skills !== 'undefined' && (Skills.portals.length || Skills.waves.length || Skills.arrows.length || Skills.holies.length) && this.ready) {
      ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      for (const o of Skills.portals) this.drawPortal(ctx, o, cx, cy);
      for (const o of Skills.waves) this.drawWave(ctx, o, cx, cy);
      for (const o of Skills.arrows) this.drawArrow(ctx, o, cx, cy);
      for (const o of Skills.holies) this.drawHoly(ctx, o, cx, cy);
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
  waves: [],       // Impacto Esmagador (Andarilho, E) correndo pelo chão
  arrows: [],      // Flecha Cristalina (Arqueiro, E)
  holies: [],      // Julgamento Sagrado (Sacerdote, E)
  defT: 0,         // Corte Giratório: defesa ativa
  buffT: 0,        // Bênção da Luz: dano extra ativo
  rain: [],        // Chuva de Flechas: flechas que ainda vão cair
  def() { return SKILLS[CLS] || SKILLS.andarilho; },
  ready() { return this.cdT <= 0 && S.essence >= this.def().cost; },
  // usados por Stats.dmg e Game.hurtPlayer
  dmgMult() { return this.buffT > 0 ? 1.3 : 1; },
  defense() { return this.defT > 0 ? .4 : 0; },
  reset() { this.cdT = 0; this.cd2T = 0; this.defT = 0; this.buffT = 0; this.rain.length = 0; this.portals.length = 0; this.waves.length = 0; this.arrows.length = 0; this.holies.length = 0; },
  def2() { return SKILLS2[CLS] || null; },
  // E no AUTO da hunt: Mago com alvo à vista; Andarilho com inimigo à frente, no mesmo chão
  worth2(p) {
    if (CLS === 'mago') return !!this.nearest(p, 200, true);
    if (CLS === 'sacerdote') return !!this.nearest(p, 240, false);
    if (CLS === 'arqueiro') { const e = this.nearest(p, 260, true); return !!e && Math.abs(e.cy - p.cy) < 22; }
    if (CLS === 'andarilho') return this.foes().some(e => Math.abs(e.cx - p.cx) < 170 && Math.abs((e.y + e.h) - (p.y + p.h)) < 30);
    return false;
  },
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
  // ---------- Julgamento Sagrado (Sacerdote, E) ----------
  cast_julgamento(p) {
    const t = this.nearest(p, 240, false);
    const dir = t ? Math.sign(t.cx - p.cx) || p.facing : p.facing;
    p.facing = dir;
    const x = t ? t.cx : p.cx + dir * 90;
    const gy = this.floorAt(x, (t ? t.y : p.y) - 4, 240) ?? p.y + p.h;
    this.holies.push({ x, gy, t: 0, el: SkillFX.ringEl() });
    if (this.holies.length > 3) this.holies.shift();
    Sfx.play('ui');
  },
  holyHit(o, mult) {
    let first = true;
    for (const e of this.foes()) {
      if (Math.abs(e.cx - o.x) > 42 + e.w / 2 || e.y + e.h < o.gy - 70 || e.y > o.gy + 6) continue;
      Game.hitEnemy(e, { mult, dir: Math.sign(e.cx - o.x) || 1, ranged: true, noSoul: !first, angle: -Math.PI / 2 });
      first = false;
    }
  },
  updateHolies() {
    const p = Game.player;
    for (const o of this.holies) {
      o.t++;
      const col = SkillFX.hcol(o.el);
      if (o.t < 22 && o.t % 3 === 0) FX.burst(p.cx + p.facing * 6, p.y - 8, 2, [col[1], col[2]], { speed: 1, life: 14, spread: Math.PI * 2, grav: -.02, glow: true });
      if (o.t === 16) Sfx.play('dash');
      if (o.t === 56) {
        this.holyHit(o, 3);
        Game.shake = Math.max(Game.shake, 8); Sfx.play('djump');
        FX.burst(o.x, o.gy - 20, 34, [col[0], col[1], col[2], '#ffffff'], { speed: 3.6, life: 30, spread: Math.PI * 2, grav: -.02, glow: true });
        const mx = Stats.maxHp(), heal = Math.round(mx * .1);
        if (p.hp > 0 && p.hp < mx) { p.hp = Math.min(mx, p.hp + heal); FX.num(p.cx, p.y - 12, '+' + fmt(heal), '#7dff9a'); }
      }
      if (o.t > 56 && o.t <= 104 && (o.t - 56) % 12 === 0) this.holyHit(o, .5);
      if (o.t > 56 && o.t < 110 && o.t % 4 === 0) FX.burst(o.x + (Math.random() - .5) * 60, o.gy - 4, 2, [col[1], col[2]], { speed: 1, life: 22, spread: .6, grav: -.06, glow: true });
    }
    this.holies = this.holies.filter(o => o.t < 126);
  },
  // ---------- Flecha Cristalina (Arqueiro, E) ----------
  cast_cristal(p) {
    const t = this.nearest(p, 260, true);
    const dir = t ? Math.sign(t.cx - p.cx) || p.facing : p.facing;
    p.facing = dir;
    this.arrows.push({ phase: 'charge', t: 0, ft: 0, dir, el: SkillFX.ringEl(), x: 0, y: 0, dist: 0, hit: new Set(), shards: [], mist: [], snow: [], bt: 0, bx: 0, by: 0, fy: null });
    if (this.arrows.length > 3) this.arrows.shift();
    Sfx.play('ui');
  },
  // névoa, flocos e estilhaços de gelo (só visual)
  frost(o, x, y, n, power) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = (.3 + Math.random()) * power;
      o.mist.push({ x: x + (Math.random() - .5) * 16, y: y + (Math.random() - .5) * 16, vx: Math.cos(a) * sp * .5, vy: Math.sin(a) * sp * .3 - .1, r: 10 + Math.random() * 14, life: 30 + Math.random() * 20 });
      o.snow.push({ x, y, vx: Math.cos(a) * sp * 1.4, vy: Math.sin(a) * sp * 1.2 - .6, s: 1.5 + Math.random() * 2, r: Math.random() * 3, vr: (Math.random() - .5) * .2, life: 30 + Math.random() * 25 });
      if (i % 2 === 0) o.shards.push({ x, y, vx: Math.cos(a) * sp * 1.8, vy: Math.sin(a) * sp * 1.6 - 1.2, r: Math.random() * 6, vr: (Math.random() - .5) * .4, h: 6 + Math.random() * 7, life: 26 + Math.random() * 12 });
    }
  },
  arrowBoom(o) {
    o.phase = 'boom'; o.bt = 0; o.bx = o.x; o.by = o.y;
    o.fy = this.floorAt(o.x, o.y - 4, 60);
    const col = SkillFX.acol(o.el);
    Game.shake = Math.max(Game.shake, 8); Sfx.play('djump');
    FX.burst(o.x, o.y, 30, [col[0], col[1], col[2], '#ffffff'], { speed: 3.4, life: 28, spread: Math.PI * 2, grav: .05, glow: true });
    this.frost(o, o.x, o.y, 16, 2.4);
    let first = true;
    for (const e of this.foes()) {
      if (Math.hypot(e.cx - o.x, e.cy - o.y) > 50 + e.w / 2) continue;
      Game.hitEnemy(e, { mult: 1.6, dir: Math.sign(e.cx - o.x) || o.dir, ranged: true, noSoul: !first, angle: Math.atan2(e.cy - o.y, e.cx - o.x) });
      first = false;
    }
  },
  updateArrows() {
    const p = Game.player;
    for (const o of this.arrows) {
      o.t++;
      const col = SkillFX.acol(o.el);
      if (o.phase === 'charge') {
        if (o.t % 3 === 0) FX.burst(p.cx + o.dir * 10, p.cy - 4, 2, [col[1], col[2]], { speed: 1.2, life: 12, spread: Math.PI * 2, grav: 0, glow: true });
        if (o.t >= 22) {
          o.phase = 'fly'; o.ft = 0; o.x = p.cx + o.dir * 24; o.y = p.cy - 3; o.dist = 0;
          Game.shake = Math.max(Game.shake, 5); Sfx.play('dash');
          FX.burst(p.cx + o.dir * 12, o.y, 18, [col[1], col[2], '#ffffff'], { speed: 2.8, life: 16, spread: Math.PI * .6, grav: 0, glow: true });
          this.frost(o, p.cx + o.dir * 12, o.y, 6, 1.2);
        }
      } else if (o.phase === 'fly') {
        o.ft++;
        const reach = Math.max(6, SkillFX.AH * SkillFX.ASC * .75);
        for (let k = 0; k < 2; k++) {   // 2 passos de 3 px por quadro (não atravessa parede fina)
          o.x += o.dir * 3; o.dist += 3;
          if (World.isSolid(Math.floor(o.x / T), Math.floor(o.y / T)) || o.dist >= 320) { this.arrowBoom(o); break; }
          let first = o.hit.size === 0;
          for (const e of this.foes()) {
            if (o.hit.has(e) || Math.abs(e.cx - o.x) > e.w / 2 + 8 || Math.abs(e.cy - o.y) > e.h / 2 + reach) continue;
            o.hit.add(e);
            Game.hitEnemy(e, { mult: 2.4, dir: o.dir, ranged: true, noSoul: !first, angle: o.dir > 0 ? 0 : Math.PI });
            first = false;
            Game.shake = Math.max(Game.shake, 4);
            FX.burst(e.cx, e.cy, 14, [col[1], col[2], '#ffffff'], { speed: 2.8, life: 18, spread: Math.PI * 2, grav: .05, glow: true });
            this.frost(o, e.cx, e.cy, 8, 1.8);
          }
        }
        if (o.phase === 'fly') {
          const tail = o.x - o.dir * SkillFX.AL * SkillFX.ASC * .7;
          if (o.t % 2 === 0) o.mist.push({ x: tail, y: o.y + (Math.random() - .5) * 8, vx: -o.dir * .3, vy: -.15, r: 5 + Math.random() * 6, life: 24 });
          if (o.t % 2 === 1) o.snow.push({ x: tail + (Math.random() - .5) * 16, y: o.y + (Math.random() - .5) * 12, vx: -o.dir * Math.random() * .6, vy: .2 + Math.random() * .4, s: 1.5 + Math.random() * 1.5, r: Math.random() * 3, vr: .05, life: 30 });
        }
      } else if (o.phase === 'boom') {
        o.bt++;
        if (o.bt === 6 && o.fy != null) FX.burst(o.bx, o.fy - 4, 16, [col[1], col[2], '#ffffff'], { speed: 2.2, life: 22, spread: Math.PI, grav: .1, glow: true });
      }
      for (const s of o.shards) { s.x += s.vx; s.y += s.vy; s.vy += .14; s.r += s.vr; s.life--; }
      for (const m of o.mist) { m.x += m.vx; m.y += m.vy; m.vx *= .96; m.r += .25; m.life--; }
      for (const f of o.snow) { f.x += f.vx; f.y += f.vy; f.vx *= .97; f.vy = f.vy * .96 + .03; f.r += f.vr; f.life--; }
      o.shards = o.shards.filter(s => s.life > 0); o.mist = o.mist.filter(m => m.life > 0); o.snow = o.snow.filter(f => f.life > 0);
      if (o.mist.length > 60) o.mist.splice(0, o.mist.length - 60);
    }
    this.arrows = this.arrows.filter(o => o.phase !== 'boom' || o.bt < 40 || o.shards.length || o.mist.length || o.snow.length);
  },
  // ---------- Impacto Esmagador (Andarilho, E) ----------
  cast_impacto(p) {
    const t = this.nearest(p, 200, false);
    const dir = t ? Math.sign(t.cx - p.cx) || p.facing : p.facing;
    p.facing = dir;
    const x0 = p.cx + dir * 16;
    // no ar ou em cima de algo: o golpe desce até o chão embaixo (até ~320 px) e a onda corre por lá
    const gy = this.floorAt(x0, p.y + p.h - 2, 320) ?? p.y + p.h;
    this.waves.push({ x0, front: x0, gy, gy0: gy, air: gy - (p.y + p.h), pts: [{ x: x0, gy }], dir, t: 0, el: SkillFX.ringEl(), hit: new Set(), rocks: [], dust: [], stop: false, stopT: 0 });
    if (this.waves.length > 3) this.waves.shift();
    Sfx.play('ui');
  },
  // topo do primeiro chão (bloco ou plataforma) embaixo de (x, y), até maxDown px; null se não houver
  floorAt(x, y, maxDown) {
    const tx = Math.floor(x / T), y0 = Math.floor(y / T), y1 = Math.floor((y + maxDown) / T);
    for (let ty = Math.max(0, y0); ty <= y1; ty++) {
      if ((World.isSolid(tx, ty) || World.isOneWay(tx, ty)) && !World.isSolid(tx, ty - 1)) return ty * T;
    }
    return null;
  },
  updateWaves() {
    const RANGE = 200;
    for (const o of this.waves) {
      o.t++;
      const col = SkillFX.wcol(o.el), p = Game.player;
      if (o.t < 14 && o.t % 3 === 0) FX.burst(p.cx - o.dir * 3, p.y - 8, 2, [col[1], col[2]], { speed: 1, life: 14, spread: Math.PI * 2, grav: -.03, glow: true });
      if (o.t === 20) {
        Game.shake = Math.max(Game.shake, 8); Sfx.play('djump');
        FX.burst(o.x0, o.gy0 - 4, 26, [col[0], col[1], col[2], '#ffffff'], { speed: 3.2, life: 24, spread: Math.PI, grav: .12, glow: true });
        for (let i = 0; i < 8; i++) o.rocks.push({ x: o.x0 + (Math.random() - .5) * 16, y: o.gy0 - 3, gy: o.gy0, vx: (Math.random() - .5) * 3, vy: -2.5 - Math.random() * 2.5, s: 1 + (Math.random() * 2 | 0), c: Math.random() < .5 ? '#6a4a2a' : '#8a6a44', life: 40 });
      }
      // a frente da onda corre pelo chão; desce degraus e plataformas (mesma distância na horizontal);
      // para numa parede, num abismo sem chão ou no fim do alcance
      if (o.t === 71 && !o.stop) { o.stop = true; o.stopT = 70; }
      if (o.t > 20 && o.t <= 70 && !o.stop) {
        const nx = o.front + o.dir * 4.4, tx = Math.floor(nx / T);
        const wall = World.isSolid(tx, Math.floor((o.gy - 6) / T));
        const g2 = wall ? null : this.floorAt(nx, o.gy - 4, 160);
        if (wall || g2 === null || Math.abs(nx - o.x0) > RANGE) { o.stop = true; o.stopT = o.t; }
        else {
          if (g2 > o.gy + 6) { // desceu: poeira e pedras onde o fogo cai
            for (let i = 0; i < 4; i++) o.rocks.push({ x: nx, y: g2 - 3, gy: g2, vx: o.dir * Math.random() * 1.5, vy: -1.5 - Math.random() * 2, s: 1 + (Math.random() * 2 | 0), c: '#8a6a44', life: 30 });
            o.dust.push({ x: nx, y: g2 - 7, r: 9, vr: .7, vy: -.3, life: 44, max: 44 });
          }
          o.front = nx; o.gy = g2; o.pts.push({ x: nx, gy: g2 });
        }
        // cada inimigo que a frente alcança leva o golpe (uma vez só)
        let first = o.hit.size === 0;
        for (const e of this.foes()) {
          if (o.hit.has(e)) continue;
          const behind = (o.front - e.cx) * o.dir, footY = e.y + e.h;
          if (behind < -(e.w / 2 + 8) || Math.abs(e.cx - o.x0) > Math.abs(o.front - o.x0) + e.w / 2 + 8) continue;
          if (footY < o.gy - 44 || e.y > o.gy + 4) continue;
          o.hit.add(e);
          Game.hitEnemy(e, { mult: 2.6, dir: o.dir, ranged: true, noSoul: !first, angle: -Math.PI / 2 + o.dir * .5 });
          first = false;
          FX.burst(e.cx, e.cy, 10, [col[1], col[2], '#ffffff'], { speed: 2.4, life: 18, spread: Math.PI * 2, grav: 0, glow: true });
        }
        // pedras e poeira saindo da frente
        if (o.t % 2 === 0) o.rocks.push({ x: o.front, y: o.gy - 3, gy: o.gy, vx: o.dir * (.5 + Math.random() * 1.5), vy: -1.8 - Math.random() * 2.2, s: 1 + (Math.random() * 2 | 0), c: Math.random() < .5 ? '#6a4a2a' : '#8a6a44', life: 34 });
        if (o.t % 3 === 0) o.dust.push({ x: o.front - o.dir * 6, y: o.gy - 7, r: 8, vr: .7, vy: -.3, life: 44, max: 44 });
        if (o.t % 4 === 0) FX.burst(o.front, o.gy - 8, 3, [col[1], col[2]], { speed: 1.4, life: 16, spread: Math.PI, grav: -.04, glow: true });
      }
      if (o.t === 74) { Game.shake = Math.max(Game.shake, 4); FX.burst(p.cx, p.cy, 22, [col[1], col[2], '#ffffff'], { speed: 2.6, life: 26, spread: Math.PI * 2, grav: -.03, glow: true }); }
      for (const r of o.rocks) { r.x += r.vx; r.y += r.vy; r.vy += .22; r.life--; if (r.y > r.gy - 2 && r.vy > 0) { r.y = r.gy - 2; r.vy *= -.3; r.vx *= .6; r.life -= 4; } }
      o.rocks = o.rocks.filter(r => r.life > 0);
      for (const q of o.dust) { q.r += q.vr; q.y += q.vy; q.life--; }
      o.dust = o.dust.filter(q => q.life > 0);
    }
    this.waves = this.waves.filter(o => o.t < 134 || o.rocks.length || o.dust.length);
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
    SkillFX.update(); this.updatePortals(); this.updateWaves(); this.updateArrows(); this.updateHolies();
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
      else if (this.ready2() && this.worth2(p)) this.use2(false);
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
      // E: liberada só para quem tem a habilidade (hoje as 4 classes); as outras classes seguem com o cadeado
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
