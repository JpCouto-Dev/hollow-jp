'use strict';
// ============================================================
//  Bot do modo AUTO: caça, coleta, cura e enfrenta chefes.
//  Qualquer tecla de jogo devolve o controle ao jogador; o AUTO
//  volta sozinho depois de alguns segundos sem comandos.
// ============================================================
const MANUAL_FRAMES = 60 * 12;

// distância entre as bordas do chefe e do personagem
const nearDistTo = (b, p) => Math.max(0, Math.abs(b.cx - p.cx) - (b.w + p.w) / 2, Math.abs(b.cy - p.cy) - (b.h + p.h) / 2) + 20;

const Bot = {
  manualT: 0,
  c: { held: new Set(), hit: new Set() },
  status: 'Caçando',
  jumpT: 0, stuck: 0, lastX: 0, chaseT: 0, chaseId: null,
  ignore: new Map(),
  acc: { t: 0, frags: 0, xp: 0, room: null },

  controlling() { return S.auto && this.manualT <= 0 && Game.mode === 'play'; },

  onRoom() { this.homeT = 0; this.highT = 0; this.hroute = null; this.kiteT = 0; this.hopDir = 0; this.kiteDir = 0; this.hopCD = 0; this.route = null; this.openDoor = null; this.walkT = 0; this.ignore.clear(); this.stuck = 0; this.chaseT = 0; this.jumpT = 0; this.flushRate(true); },

  // mede ganhos reais por hora em cada área (usado nos ganhos offline)
  track(frags, xp) {
    if (!this.controlling() || Game.arena || !HUNTS.includes(World.id)) return;
    this.acc.frags += frags; this.acc.xp += xp;
  },
  flushRate(reset) {
    const a = this.acc;
    if (a.room && a.t >= 60) {
      const fr = a.frags / a.t * 3600, xr = a.xp / a.t * 3600;
      const old = S.rates[a.room];
      S.rates[a.room] = old && old.t > 0
        ? { frags: old.frags * .7 + fr * .3, xp: old.xp * .7 + xr * .3, t: old.t + a.t }
        : { frags: fr, xp: xr, t: a.t };
    }
    if (reset || a.t >= 60) this.acc = { t: 0, frags: 0, xp: 0, room: huntKey(World.id, Game.huntD()) };
  },

  think() {
    // jogador assumiu?
    if (Input.anyGamePressed() || (this.manualT > 0 && Input.anyGameHeld())) {
      if (S.auto && this.manualT <= 0) UI.toast('Controle manual · o AUTO volta após 12s sem comandos', 'info');
      this.manualT = MANUAL_FRAMES;
    }
    if (this.manualT > 0) {
      this.manualT--;
      Input.virtual = null;
      this.status = S.auto ? `Manual · AUTO em ${Math.ceil(this.manualT / 60)}s` : 'Manual';
      if (this.manualT === 0 && S.auto) UI.toast('AUTO retomado', 'gold');
      return;
    }
    if (!S.auto) { Input.virtual = null; this.status = 'Manual'; return; }

    const c = this.c;
    c.held.clear(); c.hit.clear();
    Input.virtual = c;

    if (!Game.arena && HUNTS.includes(World.id)) {
      if (this.acc.room !== World.id) this.acc = { t: 0, frags: 0, xp: 0, room: World.id };
      this.acc.t += 1 / 60;
      if (this.acc.t >= 60) this.flushRate();
    }

    const p = Game.player;
    if (p.state === 'rest') { c.hit.add('right'); return; }
    if (p.state !== 'normal') { this.status = p.state === 'dead' ? 'Derrotado...' : 'Ferido'; return; }

    const H = a => c.held.add(a);
    const jump = (frames = 18) => {
      if (p.onGround || p.coyote > 0) { c.hit.add('jump'); c.held.add('jump'); this.jumpT = frames; }
    };
    if (this.jumpT > 0) { H('jump'); this.jumpT--; }

    const foes = Game.enemies.filter(e => !e.dead && !e.untargetable && !(e.state === 'sleep' && !e.isBoss));

    // (a cura por Essência foi removida: no AUTO a vida volta com as poções, ver potionAuto)
    const b = Game.boss && !Game.boss.dead ? Game.boss : null;

    // esquivas (chefes)
    if (this.dodge(p, H, jump)) { this.attackIfPossible(p, foes, H); return; }

    // escolher alvo
    let tgt = null, kind = 'idle';
    const echo = Game.props.find(o => o.type === 'echo');
    const now = Game.frame;
    for (const [e, until] of this.ignore) if (until < now || e.dead) this.ignore.delete(e);

    const candidates = foes.filter(e => !this.ignore.has(e) && this.reachable(p, e.cx, e.y + e.h));
    // relíquias de habilidade (ex.: Dash no Santuário) também são coletadas no AUTO
    const relic = Game.props.find(o => o.type === 'relic' && !o.gone && this.reachable(p, o.x, o.y + 10));
    if (echo && this.reachable(p, echo.x + 6, echo.y + 16)) { tgt = { x: echo.x + 6, y: echo.y + 8 }; kind = 'echo'; }
    else if (relic) { tgt = { x: relic.x, y: relic.y }; kind = 'relic'; }
    // subiu de nível: vai andando até a porta do próximo mapa (pedido do usuário)
    else if (Game.walk && (tgt = this.walkRoute(p))) kind = 'door';
    // preso num canto alto (ex.: chegando no Abismo pelo buraco, na escada de galhos): desce pela rota até o chão do spawn
    else if (this.homeT > 0 && (tgt = this.homeRoute(p))) kind = 'home';
    else if (candidates.length) {
      let best = null, bs = 1e9;
      for (const e of candidates) {
        const s = Math.abs(e.cx - p.cx) + Math.abs(e.cy - p.cy) * 1.6 + (e.isBoss ? -200 : 0) + (e.rare ? -150 : 0);
        if (s < bs) { bs = s; best = e; }
      }
      tgt = { x: best.cx, y: best.cy, e: best }; kind = 'enemy';
    } else {
      const coins = Game.pickups.filter(k => this.reachable(p, k.x, k.y + 4));
      let best = null, bs = 1e9;
      for (const k of coins) { const s = Math.hypot(k.x - p.cx, k.y - p.cy); if (s < bs) { bs = s; best = k; } }
      if (best) { tgt = { x: best.x + 2, y: best.y + 2 }; kind = 'coin'; }
      else {
        const st = Game.props.find(o => o.type === 'stash' && this.reachable(p, o.x + 8, o.y + 16));
        if (st) { tgt = { x: st.x + 8, y: st.y + 8 }; kind = 'stash'; }
      }
    }
    if (!tgt) {
      const sp = Game.spawnPoint;
      tgt = { x: sp.x + 5, y: sp.y + 7 }; kind = 'idle';
    }
    this.status = kind === 'enemy' ? (tgt.e.isBoss ? `Lutando: ${tgt.e.def.name}` : `Caçando ${BESTIARY[tgt.e.kind].name}${tgt.e.rare ? ' ' + RARE_TYPES[tgt.e.rare].name + ' ' + RARE_TYPES[tgt.e.rare].icon : ''}`)
      : kind === 'echo' ? 'Recuperando o eco' : kind === 'coin' ? 'Coletando fragmentos' : kind === 'stash' ? 'Coletando cristais' : kind === 'relic' ? 'Pegando a relíquia' : kind === 'door' ? `Indo para ${huntName(Game.walk.id, Game.walk.d)}` : kind === 'home' ? 'Descendo para o chão do mapa' : 'Aguardando inimigos';
    const pathing = kind === 'door' || kind === 'home';
    if (kind !== 'door') this.openDoor = null;

    // perseguição longa demais = ignora esse alvo por um tempo
    if (kind === 'enemy') {
      if (this.chaseId !== tgt.e || tgt.e.hp < this.chaseHp) { this.chaseId = tgt.e; this.chaseT = 0; } // está tirando vida dele: não desiste
      this.chaseHp = tgt.e.hp;
      if (++this.chaseT > 60 * 12 && !tgt.e.isBoss) { this.ignore.set(tgt.e, now + 60 * 10); this.chaseT = 0; }
    }

    const dx = tgt.x - p.cx, dy = tgt.y - p.cy;
    let dir = Math.abs(dx) > 4 ? Math.sign(dx) : 0;

    this.kiting = false;
    let rm = kind === 'enemy' && Cls.ranged() && Cls.canShoot() ? this.rangedMove(p, tgt.e, dx, dy, H, jump) : null;
    if (rm !== null) dir = rm;
    else if (kind === 'enemy') {
      const e = tgt.e;
      const gap = Math.abs(dx) - (e.w / 2 + p.w / 2);
      if (e.isBoss && !e.ghost && Math.abs(dy) < 30) {
        // chefes no chão: mantém distância de golpe sem encostar
        if (gap < 6) {
          const away = -Math.sign(dx) || 1;
          const wallBehind = World.isSolid(Math.floor((p.cx + away * 14) / T), Math.floor((p.y + p.h - 1) / T));
          if (wallBehind) { dir = -away; jump(20); } else dir = away;
        } else if (gap > 15) dir = Math.sign(dx);
        else { dir = 0; this.attackIfPossible(p, [e], H); }
      } else if (this.attackIfPossible(p, [e], H)) dir = 0;
      else if (e.isBoss && e.flier && e.state !== 'rest') {
        // Rainha voando: não pula no corpo dela e fica fora da coluna de esporos (50–90 px),
        // esperando ela pousar para descansar
        const adx = Math.abs(dx);
        let away = -Math.sign(dx) || 1;
        const room = away < 0 ? p.cx - 2 * T : (World.w - 2) * T - p.cx;
        if (room < 20) away = -away; // encurralado: passa por baixo para o outro lado
        dir = adx < 50 ? away : adx > 90 ? Math.sign(dx) : 0;
        // as filhas perseguem o personagem: acerta as que chegarem ao alcance
        const kids = Game.enemies.filter(m => m.minion && !m.dead);
        if (kids.length) {
          // com filhas vivas não dá para curar: vai atrás da mais próxima e derruba
          const k = kids.reduce((a, m) => Math.abs(m.cx - p.cx) < Math.abs(a.cx - p.cx) ? m : a);
          if (this.attackIfPossible(p, kids, H)) dir = adx < 40 ? away : 0;
          else if (adx >= 40 && Math.abs(k.cx - p.cx) > 12) dir = Math.sign(k.cx - p.cx);
          if (k.cy < p.y - 10 && Math.abs(k.cx - p.cx) < 20 && p.onGround) jump(12);
        }
      } else {
        const above = dy < -18, close = Math.abs(dx) < 18 + e.w / 2;
        // monstro num degrau (ex.: em cima das pedras do Pântano): o pé dele fica acima do pé do herói.
        // Ali nem o golpe nem os tiros alcançam (a pedra fica no meio), então sobe/pula até ele em vez de esperar.
        const step = e.onGround && (e.y + e.h) < (p.y + p.h) - 6;
        // fica a uma distância de golpe, sem encostar
        // (monstro logo abaixo, colado no degrau: o golpe não alcança, então desce até ele)
        const below = p.onGround && (e.y + e.h) > (p.y + p.h) + 6 && Math.abs(dx) < 3 * T;
        if (Math.abs(dx) < 10 + e.w / 2 && !above && !step && !below) dir = 0;
        else if (below) dir = Math.sign(dx) || p.facing;
        if (above && close && dy > -110 && p.onGround) jump(20);
        else if (step && Math.abs(dx) < 30 + e.w / 2 && p.onGround) jump(16);
        // pulo duplo para alcançar alvos altos
        if (above && !e.isBoss && !p.onGround && S.abilities.double && p.canDouble && p.vy > -1 && dy < -30) { c.hit.add('jump'); c.held.add('jump'); this.jumpT = 14; }
      }
    } else if (kind === 'idle' && Math.abs(dx) < 10) dir = 0;
    else if (pathing) dir = this.walkSteer(p, tgt, dir, H, jump);

    // descer de galhos
    if (!pathing && dy > 28 && p.onGround && p.standingOnOneWay() && Math.abs(dx) < 80) { H('down'); c.hit.add('jump'); }

    // no ar sobre espinhos ou buraco: nunca para no meio do salto
    if (!pathing && !p.onGround && (this.spikesBelow(p) || this.pitBelow(p))) {
      const pref = dir || this.lastDir || 1;
      for (const d of [pref, 0, -pref]) if (this.landsSafe(p, d)) { dir = d; break; }
      if (dir === 0) { /* parado no ar: mantém */ }
    }
    // não volta a andar para dentro de um tremor que ainda está no chão
    if (dir !== 0) for (const z of Game.projectiles) {
      if (z.kind !== 'zone' || z.dead) continue;
      const zd = z.x + z.w / 2 - p.cx;
      if (Math.sign(zd) === dir && Math.abs(zd) < z.w / 2 + 34) { dir = 0; break; }
    }
    if (dir !== 0) this.lastDir = dir;

    if (dir !== 0) {
      H(dir > 0 ? 'right' : 'left');
      if (!pathing) this.navigate(p, dir, dx, dy, kind, jump, H); // a rota já desvia de paredes e espinhos
    }

    // preso?
    if (dir !== 0 && Math.abs(p.x - this.lastX) < .3 && p.kbT === 0) this.stuck++;
    else this.stuck = Math.max(0, this.stuck - 2);
    this.lastX = p.x;
    if (this.stuck === 40 || this.stuck === 100) jump(20);
    if (this.stuck === 60 && !pathing && !Game.arena) this.homeT = 60 * 10; // preso: usa a rota até o chão do spawn
    // indo e voltando num degrau alto com o alvo bem abaixo (ex.: escada de galhos do Abismo): 3 s sem descer = usa a rota
    if (kind === 'enemy' && !Game.arena && p.onGround && dy > 40) { if (++this.highT > 180) { this.homeT = 60 * 10; this.highT = 0; } }
    else if (p.onGround) this.highT = 0;
    if (this.stuck > 220 && kind === 'enemy' && !tgt.e.isBoss) { this.ignore.set(tgt.e, now + 600); this.stuck = 0; }
    if (this.stuck > 420) { this.stuck = 0; Game.recall(); }

    if (!(kind === 'enemy')) this.attackIfPossible(p, foes, H);
  },

  // ---------- rota a pé até a porta do próximo mapa ----------
  route: null, openDoor: null, walkT: 0,
  // qual porta desta sala leva (passando por outras salas, se precisar) até o destino
  doorToward(from, to) {
    if (from === to || !ROOMS[from]) return null;
    const prev = { [from]: null }, q = [from];
    while (q.length) {
      const r = q.shift(); if (r === to) break;
      for (const [d, l] of Object.entries(ROOMS[r].doors || {})) if (ROOMS[l.to] && !(l.to in prev)) { prev[l.to] = { r, d }; q.push(l.to); }
    }
    if (!(to in prev)) return null;
    let cur = to; while (prev[cur].r !== from) cur = prev[cur].r;
    return prev[cur].d;
  },
  // busca em largura nas células onde o personagem fica de pé: andar, cair, descer do galho e pular
  // (com pulo duplo se tiver); termina ao tocar uma célula da porta d. Retorna os movimentos.
  pathTo(d, sx, sy, goal) {
    const W = World.w, HH = World.h, JH = S.abilities.double ? 5 : 3, JX = 4;
    const at = (x, y) => World.at(x, y);
    const pass = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= HH) return false; const t = at(x, y); return t !== '#' && t !== '^' && (!World.isDoor(t) || t === d); };
    const isD = (x, y) => at(x, y) === d;
    const floor = (x, y) => at(x, y) === '#' || at(x, y) === '=' || (World.isDoor(at(x, y)) && at(x, y) !== d);
    const fall = (x, y) => {
      for (; y < HH; y++) {
        if (!pass(x, y)) return null;
        if (isD(x, y)) return { x, y, door: true };
        if (floor(x, y + 1)) return { x, y };
      }
      return null;
    };
    const moves = (x, y) => {
      const out = [];
      for (const s of [-1, 1]) if (pass(x + s, y)) { const f = fall(x + s, y); if (f) out.push({ ...f, type: 'walk' }); }
      if (at(x, y + 1) === '=') { const f = fall(x, y + 1); if (f) out.push({ ...f, type: 'drop' }); }
      for (let h = 1; h <= JH; h++) {
        if (!pass(x, y - h)) break;
        if (isD(x, y - h)) { out.push({ x, y: y - h, door: true, type: 'jump', h }); break; }
        for (const s of [-1, 1]) for (let k = 1; k <= JX; k++) {
          const nx = x + s * k;
          if (!pass(nx, y - h)) break;
          const f = fall(nx, y - h);
          if (f) out.push({ ...f, type: 'jump', h });
          if (f && f.door) break;
        }
      }
      return out;
    };
    // menor custo (não menor número de movimentos): andar custa 1 por bloco e pular custa caro,
    // então só pula onde precisa (degrau, vão, espinho) ou quando poupa muito caminho (pedido do usuário)
    const cost = m => m.type === 'jump' ? 6 + Math.abs(m.x - m.sx) + m.h : m.type === 'drop' ? 1.5 + (m.y - m.sy) * .1 : 1 + (m.y - m.sy) * .1;
    const key = (x, y) => y * W + x, best = new Map([[key(sx, sy), 0]]), prev = new Map([[key(sx, sy), null]]);
    const heap = [[0, sx, sy, null]];
    const push = it => { heap.push(it); let i = heap.length - 1; while (i > 0) { const j = (i - 1) >> 1; if (heap[j][0] <= heap[i][0]) break; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } } return top; };
    const build = (m, x, y) => { const path = [m]; let k = key(x, y); while (prev.get(k)) { path.unshift(prev.get(k)); k = key(prev.get(k).sx, prev.get(k).sy); } return path; };
    while (heap.length) {
      const [c, x, y, doorMv] = pop();
      if (doorMv) return build(doorMv, doorMv.sx, doorMv.sy);
      if (c > (best.get(key(x, y)) ?? Infinity)) continue;
      if (goal && (x !== sx || y !== sy) && goal(x, y)) return build(prev.get(key(x, y)), prev.get(key(x, y)).sx, prev.get(key(x, y)).sy);
      for (const m of moves(x, y)) {
        m.sx = x; m.sy = y;
        const nc = c + cost(m);
        if (m.door) { push([nc, m.x, m.y, m]); continue; }
        const k = key(m.x, m.y);
        if (nc >= (best.get(k) ?? Infinity)) continue;
        best.set(k, nc); prev.set(k, m); push([nc, m.x, m.y, null]);
      }
    }
    return null;
  },
  // próximo passo da rota (recalculada sempre que pisa numa célula nova)
  walkRoute(p) {
    const w = Game.walk, d = this.doorToward(World.id, w.id);
    if (!d) return null;
    this.openDoor = d;
    if (++this.walkT > 60 * 45) { Game.travel(w.id, false, w.d); return null; } // não achou o caminho a tempo: viaja direto
    if (p.onGround) {
      const sx = Math.floor(p.cx / T), sy = Math.floor((p.y + p.h - 1) / T), r = this.route;
      if (!r || r.d !== d || r.sx !== sx || r.sy !== sy || Game.frame - r.f > 30) {
        const path = this.pathTo(d, sx, sy);
        if (!path) { Game.travel(w.id, false, w.d); return null; } // sem caminho a pé (ex.: falta habilidade): viaja direto
        // vários passos seguidos andando no mesmo nível viram um só
        let i = 0; while (path[i].type === 'walk' && !path[i].door && path[i + 1] && path[i + 1].type === 'walk' && path[i + 1].y === path[i].y && path[i].y === sy) i++;
        this.route = { d, sx, sy, f: Game.frame, mv: path[i] };
      }
    }
    const m = this.route && this.route.mv;
    return m ? { x: m.x * T + 8, y: m.y * T + 8, mv: m } : null;
  },
  homeT: 0, hroute: null, highT: 0,
  homeRoute(p) {
    this.homeT--;
    const sp = Game.spawnPoint; if (!sp) { this.homeT = 0; return null; }
    const gx = Math.floor((sp.x + 5) / T), gy = Math.floor((sp.y + 13) / T);
    const goal = (x, y) => y === gy && Math.abs(x - gx) <= 6;
    if (p.onGround) {
      const sx = Math.floor(p.cx / T), sy = Math.floor((p.y + p.h - 1) / T), r = this.hroute;
      if (goal(sx, sy) || sy > gy) { this.homeT = 0; this.stuck = 0; return null; } // chegou: volta a caçar
      if (!r || r.sx !== sx || r.sy !== sy || Game.frame - r.f > 30) {
        const path = this.pathTo(null, sx, sy, goal);
        if (!path) { this.homeT = 0; return null; }
        let i = 0; while (path[i].type === 'walk' && path[i + 1] && path[i + 1].type === 'walk' && path[i + 1].y === path[i].y && path[i].y === sy) i++;
        this.hroute = { sx, sy, f: Game.frame, mv: path[i] };
      }
    }
    const m = this.hroute && this.hroute.mv;
    return m ? { x: m.x * T + 8, y: m.y * T + 8, mv: m } : null;
  },
  walkSteer(p, tgt, dir, H, jump) {
    const m = tgt.mv, c = this.c;
    if (m.type === 'drop') { if (p.onGround) { H('down'); c.hit.add('jump'); } return 0; }
    if (m.type === 'jump') {
      if (p.onGround && p.vy >= 0) jump(20);
      // sobe reto até a altura do pulo e só então vai para o lado (não bate na quina de cima)
      if (p.y + p.h > (m.sy - m.h + 1) * T + 2 && !m.door) dir = 0;
      if (m.h > 3 && !p.onGround && p.vy > -1 && S.abilities.double && p.canDouble) { c.hit.add('jump'); c.held.add('jump'); this.jumpT = 14; }
    }
    return dir;
  },

  // ataca se algum golpe (frente, costas, cima, baixo) alcançar um inimigo
  // quantos quadros faltam (estimativa conservadora) até o chefe conseguir acertar de novo
  bossWindow(b) {
    const t = b.t, ph2 = b.ph2, AIR = 26; // tempo mínimo de voo de um salto
    if (b.state === 'sleep' || b.state === 'roar') return 999;
    if (b.kind === 'guardiao') {
      const idle = ph2 ? 26 : 44;
      if (b.state === 'stun') return (ph2 ? 30 : 50) - t + idle + AIR;
      if (b.state === 'recover') return ph2 ? (18 - t) + AIR : (30 - t) + idle + AIR;
      if (b.state === 'idle') return idle - t + AIR;
      return 0;
    }
    if (b.kind === 'grilo') {
      const idle = ph2 ? 24 : 40;
      if (b.state === 'stun') return (ph2 ? 28 : 46) - t + idle + AIR;
      if (b.state === 'recover') return ph2 ? (18 - t) + AIR : (30 - t) + idle + AIR;
      if (b.state === 'idle') return idle - t + AIR;
      if (b.state === 'summon') return 44 - t + idle;
      return 0;
    }
    if (b.flier && b.cfg) {
      const hover = b.c('hover'), tele = b.c('tele');
      if (b.state === 'rest') return b.c('rest') - t + 40 + hover + tele;
      if (b.state === 'rise') return 30 + hover + tele;
      if (b.state === 'hover') return hover - t + tele;
      return 0;
    }
    if (b.kind === 'tarasca') {
      const walk = ph2 ? 40 : 56, rec = ph2 ? 22 : 34;
      if (b.state === 'stun') return (ph2 ? 34 : 50) - t + rec + walk + 20;
      if (b.state === 'recover') return rec - t + walk + 20;
      if (b.state === 'walk') return walk - t + 20;
      return 0;
    }
    if (b.kind === 'colosso') {
      const walk = ph2 ? 44 : 60;
      if (b.state === 'recover') return (ph2 ? 22 : 36) - t + walk + 20;
      if (b.state === 'walk') return walk - t + 20;
      return 0;
    }
    if (b.kind === 'rainha') {
      const hover = ph2 ? 70 : 100, tele = ph2 ? 22 : 32;
      if (b.state === 'rest') return (ph2 ? 40 : 60) - t + 40 + hover + tele;
      if (b.state === 'rise') return 30 + hover + tele;
      if (b.state === 'hover') return hover - t + tele;
      return 0;
    }
    if (b.kind === 'raiz') {
      const walk = ph2 ? 50 : 70;
      if (b.state === 'recover') return (ph2 ? 24 : 40) - t + walk + 24;
      if (b.state === 'walk') return walk - t + 24;
      return 0;
    }
    return 0;
  },

  attackIfPossible(p, foes, H) {
    if (p.atkCD > 0 || p.dashT) return false;
    if (Cls.ranged() && Cls.canShoot()) return this.shootIfPossible(p, foes, H);
    // golpe para frente empurra para trás: não ataca de costas para espinhos
    const risky = f => { const bx = f > 0 ? p.x - 22 : p.x + p.w + 22; const foot = Math.floor((p.y + p.h - 1) / T);
      for (let ty = foot; ty <= foot + 4; ty++) if (World.at(Math.floor(bx / T), ty) === '^' || World.at(Math.floor((p.x + (f > 0 ? -8 : p.w + 8)) / T), ty) === '^') return true; return false; };
    for (const e of foes) {
      if (e.dead || e.untargetable) continue;
      const eb = { x: e.x - 2 + e.vx * 3, y: e.y - 2 + e.vy * 3, w: e.w + 4, h: e.h + 4 };
      // segura só a direção do golpe (o golpe novo vira o personagem para o lado segurado)
      const aim = f => { this.c.held.delete('left'); this.c.held.delete('right'); H(f > 0 ? 'right' : 'left'); this.c.hit.add('attack'); return true; };
      // em cima do inimigo: golpe para baixo primeiro (sem ficar virando de um lado para o outro)
      if (!p.onGround && p.y + p.h <= e.y + 8 && overlap(p.boxFor('down'), eb)) { this.c.held.delete('left'); this.c.held.delete('right'); H('down'); this.c.hit.add('attack'); return true; }
      const ahead = Math.abs(e.cx - p.cx) < 8 ? p.facing : Math.sign(e.cx - p.cx);
      if (overlap(p.boxFor('fwd', ahead), eb) && !risky(ahead)) return aim(ahead);
      if (overlap(p.boxFor('fwd', -ahead), eb) && !risky(-ahead)) return aim(-ahead);
      if (overlap(p.boxFor('up'), eb)) { H('up'); this.c.hit.add('attack'); return true; }
      if (!p.onGround && overlap(p.boxFor('down'), eb)) { H('down'); this.c.hit.add('attack'); return true; }
    }
    return false;
  },

  // Arqueiro/Mago: atira no inimigo mais próximo em linha (sem virar no meio de uma esquiva)
  shootIfPossible(p, foes, H) {
    const t = Cls.target(p, foes);
    if (!t) return false;
    const c = this.c, horiz = c.held.has('left') ? -1 : c.held.has('right') ? 1 : 0;
    if (t.up) { H('up'); c.hit.add('attack'); return true; }
    if (horiz && horiz !== t.dir) return false;
    H(t.dir > 0 ? 'right' : 'left'); c.hit.add('attack'); return true;
  },
  // posição para quem ataca de longe: retorna a direção de movimento (ou null = usar a lógica normal)
  rangedMove(p, e, dx, dy, H, jump) {
    const adx = Math.abs(dx), gap = adx - (e.w / 2 + p.w / 2);
    const lined = !!Cls.target(p, [e]);
    if (e.isBoss) {
      let dir;
      if (e.flier && e.state !== 'rest') {
        let away = -Math.sign(dx) || 1;
        const room = away < 0 ? p.cx - 2 * T : (World.w - 2) * T - p.cx;
        if (room < 20) away = -away;
        dir = adx < 50 ? away : adx > 120 ? Math.sign(dx) : 0;
      } else {
        const away = -Math.sign(dx) || 1;
        const wallBehind = World.isSolid(Math.floor((p.cx + away * 14) / T), Math.floor((p.y + p.h - 1) / T));
        if (gap < 46) { if (wallBehind) { dir = -away; if (gap < 20) jump(20); } else dir = away; }
        else if (gap > 140 || !lined) dir = Math.sign(dx);
        else dir = 0;
      }
      if (this.attackIfPossible(p, Game.enemies.filter(m => !m.dead), H)) return 0;
      return dir;
    }
    // bicho perto (a partir de um só): recua para manter distância e segue atirando
    // a cada recarga, em vez de deixar encostar (pedido do usuário)
    const kite = this.kite(p, H, jump);
    this.kiting = kite !== null && kite !== 0;
    if (kite !== null) return kite;
    if (this.attackIfPossible(p, [e], H)) return 0;
    if (lined) return 0; // em linha: espera a recarga parado
    // monstro logo abaixo, colado num degrau (ex.: pedras do Pântano): a pedra tapa o tiro,
    // então desce do degrau para o lado dele em vez de ficar parado na beirada
    if (p.onGround && e.y + e.h > p.y + p.h + 6 && adx < 3 * T) return Math.sign(dx) || p.facing;
    return null;
  },

  kiteT: 0, hopDir: 0, holdT: 0, kiteDir: 0, hopCD: 0, stayT: 0,
  KITE_NEAR: 70, KITE_FAR: 105, // começa a recuar com um bicho a menos de NEAR px e só para quando todos passam de FAR
  kite(p, H, jump) {
    if (this.hopCD > 0) this.hopCD--;
    // pulando por cima do grupo: mantém a direção até pousar
    if (this.hopDir) {
      if (!p.onGround || this.jumpT > 0) {
        // no alto do pulo por cima deles, usa o pulo duplo para passar
        if (this.hopDbl && !p.onGround && p.vy > -1 && p.canDouble) { this.c.hit.add('jump'); this.c.held.add('jump'); this.jumpT = 14; this.hopDbl = false; }
        return this.hopDir;
      }
      this.hopDir = 0;
    }
    const foes = Game.enemies.filter(m => !m.dead && !m.untargetable && !m.isBoss && Math.abs(m.cy - p.cy) < 30);
    // um bicho que dá para acertar chegando perto, ou qualquer um quase encostando
    if (foes.some(m => { const d = Math.abs(m.cx - p.cx); return d < 32 || (d < this.KITE_NEAR && Cls.target(p, [m])); })) this.kiteT = 120;
    if (this.kiteT <= 0) return null;
    this.kiteT--;
    const close = foes.filter(m => Math.abs(m.cx - p.cx) < this.KITE_FAR);
    if (!close.length) { this.kiteT = 0; this.kiteDir = 0; return null; } // já abriu distância: volta a atirar parado
    // recarga pronta: atira no mais próximo em linha (vira para ele só neste quadro)
    if (p.atkCD === 0 && Cls.canShoot() && this.attackIfPossible(p, close, H)) return 0;
    const avg = close.reduce((t, m) => t + m.cx, 0) / close.length;
    let away = Math.sign(p.cx - avg) || -p.facing;
    // distância até o bicho mais perto de cada lado (inclusive os que ainda vêm chegando)
    const side = d => { let b = Infinity; for (const m of foes) { const k = (m.cx - p.cx) * d; if (k > 0) b = Math.min(b, k - m.w / 2); } return b; };
    const hold = () => (p.atkCD === 0 && Cls.canShoot() && this.attackIfPossible(p, foes, H)) ? 0 : 0;
    const foot = Math.floor((p.y + p.h - 1) / T);
    const blocked = d => {
      for (const k of [10, 24]) {
        const ax = Math.floor((p.cx + d * k) / T);
        if (World.isSolid(ax, foot) || World.isSolid(ax, foot - 1) || this.pitAt(ax, foot + 1) || World.at(ax, foot) === '^' || World.at(ax, foot + 1) === '^') return true;
      }
      return false;
    };
    // bichos dos dois lados: mantém o lado que já escolheu enquanto ele estiver livre
    // (senão a média troca a cada quadro e o boneco fica chacoalhando no lugar)
    if (this.kiteDir && this.kiteDir !== away && side(this.kiteDir) >= 44 && !blocked(this.kiteDir)) away = this.kiteDir;
    // tem bicho logo no caminho da fuga: foge para o outro lado se lá houver mais espaço; senão fica e atira
    let squeezed = false;
    if (side(away) < 44) {
      if (side(-away) > Math.max(44, side(away))) away = -away;
      else squeezed = true; // não anda para dentro do bicho de trás
    }
    this.kiteDir = away;
    // encurralado (parede, buraco, espinho, degrau alto ou bicho dos dois lados): fica e atira. Só pula por cima
    // se der para pousar longe de todos e não tiver pulado há pouco (sem ficar pulando de um lado para o outro)
    const drop = d => { const ax = Math.floor((p.cx + d * 14) / T); return !World.isSolid(ax, foot + 1) && !World.isOneWay(ax, foot + 1) && !World.isSolid(ax, foot + 2) && !World.isOneWay(ax, foot + 2); };
    const wallBack = blocked(away) || drop(away);
    if (squeezed || wallBack) {
      // sem alvo na mira para segurar a posição: deixa a lógica normal levar até o bicho
      const stay = () => { if (hold() === 0 && (p.atkT > 0 || Cls.target(p, foes))) { this.stayT = 0; return 0; } if (++this.stayT < 90) return 0; this.stayT = 0; this.kiteT = 0; return null; };
      if (!p.onGround || this.hopCD > 0) return stay();
      // pula por cima do bicho que está mais perto (parede atrás: o da frente; espremido: o de trás)
      const hop = wallBack ? -away : away;
      if (blocked(hop)) return stay();
      // o pulo (com o duplo) vai longe: confere o lugar de pouso de verdade, longe de todos os bichos
      const dbl = !!S.abilities.double, reach = dbl ? 112 : 64, land = p.cx + hop * reach;
      const near = Game.enemies.filter(m => !m.dead && !m.untargetable && Math.abs(m.cy - p.cy) < 60);
      const crowd = near.some(m => Math.abs(m.cx - land) < 32 + m.w / 2);
      const lx = Math.floor(land / T);
      if (crowd || World.isSolid(lx, foot) || this.pitAt(lx, foot + 1)) return stay();
      away = hop; jump(20); this.hopDir = away; this.hopCD = 150; this.hopDbl = dbl;
    }
    return away;
  },

  // pula paredes, buracos e espinhos no caminho
  navigate(p, dir, dx, dy, kind, jump) {
    const foot = Math.floor((p.y + p.h - 1) / T);
    const ahead = Math.floor((dir > 0 ? p.x + p.w + 5 : p.x - 5) / T);
    if (p.onGround) {
      const wall = World.isSolid(ahead, foot) || World.isSolid(ahead, foot - 1);
      const gap = !World.isSolid(ahead, foot + 1) && !World.isOneWay(ahead, foot + 1);
      let spikes = false;
      for (let k = 0; k < 3; k++) {
        const sx = Math.floor((dir > 0 ? p.x + p.w + 2 + k * 8 : p.x - 2 - k * 8) / T);
        if (World.at(sx, foot) === '^' || World.at(sx, foot + 1) === '^') spikes = true;
      }
      // inimigo um degrau abaixo (centro ~16 px mais baixo) também conta: desce em vez de pular o vão
      const targetBelow = dy > (kind === 'enemy' ? 12 : 20) && !this.pitAt(ahead, foot + 1);
      const targetAbove = dy < -28 && Math.abs(dx) < 60 && kind !== 'enemy';
      if (wall || spikes || (gap && !targetBelow && !this.kiting) || targetAbove) jump(20);
    } else {
      // no ar perto de espinhos: se a queda já é segura, não faz nada;
      // senão usa o pulo duplo; o dash só se ele garantir a travessia
      let danger = false;
      for (let k = 0; k < 6; k++) {
        const sx = Math.floor((p.cx + dir * k * 12) / T);
        for (let ty = foot; ty <= foot + 4; ty++) if (World.at(sx, ty) === '^') danger = true;
      }
      if (this.pitBelow(p)) danger = true;
      if (!danger || this.landsSafe(p, dir)) return;
      if (S.abilities.double && p.canDouble && p.vy > -1) { this.c.hit.add('jump'); this.c.held.add('jump'); this.jumpT = 14; return; }
      if (S.abilities.dash && p.airDash && p.dashCD === 0 && p.vy > -1) {
        const after = { x: p.x + dir * DASH_SPD * DASH_T, y: p.y, vy: 0, w: p.w, h: p.h };
        if (this.landsSafe(after, dir)) this.c.hit.add('dash');
      }
    }
  },

  // simula o resto do salto andando na direção d e diz se cai longe dos espinhos
  landsSafe(p, d) {
    let x = p.x, y = p.y, vy = p.vy;
    for (let i = 0; i < 90; i++) {
      vy = Math.min(vy + GRAV, MAXFALL);
      const nx = x + d * RUN;
      const tx0 = Math.floor(nx / T), tx1 = Math.floor((nx + p.w - .01) / T), ty = Math.floor((y + p.h / 2) / T);
      if (!World.isSolid(tx0, ty) && !World.isSolid(tx1, ty)) x = nx;
      y += vy;
      const fy = Math.floor((y + p.h - .01) / T);
      const a = Math.floor(x / T), b = Math.floor((x + p.w - .01) / T);
      for (let tx = Math.floor((x - 4) / T); tx <= Math.floor((x + p.w + 4) / T); tx++) if (World.at(tx, fy) === '^' && (y + p.h) > fy * T + 4) return false;
      for (let tx = a; tx <= b; tx++) if (this.isPit(World.at(tx, fy))) return false;
      for (let tx = a; tx <= b; tx++) if (vy > 0 && (World.isSolid(tx, fy) || World.isOneWay(tx, fy))) return true;
    }
    return true;
  },

  // buraco que leva a outra sala (porta no fundo do mapa, ex.: Trilha das Raízes → Abismo)
  isPit(t) { return t >= '0' && t <= '9'; },
  pitAt(tx, ty) {
    for (let y = ty; y < World.h; y++) {
      const t = World.at(tx, y);
      if (this.isPit(t)) return y >= World.h - 2;
      if (World.isSolid(tx, y) || World.isOneWay(tx, y)) return false;
    }
    return false;
  },
  pitBelow(p) {
    const foot = Math.floor((p.y + p.h - 1) / T);
    for (const x of [p.x + 1, p.cx, p.x + p.w - 1]) if (this.pitAt(Math.floor(x / T), foot)) return true;
    return false;
  },
  spikesBelow(p) {
    const foot = Math.floor((p.y + p.h - 1) / T);
    for (const x of [p.x - 6, p.cx, p.x + p.w + 6]) {
      const tx = Math.floor(x / T);
      for (let ty = foot; ty <= foot + 5; ty++) {
        const t = World.at(tx, ty);
        if (t === '^') return true;
        if (t === '#') break;
      }
    }
    return false;
  },

  // evita alvos do outro lado de fileiras de espinhos largas demais sem dash
  reachable(p, tx, ty) {
    if (S.abilities.dash) return true;
    const foot = Math.floor((p.y + p.h - 1) / T);
    const x0 = Math.floor(Math.min(p.cx, tx) / T), x1 = Math.floor(Math.max(p.cx, tx) / T);
    for (let ty2 = foot; ty2 <= foot + 2; ty2++) {
      let run = 0;
      for (let x = x0; x <= x1; x++) {
        if (World.at(x, ty2) === '^') { if (++run >= 5) return false; } else run = 0;
      }
    }
    return true;
  },

  // esquivas de ataques de chefes; retorna true se assumiu o movimento
  dodge(p, H, jump) {
    const b = Game.boss;
    // Rainha: no aviso (tele) escolhe UMA direção, a com mais espaço, e mantém até o fim do mergulho.
    // Ela trava o alvo onde o personagem está no fim do aviso, então quem continua correndo escapa.
    if (b && !b.dead && b.flier && (b.state === 'tele' || b.state === 'swoop')) {
      if (this.qDir == null) {
        const left = p.cx - 2 * T, right = (World.w - 2) * T - p.cx;
        this.qDir = right > left ? 1 : -1;
      }
      H(this.qDir > 0 ? 'right' : 'left'); this.jumpT = 0; return true;
    } else this.qDir = null;
    // muralha de raízes: nasce colada no corpo da Raiz; pula logo antes de ela subir e deixa passar por baixo
    if (b && !b.dead && b.state === 'slamWind') {
      const gap = Math.abs(b.cx - p.cx) - (b.w + p.w) / 2;
      if (gap < 40) {
        if (b.t >= (b.kind === 'colosso' || b.kind === 'tarasca' ? 19 : 17) && p.onGround) jump(20);
        return true;
      }
    }
    // salto do Guardião: prevê onde ele cai e sai da área (ou passa por baixo se estiver encurralado)
    if (b && !b.dead && b.state === 'leap') {
      const landX = b.cx + b.vx * 18;
      let away = p.cx < landX ? -1 : 1;
      const room = away < 0 ? p.cx - 2 * T : (World.w - 2) * T - p.cx;
      if (room < 36) away = -away;
      if (Math.abs(landX - p.cx) < 80) {
        this.jumpT = 0;
        H(away > 0 ? 'right' : 'left');
        return true;
      }
    }
    for (const pr of Game.projectiles) {
      if (pr.dead) continue;
      const pcx = pr.x + pr.w / 2, dx = pcx - p.cx;
      if (pr.kind === 'wave' && Math.sign(pr.vx) === -Math.sign(dx)) {
        // onda vindo: espera parado e pula na hora certa (considera a velocidade de aproximação)
        const gap = Math.abs(dx) - (pr.w + p.w) / 2;
        const above = pr.y + pr.h < p.y + p.h - 6; // onda numa plataforma acima: passa por cima, não pule
        if (above && gap < 50 && gap > -12) { this.jumpT = 0; return true; }
        if (!above && gap < 70 && gap > -4) {
          if (p.onGround && gap < Math.abs(pr.vx) * 7 + 4) jump(20);
          return true;
        }
      }
      if ((pr.kind === 'spore' || pr.kind === 'thorn') && pr.y < p.y && pr.y > p.y - 90 && Math.abs(dx) < 16) {
        H(dx > 0 ? 'left' : 'right'); return true;
      }
      // margem maior depois que já começou a fugir deste tremor (evita o vai-e-vem na borda)
      if (pr.kind === 'zone' && Math.abs(dx) < pr.w / 2 + (this.zoneRef === pr ? 26 : 10)) {
        // corre para o lado com mais espaço
        const left = p.cx - 2 * T, right = (World.w - 2) * T - p.cx;
        // decide o lado uma vez por tremor (antes recalculava a cada quadro e ficava indo e voltando)
        if (this.zoneRef !== pr) { this.zoneRef = pr; this.zoneAway = null; }
        let away = this.zoneAway || ((pr.locked || pr.active) ? (dx > 0 ? -1 : 1) : (right > left ? 1 : -1));
        // chefe de corpo presente (Colosso): nunca foge do tremor correndo para dentro dele
        if (b && !b.dead && !b.noContact && !b.ghost) {
          const bd = b.cx - p.cx;
          if (Math.sign(bd) === away && Math.abs(bd) < b.w / 2 + 60) {
            const room = -away < 0 ? p.cx - 2 * T : (World.w - 2) * T - p.cx;
            if (room > 30) away = -away;
            else if (!p.onGround && S.abilities.double && p.canDouble && p.vy > 0) { this.c.hit.add('jump'); H('jump'); this.jumpT = 14; }
            else if (p.onGround && Math.abs(bd) < b.w / 2 + 30) jump(20);
          }
        }
        this.zoneAway = away;
        H(away > 0 ? 'right' : 'left');
        if (p.onGround && World.isSolid(Math.floor((p.cx + away * 12) / T), Math.floor((p.y + p.h - 1) / T))) jump(20);
        return true;
      }
    }
    if (b && !b.dead) {
      const dx = b.cx - p.cx;
      if (b.state === 'charge' && Math.sign(b.vx) === -Math.sign(dx)) {
        // investida: espera e pula quando ele estiver perto (antes pulava cedo demais e caía na frente)
        const gap = Math.abs(dx) - (b.w + p.w) / 2;
        if (b.y + b.h < p.y + p.h - 6) { if (gap < 60) { this.jumpT = 0; return true; } } // investida numa plataforma acima
        else if (gap < 140) {
          if (p.onGround && gap < Math.abs(b.vx) * 9 + 6) jump(20);
          if (!p.onGround && S.abilities.double && p.canDouble && p.vy > 0) { this.c.hit.add('jump'); H('jump'); this.jumpT = 14; }
          return true;
        }
      }
      if (b.state === 'windup' && Math.abs(dx) < 50) { H(dx > 0 ? 'left' : 'right'); return true; }
      // (salto tratado no início)
      if (b.state === 'emerge' && Math.abs(dx) < 44) { H(dx > 0 ? 'left' : 'right'); return true; }
    }
    return false;
  },
};
