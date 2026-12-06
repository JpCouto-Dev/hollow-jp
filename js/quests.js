'use strict';
// ============================================================
//  Criaturas douradas (raras), Fragmentos Dourados,
//  tarefas diárias e desafios dos chefes
// ============================================================

// ---------- criaturas raras ----------
// cada tipo tem a própria chance por inimigo que nasce numa área de caça (~6 a 10 por hora cada)
const RARE_TYPES = {
  ouro: { name: 'Dourado', chance: 1 / 300, gold: 3, mult: 3, colors: ['#ffd23a', '#fff2b0', '#c8901a'], glow: ['255,215,80', '255,190,40'], crown: ['#5a3a06', '#ffd23a'], icon: '✨' },
  celeste: { name: 'Celestial', chance: 1 / 300, gold: 30, mult: 5, colors: ['#b07aff', '#9af0ff', '#ffffff'], glow: ['190,140,255', '120,230,255'], crown: ['#2a1a5a', '#c8a8ff'], icon: '🌌' },
};
const RARE_CHANCE = RARE_TYPES.ouro.chance, RARE_GOLD = RARE_TYPES.ouro.gold;
// rareMul da área (ex.: Trono do Vazio 5x) multiplica a chance de todas as raras
function rareMul() { return (World.room && World.room.rareMul) || 1; }
function rollRare() {
  let r = Math.random() / rareMul();
  for (const id in RARE_TYPES) { if (r < RARE_TYPES[id].chance) return id; r -= RARE_TYPES[id].chance; }
  return null;
}
function makeRare(e, id = 'ouro') {
  const R = RARE_TYPES[id];
  e.rare = id;
  e.hp = e.maxHp = e.maxHp * R.mult;
  e.loot = Math.max(1, e.loot) * R.mult;
  e.colors = R.colors.slice();
  UI.toast(`${R.icon} ${BESTIARY[e.kind].name} ${R.name} apareceu!`, 'gold', id === 'celeste' ? '#c8a8ff' : undefined);
  Sfx.play('relic');
  return e;
}
function onRareKill(e) {
  const R = RARE_TYPES[e.rare] || RARE_TYPES.ouro;
  S.stats.rares = (S.stats.rares || 0) + 1;
  if (e.rare === 'celeste') S.stats.celestes = (S.stats.celestes || 0) + 1;
  for (let i = 0; i < R.gold; i++) Game.pickups.push(new Coin(e.cx + (Math.random() - .5) * 8, e.cy, 1, true));
  FX.burst(e.cx, e.cy, e.rare === 'celeste' ? 60 : 30, [R.colors[0], R.colors[1], '#ffffff'], { speed: 3, life: 45, glow: true });
  FX.num(e.cx, e.y - 22, `+${R.gold} DOURADOS`, R.colors[0]);
  if (e.rare === 'celeste') { Game.shake = 10; Game.flash = .6; }
  Quests.prog('rare');
}
function gainGold(n) {
  S.gold = (S.gold || 0) + n;
  S.stats.goldEarned = (S.stats.goldEarned || 0) + n;
  UI.dirty = true;
}

// ---------- tarefas diárias ----------
// n(): meta; cada tipo vira uma linha no painel Tarefas
const DAILY_POOL = {
  kill: { icon: '⚔️', txt: n => `Derrote ${fmt(n)} inimigos`, n: () => 800 },
  beast: { icon: '🎯', txt: (n, t) => `Derrote ${fmt(n)}× ${BESTIARY[t].name}`, n: () => 250 },
  rare: { icon: '✨', txt: n => `Derrote ${n} criatura${n > 1 ? 's' : ''} rara${n > 1 ? 's' : ''} (✨/🌌)`, n: () => 3 },
  frags: { icon: '◆', txt: n => `Colete ◆ ${fmt(n)} fragmentos`, n: () => Math.max(200, Math.round(Quests.rate().frags * 1.5 / 100) * 100) },
  xp: { icon: '📘', txt: n => `Ganhe ${fmt(n)} XP`, n: () => Math.max(500, Math.round(Quests.rate().xp * 1.5 / 100) * 100) },
  heal: { icon: '💚', txt: n => `Cure-se ${n} vezes`, n: () => 20 },
  hunt: { icon: '⏱️', txt: n => `Cace por ${n} minutos`, n: () => 90 },
};
const DAILY_COUNT = 3;

// ---------- desafios dos chefes (permanentes, uma vez cada) ----------
// fast: segundos de luta (do rugido até a queda)
const CHALLENGE_TIME = { guardiao: 5, rainha: 15, raiz: 15, grilo: 30, imperatriz: 60, colosso: 60, tarasca: 75 };
const CHALLENGE_KINDS = {
  fast: { icon: '⚡', txt: id => `Vencer em menos de ${CHALLENGE_TIME[id]}s`, gold: 1, frags: .5 },
  nohit: { icon: '🛡️', txt: () => 'Vencer sem levar dano', gold: 2, frags: .75 },
  noheal: { icon: '🚫', txt: () => 'Vencer sem se curar', gold: 1, frags: .4 },
};

const Quests = {
  // taxa estimada da melhor área liberada (para metas e recompensas acompanharem o nível)
  rate() {
    const id = bestHunt(), r = ROOMS[id];
    const est = Game.estimateRate(id);
    const xp = r.xpRange ? (r.xpRange[0] + r.xpRange[1]) / 2 * Stats.xpMult() : est.xp;
    return { frags: est.frags, xp };
  },
  dayKey() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; },
  nextDay() { const d = new Date(); d.setHours(24, 0, 0, 0); return d; },

  ensure() {
    if (!S.daily || typeof S.daily !== 'object') S.daily = { key: '', tasks: [], bonus: false, huntT: 0 };
    if (!S.challenges) S.challenges = {};
    const k = this.dayKey();
    if (S.daily.key === k) return;
    // sorteia 3 tipos diferentes
    const kinds = Object.keys(DAILY_POOL).sort(() => Math.random() - .5).slice(0, DAILY_COUNT);
    const r = this.rate();
    const tasks = kinds.map(kind => {
      const def = DAILY_POOL[kind];
      let target = null;
      if (kind === 'beast') {
        // uma criatura que aparece na melhor área liberada
        const map = ROOMS[bestHunt()].map.join('');
        const opts = [['c', 'crawler'], ['f', 'flyer'], ['s', 'hopper'], ['v', 'wasp'], ['g', 'golem']].filter(([ch]) => map.includes(ch)).map(x => x[1]);
        target = opts[Math.floor(Math.random() * opts.length)] || 'crawler';
      }
      return {
        kind, target, n: def.n(), p: 0, claimed: false,
        frags: Math.max(50, Math.round(r.frags * .5)),
        xp: Math.max(30, Math.round(Stats.xpNeed() * .25)),
      };
    });
    S.daily = { key: k, tasks, bonus: false, huntT: 0, bonusFrags: Math.max(100, Math.round(r.frags)) };
    UI.full = true; UI.dirty = true;
  },

  // registra progresso: prog('kill'), prog('beast', 1, 'crawler')...
  prog(kind, n = 1, target) {
    if (!S.daily || !S.daily.tasks) return;
    for (const t of S.daily.tasks) {
      if (t.kind !== kind || t.claimed || t.p >= t.n) continue;
      if (kind === 'beast' && t.target !== target) continue;
      t.p = Math.min(t.n, t.p + n);
      if (t.p >= t.n) {
        UI.toast(`📜 Tarefa concluída: ${this.text(t)}`, 'gold');
        if (S.autoClaim) setTimeout(() => this.claim(S.daily.tasks.indexOf(t)), 600);
      }
      UI.dirty = true;
    }
  },
  text(t) { return DAILY_POOL[t.kind].txt(t.n, t.target); },
  claimable() { return S.daily && S.daily.tasks ? S.daily.tasks.filter(t => t.p >= t.n && !t.claimed).length + (this.bonusReady() ? 1 : 0) : 0; },
  bonusReady() { return S.daily && !S.daily.bonus && S.daily.tasks.length && S.daily.tasks.every(t => t.claimed); },

  claim(i) {
    const t = S.daily.tasks[i];
    if (!t || t.claimed || t.p < t.n) return;
    t.claimed = true;
    gainFrags(t.frags, true); gainXP(t.xp, false, true);
    UI.toast(`Recompensa: ◆ ${fmt(t.frags)} · ${fmt(t.xp)} XP`, 'gold');
    Sfx.play('coin');
    if (S.autoClaim && this.bonusReady()) setTimeout(() => this.claimBonus(), 600);
    writeSave(); UI.full = true; UI.dirty = true;
  },
  claimBonus() {
    if (!this.bonusReady()) return;
    S.daily.bonus = true;
    gainFrags(S.daily.bonusFrags, true); gainGold(1);
    UI.toast(`🎁 Baú diário: ◆ ${fmt(S.daily.bonusFrags)} + 1 Fragmento Dourado`, 'gold');
    Sfx.play('relic');
    writeSave(); UI.full = true; UI.dirty = true;
  },

  // ---------- desafios ----------
  // chamado quando um chefe cai; retorna o texto dos desafios cumpridos agora
  bossDone(id, a) {
    const def = BOSSES[id], done = [];
    const secs = a.fightT / 60;
    const ok = { fast: secs <= CHALLENGE_TIME[id], nohit: !a.hurt, noheal: !a.heals };
    for (const [k, c] of Object.entries(CHALLENGE_KINDS)) {
      const cid = `${id}_${k}`;
      if (!ok[k] || S.challenges[cid]) continue;
      S.challenges[cid] = Date.now();
      const fr = Math.round(def.frags * c.frags);
      gainFrags(fr, true); gainGold(c.gold);
      done.push(`${c.icon} ${c.txt(id)}: +◆ ${fmt(fr)} · +${c.gold} ✦`);
    }
    return { secs, done };
  },
  challengeCount() { return Object.keys(S.challenges || {}).length; },
};

// ---------- Transformações (gastam Fragmentos Dourados) ----------
// 0: Dourada (10 ✦, x2) · 1: Azul (20 ✦, x4) · 2: Instinto Superior (40 ✦, x10)
// 3: Instinto Superior + Kaioken (100 ✦, x20) — todas duram 30 segundos
const TRANSFORMS = [
  { name: 'Dourada', cost: 10, mult: 2, time: 60 * 30, colors: ['#ffd23a', '#fff2b0', '#ffb020', '#ffffff'], aura: ['255,170,20', '255,225,90', '255,250,210', '255,230,120', '255,190,40'], text: '#ffd23a' },
  { name: 'Azul', cost: 20, mult: 4, time: 60 * 30, colors: ['#3ad0ff', '#c8f4ff', '#1a7aff', '#ffffff'], aura: ['30,120,255', '60,200,255', '210,245,255', '120,220,255', '40,150,255'], text: '#6ad8ff' },
  { name: 'Instinto Superior', cost: 40, mult: 10, time: 60 * 30, colors: ['#e8eeff', '#ffffff', '#9aa8d8', '#c8d8ff'], aura: ['170,185,235', '225,232,255', '255,255,255', '215,225,255', '150,165,225'], text: '#dfe8ff' },
  { name: 'Instinto Superior + Kaioken', short: 'Kaioken', cost: 100, mult: 20, time: 60 * 30, colors: ['#ff3a3a', '#ffffff', '#c8d8ff', '#ff8a8a'], aura: ['170,185,235', '225,232,255', '255,255,255', '215,225,255', '150,165,225'], kaio: '255,30,30', text: '#ff5a5a' },
];
const TRANSFORM_COST = TRANSFORMS[0].cost, TRANSFORM_TIME = TRANSFORMS[0].time, TRANSFORM_MULT = TRANSFORMS[0].mult;
const Transform = {
  active() { return (S.transformT || 0) > 0; },
  cur() { return TRANSFORMS[S.transformLv || 0]; },
  mult() { return this.active() ? this.cur().mult : 1; },
  // pode ativar a forma i (a Azul também pode substituir a Dourada em andamento)
  can(i = 0) {
    if (Game.mode !== 'play' || (S.gold || 0) < TRANSFORMS[i].cost) return false;
    return !this.active() || (S.transformLv || 0) < i;
  },
  start(i = 0) {
    if (!this.can(i)) return false;
    const tf = TRANSFORMS[i];
    S.gold -= tf.cost;
    S.transformLv = i; S.transformT = tf.time;
    S.stats.transforms = (S.stats.transforms || 0) + 1;
    const p = Game.player;
    FX.burst(p.cx, p.cy, 60, tf.colors, { speed: 4, life: 50, grav: -.04, glow: true });
    FX.num(p.cx, p.y - 14, ['TRANSFORMAÇÃO!', 'TRANSFORMAÇÃO AZUL!', 'INSTINTO SUPERIOR!', 'KAIOKEN!!'][i], tf.text);
    Game.shake = 18 + i * 6; Game.flash = 1; Game.hitstop = 10 + i * 4;
    Sfx.shout('Má oiii!'); // só o áudio da transformação (sfx/silvio.mp3)
    UI.toast(`⚡ Transformação ${tf.name}! Dano x${tf.mult} por ${tf.time / 60} segundos`, 'gold', tf.text);
    writeSave(); UI.dirty = true; UI.full = true;
    return true;
  },
  // chamado a cada quadro de jogo
  tick() {
    if (!this.active()) return;
    S.transformT = Math.min(S.transformT, Transform.cur().time) - 1; // saves antigos com tempo maior
    const p = Game.player, tf = this.cur();
    if (Game.frame % (S.transformLv ? 2 : 3) === 0) FX.parts.push({ x: p.x + Math.random() * p.w, y: p.y + p.h - Math.random() * 6, vx: (Math.random() - .5) * .3, vy: -.9 - Math.random() * .8, life: 22, max: 22, size: 1, color: Math.random() < .6 ? tf.colors[0] : tf.colors[1], grav: 0, drag: .97, glow: true });
    if (S.transformT === 60 * 10) UI.toast('A transformação acaba em 10 segundos', 'info');
    if (S.transformT <= 0) {
      FX.burst(p.cx, p.cy, 20, tf.colors, { speed: 2, life: 30, grav: 0, glow: true });
      UI.toast('A transformação acabou', 'info');
      UI.dirty = true; UI.full = true;
    }
    if (Game.frame % 30 === 0) UI.dirty = true;
  },
  timeTxt() { const s = Math.ceil((S.transformT || 0) / 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; },
};
