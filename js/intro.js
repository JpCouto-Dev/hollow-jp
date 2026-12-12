// ---------- entrada do jogo: vídeo de carregamento (video/entrada.mp4, 1280x592, ~9,4 s) ----------
// O vídeo começa sozinho (está no topo do index.html); aqui os 4 heróis correm dentro da caixa de
// "Carregando", no lugar do arqueiro do vídeo. A entrada some quando o vídeo acaba e o jogo já carregou,
// ou com um clique / tecla (depois que o jogo carregou).
const Intro = {
  VW: 1280, VH: 592,
  BOX_T: 1.5,                                  // segundo em que a caixa aparece no vídeo
  HIDE: [556, 212, 750, 373],                  // onde está o arqueiro do vídeo (coordenadas do vídeo)
  HEROES: ['andarilho', 'arqueiro', 'mago', 'sacerdote'],
  FEET: 370, GAP: 106, SCALE: 2.4, MID: 722,     // MID: centro da fila (à direita do "Carregando...")
  el: null, v: null, cv: null, g: null, loaded: false, ended: false, gone: false, t0: 0,
  init() {
    this.el = document.getElementById('intro'); if (!this.el) return;
    this.v = document.getElementById('intro-v'); this.cv = document.getElementById('intro-c');
    this.g = this.cv.getContext('2d');
    this.t0 = performance.now();
    const v = this.v;
    v.addEventListener('ended', () => { this.ended = true; this.tryClose(); });
    v.addEventListener('error', () => { this.ended = true; this.tryClose(); });
    const p = v.play && v.play(); if (p && p.catch) p.catch(() => { this.ended = true; this.tryClose(); });
    addEventListener('resize', () => this.fit()); this.fit();
    const skip = e => {
      if (this.gone) return;
      e.preventDefault(); e.stopPropagation();
      if (this.loaded) this.close();
    };
    this.el.addEventListener('pointerdown', skip);
    addEventListener('keydown', e => { if (!this.gone) skip(e); }, true);
    addEventListener('load', () => { this.loaded = true; this.el.classList.add('ready'); this.tryClose(); });
    setTimeout(() => { this.ended = true; this.tryClose(); }, 16000); // nunca prende o jogador
    requestAnimationFrame(() => this.draw());
  },
  // mesmo enquadramento para vídeo e desenho: cobre a tela, mas sem cortar a caixa do meio
  fit() {
    const W = innerWidth, H = innerHeight, s = Math.min(Math.max(W / this.VW, H / this.VH), W / 700);
    const w = this.VW * s, h = this.VH * s, box = this.el.querySelector('.intro-box');
    Object.assign(box.style, { width: w + 'px', height: h + 'px', left: (W - w) / 2 + 'px', top: (H - h) / 2 + 'px' });
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    this.k = s * dpr;
  },
  tryClose() { if (this.loaded && this.ended) this.close(); },
  close() {
    if (this.gone) return; this.gone = true;
    this.el.classList.add('out');
    setTimeout(() => { this.v.pause(); this.el.remove(); }, 600);
  },
  // os quadros do Andarilho, Arqueiro e Mago têm em volta uma camada de pontinhos cinza (sobra do fundo
  // branco do recorte) que some no cenário do jogo mas brilha no fundo preto da caixa. Aqui: apaga, de fora
  // para dentro, os pixels cinza da borda até bater no contorno escuro do desenho (o branco forte, como as
  // penas das flechas, fica) e depois os pontinhos soltos que sobraram longe do corpo.
  _clean: new WeakMap(),
  clean(f, cls) {
    if (cls === 'sacerdote') return f;
    let c = this._clean.get(f); if (c) return c;
    const W = f.cv.width, H = f.cv.height, o = document.createElement('canvas'); o.width = W; o.height = H;
    const q = o.getContext('2d'); q.drawImage(f.cv, 0, 0);
    const im = q.getImageData(0, 0, W, H), d = im.data, tr = k => d[k * 4 + 3] < 10;
    for (let pass = 0; pass < 4; pass++) {
      const hit = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const k = y * W + x, i = k * 4; if (tr(k)) continue;
        const edge = x === 0 || y === 0 || x === W - 1 || y === H - 1 || tr(k - 1) || tr(k + 1) || tr(k - W) || tr(k + W);
        if (!edge) continue;
        const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
        if (mx > 38 && mx < 215 && mx - mn < 42) hit.push(k);
      }
      if (!hit.length) break;
      for (const k of hit) d[k * 4 + 3] = 0;
    }
    const lab = new Uint8Array(W * H);
    for (let s = 0; s < W * H; s++) {
      if (tr(s) || lab[s]) continue;
      const st = [s], grp = [s]; lab[s] = 1;
      while (st.length) {
        const k = st.pop(), x = k % W, y = k / W | 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
          const n = Y * W + X; if (!tr(n) && !lab[n]) { lab[n] = 1; st.push(n); grp.push(n); }
        }
      }
      if (grp.length <= 4) for (const k of grp) d[k * 4 + 3] = 0;
    }
    q.putImageData(im, 0, 0);
    c = Object.assign({}, f, { cv: o }); this._clean.set(f, c); return c;
  },
  draw() {
    if (this.gone && !this.el.isConnected) return;
    requestAnimationFrame(() => this.draw());
    const g = this.g, k = this.k, t = this.v.currentTime;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.cv.width, this.cv.height);
    if (t < this.BOX_T) return;
    g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingEnabled = false;
    // tapa o arqueiro do vídeo com o fundo escuro da caixa (bordas suaves)
    const [x0, y0, x1, y1] = this.HIDE;
    g.fillStyle = '#040303'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.fillStyle = 'rgba(4,3,3,.35)';
    for (let i = 1; i <= 4; i++) g.fillRect(x0 - i * 3, y0 - i * 3, x1 - x0 + i * 6, y1 - y0 + i * 3);
    if (typeof Hero === 'undefined') return;
    const now = performance.now(), n = this.HEROES.length;
    this.HEROES.forEach((cls, i) => {
      const F = Hero.cache['anim:' + cls], L = F && F.run; if (!L || !L.length) return;
      const f = this.clean(L[Math.floor((now / (F._novo ? 42 : 95)) + i * (F._novo ? 5 : 2)) % L.length], cls), s = this.SCALE;
      const cx = this.MID + (i - (n - 1) / 2) * this.GAP;
      g.fillStyle = 'rgba(0,0,0,.45)';
      g.beginPath(); g.ellipse(cx, this.FEET + 1, 22, 4, 0, 0, Math.PI * 2); g.fill();
      g.drawImage(f.cv, Math.round(cx - f.ax * s), Math.round(this.FEET - f.ay * s), f.w * s, f.h * s);
    });
  },
};
Intro.init();
