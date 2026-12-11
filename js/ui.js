'use strict';
// ============================================================
//  Interface HTML: painéis arrastáveis, mapa, mochila, hunts,
//  chefes semanais, forja, etc.
// ============================================================
const $ = id => document.getElementById(id);
const fmt = n => Math.floor(n).toLocaleString('pt-BR');
// número curto no Analyzer (pedido do usuário): mil = K, milhão = M, bilhão = B, trilhão = T
// (depois: Qa quatrilhão, Qi quintilhão); até 3 algarismos e 1 casa decimal com vírgula (ex.: 3,4T)
const FMTK_UNITS = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi'];
function fmtK(n) {
  n = Math.max(0, Math.floor(n || 0));
  let k = 0; while (n >= 1000 && k < FMTK_UNITS.length - 1) { n /= 1000; k++; }
  if (!k) return String(n);
  const v = n >= 100 ? Math.floor(n) : Math.floor(n * 10) / 10;
  return String(v).replace('.', ',') + FMTK_UNITS[k];
}
const LAYOUT_KEY = 'musgo_ui_v3'; // v3: posições novas da moldura (HUD em volta da tela do jogo)

const MASK_SVG = cls => `<svg class="${cls}" viewBox="0 0 12 14"><path d="M3 0h6v1h2v2h1v5h-1v2h-1v2H8v2H4v-2H2v-2H1V8H0V3h1V1h2z" fill="#ece6d6"/><path d="M1 8h1v2h1v2h1v2H4v-2H2v-2H1z" fill="#b9b09a"/><rect x="3" y="4" width="2" height="4" fill="#141018"/><rect x="7" y="4" width="2" height="4" fill="#141018"/></svg>`;

// lista de comandos (usa as teclas que a pessoa escolheu em Menu > Controles)
const keyKbd = a => Input.keys(a).map(c => '<kbd>' + Input.label(c) + '</kbd>').join(' / ') || '<kbd>—</kbd>';
const controlsHTML = () => `
  <div>${keyKbd('auto')} ou botão AUTO</div><span>Liga/desliga o modo automático</span>
  <div>${keyKbd('left')} ${keyKbd('right')}</div><span>Mover (assume o controle)</span>
  <div>${keyKbd('jump')}</div><span>Pular (segure = mais alto)</span>
  <div>${keyKbd('attack')}</div><span>Atacar (segure = ataca sem parar)</span>
  <div>${keyKbd('dash')}</div><span>Dash (após obter)</span>
  <div>${keyKbd('heal')}</div><span>Poção de Vida</span>
  <div>${keyKbd('up')}</div><span>Interagir / banco</span>
  <div>${keyKbd('map')} ${keyKbd('bag')} ${keyKbd('pause')}</div><span>Mapa · Mochila · Pausa</span>
  <div class="ctl-tip">Troque as teclas em <b>Menu › Controles</b></div>`;

// tamanho inicial de alguns painéis (1 = normal); o Inventário começa em 80% (pedido do usuário em 2026-12-10:
// foi a 50%, 35%, 52,5% e 70%; subiu para 80% para as letras ficarem maiores)
const DEFAULT_SCALE = { 'p-inv': .8 };
const DEFAULT_HIDDEN = ['p-bestiario', 'p-hunts', 'p-bosses', 'p-forja', 'p-status', 'p-tarefas', 'p-equip', 'p-loja', 'p-aneis', 'p-inv'];

// ---------- poções da Loja (ainda sem efeito; só aparecem na lista) ----------
const POTIONS = [
  { id: 'essencia', name: 'Poção de Essência', color: ['#8fd8ff', '#2f7fe0', '#163a8a'], desc: 'Recupera 30% da Essência máxima.', cost: 1 },
  { id: 'vida', name: 'Poção de Vida', color: ['#ff9a9a', '#e0303a', '#7a0f1a'], desc: 'Cura 10% da vida máxima.', cost: 1 },
];
// compra uma poção com Fragmentos comuns (◆)
// quantidade digitada na Loja para cada poção (pedido do usuário)
const potQty = { essencia: 1, vida: 1 };
const POT_QTY_MAX = 9999;
function buyPotion(id) {
  const pt = POTIONS.find(x => x.id === id); if (!pt) return;
  const q = Math.max(1, Math.min(POT_QTY_MAX, Math.floor(potQty[id] || 1)));
  if (S.frags < pt.cost * q) return UI.toast('Fragmentos insuficientes', 'warn');
  S.frags -= pt.cost * q; S.potions = S.potions || {}; S.potions[id] = (S.potions[id] || 0) + q;
  UI.toast(`+${fmt(q)} ${pt.name}`, 'info');
  Sfx.play('buy'); writeSave(); UI.dirty = true; UI.full = true;
}
// usa uma poção: Vida cura 10% da vida máxima; Essência recupera 30% da Essência máxima (99)
const ESS_MAX = 99;
// espera de 2 s entre um uso e outro, contada separada para cada tipo (vida não trava a essência)
const POT_CD = 120;
const potionCD = id => Math.max(0, ((Game.potReady && Game.potReady[id]) || 0) - Game.frame);
function usePotion(id, auto) {
  const n = (S.potions && S.potions[id]) || 0, p = Game.player;
  if (n <= 0 || Game.mode !== 'play' || p.state === 'dead' || potionCD(id) > 0) return false;
  if (id === 'vida') {
    const max = Stats.maxHp(); if (p.hp >= max) { if (!auto) UI.toast('A vida já está cheia', 'warn'); return false; }
    const add = Math.min(max - p.hp, Math.ceil(max * .1)); p.hp += add;
    FX.num(p.cx, p.y - 8, '+' + fmt(add), '#7cff8a');
    Quests.prog('heal'); if (Game.arena) Game.arena.heals = (Game.arena.heals || 0) + 1; // conta como "curar-se"
  } else if (id === 'essencia') {
    if (S.essence >= ESS_MAX) { if (!auto) UI.toast('A Essência já está cheia', 'warn'); return false; }
    const add = Math.min(ESS_MAX - S.essence, Math.ceil(ESS_MAX * .3)); S.essence += add;
    FX.num(p.cx, p.y - 8, '+' + add + ' Essência', '#bfe8ff');
  } else return false;
  S.potions[id] = n - 1;
  (Game.potReady = Game.potReady || {})[id] = Game.frame + POT_CD;
  Sfx.play('heal'); if (!auto) writeSave(); UI.dirty = true; UI.full = true;
  return true;
}
// compra automática (Perfil): quando uma poção acaba, compra a quantidade escolhida (ou o que der com os Fragmentos)
// cada poção tem a sua opção: S.potBuy = { vida: { on, qty }, essencia: { on, qty } }
const potBuyOf = id => { const b = S.potBuy || {}; return b[id] || { on: false, qty: 10 }; };
function potionAutoBuy() {
  for (const pt of POTIONS) {
    const ab = potBuyOf(pt.id); if (!ab.on) continue;
    if ((S.potions && S.potions[pt.id]) > 0) continue;
    const q = Math.min(Math.max(1, Math.floor(ab.qty || 1)), Math.floor(S.frags / pt.cost));
    if (q < 1) continue;
    S.frags -= pt.cost * q; S.potions = S.potions || {}; S.potions[pt.id] = q;
    UI.toast(`Compra automática: +${fmt(q)} ${pt.name}`, 'info'); UI.dirty = true; UI.full = true; writeSave();
  }
}
// toma a poção sozinho quando a vida/Essência cai abaixo do limite escolhido no Perfil (0 = desligado).
// Vale com o AUTO ligado e também jogando na mão (pedido do usuário em 2026-12-10)
function potionAuto() {
  if (!S.potAuto) return;
  const p = Game.player; if (p.state !== 'normal') return;
  const lv = S.potAuto.vida || 0, le = S.potAuto.essencia || 0;
  if (lv && p.hp < Stats.maxHp() * lv / 100) usePotion('vida', true);
  if (le && S.essence < ESS_MAX * le / 100) usePotion('essencia', true);
}
// frasco desenhado em SVG: [brilho, líquido, sombra]
function potionIcon([hi, mid, lo]) {
  return `<svg class="potion-ico" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
    <rect x="9.5" y="2" width="5" height="2.6" rx="1" fill="#b98a4e"/>
    <path d="M10 4.6h4v3.2c3.4 1.2 5.6 4.2 5.6 7.6 0 4.6-3.4 7.6-7.6 7.6s-7.6-3-7.6-7.6c0-3.4 2.2-6.4 5.6-7.6z" fill="#e8f1ff" fill-opacity=".22" stroke="#d9e6f5" stroke-width="1.1"/>
    <path d="M5.6 14.6c2-1 4.2-.6 6.4.2 2.2.8 4.2 1 6.4-.1.1 4-3 6.9-6.4 6.9s-6.5-2.9-6.4-7z" fill="${mid}"/>
    <path d="M7 17.4c1.6 2.2 4.6 3 7.4 2" stroke="${lo}" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".7"/>
    <circle cx="9.2" cy="16.4" r="1.1" fill="${hi}"/><circle cx="14.4" cy="18.2" r=".7" fill="${hi}"/>
    <path d="M8.2 9.6c-1 .8-1.6 1.8-1.8 3" stroke="#fff" stroke-width="1" fill="none" stroke-linecap="round" opacity=".55"/>
  </svg>`;
}
const UI = {
  dirty: true, full: true, tick: 0, popupT: 0,

  init() {
    this.refreshControls();
    this.setupKeys();
    this.drawPortraits();

    try { this.layout = JSON.parse(localStorage.getItem(LAYOUT_KEY) || '{}'); } catch (e) { this.layout = {}; }
    document.querySelectorAll('.panel').forEach(p => this.setupPanel(p));
    this.setupGameResize();

    document.querySelectorAll('#navbar [data-panel]').forEach(b => b.addEventListener('click', () => { this.togglePanel(b.dataset.panel); Sfx.play('ui'); }));
    // setinha ao lado do Perfil (pedido do usuário): recolhe/abre os outros botões; começa recolhida e lembra a escolha
    const nav = document.getElementById('navbar'), fold = document.getElementById('nav-fold');
    const setFold = on => { nav.classList.toggle('folded', on); fold.textContent = on ? '▶' : '◀'; fold.title = on ? 'Mostrar os botões' : 'Recolher os botões'; };
    setFold(Store.get('musgo_navfold') !== '0');
    fold.addEventListener('click', () => { const on = !nav.classList.contains('folded'); setFold(on); Store.set('musgo_navfold', on ? '1' : '0'); this.clampNav(); Sfx.play('ui'); });
    // segurar e arrastar o botão Perfil move a barra para qualquer lugar da tela (pedido do usuário);
    // um clique sem arrastar continua abrindo o Perfil. A posição fica guardada.
    try { const pos = JSON.parse(Store.get('musgo_navpos') || 'null'); if (pos) this.placeNav(pos.x, pos.y); } catch (e) { }
    addEventListener('resize', () => this.clampNav());
    const av = nav.querySelector('.nav-avatar');
    let drag = null, moved = false;
    av.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      const r = nav.getBoundingClientRect();
      drag = { ox: e.clientX - r.left, oy: e.clientY - r.top, sx: e.clientX, sy: e.clientY }; moved = false;
      av.setPointerCapture(e.pointerId);
    });
    av.addEventListener('pointermove', e => {
      if (!drag) return;
      if (!moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 5) return;
      moved = true; nav.classList.add('dragging');
      const st = $('stage').getBoundingClientRect();
      this.placeNav(e.clientX - st.left - drag.ox, e.clientY - st.top - drag.oy);
    });
    const end = () => {
      if (!drag) return; drag = null; nav.classList.remove('dragging');
      if (moved) Store.set('musgo_navpos', JSON.stringify({ x: parseFloat(nav.style.left), y: parseFloat(nav.style.top) }));
    };
    av.addEventListener('pointerup', end); av.addEventListener('pointercancel', end);
    // depois de arrastar, o clique que vem junto não abre o Perfil
    av.addEventListener('click', e => { if (moved) { e.stopImmediatePropagation(); e.preventDefault(); moved = false; } }, true);
    document.querySelector('#navbar [data-action="menu"]').addEventListener('click', () => { if (Game.mode === 'play') this.togglePause(true); });
    $('nav-auto').addEventListener('click', () => this.toggleAuto());
    $('nav-speed').addEventListener('click', e => { const b = e.target.closest('[data-speed]'); if (b) { setSpeed(+b.dataset.speed); b.blur(); } });
    // DEV/TESTE: sobe de nível na hora (remover depois)
    $('nav-dev').addEventListener('click', e => { const b = e.target.closest('[data-lv]'); if (!b) return; b.blur(); const n = +b.dataset.lv; S.level += n; S.xp = 0; S.huntPinned = false; Game.player.hp = Stats.maxHp(); Sfx.play('level'); this.toast(`TESTE: Nível ${S.level}!`, 'gold'); writeSave(); this.dirty = true; this.full = true; });
    $('tb-menu').addEventListener('click', () => { if (Game.mode === 'play') this.togglePause(true); else if (Game.mode === 'pause') this.togglePause(false); });
    $('tb-mute').textContent = Sfx.muted ? '🔇' : '🔊';
    $('tb-mute').addEventListener('click', () => {
      Sfx.muted = !Sfx.muted; Store.set('musgo_mute', Sfx.muted ? '1' : '0');
      $('tb-mute').textContent = Sfx.muted ? '🔇' : '🔊';
    });

    document.querySelectorAll('#pause [data-m]').forEach(b => b.addEventListener('click', () => {
      const m = b.dataset.m;
      if (m === 'resume') this.togglePause(false);
      if (m === 'keys') this.showKeys(true);
      if (m === 'layout') { Store.del(LAYOUT_KEY); this.layout = {}; document.querySelectorAll('.panel').forEach(p => this.applyLayout(p)); this.updateNav(); resize(); }
      if (m === 'switch') { writeSave(); Store.set('musgo_online', ''); this.togglePause(false); Game.mode = 'title'; this.showTitle(); } // quem sai para trocar fica parado
      if (m === 'newgame' && this.sure('newgame', 'O progresso salvo será apagado.')) { this.togglePause(false); Game.newGame(); }
    }));
    $('t-continue').addEventListener('click', () => this.startFromTitle(true));
    $('pf-tf').addEventListener('click', e => { const b = e.target.closest('[data-tf]'); if (b) Transform.start(+b.dataset.tf); });
    $('t-classes').addEventListener('click', e => {
      const b = e.target.closest('[data-slot]'); if (!b) return;
      if (b.dataset.slot === '+') return this.openCreate(false);
      if (b.dataset.slot === SLOT) return;
      setSlot(b.dataset.slot); Sfx.play('ui'); this.showTitle();
    });
    // criar / renomear personagem
    $('t-pick').addEventListener('click', e => { const b = e.target.closest('[data-cls]'); if (!b) return; if (this._newCls !== b.dataset.cls) this._newOutfit = ''; this._newCls = b.dataset.cls; Sfx.play('ui'); this.renderPick(); });
    $('t-outfit').addEventListener('click', e => { const b = e.target.closest('[data-outfit]'); if (!b) return; this._newOutfit = b.dataset.outfit; Sfx.play('ui'); this.renderPick(); });
    $('t-create-ok').addEventListener('click', () => this.confirmCreate());
    $('t-create-cancel').addEventListener('click', () => this.closeCreate());
    $('t-ren').addEventListener('click', () => { if (SLOT) this.openCreate(true); });
    $('t-del').addEventListener('click', () => {
      const sl = Slots.get(); if (!sl) return;
      if (!this.sure('del_' + sl.id, `Apagar ${sl.name} de vez? Não dá para desfazer.`)) return;
      Slots.remove(sl.id); Sfx.play('ui'); this.toast(`${sl.name} foi apagado`, 'info'); this.showTitle();
    });
    // exportar / importar saves: copia de segurança em arquivo (o jogo só guarda no navegador)
    $('t-exp').addEventListener('click', () => this.exportSaves());
    $('t-imp').addEventListener('click', () => $('t-imp-file').click());
    $('t-imp-file').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) this.importSaves(f); });
    // compra automática das poções (fica no painel Automação)
    for (const pt of POTIONS) {
      const set = o => { S.potBuy = Object.assign({}, S.potBuy, { [pt.id]: Object.assign({}, potBuyOf(pt.id), o) }); writeSave(); };
      $('pa-buy-' + pt.id).addEventListener('change', e => { set({ on: e.target.checked }); if (e.target.checked) potionAutoBuy(); });
      $('pa-buy-q-' + pt.id).addEventListener('change', e => { const v = Math.max(1, Math.min(9999, Math.floor(+e.target.value || 1))); e.target.value = v; set({ qty: v }); });
    }
    $('pf-res').addEventListener('click', e => { if (e.target.closest('[data-shop]')) { if (!this.visible('p-loja')) this.togglePanel('p-loja'); } });
    $('ring-list').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.summon) Rings.summon(+b.dataset.summon);
      else if (b.dataset.requip) Rings.equip(+b.dataset.requip);
      else if (b.dataset.rscrap) { const r = Rings.ensure().list.find(x => x.id === +b.dataset.rscrap); if (r && (r.r < 2 || this.sure('rscrap' + r.id, `Desfazer ${Rings.name(r)} (${RING_RARITIES[r.r].name})?`))) Rings.scrap(r.id); }
      else if (b.dataset.rscrapall !== undefined) Rings.scrapNormals();
    });
    $('shop-list').addEventListener('click', e => { const b = e.target.closest('[data-buyammo]'); if (b) Cls.buyAmmo(+b.dataset.buyammo); const pb = e.target.closest('[data-buypot]'); if (pb) buyPotion(pb.dataset.buypot); const ub = e.target.closest('[data-usepot]'); if (ub) usePotion(ub.dataset.usepot); });
    // quantidade das poções: atualiza o total do botão enquanto digita
    $('shop-list').addEventListener('input', e => {
      const id = e.target.dataset && e.target.dataset.potqty; if (!id) return;
      const v = Math.max(1, Math.min(POT_QTY_MAX, Math.floor(+e.target.value || 1))); potQty[id] = v;
      const pt = POTIONS.find(x => x.id === id), b = $('shop-list').querySelector(`[data-buypot="${id}"]`);
      if (b && pt) { const ok = S.frags >= pt.cost * v; b.textContent = `Comprar · ◆ ${fmt(pt.cost * v)}`; b.disabled = !ok; b.classList.toggle('gold', ok); }
    });
    $('shop-list').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.potqty) { buyPotion(e.target.dataset.potqty); e.target.blur(); } e.stopPropagation(); });
    $('shop-list').addEventListener('focusout', e => { if (e.target.dataset && e.target.dataset.potqty) { e.target.value = potQty[e.target.dataset.potqty]; this._shop = null; } });
    $('shop-list').addEventListener('change', e => { if (e.target.id === 'autoammo') { S.autoAmmo = e.target.checked; if (S.autoAmmo && S.ammo < 40) Cls.autoAmmo(); writeSave(); this.full = true; this.dirty = true; } });
    $('t-new').addEventListener('click', () => this.openCreate(false));

    // cliques dentro dos painéis (delegação)
    $('hunt-list').addEventListener('click', e => { const b = e.target.closest('[data-hunt]'); if (b) Game.travel(b.dataset.hunt, true, +b.dataset.hd || 0); });
    // botões Normal / Médio / Difícil
    $('hunt-diffs').addEventListener('click', e => { const b = e.target.closest('[data-hd]'); if (!b) return; b.blur(); S.huntTab = +b.dataset.hd; this.full = true; });
    $('boss-list').addEventListener('click', e => {
      const b = e.target.closest('[data-boss]');
      if (b) {
        const d = BOSSES[b.dataset.boss], di = +b.dataset.diff || 0, D = BOSS_DIFFS[di];
        if (di && !this.sure('boss_' + b.dataset.boss + di, `${D.name}: chefe com vida x${D.hp}, dano x${D.dmg} e mais rápido. A entrada da semana será usada mesmo se perder.`)) return;
        if (!di && S.level < d.level && !this.sure('boss_' + b.dataset.boss, `Nível recomendado: ${d.level} (você está no ${S.level}). A entrada da semana será usada mesmo se perder.`)) return;
        Game.enterBoss(b.dataset.boss, di);
      }
      if (e.target.closest('[data-giveup]') && Game.arena && this.sure('giveup', 'Desistir da luta?')) Game.leaveArena('Você deixou a arena.');
    });
    $('forja-list').addEventListener('click', e => { const b = e.target.closest('[data-forge]'); if (!b) return; const it = S.gear.equip[b.dataset.forge]; let n = e.shiftKey ? 5 : 1; while (n-- > 0 && Gear.upgrade(it)); this.full = true; });
    $('autobuy').addEventListener('change', e => { S.autoBuy = e.target.checked; if (S.autoBuy) autoSpend(); writeSave(); this.full = true; });
    $('status-list').addEventListener('click', e => { const b = e.target.closest('[data-attr]'); if (b) { addAttr(b.dataset.attr, e.shiftKey ? 5 : 1); writeSave(); } });
    $('attrauto').addEventListener('change', e => { S.attrAuto = e.target.checked; if (S.attrAuto) autoSpend(); writeSave(); this.full = true; });
    $('autoclaim').addEventListener('change', e => { S.autoClaim = e.target.checked; if (S.autoClaim) { S.daily.tasks.forEach((t, i) => Quests.claim(i)); Quests.claimBonus(); } writeSave(); this.full = true; });
    $('quest-list').addEventListener('click', e => { const b = e.target.closest('[data-claim]'); if (!b) return; if (b.dataset.claim === 'bonus') Quests.claimBonus(); else Quests.claim(+b.dataset.claim); });
    // equipamento
    $('autoequip').addEventListener('change', e => { Gear.ensure().autoEquip = e.target.checked; if (e.target.checked) Gear.equipBest(); writeSave(); this.full = true; });
    $('autosell').addEventListener('change', e => { Gear.ensure().autoSell = +e.target.value; writeSave(); this.full = true; });
    $('p-equip').addEventListener('click', e => {
      const g = Gear.ensure(), t = e.target.closest('[data-gact],[data-gsel],[data-gequip],[data-gsell],[data-gunequip]');
      if (!t) return;
      const find = id => g.bag.find(i => i.id === +id);
      if (t.dataset.gact === 'best') Gear.equipBest();
      else if (t.dataset.gact === 'sell0') Gear.sellAll(0);
      else if (t.dataset.gact === 'sell1') Gear.sellAll(1);
      else if (t.dataset.gsel) this.gearSel = +t.dataset.gsel === this.gearSel ? null : +t.dataset.gsel;
      else if (t.dataset.gequip) { const it = find(t.dataset.gequip); if (it) Gear.equip(it, false); this.gearSel = null; }
      else if (t.dataset.gsell) { const it = find(t.dataset.gsell); if (it) Gear.sell(it); this.gearSel = null; }
      else if (t.dataset.gunequip) Gear.unequip(t.dataset.gunequip);
      Sfx.play('ui'); this.full = true; this.dirty = true;
    });
    $('autoadvance').addEventListener('change', e => { S.autoAdvance = e.target.checked; if (S.autoAdvance) S.huntPinned = false; writeSave(); this.full = true; e.target.blur(); });

    // Inventário (substitui a Mochila e a lista do painel Equipamento, que fica escondido)
    $('p-equip').classList.add('hidden'); $('p-aneis').classList.add('hidden'); // a invocação de anéis também foi para o Inventário
    Inv.init();
    // botões nunca ficam com foco (senão Espaço/Enter os acionaria)
    document.addEventListener('click', e => { const b = e.target.closest('button'); if (b) b.blur(); }, true);
    document.addEventListener('mouseup', () => { if (document.activeElement && document.activeElement.tagName === 'BUTTON') document.activeElement.blur(); });
    this.updateNav();
  },

  // ---------- barra de botões móvel ----------
  // põe a barra na posição (px dentro do palco), sem deixar sair da tela
  placeNav(x, y) {
    const nav = $('navbar'), st = $('stage').getBoundingClientRect();
    nav.style.transform = 'none';
    const w = nav.offsetWidth, h = nav.offsetHeight;
    nav.style.left = Math.max(0, Math.min(st.width - w, x)) + 'px';
    nav.style.top = Math.max(0, Math.min(st.height - h, y)) + 'px';
  },
  // reaplica o lugar escolhido (ao abrir/recolher a barra ou mudar o tamanho da janela)
  clampNav() {
    let pos = null; try { pos = JSON.parse(Store.get('musgo_navpos') || 'null'); } catch (e) { }
    if (pos) this.placeNav(pos.x, pos.y);
  },

  // ---------- painéis ----------
  // ---- tamanho das janelas (ideia do Henrique, 2026-12-10): cantinho embaixo à direita, segura e arrasta.
  // A janela inteira aumenta ou diminui junto (escala), então nada fica espremido nem cortado.
  // Duplo clique no cantinho volta ao tamanho normal.
  anchorTopLeft(p) {
    const stage = $('stage').getBoundingClientRect(), r = p.getBoundingClientRect();
    p.style.right = p.style.bottom = 'auto'; p.style.transform = 'none'; p.style.translate = 'none'; p.style.transformOrigin = 'top left';
    p.style.left = (r.left - stage.left) + 'px'; p.style.top = (r.top - stage.top) + 'px';
  },
  setupResize(p) {
    if (p.id === 'p-mapa') return; // o mapa acompanha a tela do jogo
    const h = document.createElement('div');
    h.className = 'rz'; h.title = 'Arraste para aumentar ou diminuir · duplo clique volta ao normal';
    p.appendChild(h);
    h.addEventListener('pointerdown', e => {
      if (p.classList.contains('locked')) return;
      e.preventDefault(); e.stopPropagation();
      this.anchorTopLeft(p);
      const s0 = parseFloat(p.style.scale) || 1, r = p.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY;
      p.classList.add('dragging'); h.setPointerCapture(e.pointerId);
      const mv = ev => {
        // usa o lado que mais andou, proporcional ao tamanho atual
        const kx = (ev.clientX - x0) / r.width, ky = (ev.clientY - y0) / r.height, k = 1 + (Math.abs(kx) > Math.abs(ky) ? kx : ky);
        p.style.scale = Math.max(Math.min(.6, (DEFAULT_SCALE[p.id] || 1) * .8), Math.min(2.2, s0 * k)).toFixed(3);
        p.classList.toggle('shrunk', +p.style.scale < 1);
      };
      const up = () => {
        h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up);
        p.classList.remove('dragging');
        this.saveLayout(p, { pos: `left:${p.style.left};top:${p.style.top}`, scale: +p.style.scale || 1 });
      };
      h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
    });
    h.addEventListener('dblclick', e => { e.stopPropagation(); const d = DEFAULT_SCALE[p.id] || 1; p.style.scale = d === 1 ? '' : d; p.classList.toggle('shrunk', d < 1); this.saveLayout(p, { scale: d }); });
  },
  // cantinho da tela do jogo (moldura): arrasta para aumentar ou diminuir o jogo
  setupGameResize() {
    const h = document.createElement('div');
    h.id = 'game-rz'; h.title = 'Arraste para aumentar ou diminuir a tela do jogo · duplo clique volta ao normal';
    $('stage').appendChild(h);
    h.addEventListener('pointerdown', e => {
      e.preventDefault(); h.setPointerCapture(e.pointerId);
      const r = canvas.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, s0 = this.gameScale();
      const mv = ev => {
        // a tela fica no meio: cresce para os dois lados, por isso o movimento conta em dobro
        const kx = 2 * (ev.clientX - x0) / r.width, ky = 2 * (ev.clientY - y0) / r.height, k = 1 + (Math.abs(kx) > Math.abs(ky) ? kx : ky);
        this.layout._game = { s: Math.max(.5, Math.min(2.5, s0 * k)) }; resize();
      };
      const up = () => { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); Store.set(LAYOUT_KEY, JSON.stringify(this.layout)); };
      h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up);
    });
    h.addEventListener('dblclick', () => { delete this.layout._game; Store.set(LAYOUT_KEY, JSON.stringify(this.layout)); resize(); });
  },
  gameScale() { return (this.layout && this.layout._game && this.layout._game.s) || 1; },
  setupPanel(p) {
    this.applyLayout(p);
    this.setupResize(p);
    // clicar numa janela traz ela para a frente das outras
    p.addEventListener('pointerdown', () => { if (!p.classList.contains('hidden')) this.front(p); }, true);
    const head = p.querySelector('.ph');
    head.addEventListener('mousedown', e => {
      if (e.target.closest('button') || p.classList.contains('locked') || p.id === 'p-mapa') return; // o mapa cobre a tela do jogo: não arrasta
      const stage = $('stage').getBoundingClientRect(), r = p.getBoundingClientRect();
      const ox = e.clientX - r.left, oy = e.clientY - r.top;
      this.anchorTopLeft(p);
      p.classList.add('dragging');
      const mv = ev => {
        const x = Math.max(0, Math.min(stage.width - r.width, ev.clientX - stage.left - ox));
        const y = Math.max(0, Math.min(stage.height - 30, ev.clientY - stage.top - oy));
        p.style.left = x + 'px'; p.style.top = y + 'px';
      };
      const up = () => {
        removeEventListener('mousemove', mv); removeEventListener('mouseup', up);
        p.classList.remove('dragging');
        this.saveLayout(p, { pos: `left:${p.style.left};top:${p.style.top}` });
      };
      addEventListener('mousemove', mv); addEventListener('mouseup', up);
    });
    p.querySelectorAll('.pbtns button').forEach(b => b.addEventListener('click', () => {
      const act = b.dataset.act;
      if (act === 'close') { p.classList.add('hidden'); this.saveLayout(p, { hidden: true }); this.updateNav(); }
      if (act === 'min') { p.classList.toggle('min'); this.saveLayout(p, { min: p.classList.contains('min') }); }
      if (act === 'lock') { p.classList.toggle('locked'); this.syncLock(p); this.saveLayout(p, { locked: p.classList.contains('locked') }); }
      if (act === 'reset') { Session.reset(); this.dirty = true; }
      Sfx.play('ui');
    }));
  },
  applyLayout(p) {
    // 2026-12-10: Automação fixa à direita (aberta) e Analyzer embaixo do Perfil, à esquerda;
    // posição antiga guardada desses dois é descartada uma vez
    if ((p.id === 'p-auto' || p.id === 'p-registro') && !(this.layout[p.id] || {}).col2) this.layout[p.id] = { col2: 1 };
    const L = this.layout[p.id] || {};
    p.style.cssText = L.pos || p.dataset.pos;
    // ao iniciar o jogo todos os painéis começam fechados; só a barra de atalhos de cima fica visível
    // (pedido do usuário, 2026-12-11). Posição, tamanho, minimizado e trava de cada painel continuam salvos
    p.classList.add('hidden');
    p.classList.toggle('min', !!L.min);
    const sc = L.scale || DEFAULT_SCALE[p.id];
    // no lugar padrão (centralizado com translateX) diminui a partir do meio de cima; arrastado, do canto
    if (sc && sc !== 1 && p.id !== 'p-mapa') {
      p.style.scale = sc; p.style.transformOrigin = L.pos ? 'top left' : 'top center';
      // centralizado com translateX(-50%): o "scale" encolheria esse deslocamento junto; usa a propriedade translate, que vem antes
      if (/translateX\(-50%\)/.test(p.style.transform)) { p.style.transform = 'none'; p.style.translate = '-50% 0'; }
    }
    p.classList.toggle('shrunk', !!(sc && sc < 1 && p.id !== 'p-mapa'));
    p.classList.toggle('locked', !!L.locked);
    this.syncLock(p);
    if (p.id === 'p-inv') this.placeInv(p);
  },
  // Inventário: sempre abre dentro da tela do jogo, no canto superior esquerdo (pedido do usuário em 2026-12-10);
  // o tamanho é o escolhido pelo jogador (ou o inicial), limitado para caber na largura da tela do jogo;
  // se for mais alto que a tela do jogo, rola por dentro. Fica por cima da barra de habilidades, do chat e do nome da área
  placeInv(p) {
    const L = this.layout[p.id] || {}, cs = getComputedStyle(document.documentElement);
    const gw = parseFloat(cs.getPropertyValue('--gw')) || 0, gh = parseFloat(cs.getPropertyValue('--gh')) || 0;
    let sc = L.scale || DEFAULT_SCALE[p.id] || 1;
    if (gw) sc = Math.min(sc, (gw - 16) / (p.offsetWidth || 900));
    p.style.right = p.style.bottom = 'auto'; p.style.transform = 'none'; p.style.translate = 'none';
    p.style.left = 'calc(var(--gx, 0px) + 8px)'; p.style.top = 'calc(var(--gy, 0px) + 8px)';
    p.style.transformOrigin = 'top left'; p.style.scale = +sc.toFixed(3);
    p.style.maxHeight = gh ? Math.floor((gh - 16) / sc) + 'px' : '';
    p.classList.toggle('shrunk', sc < 1);
  },
  syncLock(p) {
    const b = p.querySelector('[data-act="lock"]');
    if (b) { const on = p.classList.contains('locked'); b.classList.toggle('on', on); b.textContent = on ? '🔒' : '🔓'; }
  },
  saveLayout(p, patch) {
    this.layout[p.id] = Object.assign(this.layout[p.id] || {}, patch);
    Store.set(LAYOUT_KEY, JSON.stringify(this.layout));
  },
  togglePanel(id) {
    const p = $(id);
    const hide = !p.classList.contains('hidden');
    p.classList.toggle('hidden', hide);
    if (!hide) { if (id === 'p-inv') this.placeInv(p); this.front(p); }
    this.saveLayout(p, { hidden: hide });
    this.updateNav();
    this.dirty = true; this.full = true;
  },
  // janelas sempre por cima do chat (13) e da barra de habilidades (12), e abaixo da barra de atalhos (20):
  // usam as camadas 14 a 19; a aberta ou clicada por último fica na frente (pedido do usuário, 2026-12-11)
  front(p) {
    p._zo = ++this._zn || (this._zn = 1);
    const open = [...document.querySelectorAll('.panel:not(.hidden)')].filter(q => q.id !== 'p-mapa').sort((a, b) => (a._zo || 0) - (b._zo || 0));
    open.forEach((q, i) => { q.style.zIndex = Math.max(14, 19 - (open.length - 1 - i)); });
  },
  updateNav() {
    document.querySelectorAll('#navbar [data-panel]').forEach(b => b.classList.toggle('on', !$(b.dataset.panel).classList.contains('hidden')));
  },
  visible(id) { return !$(id).classList.contains('hidden'); },

  toggleAuto() {
    S.auto = !S.auto;
    Bot.manualT = 0;
    Input.virtual = null;
    writeSave();
    this.toast(S.auto ? 'Modo AUTO ligado' : 'Modo AUTO desligado · controle manual', S.auto ? 'gold' : 'info');
    Sfx.play('ui');
    this.dirty = true;
  },
  // ---------- atualização periódica ----------
  update() {
    this.tick++;
    if (!this.dirty && this.tick % 15) return;
    this.dirty = false;
    const p = Game.player;
    const maxHp = Stats.maxHp();

    // botão AUTO
    const ab = $('nav-auto');
    const manual = Bot.manualT > 0;
    ab.classList.toggle('on', S.auto && !manual);
    ab.classList.toggle('wait', S.auto && manual);
    $('nav-auto-sub').textContent = !S.auto ? 'Desligado' : manual ? `em ${Math.ceil(Bot.manualT / 60)}s` : 'Ligado';
    for (const b of document.querySelectorAll('#nav-speed [data-speed]')) b.classList.toggle('on', +b.dataset.speed === (S.speed || 1));

    // perfil
    // barra de vida (em números)
    const mk = `${p.hp}/${maxHp}`;
    if ($('pf-hp-txt').dataset.v !== mk) {
      const q = Math.max(0, Math.min(1, p.hp / maxHp));
      $('pf-hp').style.width = (q * 100).toFixed(1) + '%';
      $('pf-hp').classList.toggle('low', q <= .3);
      $('pf-hp-txt').textContent = `${fmt(Math.max(0, p.hp))} / ${fmt(maxHp)}`; $('pf-hp-txt').dataset.v = mk;
    }
    $('pf-lv').textContent = 'Nv ' + S.level;
    $('pf-cls').textContent = Cls.def().name;
    this.renderTransform();
    this.renderRes();
    $('nav-lv').textContent = S.level;
    const need = Stats.xpNeed();
    $('pf-xp').style.width = (S.xp / need * 100).toFixed(1) + '%';
    $('pf-xp-txt').textContent = `${fmt(S.xp)} / ${fmt(need)}`;
    $('pf-xp-pct').textContent = `XP · ${Math.floor(S.xp / need * 100)}%`;
    $('pf-ess').style.width = (S.essence / 99 * 100) + '%';
    $('pf-ess-txt').textContent = `${S.essence} / 99`;
    $('pf-frags').textContent = fmt(S.frags);
    {
      for (const pt of POTIONS) {
        const ab = potBuyOf(pt.id), cb = $('pa-buy-' + pt.id), qi = $('pa-buy-q-' + pt.id);
        if (cb.checked !== !!ab.on) cb.checked = !!ab.on;
        if (document.activeElement !== qi && qi.value !== String(ab.qty || 10)) qi.value = String(ab.qty || 10);
      } }
    $('pf-gold').textContent = fmt(S.gold || 0);
    $('pf-bot').textContent = Bot.status;
    $('pf-bot-tag').textContent = Bot.controlling() ? 'Bot' : 'Você';
    $('pf-bot-tag').classList.toggle('me', !Bot.controlling());
    if (World.room) $('tb-area').textContent = World.room.name;
    // habilidades e itens só como ícones (nome no tooltip) para o Perfil não crescer
    const chips = Object.entries(ABILITIES).map(([k, a]) => `<span class="chip ${S.abilities[k] ? '' : 'off'}" title="${S.abilities[k] ? `${a.name}: ${a.desc}` : 'Habilidade ainda não obtida'}">${S.abilities[k] ? a.icon : '?'}</span>`).join('')
      + Object.entries(ITEMS).filter(([k]) => S.items[k]).map(([, it]) => `<span class="chip" title="${it.name}: ${it.desc}">${it.icon}</span>`).join('')
      + ((r) => r ? `<span class="chip ring-chip" style="border-color:${RING_RARITIES[r.r].color}" title="💍 ${Rings.name(r)} (${RING_RARITIES[r.r].name}): ${Rings.desc(r)}">💍${RING_ELEMENTS[r.el].icon}</span>` : '')(Rings.equipped());
    if ($('pf-chips').dataset.v !== chips) { $('pf-chips').innerHTML = chips; $('pf-chips').dataset.v = chips; }

    // registro
    const t = Session.time;
    const hh = String(Math.floor(t / 3600)).padStart(2, '0'), mm = String(Math.floor(t / 60) % 60).padStart(2, '0'), ss = String(Math.floor(t) % 60).padStart(2, '0');
    $('rg-time').textContent = `${hh}:${mm}:${ss}`;
    $('rg-rate').textContent = fmtK(t > 5 ? Session.frags / t * 3600 : 0);
    $('rg-xph').textContent = fmt(t > 5 ? Session.xp / t * 3600 : 0);
    $('rg-kills').textContent = fmt(Session.kills);
    $('rg-deaths').textContent = fmt(Session.deaths);
    $('rg-dmg').textContent = fmt(Session.damage);
    if (World.room) $('rg-area').textContent = World.room.name.replace('Arena · ', '').toUpperCase();

    Inv.render();
    this.renderBestiary();
    this.renderMap();
    if (this.full || this.tick % 30 === 0) {
      this.renderHunts();
      this.renderBosses();
      this.renderForja();
      this.renderShop();
      this.renderRings();
      this.renderStatus();
      this.renderQuests();
      this.full = false;
    }
  },

  renderBag() {
    const ab = Object.entries(ABILITIES).map(([k, a]) => `<div class="ab-slot ${S.abilities[k] ? 'on' : ''}" title="${S.abilities[k] ? a.name + ' — ' + a.desc : '???'}">${S.abilities[k] ? a.icon : '?'}</div>`).join('')
      + Object.entries(ITEMS).map(([k, it]) => `<div class="ab-slot ${S.items[k] ? 'on' : ''}" title="${S.items[k] ? it.name + ' — ' + it.desc : '???'}">${S.items[k] ? it.icon : '?'}</div>`).join('');
    const items = [];
    if (S.frags > 0) items.push({ icon: '◆', name: 'Fragmentos', qty: fmt(S.frags), cls: 'gold', style: 'color:#7fe0ff' });
    if (S.gold > 0) items.push({ icon: '✦', name: 'Frag. Dourado', qty: fmt(S.gold), cls: 'gold', style: 'color:#ffd23a' });
    for (const [k, a] of Object.entries(ABILITIES)) if (S.abilities[k]) items.push({ icon: a.icon, name: a.name, cls: 'full' });
    for (const [k, it] of Object.entries(ITEMS)) if (S.items[k]) items.push({ icon: it.icon, name: it.name, cls: 'full' });
    if (S.echo) items.push({ icon: '👻', name: 'Eco perdido', qty: fmt(S.echo.frags), cls: '' });
    let grid = '';
    for (let i = 0; i < 10; i++) {
      const it = items[i];
      grid += it ? `<div class="slot ${it.cls}" title="${it.name}">${it.qty ? `<span class="qty">${it.qty}</span>` : ''}<span style="${it.style || ''}">${it.icon}</span><small>${it.name}</small></div>` : '<div class="slot"></div>';
    }
    const html = ab + '|' + grid;
    if (this._bag !== html) {
      this._bag = html;
      $('bag-abilities').innerHTML = ab; $('bag-grid').innerHTML = grid;
      $('bag-count').textContent = items.length; $('nav-bag-count').textContent = items.length;
    }
  },

  renderBestiary() {
    const key = JSON.stringify(S.bestiary);
    if (this._best === key) return;
    this._best = key;
    const list = $('bestiary-list');
    list.innerHTML = '';
    for (const [k, b] of Object.entries(BESTIARY)) {
      const n = S.bestiary[k] || 0;
      const div = document.createElement('div');
      div.className = 'beast';
      const cv = document.createElement('canvas'); cv.width = 48; cv.height = 48;
      div.appendChild(cv);
      const info = document.createElement('div');
      info.innerHTML = n ? `<h4>${b.name}</h4><p>${b.desc}</p><div class="kc">Derrotados: <b>${fmt(n)}</b></div>` : `<h4>???</h4><p>Derrote esta criatura para registrá-la.</p>`;
      div.appendChild(info);
      list.appendChild(div);
      const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
      if (!n) c.globalAlpha = .15;
      if (k === 'crawler') { c.scale(2.4, 2.4); Art.crawler(c, { w: 14, dir: 1, flash: 0, tier: 1 }, 3, 7, 0); }
      if (k === 'flyer') { c.scale(2.6, 2.6); Art.flyer(c, { w: 12, flash: 0, seed: 1, tier: 1 }, 3, 4, 0); }
      if (k === 'hopper') { c.scale(2.4, 2.4); Art.hopper(c, { w: 14, dir: 1, flash: 0, tier: 7, onGround: true }, 3, 6, 0); }
      if (k === 'wasp') { c.scale(2.6, 2.6); Art.wasp(c, { w: 12, facing: 1, flash: 0, tier: 8, state: 'hover', t: 0 }, 3, 4, 0); }
      if (k === 'golem') { c.scale(2.2, 2.2); Art.golem(c, { w: 18, dir: 1, flash: 0, tier: 9 }, 2, 3, 0); }
      if (k === 'guardiao') { c.scale(1.1, 1.1); Art.boss(c, { w: 36, facing: 1, flash: 0, vx: 0, state: 'idle' }, -1, 7, 0); }
      if (k === 'rainha') { c.scale(.95, .95); Art.rainha(c, { w: 30, facing: 1, flash: 0, state: 'hover' }, 10, 14, 0); }
      if (k === 'raiz') { c.scale(.95, .95); Art.raiz(c, { w: 40, h: 34, facing: 1, flash: 0, state: 'walk', rise: 1 }, 5, 10, 0); }
      if (k === 'grilo') { c.scale(.9, .9); Art.grilo(c, { w: 40, h: 28, facing: 1, flash: 0, state: 'idle', onGround: true }, 6, 18, 0); }
      if (k === 'imperatriz') { c.scale(1, 1); Art.imperatriz(c, { w: 32, h: 24, facing: 1, flash: 0, state: 'hover' }, 8, 16, 0); }
      if (k === 'tarasca') { c.scale(.75, .75); Art.tarasca(c, { w: 48, h: 40, facing: 1, flash: 0, state: 'walk', vx: 0 }, 8, 14, 0); }
      if (k === 'colosso') { c.scale(.75, .75); Art.colosso(c, { w: 48, h: 40, facing: 1, flash: 0, state: 'walk', vx: 0 }, 8, 14, 0); }
    }
  },

  renderMap() {
    if (!this.visible('p-mapa') || !World.room) return;
    const cv = $('minimap'), c = cv.getContext('2d');
    // mapa em tela cheia sobre o jogo: a resolução do canvas acompanha o tamanho da janela
    const cw = Math.max(100, cv.clientWidth | 0), ch = Math.max(60, cv.clientHeight | 0);
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    c.clearRect(0, 0, cv.width, cv.height);
    let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
    for (const r of Object.values(ROOMS)) {
      if (!r.world) continue;
      minx = Math.min(minx, r.world.x); miny = Math.min(miny, r.world.y);
      maxx = Math.max(maxx, r.world.x + r.map[0].length); maxy = Math.max(maxy, r.world.y + r.map.length);
    }
    const pad = 34;
    const sc = Math.min((cv.width - pad * 2) / (maxx - minx), (cv.height - pad * 2) / (maxy - miny));
    const ox = pad + ((cv.width - pad * 2) - (maxx - minx) * sc) / 2, oy = pad + ((cv.height - pad * 2) - (maxy - miny) * sc) / 2;
    const X = wx => ox + (wx - minx) * sc, Y = wy => oy + (wy - miny) * sc;
    let label = null;
    for (const [id, r] of Object.entries(ROOMS)) {
      if (!S.visited[id] || !r.world) continue;
      const cur = id === World.id;
      const w = r.map[0].length, h = r.map.length;
      c.fillStyle = cur ? 'rgba(110,88,48,.9)' : 'rgba(58,46,28,.85)';
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (r.map[y][x] !== '#') c.fillRect(X(r.world.x + x), Y(r.world.y + y), Math.ceil(sc), Math.ceil(sc));
      }
      c.strokeStyle = cur ? '#f2d08a' : '#7a5a2a'; c.lineWidth = cur ? 2 : 1;
      c.strokeRect(Math.round(X(r.world.x)) + .5, Math.round(Y(r.world.y)) + .5, Math.round(w * sc), Math.round(h * sc));
      // (bancos tirados dos mapas: o mapa não marca mais o ponto amarelo)
      if (cur) label = () => {
        c.fillStyle = '#f2d08a'; c.font = 'bold 15px Georgia'; c.textAlign = 'center'; c.shadowColor = '#000'; c.shadowBlur = 4;
        const tw = c.measureText(r.name).width / 2 + 4, tx = Math.max(tw, Math.min(cv.width - tw, X(r.world.x + w / 2)));
        c.fillText(r.name, tx, Y(r.world.y) - 6 < 16 ? Y(r.world.y + h) + 18 : Y(r.world.y) - 6); c.shadowBlur = 0;
      };
    }
    if (label) label(); // nome da área por cima de todas as salas
    if (S.echo && ROOMS[S.echo.room] && ROOMS[S.echo.room].world && S.visited[S.echo.room]) {
      const r = ROOMS[S.echo.room];
      c.fillStyle = '#8a6ad8'; c.beginPath(); c.arc(X(r.world.x + S.echo.x / T), Y(r.world.y + S.echo.y / T), Math.max(4, sc * .6), 0, 7); c.fill();
    }
    const r = World.room, p = Game.player;
    if (r.world) {
      c.fillStyle = Math.floor(this.tick / 20) % 2 ? '#ffffff' : '#bfe8ff';
      c.shadowColor = '#bfe8ff'; c.shadowBlur = 8; c.beginPath(); c.arc(X(r.world.x + p.cx / T), Y(r.world.y + p.cy / T), Math.max(4, sc * .6), 0, 7); c.fill(); c.shadowBlur = 0;
    } else {
      c.fillStyle = '#f2d08a'; c.font = 'bold 18px Georgia'; c.textAlign = 'center';
      c.fillText('Você está numa arena', cv.width / 2, cv.height / 2);
    }
  },

  renderHunts() {
    if (!this.visible('p-hunts')) return;
    let html = '';
    const d = S.huntTab || 0;
    // botões de dificuldade (o Médio/Difícil aparece com cadeado até o nível da primeira área)
    let tabs = '';
    HUNT_DIFFS.forEach((D, i) => {
      const lk = S.level < huntLevel(HUNTS[0], i);
      tabs += `<button class="hd-btn ${i === d ? 'on' : ''}" data-hd="${i}" style="--hc:${D.col}" title="${D.name}: a partir do Nv. ${huntLevel(HUNTS[0], i)}">${lk ? '🔒 ' : ''}${D.name}<small>Nv. ${huntLevel(HUNTS[0], i)}+</small></button>`;
    });
    if (this._hdTabs !== tabs) { this._hdTabs = tabs; $('hunt-diffs').innerHTML = tabs; }
    for (const id of HUNTS) {
      const r = ROOMS[id], lv = huntLevel(id, d);
      const lock = S.level < lv, cur = World.id === id && Game.huntD() === d;
      const rate = Game.estimateRate(id, d);
      const measured = S.rates[huntKey(id, d)] && S.rates[huntKey(id, d)].t > 120;
      const xm = Stats.xpMult(), up = tierMul(huntTier(id, d), 1.6) / tierMul(r.tier || 1, 1.6);
      const xpTxt = r.xpRange ? `${fmt(r.xpRange[0] * xm * up)} ~ ${fmt(r.xpRange[1] * xm * up)} XP/h` : `~${fmt(rate.xp)} XP/h`;
      html += `<div class="hunt ${cur ? 'cur' : ''} ${lock ? 'lock' : ''}">
        <div class="h-tier">${r.tier > 6 ? `<em>✦${r.tier - 6}</em>${'★'.repeat(6)}` : `${'★'.repeat(r.tier)}<span>${'★'.repeat(6 - r.tier)}</span>`}</div>
        <div class="h-info"><b>${r.name}</b><small>${d ? `<b style="color:${HUNT_DIFFS[d].col}">${HUNT_DIFFS[d].name}</b> · ` : ''}Nv. ${lv}+ · ${measured ? '' : '~'}◆ ${fmt(rate.frags)}/h · ${xpTxt}${r.rareMul ? ` · <span style="color:#c8a8ff">✨ raras x${r.rareMul}</span>` : ""}</small></div>
        ${cur ? '<span class="h-cur">Caçando aqui</span>' : `<button class="sbtn" data-hunt="${id}" data-hd="${d}" ${lock ? 'disabled' : ''}>${lock ? '🔒 Nv. ' + lv : 'Caçar'}</button>`}
      </div>`;
    }
    if (this._hunts !== html) { this._hunts = html; $('hunt-list').innerHTML = html; }
    $('autoadvance').checked = S.autoAdvance !== false;
    $('hunt-pin').textContent = S.autoAdvance && S.huntPinned ? '📌 Área escolhida à mão: fica aqui até liberar uma área nova.' : '';
  },

  renderBosses() {
    if (!this.visible('p-bosses')) return;
    ensureWeek();
    const ms = nextReset() - Date.now();
    const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60;
    let html = '';
    for (const [id, b] of Object.entries(BOSSES)) {
      const done = BOSS_DIFFS.every((D, i) => S.weekly.done[bossKey(id, i)] || !bossUnlocked(id, i)), kills = S.bossKills[id] || 0;
      const inArena = Game.arena && Game.arena.id === id;
      const first = b.first.ability ? `${ABILITIES[b.first.ability].icon} ${ABILITIES[b.first.ability].name}` : `${ITEMS[b.first.item].icon} ${ITEMS[b.first.item].name}`;
      html += `<div class="bcard ${done ? 'done' : ''}">
        <div class="b-icon">${b.icon}</div>
        <div class="b-info">
          <b>${b.name}</b> <span class="lvtag ${S.level >= b.level ? 'ok' : ''}">Nv. ${b.level}</span>
          <p>${b.desc}</p>
          <small>Recompensa (Fácil): ◆ ${fmt(b.frags)} · ${fmt(b.xp)} XP${kills ? '' : ` · 1ª vitória: ${first}`}${kills ? ` · Vitórias: ${kills}` : ''}</small>
          <div class="b-diffs">${inArena ? '<button class="sbtn warn" data-giveup="1">Desistir</button>' : BOSS_DIFFS.map((D, i) => {
            const k = bossKey(id, i), ok = bossUnlocked(id, i), dn = S.weekly.done[k], tr = (S.weekly.tries && S.weekly.tries[k]) || 0, w = bossWins(id, i);
            const tip = `${D.name}: vida x${D.hp}, dano x${D.dmg}, velocidade x${D.speed} · recompensa x${D.reward}${D.gold ? ` + ${D.gold} ✦` : ''}${w ? ` · vitórias: ${w}` : ''}${tr && !dn ? ` · tentativas esta semana: ${tr}` : ''}`;
            if (!ok) return `<span class="bd lock d${i}" title="Vença o ${BOSS_DIFFS[i - 1].name} para liberar">🔒 ${D.name}</span>`;
            if (dn) return `<span class="bd done d${i}" title="${tip}">✓ ${D.name}</span>`;
            return `<button class="sbtn bd d${i}" data-boss="${id}" data-diff="${i}" title="${tip}">${D.name}${i ? ` <small>x${D.reward}</small>` : ''}</button>`;
          }).join('')}</div>
        </div>
        ${done && !inArena ? '<span class="b-done">✓ Feito<br><small>esta semana</small></span>' : ''}
      </div>`;
    }
    html += `<div class="b-reset">Entradas resetam toda segunda-feira às 00:00 · faltam <b>${d}d ${h}h ${m}min</b></div>`;
    if (this._bosses !== html) { this._bosses = html; $('boss-list').innerHTML = html; }
  },


  renderTransform() {
    const g = S.gold || 0;
    let html = '';
    if (Transform.active()) {
      const tf = Transform.cur(), pct = (S.transformT / tf.time * 100).toFixed(1);
      html += `<div class="tf-on lv${S.transformLv || 0}"><b>⚡ ${tf.short || tf.name}</b><span>x${tf.mult} · ${Transform.timeTxt()}</span></div><div class="bar tf lv${S.transformLv || 0}"><div style="width:${pct}%"></div></div>`;
    }
    const btns = TRANSFORMS.map((tf, i) => {
      if (Transform.active() && (S.transformLv || 0) >= i) return '';
      const ok = Transform.can(i);
      return `<button class="tf-btn lv${i} ${ok ? 'ready' : ''}" data-tf="${i}" ${ok ? '' : 'disabled'} title="${tf.name}: gasta ${tf.cost} Fragmentos Dourados, dano x${tf.mult} por ${tf.time / 60} s"><b>⚡x${tf.mult}</b><small>${ok ? `${tf.cost}✦` : `${Math.min(g, tf.cost)}/${tf.cost}✦`}</small></button>`;
    }).join('');
    if (btns) html += `<div class="tf-btns">${btns}</div>`;
    if (this._tf !== html) { this._tf = html; $('pf-tf').innerHTML = html; }
  },
  // suprimento no Perfil (Arqueiro/Mago)
  renderRes() {
    let html = '';
    const sp = Cls.supply();
    if (sp) {
      const low = S.ammo <= 0;
      html = `<span class="${low ? 'warn' : ''}" title="${sp.desc}">${sp.icon} ${sp.name} <b>${fmt(S.ammo)}</b></span><span class="grow"></span>
        <button class="sbtn" data-shop>🛒 Loja</button>`;
      if (low) html += `<small class="warn">Sem ${sp.name.toLowerCase()}: golpe 5x mais fraco</small>`;
      else if (Cls.caster() && S.essence < SPELL_ESS) html += '<small class="warn">Sem Essência: golpe 5x mais fraco</small>';
    }
    if (this._res !== html) { this._res = html; $('pf-res').innerHTML = html; $('pf-res').style.display = html ? '' : 'none'; }
  },
  ringCard(r, eq, isNew) {
    const R = RING_RARITIES[r.r], E = RING_ELEMENTS[r.el];
    return `<div class="ring r${r.r} el-${r.el} ${eq ? 'eq' : ''} ${isNew ? 'new' : ''}" style="--rc:${R.color};--ec:${E.colors[0]}">
      <div class="ring-ic">💍<i>${E.icon}</i></div>
      <div class="ring-info"><b style="color:${R.color}">${Rings.name(r)}</b><small>${R.name} · ${E.name} · dano +${Math.round(R.dmg * 100)}%</small><em>${Rings.desc(r)}</em></div>
      <div class="ring-btns"><button class="sbtn ${eq ? 'gold' : ''}" data-requip="${r.id}">${eq ? 'Equipado' : 'Equipar'}</button><button class="sbtn" data-rscrap="${r.id}" title="Desfazer: devolve ${R.refund} ✦">+${R.refund}✦</button></div>
    </div>`;
  },
  renderRings() {
    if (!this.visible('p-aneis')) return;
    const RG = Rings.ensure(), g = S.gold || 0, eq = Rings.equipped();
    const tot = RING_RARITIES.reduce((a, b) => a + b.chance, 0);
    let html = `<div class="ring-top"><span>✦ Fragmentos Dourados: <b>${fmt(g)}</b></span>
      <button class="sbtn ${g >= RING_COST ? 'gold' : ''}" data-summon="1" ${g >= RING_COST ? '' : 'disabled'}>Invocar 1x · ${RING_COST}✦</button>
      <button class="sbtn ${g >= RING_COST10 ? 'gold' : ''}" data-summon="10" ${g >= RING_COST10 ? '' : 'disabled'}>Invocar 10x · ${RING_COST10}✦</button></div>
      <div class="ring-odds">${RING_RARITIES.map(r => `<span style="color:${r.color}">${r.name} ${(r.chance / tot * 100).toFixed(1).replace('.0', '')}%</span>`).join(' · ')} · 10x garante uma Rara ou melhor</div>`;
    const last = RG.last.map(id => RG.list.find(r => r.id === id)).filter(Boolean);
    if (last.length) html += `<div class="ring-sec">Última invocação</div><div class="ring-pull">${last.map(r => `<span class="pull r${r.r}" style="--rc:${RING_RARITIES[r.r].color}" title="${Rings.name(r)} · ${RING_RARITIES[r.r].name}">💍<i>${RING_ELEMENTS[r.el].icon}</i></span>`).join('')}</div>`;
    html += `<div class="ring-sec">Equipado</div>${eq ? this.ringCard(eq, true) : '<div class="hint">Nenhum anel equipado. Invoque um anel com Fragmentos Dourados.</div>'}`;
    const rest = RG.list.filter(r => r !== eq).sort((a, b) => b.r - a.r || a.el.localeCompare(b.el));
    html += `<div class="ring-sec">Bolsa de anéis (${RG.list.length})${rest.some(r => r.r === 0) ? ' <button class="sbtn" data-rscrapall>Desfazer todos os Normais</button>' : ''}</div>`;
    html += rest.length ? rest.map(r => this.ringCard(r, false, RG.last.includes(r.id))).join('') : '<div class="hint">Vazia.</div>';
    if (this._rings !== html) { this._rings = html; $('ring-list').innerHTML = html; }
  },
  renderShop() {
    const sp = Cls.supply();
    if (!this.visible('p-loja')) return;
    let html = '';
    if (!sp) html = '<div class="hint">O Andarilho luta com a agulha e não precisa de suprimentos. Arqueiro e Mago compram flechas e cargas de magia aqui.</div>';
    else {
      const c = Cls.packCost();
      html = `<div class="shop-item">
        <div class="u-icon">${sp.icon}</div>
        <div class="u-info"><b>${sp.name}</b> <span class="muted">você tem <b>${fmt(S.ammo)}</b></span><small>${sp.desc} Sem ${sp.name.toLowerCase()}, o golpe de perto é 5x mais fraco.</small></div>
      </div>
      <div class="shop-btns">${[1, 5, 20].map(n => `<button class="sbtn ${S.frags >= c * n ? 'gold' : ''}" data-buyammo="${n}" ${S.frags >= c * n ? '' : 'disabled'}>+${fmt(n * ARROW_PACK)} · ◆ ${fmt(c * n)}</button>`).join('')}</div>
      <label class="check"><input type="checkbox" id="autoammo" ${S.autoAmmo ? 'checked' : ''}> Comprar automaticamente quando estiver acabando</label>
      <div class="u-stats">O preço acompanha a melhor área liberada (◆ ${fmt(c)} a cada ${ARROW_PACK} ${sp.one}s). Com a compra automática, a compra de Status deixa uma reserva para a Loja.</div>`;
    }
    // poções (pedido do usuário): custam 1 Fragmento comum cada
    html += `<div class="shop-sec">Poções</div>` + POTIONS.map(pt => { const q = potQty[pt.id] || 1, tot = pt.cost * q, ok = S.frags >= tot, n = (S.potions && S.potions[pt.id]) || 0;
      const cd = potionCD(pt.id);
      return `<div class="potion-box"><div class="shop-item potion">
        <div class="u-icon">${potionIcon(pt.color)}</div>
        <div class="u-info"><b>${pt.name}</b> <span class="muted">você tem <b>${fmt(n)}</b></span><small>${pt.desc} ◆ ${fmt(pt.cost)} cada.</small></div>
        <button class="sbtn" data-usepot="${pt.id}" ${n > 0 && !cd ? '' : 'disabled'}>${cd ? (cd / 60).toFixed(1).replace('.', ',') + 's' : 'Usar'}</button>
      </div>
      <div class="pot-buy"><label>Quantidade <input type="number" min="1" max="${POT_QTY_MAX}" step="1" inputmode="numeric" data-potqty="${pt.id}" value="${q}"></label>
        <button class="sbtn ${ok ? 'gold' : ''}" data-buypot="${pt.id}" ${ok ? '' : 'disabled'}>Comprar · ◆ ${fmt(tot)}</button></div></div>`; }).join('');
    // não redesenha enquanto o jogador digita a quantidade (perderia o foco do campo)
    const typing = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.potqty;
    if (this._shop !== html && !typing) { this._shop = html; $('shop-list').innerHTML = html; }
  },
  renderStatus() {
    const can = ATTRS.filter(a => !Stats.attrMaxed(a) && S.frags >= Stats.attrCost(a)).length;
    const badge = $('nav-attr-count'); badge.textContent = can; badge.style.display = can ? '' : 'none';
    if (!this.visible('p-status')) return;
    $('attrauto').checked = !!S.attrAuto;
    $('st-points').textContent = fmt(S.frags);
    let html = '';
    for (const a of ATTRS) {
      const v = Stats.attr(a.id), max = Stats.attrMaxed(a), cost = Stats.attrCost(a), ok = !max && S.frags >= cost;
      html += `<div class="up attr-row">
        <div class="u-icon">${a.icon}</div>
        <div class="u-info"><b>${a.name}</b> <span class="attr-v">${v}${a.max ? '/' + a.max : ''}</span><small>${a.desc}</small><small class="attr-eff">${a.eff(v)}</small></div>
        <button class="sbtn ${ok ? 'gold' : ''}" data-attr="${a.id}" ${ok ? '' : 'disabled'} title="Shift+clique: até +5">${max ? 'Máx.' : '◆ ' + fmt(cost)}</button>
      </div>`;
    }
    html += `<div class="u-stats">Dano <b>${Stats.dmg()}</b> · Crítico <b>${(Stats.crit() * 100).toFixed(1)}%</b> · Bloqueio <b>${(Stats.block() * 100).toFixed(0)}%</b> · Recarga <b>${Stats.atkCD()}</b> · Vida <b>${Stats.maxHp()}</b> · Fragmentos <b>x${Stats.fragMult().toFixed(2)}</b> · XP <b>x${Stats.xpMult().toFixed(2)}</b></div>`;
    if (this._status !== html) { this._status = html; $('status-list').innerHTML = html; }
  },
  renderQuests() {
    Quests.ensure();
    const n = Quests.claimable();
    const badge = $('nav-quest-count'); badge.textContent = n; badge.style.display = n ? '' : 'none';
    if (!this.visible('p-tarefas')) return;
    $('q-gold').textContent = fmt(S.gold || 0);
    $('autoclaim').checked = !!S.autoClaim;
    const ms = Quests.nextDay() - Date.now(), h = Math.floor(ms / 36e5), m = Math.floor(ms / 6e4) % 60;
    let html = `<div class="q-sec">Diárias <small>renovam em ${h}h ${m}min</small></div>`;
    S.daily.tasks.forEach((t, i) => {
      const def = DAILY_POOL[t.kind], done = t.p >= t.n;
      const pr = t.kind === 'hunt' ? Math.floor((S.daily.huntT || 0) / 3600) : t.p;
      html += `<div class="quest ${t.claimed ? 'ok' : done ? 'ready' : ''}">
        <div class="u-icon">${def.icon}</div>
        <div class="q-info"><b>${Quests.text(t)}</b>
          <div class="q-bar"><div style="width:${Math.min(100, pr / t.n * 100).toFixed(1)}%"></div><span>${fmt(Math.min(pr, t.n))} / ${fmt(t.n)}</span></div>
          <small>Recompensa: ◆ ${fmt(t.frags)} · ${fmt(t.xp)} XP</small></div>
        ${t.claimed ? '<span class="b-done">✓</span>' : `<button class="sbtn ${done ? 'gold' : ''}" data-claim="${i}" ${done ? '' : 'disabled'}>Resgatar</button>`}
      </div>`;
    });
    const all = S.daily.tasks.every(t => t.claimed);
    html += `<div class="quest bonus ${S.daily.bonus ? 'ok' : all ? 'ready' : ''}">
      <div class="u-icon">🎁</div>
      <div class="q-info"><b>Baú diário</b><small>Resgate as ${DAILY_COUNT} tarefas · ◆ ${fmt(S.daily.bonusFrags || 0)} + 1 ✦ Fragmento Dourado</small></div>
      ${S.daily.bonus ? '<span class="b-done">✓</span>' : `<button class="sbtn ${all ? 'gold' : ''}" data-claim="bonus" ${all ? '' : 'disabled'}>Abrir</button>`}
    </div>`;
    html += `<div class="q-sec">Desafios dos chefes <small>${Quests.challengeCount()} / ${Object.keys(BOSSES).length * 3} · uma vez cada</small></div>`;
    for (const [id, b] of Object.entries(BOSSES)) {
      const chips = Object.entries(CHALLENGE_KINDS).map(([k, c]) => {
        const ok = S.challenges && S.challenges[`${id}_${k}`];
        return `<span class="q-ch ${ok ? 'ok' : ''}" title="Recompensa: ◆ ${fmt(Math.round(b.frags * c.frags))} + ${c.gold} ✦">${ok ? '✓' : c.icon} ${c.txt(id)}</span>`;
      }).join('');
      html += `<div class="q-boss"><div class="q-bname">${b.icon} ${b.name} <span class="lvtag ${S.level >= b.level ? 'ok' : ''}">Nv. ${b.level}</span></div><div class="q-chips">${chips}</div></div>`;
    }
    html += `<div class="u-stats">Criaturas raras derrotadas: <b>${fmt(S.stats.rares || 0)}</b> (🌌 ${fmt(S.stats.celestes || 0)} celestiais) · Chance: 1 em ${Math.round(1 / RARE_TYPES.ouro.chance)} (✨ Dourada, +${RARE_TYPES.ouro.gold} ✦) e 1 em ${Math.round(1 / RARE_TYPES.celeste.chance)} (🌌 Celestial, +${RARE_TYPES.celeste.gold} ✦)</div>`;
    if (this._quests !== html) { this._quests = html; $('quest-list').innerHTML = html; }
  },
  // ---------- equipamento ----------
  gearLine(it) {
    const st = [GEAR_STATS[it.main.k].fmt(Gear.val(it, it.main.v))].concat(it.aff.map(a => GEAR_STATS[a.k].fmt(Gear.val(it, a.v))));
    return st.map((s, i) => `<span class="${i ? 'g-aff' : 'g-main'}">${s}</span>`).join('');
  },
  renderGear() {
    const g = Gear.ensure();
    const badge = $('nav-gear-count'); badge.textContent = g.bag.length; badge.style.display = g.bag.length ? '' : 'none';
    if (!this.visible('p-equip')) return;
    $('autoequip').checked = !!g.autoEquip;
    $('autosell').value = String(g.autoSell);
    let slots = '';
    for (const [k, s] of Object.entries(GEAR_SLOTS)) {
      const it = g.equip[k], rr = it && RARITIES[it.r];
      slots += `<div class="g-slot ${it ? 'r' + it.r : 'empty'}" style="${it ? `--rc:${rr.color}` : ''}">
        <div class="g-icon">${s.icon}</div>
        <div class="g-info"><small>${s.name}</small>${it ? `<b style="color:${rr.color}">${Gear.title(it)}</b><em>${rr.name} · Tier ${it.t}</em><div class="g-stats">${this.gearLine(it)}</div>` : '<b class="muted">Vazio</b>'}</div>
        ${it ? `<button class="sbtn" data-gunequip="${k}" title="Guardar na mochila">✕</button>` : ''}
      </div>`;
    }
    const tot = Object.keys(GEAR_STATS).map(k => [k, Gear.sum(k)]).filter(([, v]) => v).map(([k, v]) => GEAR_STATS[k].fmt(v)).join(' · ');
    let bag = '';
    for (const it of g.bag.slice().sort((a, b) => b.r - a.r || b.t - a.t)) {
      const rr = RARITIES[it.r], up = Gear.score(it) > Gear.score(g.equip[it.slot]);
      bag += `<div class="g-item r${it.r} ${this.gearSel === it.id ? 'sel' : ''}" data-gsel="${it.id}" style="--rc:${rr.color}" title="${Gear.title(it)} · ${rr.name}">${GEAR_SLOTS[it.slot].icon}<i>${it.t}</i>${up ? '<u>▲</u>' : ''}</div>`;
    }
    for (let i = g.bag.length; i < 20; i++) bag += '<div class="g-item empty"></div>';
    let det = '';
    const sel = g.bag.find(i => i.id === this.gearSel);
    if (sel) {
      const rr = RARITIES[sel.r], cur = g.equip[sel.slot];
      const a = Gear.stats(sel), b = Gear.stats(cur);
      const diff = Object.keys(Object.assign({}, a, b)).map(k => { const d = (a[k] || 0) - (b[k] || 0); return d ? `<span class="${d > 0 ? 'g-up' : 'g-down'}">${d > 0 ? '▲' : '▼'} ${GEAR_STATS[k].name} ${d > 0 ? '+' : ''}${d}</span>` : ''; }).join('');
      det = `<div class="g-detail" style="--rc:${rr.color}">
        <div class="g-icon">${GEAR_SLOTS[sel.slot].icon}</div>
        <div class="g-info"><b style="color:${rr.color}">${Gear.title(sel)}</b><em>${rr.name} · ${GEAR_SLOTS[sel.slot].name} · Tier ${sel.t}</em>
          <div class="g-stats">${this.gearLine(sel)}</div>
          <div class="g-cmp"><small>Comparado ao equipado:</small> ${diff || '<span class="muted">igual</span>'}</div></div>
        <div class="g-btns"><button class="sbtn gold" data-gequip="${sel.id}">Equipar</button><button class="sbtn warn" data-gsell="${sel.id}">Vender ◆ ${fmt(Gear.sellValue(sel))}</button></div>
      </div>`;
    }
    const html = slots + '|' + tot + '|' + bag + '|' + det;
    if (this._gear === html) return;
    this._gear = html;
    $('eq-slots').innerHTML = slots;
    $('eq-total').innerHTML = tot ? `Bônus dos equipamentos: ${tot}` : 'Nenhum equipamento ainda. Eles caem dos inimigos (1 em 120), sempre das criaturas raras e dos chefes.';
    $('eq-bagcount').textContent = `${g.bag.length} / ${GEAR_BAG_MAX}`;
    $('eq-bag').innerHTML = bag;
    $('eq-detail').innerHTML = det;
  },
  renderForja() {
    if (!this.visible('p-forja')) return;
    $('autobuy').checked = !!S.autoBuy;
    const g = Gear.ensure();
    let html = '';
    for (const [k, sd] of Object.entries(GEAR_SLOTS)) {
      const it = g.equip[k];
      if (!it) { html += `<div class="up"><div class="u-icon">${sd.icon}</div><div class="u-info"><b class="muted">${sd.name}: vazio</b><small>Equipe um item para poder melhorá-lo.</small></div></div>`; continue; }
      const rr = RARITIES[it.r], lv = it.up || 0, mx = Gear.upMax(it), max = lv >= mx, cost = Gear.upCost(it), ok = !max && S.frags >= cost;
      const m = it.main, now = Gear.val(it, m.v), nxt = Gear.val(it, m.v, lv + 1);
      html += `<div class="up">
        <div class="u-icon">${sd.icon}</div>
        <div class="u-info"><b style="color:${rr.color}">${Gear.title(it)}</b> <span class="muted">+${lv}/${mx}</span>
          <small>${GEAR_STATS[m.k].fmt(now)}${max ? '' : ` → <span class="g-up">${GEAR_STATS[m.k].fmt(nxt)}</span>`}${it.aff.length ? ' · e os bônus extras +12%' : ''}</small></div>
        <button class="sbtn ${ok ? 'gold' : ''}" data-forge="${k}" ${ok ? '' : 'disabled'} title="Shift+clique: até +5">${max ? 'Máx.' : '◆ ' + fmt(cost)}</button>
      </div>`;
    }
    html += `<div class="u-stats">Cada melhoria dá +12% em todos os atributos do item. Máximo: Comum +4 · Rara +6 · Super +8 · Ultra +10 · Lendária +12. Vender um item devolve metade do que foi gasto nele.</div>`;
    if (this._forja !== html) { this._forja = html; $('forja-list').innerHTML = html; }
  },

  fps(n) { $('fps').textContent = n + ' FPS'; },

  // ---------- mensagens ----------
  area(name) {
    const el = $('area-pill');
    const hd = Game.huntD ? Game.huntD() : 0; // Médio/Difícil aparecem na etiqueta da área
    el.innerHTML = `${name}${hd ? ` <b style="color:${HUNT_DIFFS[hd].col}">${HUNT_DIFFS[hd].name}</b>` : ''}${World.room && World.room.level ? `<small>Nv. ${hd ? huntLevel(World.id, hd) : World.room.level}+</small>` : ''}`;
    el.classList.add('show');
    clearTimeout(this._areaT);
    this._areaT = setTimeout(() => el.classList.remove('show'), 2600);
  },
  // confirmação sem janela do navegador (algumas páginas bloqueiam confirm):
  // o primeiro clique avisa, o segundo em até 4s confirma
  // todas as chaves do jogo (personagens, saves, painéis, teclas, som) num arquivo .json
  exportSaves() {
    if (Game.mode !== 'title') writeSave();
    const data = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('musgo_')) data[k] = localStorage.getItem(k); }
    const d = new Date(), p = n => String(n).padStart(2, '0');
    const name = `hollow-jp-saves-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}.json`;
    const blob = new Blob([JSON.stringify({ game: 'hollow-jp', when: d.toISOString(), data }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    this.toast(`Saves exportados (${Slots.list.length} personagens)`, 'info');
  },
  importSaves(file) {
    const r = new FileReader();
    r.onload = () => {
      let o = null; try { o = JSON.parse(r.result); } catch (e) { }
      const data = o && o.game === 'hollow-jp' && o.data;
      let list = null; try { list = JSON.parse(data && data.musgo_slots); } catch (e) { }
      if (!data || !Array.isArray(list)) return this.toast('Esse arquivo não é um save do Hollow JP', 'warn');
      const names = list.map(x => x && x.name).filter(Boolean).join(', ') || 'nenhum';
      if (!confirm(`Importar ${list.length} personagens (${names})?

Os ${Slots.list.length} personagens que estão agora neste navegador serão trocados pelos do arquivo.`)) return;
      window.writeSave = () => { }; // não grava o jogo atual por cima antes de recarregar
      for (const k of Object.keys(localStorage)) if (k.startsWith('musgo_')) localStorage.removeItem(k);
      for (const k in data) if (k.startsWith('musgo_') && typeof data[k] === 'string') localStorage.setItem(k, data[k]);
      location.reload();
    };
    r.readAsText(file);
  },
  sure(key, msg) {
    const now = performance.now();
    if (this._sure && this._sure.key === key && now - this._sure.t < 4000) { this._sure = null; return true; }
    this._sure = { key, t: now };
    this.toast(`${msg} Clique de novo para confirmar.`, 'warn');
    return false;
  },
  toast(text, kind = '', color) {
    const box = $('toasts');
    while (box.children.length > 3) box.firstChild.remove();
    const d = document.createElement('div');
    d.className = 'toast ' + kind; d.textContent = text; if (color) d.style.color = color;
    box.appendChild(d);
    setTimeout(() => d.classList.add('out'), 2800);
    setTimeout(() => d.remove(), 3400);
  },
  bossBar(show, name) {
    $('bossbar').classList.toggle('hidden', !show);
    if (name) $('bb-name').textContent = name;
  },
  bossHp(f) {
    const w = Math.max(0, f * 100).toFixed(1) + '%';
    if (this._bh !== w) { this._bh = w; $('bb-fill').style.width = w; }
  },
  dialog(text) { $('dlg-text').textContent = text; $('dialog').classList.remove('hidden'); Sfx.play('ui'); },
  closeDialog() { $('dialog').classList.add('hidden'); },
  popup(o) {
    $('pop-sub').textContent = o.sub || '';
    $('pop-icon').textContent = o.icon || '';
    $('pop-title').textContent = o.title || o.name || '';
    $('pop-desc').textContent = o.desc || '';
    $('pop-hint').textContent = Input.keyText('jump') + ' / Enter para continuar' + (S.auto ? ' · fecha sozinho em 8s' : '');
    $('popup').classList.remove('hidden');
    this.popupT = 0;
  },
  closePopup() { $('popup').classList.add('hidden'); this.dirty = true; },
  // ---------- Menu > Controles: cada pessoa escolhe as suas teclas ----------
  refreshControls() {
    $('title-controls').innerHTML = controlsHTML();
    $('pause-controls').innerHTML = controlsHTML();
    const hint = document.querySelector('#dialog .dlg-hint'); if (hint) hint.textContent = Input.keyText('up') + ' / ' + Input.keyText('jump') + ' / Enter para fechar';
    // dica das teclas nos botões da barra
    const tip = { 'p-equip': ['gear', 'Equipamento'], 'p-tarefas': ['quests', 'Tarefas diárias e desafios'], 'p-status': ['status', 'Status'], 'p-inv': ['bag', 'Inventário'], 'p-auto': ['autom', 'Automação'], 'p-mapa': ['map', 'Mapa'] };
    for (const [p, [a, n]] of Object.entries(tip)) { const b = document.querySelector('#navbar [data-panel="' + p + '"]'); if (b) b.title = n + ' (' + Input.keyText(a) + ')'; }
    const menu = document.querySelector('#navbar [data-action="menu"]'); if (menu) menu.title = 'Menu (' + Input.keyText('pause') + ')';
    if ($('tb-menu')) $('tb-menu').title = 'Menu (' + Input.keyText('pause') + ')';
    if ($('nav-auto')) $('nav-auto').title = 'Modo automático (' + Input.keyText('auto') + ')';
  },
  setupKeys() {
    $('keys-list').addEventListener('click', e => {
      const x = e.target.closest('[data-kx]');
      if (x) { e.stopPropagation(); Input.removeKey(x.dataset.ka, +x.dataset.kx); this.renderKeys(); this.refreshControls(); return; }
      const b = e.target.closest('[data-ki]'); if (!b) return;
      b.blur();
      const a = b.dataset.ka, i = +b.dataset.ki;
      this.renderKeys(a, i);
      Input.capture = code => {
        // Esc cancela (menos quando é a própria tecla do Menu que está sendo escolhida)
        if (code !== 'Escape' || a === 'pause') { Input.setKey(a, i, code); Sfx.play('ui'); }
        this.renderKeys(); this.refreshControls();
      };
    });
    $('keys-reset').addEventListener('click', e => { e.target.blur(); Input.capture = null; Input.resetKeys(); Sfx.play('ui'); this.renderKeys(); this.refreshControls(); this.toast('Teclas voltaram ao padrão', 'info'); });
    $('keys-back').addEventListener('click', e => { e.target.blur(); this.showKeys(false); });
  },
  showKeys(on) {
    Input.capture = null;
    $('pause').classList.toggle('keys-on', !!on);
    if (on) this.renderKeys();
  },
  renderKeys(wa, wi) {
    let html = '';
    for (const [a, name] of Input.ACTIONS) {
      const ks = Input.keys(a);
      let chips = ks.map((c, i) => wa === a && wi === i
        ? `<button class="kchip wait" data-ka="${a}" data-ki="${i}">aperte uma tecla…</button>`
        : `<button class="kchip" data-ka="${a}" data-ki="${i}" title="Clique para trocar">${Input.label(c)}<i data-ka="${a}" data-kx="${i}" title="Tirar esta tecla">×</i></button>`).join('');
      if (ks.length < 4) chips += wa === a && wi === ks.length
        ? `<button class="kchip wait" data-ka="${a}" data-ki="${ks.length}">aperte uma tecla…</button>`
        : `<button class="kchip add" data-ka="${a}" data-ki="${ks.length}" title="Adicionar outra tecla">+</button>`;
      html += `<div class="krow"><span>${name}</span><div>${chips}</div></div>`;
    }
    $('keys-list').innerHTML = html;
  },
  togglePause(on) {
    if (!on) this.showKeys(false);
    $('pause').classList.toggle('hidden', !on);
    Game.mode = on ? 'pause' : 'play';
  },

  // ---------- título ----------
  showTitle() {
    $('title').classList.remove('hidden');
    this.closeCreate(true);
    let html = '';
    for (const sl of Slots.list) {
      const sv = readSave(sl.id), c = CLASSES[sl.cls];
      html += `<button class="t-cls ${sl.id === SLOT ? 'sel' : ''}" data-slot="${sl.id}">
        <canvas width="96" height="96" data-por="${sl.cls}" data-out="${sl.outfit || ''}"></canvas>
        <b>${sl.name}</b><em>${c.icon} ${c.name}</em>
        <span class="t-save">${sv ? `Nível ${sv.level} · ◆ ${fmt(sv.frags)}` : 'Novo'}</span>
      </button>`;
    }
    if (Slots.list.length < MAX_SLOTS) html += `<button class="t-cls t-add" data-slot="+"><i>+</i><b>Novo</b><em>personagem</em></button>`;
    $('t-classes').innerHTML = html;
    document.querySelectorAll('#t-classes canvas').forEach(cv => Art.portrait(cv.getContext('2d'), 96, cv.dataset.por, cv.dataset.out || ''));
    const sl = Slots.get(), has = !!readSave();
    $('t-continue').disabled = !sl;
    $('t-continue').textContent = sl ? (has ? `Continuar com ${sl.name}` : `Começar com ${sl.name}`) : 'Continuar';
    $('t-continue').classList.toggle('gold', !!sl);
    $('t-new').disabled = Slots.list.length >= MAX_SLOTS;
    $('t-new').classList.toggle('gold', !sl);
    $('t-ren').disabled = $('t-del').disabled = !sl;
    $('t-count').textContent = `${Slots.list.length} de ${MAX_SLOTS} personagens`;
  },
  // tela de criar personagem (ou só trocar o nome, se rename)
  openCreate(rename) {
    if (!rename && Slots.list.length >= MAX_SLOTS) return this.toast(`Máximo de ${MAX_SLOTS} personagens. Apague um para criar outro.`, 'warn');
    this._rename = !!rename;
    this._newCls = rename ? CLS : (this._newCls || 'andarilho');
    this._newOutfit = rename ? (Slots.get().outfit || '') : (this._newOutfit || '');
    $('title').classList.add('creating');
    $('t-create-h').textContent = rename ? (Outfits.LIST[CLS] ? 'Nome e outfit do personagem' : 'Renomear personagem') : 'Novo personagem';
    $('t-create-ok').textContent = rename ? (Outfits.LIST[CLS] ? 'Salvar' : 'Salvar nome') : 'Criar e jogar';
    $('t-name').value = rename ? Slots.get().name : '';
    $('t-name').maxLength = NAME_MAX;
    $('t-pick').classList.toggle('hidden', !!rename);
    this.renderPick();
    Sfx.play('ui');
    setTimeout(() => $('t-name').focus(), 30);
  },
  closeCreate(quiet) { $('title').classList.remove('creating'); $('t-name').blur(); },
  renderPick() {
    let html = '';
    for (const [id, c] of Object.entries(CLASSES)) html += `<button class="t-cls ${id === this._newCls ? 'sel' : ''}" data-cls="${id}">
        <canvas width="96" height="96" data-por="${id}"></canvas>
        <b>${c.icon} ${c.name}</b><em>${c.tag}</em><small>${c.desc}</small></button>`;
    $('t-pick').innerHTML = html;
    document.querySelectorAll('#t-pick canvas').forEach(cv => Art.portrait(cv.getContext('2d'), 96, cv.dataset.por));
    $('t-name').placeholder = CLASSES[this._newCls].name;
    // escolher outfit (só das classes que têm outfit; por enquanto o Guerreiro)
    const OL = Outfits.LIST[this._newCls], box = $('t-outfit');
    box.classList.toggle('hidden', !OL);
    if (OL) {
      if (!OL.some(o => o.id === this._newOutfit)) this._newOutfit = '';
      box.innerHTML = '<div class="t-out-h">Escolher outfit</div><div class="t-out-l">' + OL.map(o => `<button class="t-cls ${o.id === this._newOutfit ? 'sel' : ''}" data-outfit="${o.id}" title="${o.desc}">
        <canvas width="96" height="96" data-out="${o.id}"></canvas><b>${o.name}</b><small>${o.desc}</small></button>`).join('') + '</div>';
      box.querySelectorAll('canvas').forEach(cv => Art.portrait(cv.getContext('2d'), 96, this._newCls, cv.dataset.out));
    }
  },
  confirmCreate() {
    const name = Slots.clean($('t-name').value);
    if (this._rename) { Slots.rename(SLOT, name || Slots.get().name); if (Outfits.LIST[CLS]) { Slots.get().outfit = this._newOutfit || ''; Slots.save(); } this.showTitle(); return; }
    const sl = Slots.create(this._newCls, name);
    if (!sl) return this.toast(`Máximo de ${MAX_SLOTS} personagens`, 'warn');
    if (Outfits.LIST[this._newCls] && this._newOutfit) { sl.outfit = this._newOutfit; Slots.save(); }
    this.closeCreate();
    this.startFromTitle(false);
  },
  drawPortraits() {
    Art.portrait($('portrait').getContext('2d'), 44);
    Art.portrait($('nav-portrait').getContext('2d'), 40);
  },
  titleConfirm() { if ($('title').classList.contains('creating')) return this.confirmCreate(); if (SLOT) this.startFromTitle(!!readSave()); },
  startFromTitle(cont) {
    if (!SLOT) return this.openCreate(false);
    Sfx.init();
    $('title').classList.add('hidden');
    this.drawPortraits(); this._res = null;
    if (cont && readSave()) Game.continueGame(); else Game.newGame();
  },
};

// ============================================================
//  ESC fecha os painéis na ordem inversa de abertura (pedido do usuário, 2026-12-11):
//  cada ESC fecha o último painel aberto; com nenhum painel aberto, o ESC volta a abrir o menu de pausa.
//  A tecla P continua pausando direto. A ordem é guardada observando quando cada painel aparece ou some,
//  então vale para qualquer jeito de abrir (botões da barra, atalhos, Inventário, Admin...).
// ============================================================
const PanelStack = {
  list: [],   // ids dos painéis abertos, do mais antigo para o mais novo
  init() {
    const stage = document.getElementById('stage'); if (!stage) return;
    const sync = p => {
      if (!p.classList || !p.classList.contains('panel') || !p.id) return;
      const open = !p.classList.contains('hidden'), i = this.list.indexOf(p.id);
      if (open && i < 0) { this.list.push(p.id); if (p.id !== 'p-mapa') UI.front(p); }
      else if (!open && i >= 0) this.list.splice(i, 1);
    };
    stage.querySelectorAll('section.panel').forEach(sync);
    new MutationObserver(ms => { for (const m of ms) { if (m.type === 'attributes') sync(m.target); else m.addedNodes.forEach(n => n.nodeType === 1 && sync(n)); } })
      .observe(stage, { attributes: true, attributeFilter: ['class'], subtree: true, childList: true });
    // pega o ESC antes do jogo (fase de captura): se tiver painel aberto, fecha o último e o jogo nem vê a tecla
    addEventListener('keydown', e => {
      if (e.code !== 'Escape' || e.repeat || Input.capture) return;
      if (typeof Game === 'undefined' || Game.mode !== 'play') return;
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (this.closeLast()) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
  },
  closeLast() {
    while (this.list.length) {
      const p = document.getElementById(this.list[this.list.length - 1]);
      if (!p || p.classList.contains('hidden')) { this.list.pop(); continue; }
      p.classList.add('hidden');            // o observador tira da lista
      UI.saveLayout(p, { hidden: true }); UI.updateNav(); UI.dirty = true;
      Sfx.play('ui');
      return true;
    }
    return false;
  },
};
PanelStack.init();
