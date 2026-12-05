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
  const map = {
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
    gear: ['KeyE'],
    auto: ['KeyT'],
  };
  // ações de jogo: quando o bot está no controle, elas vêm do bot
  const GAME = ['left', 'right', 'up', 'down', 'jump', 'attack', 'dash', 'heal'];
  const block = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab']);
  addEventListener('keydown', e => {
    Sfx.init();
    if (block.has(e.code)) e.preventDefault();
    if (!down.has(e.code)) pressed.add(e.code);
    down.add(e.code);
  });
  addEventListener('keyup', e => { down.delete(e.code); released.add(e.code); });
  addEventListener('blur', () => down.clear());
  const any = (set, a) => map[a].some(c => set.has(c));
  const api = {
    virtual: null,
    held: a => (api.virtual && GAME.includes(a)) ? api.virtual.held.has(a) : any(down, a),
    hit: a => (api.virtual && GAME.includes(a)) ? api.virtual.hit.has(a) : any(pressed, a),
    realHit: a => any(pressed, a),
    anyGamePressed: () => GAME.some(a => any(pressed, a)),
    anyGameHeld: () => GAME.some(a => any(down, a)),
    endFrame() { pressed.clear(); released.clear(); },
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
  // tenta na ordem: som da transformação, depois o do Silvio; se nenhum existir, usa a voz sintetizada
  shoutFiles: ['sfx/transformacao.mp3', 'sfx/silvio.mp3'], shoutIdx: 0, shoutAudio: null, shoutFail: false,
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
