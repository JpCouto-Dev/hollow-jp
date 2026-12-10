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
    };
    im.src = 'img/vfx/prancha-b.webp?v=1';
  },
  add(o) { if (!this.ready) return; o.t = 0; o.el = this.ringEl(); this.list.push(o); if (this.list.length > 24) this.list.shift(); },
  // avança no passo do jogo (acompanha a velocidade do ADMIN)
  update() { for (const o of this.list) o.t++; this.list = this.list.filter(o => o.t < o.max); },
  // desenha a peça centrada em (0, 0) com altura h; sy achata (círculo deitado no chão)
  put(c, im, h, sy = 1, ay = .5) { const w = im.width * h / im.height; c.drawImage(im, -w / 2, -h * ay * sy, w, h * sy); },
  draw(ctx, cx, cy) {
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
  defT: 0,         // Corte Giratório: defesa ativa
  buffT: 0,        // Bênção da Luz: dano extra ativo
  rain: [],        // Chuva de Flechas: flechas que ainda vão cair
  def() { return SKILLS[CLS] || SKILLS.andarilho; },
  ready() { return this.cdT <= 0 && S.essence >= this.def().cost; },
  // usados por Stats.dmg e Game.hurtPlayer
  dmgMult() { return this.buffT > 0 ? 1.3 : 1; },
  defense() { return this.defT > 0 ? .4 : 0; },
  reset() { this.cdT = 0; this.defT = 0; this.buffT = 0; this.rain.length = 0; },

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
    SkillFX.update();
    if (this.cdT > 0) this.cdT--;
    if (this.defT > 0) { this.defT--; if (this.defT % 12 === 0) FX.burst(Game.player.cx, Game.player.cy, 2, ['#bfe8ff', '#ffffff'], { speed: .8, life: 14, spread: Math.PI * 2, grav: 0, glow: true }); }
    if (this.buffT > 0) { this.buffT--; if (this.buffT % 12 === 0) FX.burst(Game.player.cx, Game.player.cy, 2, ['#ffd870', '#fff4c8'], { speed: .8, life: 14, spread: Math.PI * 2, grav: -.03, glow: true }); }
    for (let i = this.rain.length - 1; i >= 0; i--) if (--this.rain[i].t <= 0) { this.drop(this.rain[i]); this.rain.splice(i, 1); }
    if (Input.realHit('skill')) { this.use(true); return; }
    // hunt com o AUTO ligado: usa sozinho. AUTO desligado ou chefe: só quando o jogador mandar (Q / clique)
    const p = Game.player;
    if (S.auto && this.inHunt() && Game.frame % 6 === 0 && p.state === 'normal' && this.ready() && this.worth(p)) this.use(false);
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
    const r = Rings.equipped(), key = CLS + '|' + (r ? r.id + ':' + r.r + r.el : '-');
    if (force || key !== this._key) {
      this._key = key;
      const q = el.querySelector('[data-k="q"] img'); q.src = this.iconQ(); q.className = SKILLS[CLS] && SKILLS[CLS].icon ? 'art' : 'px';
      el.querySelector('[data-k="e"] img').src = Icons.build('lock').src;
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
  },
  flash() { const s = this.el && this.el.querySelector('[data-k="q"] .sb-slot'); if (!s) return; s.classList.remove('fire'); void s.offsetWidth; s.classList.add('fire'); },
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
