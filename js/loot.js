'use strict';
// ============================================================
//  Loot automático / Loot Stash (pedido do usuário em 2026-12-09, a partir de uma imagem):
//  filtro dos equipamentos que caem. Passou em pelo menos 1 filtro ligado → vai para o
//  Inventário; não passou em nenhum → vai para o Loot Stash (vendido na hora, por ◆).
//  Abre pelo botão "Loot automático" da barra do Inventário (no lugar do Descartar).
//  Nomes da imagem que não existem no jogo foram trocados pelos do jogo: "Nvl" vira Tier,
//  as qualidades viram as raridades e os 6 parâmetros do Potencial viram os atributos
//  dos equipamentos. "Item Cintilante" ainda não existe: o filtro fica só no visual.
// ============================================================

// Potência mínima: relativa ao Tier da melhor área liberada (acompanha o progresso)
const LOOT_TIER_REL = [-2, -1, 0, 1];
const LOOT_RARS = [[1, 'Rara+'], [2, 'Super Rara+'], [3, 'Ultra Rara+'], [4, 'Lendária']];
const LOOT_POT = [['dmg', 'Dano'], ['crit', 'Crítico'], ['hp', 'Vida'], ['block', 'Bloqueio'], ['xp', 'XP'], ['frag', 'Fragmentos']];
const LOOT_POT_MAX = 32;

const Loot = {
  cfg() {
    if (!S.loot || typeof S.loot !== 'object') S.loot = {};
    const L = S.loot;
    // v2 (pedido do usuário): valores ajustados ao momento do jogo e o filtro já ligado, para ver funcionando
    if ((L.ver || 0) < 3) {
      L.ver = 3; L.on = true;
      L.tier = { on: false, v: 0 }; L.rar = { on: true, v: 1 }; L.pot = { on: true, v: { dmg: 20 } }; L.nota = { on: true, v: 60 };
    }
    const d = (k, v) => { if (!L[k] || typeof L[k] !== 'object') L[k] = v; };
    d('leg', { on: true });
    d('shiny', { on: true });
    d('tier', { on: false, v: 0 });
    d('rar', { on: true, v: 1 });
    d('pot', { on: true, v: { dmg: 20 } });
    d('nota', { on: true, v: 60 });
    d('notaMax', { on: true });
    d('log', { kept: null, sold: null, n: 0, frags: 0 });
    return L;
  },
  on() { return !!this.cfg().on; },
  // base da Potência mínima: o Tier da melhor área liberada (os itens caem do Tier da área onde se caça)
  tierArea() { return Cls.tierNow(); },
  tierMin(rel = this.cfg().tier.v) { return Math.max(1, Math.min(13, this.tierArea() + rel)); },

  // potencial de um atributo (0 a 32): o valor do item perto do máximo de uma Lendária do mesmo tier
  pot(it, k) {
    let v = 0;
    if (it.main.k === k) v += it.main.v;
    for (const a of it.aff) if (a.k === k) v += a.v;
    if (!v) return 0;
    return Math.max(0, Math.min(LOOT_POT_MAX, Math.round(LOOT_POT_MAX * v / Math.max(1, GEAR_STATS[k].v(it.t, RARITIES[4].mult)))));
  },
  notaFinal(it) { return Math.max(1, Math.min(99.9, Gear.score(it, Gear.upMax(it)) / Inv.refScore(it.t) * 100)); },
  // devolve o motivo de guardar (o primeiro filtro ligado em que passou) ou null
  check(it) {
    const L = this.cfg();
    const any = ['leg', 'tier', 'rar', 'pot', 'nota', 'notaMax'].some(k => L[k].on);
    if (!any) return 'nenhum filtro ligado';
    if (L.leg.on && it.r >= 4) return 'guardado por ser Lendário';
    if (L.tier.on && it.t >= this.tierMin()) return `guardado pela Potência mínima (Tier ${this.tierMin()}+)`;
    if (L.rar.on && it.r >= L.rar.v) return `guardado pela Raridade mínima`;
    if (L.pot.on) {
      const need = Object.entries(L.pot.v || {}).filter(([, v]) => v > 0);
      if (need.length && need.every(([k, v]) => this.pot(it, k) >= v)) return 'Potencial alto • guardado pelo Potencial mínimo';
    }
    if (L.nota.on && Inv.nota(it) >= L.nota.v) return `guardado pela Nota mínima (${L.nota.v}+)`;
    if (L.notaMax.on && this.notaFinal(it) >= L.nota.v) return 'Potencial alto • guardado pelo Potencial de Nota';
    return null;
  },
  // chamado pelo Gear.give: true = vendido (não entra no inventário)
  filter(it) {
    if (!this.on()) return false;
    const why = this.check(it), L = this.cfg(), lg = L.log;
    const card = { name: it.name, r: it.r, t: it.t, nota: +Inv.nota(it).toFixed(1), fin: +this.notaFinal(it).toFixed(1), slot: it.slot };
    if (why) { lg.kept = Object.assign(card, { why }); return false; }
    const v = Gear.sellValue(it);
    gainFrags(v, true);
    lg.sold = Object.assign(card, { v }); lg.n++; lg.frags += v;
    // aviso no topo do meio da tela (mesmo lugar do level up)
    // raridade primeiro e na cor dela: o mesmo nome de item existe em todas as raridades
    UI.toast(`Vendido item ${RARITIES[it.r].name}: ${it.name} · +◆ ${fmt(v)}`, 'sold', RARITIES[it.r].color);
    return true;
  },

  // ---------- tela do filtro ----------
  // botões de Tier sem repetir (no começo do jogo vários dariam "Tier 1+")
  tierChips() {
    const L = this.cfg(), cur = this.tierMin(), seen = new Set(), list = [];
    for (const r of [0, 1, -1, -2]) { const tm = this.tierMin(r); if (!seen.has(tm)) { seen.add(tm); list.push(r); } }
    list.sort((a, b) => a - b);
    return `<div class="lt-chips">${list.map(r => `<button class="lt-chip ${this.tierMin(r) === cur ? 'on' : ''}" data-lchip="tier:${r}">Tier ${this.tierMin(r)}+${r === 0 ? ' (melhor área)' : ''}</button>`).join('')}</div>`;
  },
  tog(path, on) { return `<button class="lt-tog ${on ? 'on' : ''}" data-ltog="${path}"><em>${on ? 'ON' : 'OFF'}</em><i></i></button>`; },
  html() {
    const L = this.cfg();
    const row = (path, color, title, body) => `<div class="lt-row ${L[path].on ? '' : 'off'}"><div class="lt-main"><b style="color:${color}">${title}</b>${body}</div>${this.tog(path, L[path].on)}</div>`;
    const chips = (path, list) => `<div class="lt-chips">${list.map(([v, n]) => `<button class="lt-chip ${L[path].v === v ? 'on' : ''}" data-lchip="${path}:${v}">${n}</button>`).join('')}</div>`;
    const pots = LOOT_POT.map(([k, n]) => { const v = (L.pot.v && L.pot.v[k]) || 0; return `<label class="lt-pot"><span>${n}</span><input type="range" min="0" max="${LOOT_POT_MAX}" step="1" value="${v}" data-lpot="${k}"><b data-lpotv="${k}">${v || '—'}</b></label>`; }).join('');
    return `<div class="lt-head">
        <div><h3>LOOT STASH — Filtro de Loot</h3><small>Night Is Never Absolute • o que vai para o Inventário e o que vai para venda</small></div>
        <div class="lt-master"><span>Loot automático</span>${this.tog('master', L.on)}</div>
      </div>
      ${L.on ? '' : '<div class="lt-warn">O Loot automático está desligado: tudo o que cair vai para o Inventário (com as opções antigas de vender sozinho). Ligue no botão acima para usar o filtro.</div>'}
      ${row('leg', '#ffd23a', 'Lendário', '<small>Guardar todo item Lendário</small>')}
      ${row('shiny', '#7fe0ff', 'Item Cintilante', '<small>Guardar todo item cintilante, mesmo com Nota baixa <em class="lt-soon">em breve: ainda não existe no jogo</em></small>')}
      ${row('tier', '#7fdc8a', 'Potência mínima <span>(Tier mínimo)</span>', this.tierChips() + `<small>Sua melhor área liberada é Tier ${this.tierArea()} (os itens caem do Tier da área onde você caça). A escolha acompanha o seu progresso.</small>`)}
      ${row('rar', '#c09aff', 'Raridade mínima', chips('rar', LOOT_RARS))}
      ${row('pot', '#ffa86a', `Potencial mínimo <span>(0 a ${LOOT_POT_MAX}, por atributo)</span>`, `<div class="lt-pots">${pots}</div><small>Guarda se o item tiver todos os atributos marcados com pelo menos esse potencial (— = não conta).</small>`)}
      ${row('nota', '#ffd060', 'Nota mínima', `<label class="lt-nota"><small>Guardar se: Nota ≥ <b data-lnotav>${L.nota.v}</b> <span data-lgrade>(grade ${Inv.grade(L.nota.v)} ou melhor, de 0 a 100)</span></small><input type="range" min="0" max="100" step="5" value="${L.nota.v}" data-lnota></label>`)}
      ${row('notaMax', '#7fdc8a', 'Potencial de Nota', `<small>Guardar se, na forma final (Forja no máximo), chegar à Nota mínima (<b data-lnotav2>${L.nota.v}</b>+)</small>`)}
      <div class="lt-rule">Regra: passou em 1 filtro ligado → <b>Inventário</b><br>não passou em nenhum → <b>Loot Stash (venda)</b></div>
      <div id="lt-log" class="lt-cards">${this.logHtml()}</div>
      <button class="inv-btn gold lt-back" data-iact="loot"><span>Voltar ao inventário</span></button>`;
  },
  logHtml() {
    const lg = this.cfg().log, k = lg.kept, s = lg.sold;
    const kept = k ? `<b>${k.name} — Tier ${k.t} · Nota ${String(k.nota).replace('.', ',')}${k.fin > k.nota ? `, mas final ${String(k.fin).replace('.', ',')}` : ''}</b><small>${RARITIES[k.r].name} • ${k.why}</small>` : '<b>Nada ainda</b><small>O último item guardado pelo filtro aparece aqui.</small>';
    const sold = s ? `<b>${s.name} — Nota ${String(s.nota).replace('.', ',')} (${Inv.grade(s.nota)})</b><small>${RARITIES[s.r].name} • nenhum filtro • vendido por ◆ ${fmt(s.v)}</small>` : '<b>Nada ainda</b><small>O último item vendido pelo filtro aparece aqui.</small>';
    return `<div class="lt-card keep"><h4>INVENTÁRIO</h4>${kept}</div>
      <div class="lt-card sell"><h4>LOOT STASH — VENDA</h4>${sold}${lg.n ? `<em>Total vendido pelo filtro: ${fmt(lg.n)} itens · ◆ ${fmt(lg.frags)}</em>` : ''}</div>`;
  },
  // cliques e arrastes da tela (ligados uma vez no Inventário)
  bind(el) {
    el.addEventListener('click', e => {
      const t = e.target.closest('[data-ltog],[data-lchip]'); if (!t) return;
      const L = this.cfg();
      if (t.dataset.ltog === 'master') L.on = !L.on;
      else if (t.dataset.ltog) L[t.dataset.ltog].on = !L[t.dataset.ltog].on;
      else { const [p, v] = t.dataset.lchip.split(':'); L[p].v = +v; L[p].on = true; }
      Sfx.play('ui'); writeSave(); el.innerHTML = this.html(); Inv.render(true);
    });
    el.addEventListener('input', e => {
      const L = this.cfg(), t = e.target;
      if (t.dataset.lpot) { L.pot.v = L.pot.v || {}; L.pot.v[t.dataset.lpot] = +t.value; el.querySelector(`[data-lpotv="${t.dataset.lpot}"]`).textContent = +t.value || '—'; }
      else if (t.dataset.lnota !== undefined) {
        L.nota.v = +t.value;
        el.querySelector('[data-lnotav]').textContent = t.value; el.querySelector('[data-lnotav2]').textContent = t.value;
        el.querySelector('[data-lgrade]').textContent = `(grade ${Inv.grade(+t.value)} ou melhor, de 0 a 100)`;
      }
    });
    el.addEventListener('change', () => writeSave());
  },
};
