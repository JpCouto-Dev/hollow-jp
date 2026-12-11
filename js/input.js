'use strict';
// armazenamento local protegido (alguns navegadores e páginas incorporadas bloqueiam)
const Store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { } },
};
// ============================================================
//  Teclado (real + virtual para o bot) e sons sintetizados
// ============================================================
const Input = (() => {
  const down = new Set(), pressed = new Set(), released = new Set();
  const DEFAULT = {
    left: ['ArrowLeft', 'KeyA'],
    right: ['ArrowRight', 'KeyD'],
    up: ['ArrowUp', 'KeyW'],
    down: ['ArrowDown', 'KeyS'],
    jump: ['Space', 'KeyZ'],
    attack: ['KeyJ', 'KeyX'],
    dash: ['KeyK', 'KeyC', 'ShiftLeft', 'ShiftRight'],
    heal: ['KeyF', 'KeyV'],
    pause: ['Escape', 'KeyP'],
    confirm: ['Enter', 'NumpadEnter'],
    map: ['KeyM', 'Tab'],
    bag: ['KeyI'],
    status: ['KeyU'],
    quests: ['KeyL'],
    gear: ['KeyG'], // era E; em 2026-12-10 o E passou a ser a habilidade E (Portal Arcano do Mago)
    auto: ['KeyT'],
    autom: ['KeyO'],
    skill: ['KeyQ'],
    skill2: ['KeyE'],
  };
  // teclas escolhidas pela pessoa (Menu > Controles); o que não foi mudado fica no padrão
  const KEYS_KEY = 'musgo_keys';
  const copy = m => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v.slice()]));
  const map = copy(DEFAULT);
  try { const saved = JSON.parse(Store.get(KEYS_KEY) || 'null'); if (saved) for (const a in saved) if (map[a] && Array.isArray(saved[a])) map[a] = saved[a].filter(c => typeof c === 'string').slice(0, 4);
    // teclas salvas antes de existir a habilidade E: o E deixa de abrir o Equipamento (que fica com o G)
    if (saved && !saved.skill2 && map.gear.includes('KeyE')) { map.gear = map.gear.filter(c => c !== 'KeyE'); if (!map.gear.length) map.gear = ['KeyG']; }
  } catch (e) { }
  // ações de jogo: quando o bot está no controle, elas vêm do bot
  const GAME = ['left', 'right', 'up', 'down', 'jump', 'attack', 'dash', 'heal'];
  const block = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab']);
  addEventListener('keydown', e => {
    Sfx.init();
    // escolhendo tecla no Menu > Controles: a próxima tecla vai para lá, não para o jogo
    if (api.capture) { e.preventDefault(); const f = api.capture; api.capture = null; f(e.code); return; }
    // digitando (ex.: nome do personagem): a tecla é do campo de texto, não do jogo (Enter continua confirmando)
    if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName) && e.code !== 'Enter' && e.code !== 'NumpadEnter') return;
    if (block.has(e.code)) e.preventDefault();
    if (!down.has(e.code)) pressed.add(e.code);
    down.add(e.code);
  });
  addEventListener('keyup', e => { down.delete(e.code); released.add(e.code); });
  addEventListener('blur', () => down.clear());
  const any = (set, a) => map[a].some(c => set.has(c)) || set.has('@' + a);
  const api = {
    virtual: null,
    held: a => (api.virtual && GAME.includes(a)) ? api.virtual.held.has(a) : any(down, a),
    hit: a => (api.virtual && GAME.includes(a)) ? api.virtual.hit.has(a) : any(pressed, a),
    realHit: a => any(pressed, a),
    anyGamePressed: () => GAME.some(a => any(pressed, a)),
    anyGameHeld: () => GAME.some(a => any(down, a)),
    endFrame() { pressed.clear(); released.clear(); },
    // controles de toque (celular/tablet, js/mobile.js): apertar/soltar uma ação
    touch(a, on) {
      const c = '@' + a;
      if (on) { Sfx.init(); if (!down.has(c)) pressed.add(c); down.add(c); }
      else { down.delete(c); released.add(c); }
    },
    // ---- troca de teclas ----
    map, capture: null,
    // ações que a pessoa pode trocar, na ordem da tela
    ACTIONS: [
      ['left', 'Andar para a esquerda'], ['right', 'Andar para a direita'], ['up', 'Cima / interagir / banco'], ['down', 'Baixo / descer plataforma'],
      ['jump', 'Pular'], ['attack', 'Atacar'], ['dash', 'Dash'], ['heal', 'Poção de Vida'],
      ['auto', 'Modo automático'], ['map', 'Mapa'], ['bag', 'Mochila'], ['gear', 'Equipamento'], ['status', 'Status'], ['quests', 'Tarefas'], ['autom', 'Automação'], ['skill', 'Habilidade (Q)'], ['skill2', 'Habilidade da arma (E)'], ['pause', 'Menu / pausa'],
    ],
    // a tecla sai de qualquer outra ação (uma tecla = uma ação só)
    setKey(a, i, code) {
      for (const k in map) if (k !== a && k !== 'confirm') map[k] = map[k].filter(c => c !== code);
      const list = map[a].filter(c => c !== code);
      if (i >= list.length) list.push(code); else list[i] = code;
      map[a] = list.slice(0, 4); this.save();
    },
    removeKey(a, i) { map[a].splice(i, 1); this.save(); },
    resetKeys() { for (const k in DEFAULT) map[k] = DEFAULT[k].slice(); Store.del(KEYS_KEY); down.clear(); },
    save() { const out = {}; for (const [a] of this.ACTIONS) out[a] = map[a]; Store.set(KEYS_KEY, JSON.stringify(out)); down.clear(); },
    keys(a) { return map[a] || []; },
    // nome curto da tecla para mostrar na tela
    label(code) {
      const N = { Space: 'Espaço', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', ShiftLeft: 'Shift', ShiftRight: 'Shift dir.', ControlLeft: 'Ctrl', ControlRight: 'Ctrl dir.', AltLeft: 'Alt', AltRight: 'AltGr', Escape: 'Esc', Enter: 'Enter', NumpadEnter: 'Enter', Tab: 'Tab', Backspace: '⌫', CapsLock: 'Caps', Semicolon: 'Ç', Quote: '~', BracketLeft: '´', BracketRight: '[', Backslash: ']', Comma: ',', Period: '.', Slash: ';', IntlRo: '/', Minus: '-', Equal: '=', Backquote: "'" };
      if (N[code]) return N[code];
      if (/^Key[A-Z]$/.test(code)) return code.slice(3);
      if (/^Digit\d$/.test(code)) return code.slice(5);
      if (/^Numpad/.test(code)) return 'Num ' + code.slice(6);
      return code;
    },
    // texto curto das teclas de uma ação: "J / X"
    keyText(a) { return this.keys(a).map(c => this.label(c)).join(' / ') || '—'; },
  };
  return api;
})();

const Sfx = {
  ctx: null, noise: null, muted: Store.get('musgo_mute') === '1', vol: .5,
  init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const len = this.ctx.sampleRate * .3;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { this.ctx = null; }
  },
  tone(type, f0, f1, dur, vol, delay = 0) {
    const a = this.ctx, t = a.currentTime + delay;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(vol * this.vol, t);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(a.destination);
    o.start(t); o.stop(t + dur + .02);
  },
  hiss(freq, dur, vol) {
    const a = this.ctx, t = a.currentTime;
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = this.noise;
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .8;
    g.gain.setValueAtTime(vol * this.vol, t);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(a.destination);
    s.start(t); s.stop(t + dur);
  },
  // grito de apresentador ao se transformar (voz sintetizada do navegador, não é gravação de ninguém)
  // áudio do grito (sfx/silvio.mp3); se o arquivo não existir, usa a voz sintetizada
  // som da transformação; se o arquivo não existir, usa a voz sintetizada
  shoutFiles: ['sfx/transformacao.mp3?v=6'], shoutIdx: 0, shoutAudio: null, shoutFail: false,
  shout(text = 'Má oiii!') {
    if (this.muted || document.hidden) return;
    if (!this.shoutFail) {
      try {
        if (!this.shoutAudio) {
          this.shoutAudio = new Audio(this.shoutFiles[this.shoutIdx]);
          this.shoutAudio.addEventListener('error', () => {
            this.shoutAudio = null;
            if (++this.shoutIdx >= this.shoutFiles.length) this.shoutFail = true;
            this.shout(text);
          });
        }
        const s = this.shoutAudio; s.volume = Math.min(1, this.vol * 2); s.currentTime = 0;
        const pr = s.play(); if (pr && pr.catch) pr.catch(() => { });
        return;
      } catch (e) { this.shoutFail = true; }
    }
    // sem o arquivo: sons antigos + voz sintetizada
    this.play('roar'); this.play('relic');
    if (!window.speechSynthesis) return;
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'pt-BR'; u.pitch = 1.7; u.rate = .85; u.volume = Math.min(1, this.vol * 2);
      const v = speechSynthesis.getVoices().find(v => /pt-?BR/i.test(v.lang) && /male|daniel|antonio|ricardo/i.test(v.name)) || speechSynthesis.getVoices().find(v => /pt/i.test(v.lang));
      if (v) u.voice = v;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch (e) { }
  },
  play(type) {
    if (!this.ctx || this.muted || document.hidden) return;
    switch (type) {
      case 'slash': this.hiss(2600, .09, .2); break;
      case 'hit': this.tone('square', 260, 70, .12, .1); this.hiss(900, .08, .18); break;
      case 'jump': this.tone('sine', 280, 520, .08, .05); break;
      case 'djump': this.tone('triangle', 400, 900, .12, .07); this.hiss(4000, .1, .08); break;
      case 'land': this.hiss(500, .05, .06); break;
      case 'dash': this.hiss(1200, .18, .18); this.tone('triangle', 180, 600, .12, .05); break;
      case 'hurt': this.tone('sawtooth', 220, 50, .3, .14); this.hiss(400, .2, .25); break;
      case 'coin': this.tone('sine', 1300, 1900, .06, .035); break;
      case 'heal': this.tone('sine', 400, 1000, .35, .07); this.tone('sine', 600, 1400, .35, .04, .08); break;
      case 'kill': this.tone('square', 160, 40, .25, .08); this.hiss(700, .2, .18); break;
      case 'roar': this.tone('sawtooth', 110, 40, 1.1, .16); this.hiss(250, .9, .3); break;
      case 'slam': this.tone('square', 90, 30, .3, .18); this.hiss(200, .3, .35); break;
      case 'relic': [523, 659, 784, 1046].forEach((f, i) => this.tone('triangle', f, f * 1.01, .4, .07, i * .1)); break;
      case 'level': [392, 523, 659, 784].forEach((f, i) => this.tone('square', f, f, .18, .04, i * .07)); break;
      case 'bench': [392, 523, 659].forEach((f, i) => this.tone('sine', f, f, .5, .06, i * .12)); break;
      case 'buy': this.tone('triangle', 600, 1200, .12, .06); break;
      case 'ui': this.tone('sine', 700, 900, .05, .04); break;
      case 'door': this.hiss(300, .25, .1); break;
    }
  },
};
