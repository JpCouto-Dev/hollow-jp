'use strict';
// ============================================================
//  Painel Automação (pedido do usuário em 2026-12-10, a partir de uma imagem):
//  potes de Vida e de Essência com Ligado/Desligado e a % para usar, quantos tem na mochila,
//  "Voltar à hunt ao morrer" e a compra automática. Abre pelo botão da barra ou pela tecla O.
//  S.potAuto.vida / .essencia continuam sendo o limite em uso (0 = desligado);
//  S.potAutoPct guarda a % escolhida para quando a pessoa religar.
// ============================================================
const Automacao = {
  cfg() {
    S.potAuto = S.potAuto || { vida: 0, essencia: 0 };
    if (!S.potAutoPct) S.potAutoPct = { vida: S.potAuto.vida || 50, essencia: S.potAuto.essencia || 50 };
    if (S.autoReturn === undefined) S.autoReturn = true;
    return S.potAuto;
  },
  on(k) { return k === 'ret' ? S.autoReturn !== false : (this.cfg()[k] || 0) > 0; },
  pct(k) { this.cfg(); return S.potAutoPct[k] || 50; },
  icon(k) {
    if (!Icons.ART.potblue) Icons.ART.potblue = Icons.ART.potion.map(r => r.replace(/R/g, 'C').replace(/r/g, 'c'));
    return Icons.build(k === 'vida' ? 'potion' : 'potblue').src;
  },
  init() {
    const P = $('p-auto');
    for (const k of ['vida', 'essencia']) P.querySelector(`[data-auico="${k}"]`).src = this.icon(k);
    P.addEventListener('click', e => {
      const b = e.target.closest('[data-autog]'); if (!b) return;
      const k = b.dataset.autog;
      if (k === 'ret') S.autoReturn = !this.on('ret');
      else { const A = this.cfg(); A[k] = A[k] > 0 ? 0 : this.pct(k); }
      Sfx.play('ui'); writeSave(); this.render(true);
    });
    P.addEventListener('input', e => {
      const k = e.target.dataset.ausl; if (!k) return;
      const v = +e.target.value; this.cfg(); S.potAutoPct[k] = v;
      if (S.potAuto[k] > 0) S.potAuto[k] = v; // ligado: a nova % já vale
      this.render(true);
    });
    P.addEventListener('change', e => { if (e.target.dataset.ausl) writeSave(); });
    setInterval(() => this.render(), 400);
  },
  _last: '',
  render(force) {
    const P = $('p-auto'); if (!P || P.classList.contains('hidden')) return;
    const n = k => (S.potions && S.potions[k]) || 0;
    const key = [this.on('vida'), this.on('essencia'), this.on('ret'), this.pct('vida'), this.pct('essencia'), n('vida'), n('essencia')].join('|');
    if (!force && key === this._last) return; this._last = key;
    for (const k of ['vida', 'essencia', 'ret']) {
      const b = P.querySelector(`[data-autog="${k}"]`), on = this.on(k);
      b.classList.toggle('on', on); b.textContent = on ? 'Ligado' : 'Desligado';
    }
    for (const k of ['vida', 'essencia']) {
      const row = P.querySelector(`.au-row[data-k="${k}"]`), p = this.pct(k), sl = P.querySelector(`[data-ausl="${k}"]`);
      row.classList.toggle('off', !this.on(k));
      P.querySelector(`[data-aupct="${k}"]`).textContent = p;
      P.querySelector(`[data-aupct2="${k}"]`).textContent = p + '%';
      if (document.activeElement !== sl && +sl.value !== p) sl.value = p;
      sl.style.setProperty('--p', ((p - 5) / 90 * 100) + '%');
      P.querySelector(`[data-aun="${k}"]`).textContent = fmt(n(k));
    }
    P.querySelector('.au-ret').classList.toggle('off', !this.on('ret'));
  },
};
Automacao.init();
