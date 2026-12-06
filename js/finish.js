'use strict';
// ============================================================
//  Acabamento dos inimigos e chefes (Etapa 3), no padrão dos heróis:
//  contorno escuro de meio-pixel, luz vinda de cima, sombra embaixo
//  e um pouco mais de vida no movimento. Só visual.
//  Para voltar ao visual antigo, tire a tag deste arquivo do index.html.
// ============================================================

const Finish = {
  LIGHT: [255, 241, 208], // luz quente vinda do alto
  // d: RGBA (Uint8ClampedArray) de uma imagem W x H já em meio-pixel
  shade(d, W, H, outline = true) {
    const solid = i => d[i * 4 + 3] > 40;
    let y0 = H, y1 = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (solid(y * W + x)) { if (y < y0) y0 = y; y1 = y; }
    if (y1 <= y0) return;
    const span = y1 - y0, L = this.LIGHT;
    const src = new Uint8ClampedArray(d); // leitura do original (para vizinhos)
    const sol = i => src[i * 4 + 3] > 40, lum = i => (src[i * 4] * .3 + src[i * 4 + 1] * .59 + src[i * 4 + 2] * .11);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, o = i * 4;
      if (sol(i)) {
        const l = lum(i);
        if (l < 30) continue; // contornos originais ficam como estão
        const up = y > 0 && sol(i - W), dn = y < H - 1 && sol(i + W), ul = y > 0 && x > 0 && sol(i - W - 1);
        // volume: topo um pouco mais claro, base mais escura
        let k = .1 - .28 * (y - y0) / span, lift = 0;
        if (!up) lift = .32; else if (!ul) lift = .12;
        if (!dn) k -= .22;
        for (let ch = 0; ch < 3; ch++) {
          let v = src[o + ch] * (1 + k);
          if (lift) v = v + (L[ch] - v) * lift;
          d[o + ch] = v;
        }
      } else if (outline) {
        // contorno escuro onde a borda do sprite ainda é clara
        let edge = false;
        for (const j of [i - 1, i + 1, i - W, i + W]) if (j >= 0 && j < W * H && Math.abs((j % W) - x) <= 1 && sol(j) && lum(j) >= 40) { edge = true; break; }
        if (edge) { d[o] = 12; d[o + 1] = 10; d[o + 2] = 16; d[o + 3] = 235; }
      }
    }
  },

  // desenha o monstro num quadro auxiliar em meio-pixel, aplica o acabamento e copia para a tela
  buf: null,
  wrap(name, pad, bob) {
    const orig = Art[name];
    Art[name] = function (c, e, X, Y, frame) {
      if (e.flash > 0) return orig.call(Art, c, e, X, Y, frame); // piscar branco ao levar dano fica igual
      // fora da tela: não gasta o acabamento (o desenho não apareceria mesmo)
      if (X + (e.w || 16) + pad < 0 || X - pad > VIEW_W || Y + (e.h || 16) + pad < 0 || Y - pad > VIEW_H) return;
      const W = Math.ceil((e.w || 16) + pad * 2) * 2, H = Math.ceil((e.h || 16) + pad * 2) * 2; // o bestiário passa só a largura
      const B = Finish.buf || (Finish.buf = document.createElement('canvas'));
      if (B.width < W || B.height < H) { B.width = Math.max(B.width, W); B.height = Math.max(B.height, H); }
      const g = B.getContext('2d', { willReadFrequently: true });
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = false;
      g.setTransform(2, 0, 0, 2, 0, 0);
      const dy = bob ? bob(e, frame) : 0;
      orig.call(Art, g, e, pad, pad + dy, frame);
      g.setTransform(1, 0, 0, 1, 0, 0);
      const img = g.getImageData(0, 0, W, H);
      Finish.shade(img.data, W, H);
      g.putImageData(img, 0, 0);
      c.drawImage(B, 0, 0, W, H, Math.round((X - pad) * 2) / 2, Math.round((Y - pad) * 2) / 2, W / 2, H / 2);
    };
  },
};

// movimento um pouco mais vivo (em meio-pixel, sem mudar a caixa de colisão)
Finish.wrap('crawler', 10, (e, f) => (Math.floor((f + (e.seed || 0) * 7) / 8) % 2) * .5);          // corpo sobe e desce ao andar
Finish.wrap('flyer', 14, (e, f) => Math.round(Math.sin(f * .09 + (e.seed || 0)) * 2) / 2);         // flutua no ar
Finish.wrap('hopper', 12, (e, f) => (e.onGround !== false && !e.crouch ? (Math.floor(f / 12) % 2) * .5 : 0)); // respira parado
Finish.wrap('wasp', 14, (e, f) => (e.state === 'dash' ? 0 : Math.round(Math.sin(f * .15 + (e.t || 0)) * 2) / 2)); // paira vibrando
Finish.wrap('golem', 10, null);

// chefes: o acabamento entra dentro de Art.hires (js/art.js), entre o Scale2x e o contorno
