'use strict';
// ============================================================
//  Ícones em pixel art (Etapa 5). Troca os emojis da interface por
//  ícones desenhados em grade, com contorno escuro como nos heróis.
//  Os textos do jogo continuam com os emojis: a troca acontece só
//  na tela (um observador olha o que a interface escreve).
//  Emoji sem ícone aqui continua aparecendo como emoji.
//  Para voltar ao visual antigo, tire a tag deste arquivo do index.html.
// ============================================================

const Icons = {
  PAL: {
    K: '#1a1410', W: '#fff8e8', E: '#e9e1cf', e: '#a89878',
    Y: '#ffd860', O: '#c88a2a', o: '#7a4a12',
    G: '#6fc040', L: '#b4ec78', g: '#2f6a24',
    B: '#9a6430', b: '#5a3a1a',
    S: '#d4dce8', s: '#7a8698', a: '#3a3a48', A: '#9a9aae',
    R: '#e8483a', r: '#8a1a10',
    C: '#7fe8ff', c: '#2a8ab8',
    P: '#b07aff', p: '#5a2a9a',
    F: '#ff9a20', H: '#5ae070',
  },
  OUT: '#120c08',
  // grades 12x12 (linhas menores são completadas com vazio)
  ART: {
    tree: ['.....G......', '....GLG.....', '...GGLGG....', '....GgGG....', '...GGLGGG...', '..GGGgGGGG..', '....GgGGG...', '..GGGLGGGGG.', '.GGGgGgGGgG.', '.....bB.....', '.....bB.....', '....bbBb....'],
    skull: ['...EEEEEE...', '..EEEEEEEE..', '.EEWEEEEEEE.', '.EEEEEEEEEe.', '.EaaaEEaaaE.', '.EaaaEEaaaE.', '.eEEEaaEEEe.', '..eEEEEEEe..', '...EaEaEa...', '...EEEEEE...', '....eeee....'],
    ring: ['.....CW.....', '....CWCc....', '.....cc.....', '....YYYY....', '...YO..OY...', '..YO....OY..', '..Y......O..', '..Y......O..', '..YO....OO..', '...YO..Oo...', '....OOoo....'],
    potion: ['....bBBb....', '....bBBb....', '.....EE.....', '.....EE.....', '....E..E....', '...ERRRRE...', '..ERRWRRRE..', '..ERWRRRRE..', '..ERRRRRrE..', '..ErRRRrrE..', '...ErrrrE...', '....EEEE....'],
    hammer: ['.sSSSSSSs...', '.SWSSSSSSs..', '.sSSSSSSSs..', '..ss.Bs.....', '.....Bb.....', '.....Bb.....', '.....Bb.....', '.....Bb.....', '.....Bb.....', '.....Bb.....', '.....bb.....'],
    sword: ['..........SW', '.........SWs', '........SWs.', '.......SWs..', '......SWs...', '..O..SWs....', '...OSWs.....', '....Os......', '...bOO......', '..bb..O.....', '.bb.........', 'YY..........'],
    scroll: ['.eEEEEEEEEe.', '..EeeeeeeE..', '..EEEEEEEE..', '..EeeeeeEE..', '..EEEEEEEE..', '..EeeeeeeE..', '..EEEEEEEE..', '..EeeeEEEE..', '..EEEEEEEE..', '..EEEEEERE..', '.eEEEEERrEe.', '..eeeeeeee..'],
    bars: ['............', '........HH..', '........HL..', '........HL..', '....HH..HL..', '....HL..HL..', '....HL..HL..', 'HH..HL..HL..', 'HL..HL..HL..', 'HL..HL..HL..', 'gg..gg..gg..', 'aaaaaaaaaaaa'],
    pack: ['....bbbb....', '...b....b...', '..BBBBBBBB..', '.BBBBBBBBBB.', '.BbbbbbbbbB.', '.BBBBYBBBBB.', '.BBBBOBBBBB.', '.BBBBBBBBBB.', '.BbBBBBBBbB.', '.BbBBBBBBbB.', '.BBBBBBBBBB.', '..bbbbbbbb..'],
    map: ['............', 'EEEeEEEeEEE.', 'EGGeEEEeEEE.', 'EGEeEERe.GE.', 'EEEeEEReEGE.', 'EEReRRReEEE.', 'EEEeEEEeEGE.', 'EGEeEEEeGGE.', 'EGGeEEEeEEE.', 'eeeeeeeeeee.'],
    lens: ['...aaaa.....', '..aCCWWa....', '.aCCCCWWa...', '.aCCCCCCa...', '.aCCCCCCa...', '.acCCCCCa...', '..accCCa....', '...aaaaBb...', '.......BBb..', '........BBb.', '.........Bb.'],
    book: ['..pPPPPPPPE.', '..pPPPPPPPE.', '..pPYYYYPPE.', '..pPYOOYPPE.', '..pPYYYYPPE.', '..pPPPPPPPE.', '..pPPPPPPPE.', '..pPPPPPPPE.', '..pPPPPPPPE.', '..ppppppppE.', '...EEEEEEEE.'],
    bookblue: ['..cCCCCCCCE.', '..cCCCCCCCE.', '..cCWWWWCCE.', '..cCWCCWCCE.', '..cCWWWWCCE.', '..cCCCCCCCE.', '..cCCCCCCCE.', '..cCCCCCCCE.', '..cCCCCCCCE.', '..ccccccccE.', '...EEEEEEEE.'],
    cog: ['.....SS.....', '..s.SSSS.s..', '..sSSSSSSs..', '...SSssSS...', '.SSSs..sSSS.', '.SSs....sSS.', '.SSs....sSs.', '.SSSs..sSSs.', '...SSssSs...', '..sSSSSSss..', '..s.SSss.s..', '.....ss.....'],
    sound: ['............', '.....S......', '....SS...W..', '.SSSSS.W..W.', '.SSSSS..W.W.', '.SSSSS..W.W.', '.sssss.W..W.', '....ss...W..', '.....s......'],
    mute: ['............', '.....S......', '....SS......', '.SSSSS.R..R.', '.SSSSS..RR..', '.SSSSS..RR..', '.sssss.R..R.', '....ss......', '.....s......'],
    lock: ['...ssss.....', '..s....s....', '..s....s....', '..s....s....', '.YYYYYYYY...', '.YOOOOOOY...', '.YOOKKOOY...', '.YOOKKOOY...', '.YOOOKOOY...', '.ooooooooo..'],
    unlock: ['......ssss..', '.....s....s.', '.....s....s.', '.....s......', '.YYYYYYYY...', '.YOOOOOOY...', '.YOOKKOOY...', '.YOOKKOOY...', '.YOOOKOOY...', '.ooooooooo..'],
    armor: ['..ss....ss..', '.sSSs..sSSs.', '.sSSSSSSSSs.', '..sSSSSSSs..', '..sSSWSSSs..', '..sSSWSSSs..', '..sSSSSSSs..', '..sSSSSSSs..', '..sOOOOOOs..', '..ssssssss..'],
    shield: ['.sSSSSSSSSs.', '.sSWSRRSSSs.', '.sSSSRRSSSs.', '.sSRRRRRRSs.', '.sSSSRRSSSs.', '..sSSRRSSs..', '..sSSSSSSs..', '...sSSSSs...', '....sSSs....', '.....ss.....'],
    cape: ['..rRRRRRRr..', '..RRYRRYRR..', '.rRRRRRRRRr.', '.RRRRrRRRRR.', '.RRRRrRRRRR.', 'rRRRRrRRRRRr', 'RRRRrRRrRRRR', 'RRRrRRRRrRRR', 'RRr.RRRR.rRR', 'Rr...RR...rR'],
    fire: ['.....F......', '....FF......', '....FYF..F..', '...FYYF.FF..', '..FFYWYFYF..', '..FYWWYYFF..', '.FFYWWWYYF..', '.FYWWWWWYF..', '.FYYWWWYYF..', '..FFYYYYF...', '...FFFFF....'],
    ice: ['.....C......', '...C.C.C....', '....CWC.....', '.C..CWC..C..', '..CCWWWCC...', 'CCWWWWWWWCC.', '..CCWWWCC...', '.C..CWC..C..', '....CWC.....', '...C.C.C....', '.....C......'],
    bolt: ['.......YY...', '......YYO...', '.....YYO....', '....YYO.....', '...YYYYYY...', '......YYO...', '.....YYO....', '....YYO.....', '...YO.......', '..YO........'],
    dark: ['....pppp....', '..ppPPPPpp..', '.pPPPPPPPPp.', '.pPPPWPPPPp.', 'pPPPWPPPPPPp', 'pPPPPPPPPPPp', 'pPPPPPPPPPpp', 'pPPPPPPPPppp', '.pPPPPPPppp.', '.ppPPPPpppp.', '..pppppppp..'],
    spark: ['.....Y......', '.....Y......', '....YWY.....', '..YYWWWYY...', '....YWY.....', '.....Y......', '.....Y...Y..', '........YWY.', '.........Y..'],
    galaxy: ['.....P......', '.....P......', '....PWP.....', '..PPWWWPP...', '....PWP.....', '.....P......', '.....P...C..', '........CWC.', '.........C..'],
    frag: ['....C....', '...CWC...', '..CCWCc..', '.CCCCCcc.', '..cCCcc..', '...ccc...', '....c....'],
    gold: ['....Y....', '....Y....', '...YWY...', 'YYYWWWYYO', '...YWO...', '....O....', '....O....'],
    target: ['..RRRRRR..', '.RWWWWWWR.', 'RWRRRRRRWR', 'RWRWWWWRWR', 'RWRWRRWRWR', 'RWRWRRWRWR', 'RWRWWWWRWR', 'RWRRRRRRWR', '.RWWWWWWR.', '..RRRRRR..'],
    heart: ['.RRR..RRR.', 'RRWRRRRRRR', 'RWRRRRRRRR', 'RRRRRRRRRR', '.RRRRRRRRr', '..RRRRRRr.', '...RRRRr..', '....RRr...', '.....r....'],
    hearth: ['.HHH..HHH.', 'HHWHHHHHHH', 'HWHHHHHHHH', 'HHHHHHHHHH', '.HHHHHHHHg', '..HHHHHHg.', '...HHHHg..', '....HHg...', '.....g....'],
    watch: ['....aa....', '...aYYa...', '..SSSSSS..', '.SEEEEEES.', 'SEEEaEEEES', 'SEEEaEEEES', 'SEEEaaaEES', 'SEEEEEEEES', '.SEEEEEES.', '..SSSSSS..'],
    no: ['..RRRRRR..', '.RR....RR.', 'RRRR....RR', 'R.RRR....R', 'R..RRR...R', 'R...RRR..R', 'R....RRR.R', 'RR....RRRR', '.RR....RR.', '..RRRRRR..'],
    gift: ['...R..R....', '....RR.....', '.YYYRRYYYY.', '.YYYRRYYYY.', '..OOORROOO.', '..YYYRRYYY.', '..YYYRRYYY.', '..YYYRRYYY.', '..OOORROOO.'],
    arm: ['............', '.ss......ss.', 'sSSs....sSSs', 'sSWs....sSWs', 'sSSsssssSSSs', 'sSSSSSSSSSSs', 'sSSsssssSSSs', 'sSSs....sSSs', '.ss......ss.'],
    swirl: ['...cccccc...', '..cCCCCCCc..', '.cCc....cCc.', '.cC..cc..Cc.', '.cC.cCCc.Cc.', '.cC.cWCc.Cc.', '.cC..cCc.Cc.', '.cCc....cCc.', '..cCCCCcCc..', '...ccccCc...'],
    clover: ['...GG..GG...', '..GLGGGLGG..', '..GGGGGGGG..', '...GGggGG...', '.GGGgggGGGG.', 'GLGGggggGLGG', 'GGGGgGGgGGGG', '.GGGG..GGGG.', '......g.....', '.....g......', '....g.......'],
    orb: ['....pppp....', '..ppPPPPpp..', '.pPPWWPPPPp.', '.pPWWPPPPPp.', '.pPPPPPPPPp.', '.pPPPPPPPpp.', '..ppPPPPpp..', '...pppppp...', '..OYYYYYYO..', '..OOOOOOOO..'],
    bow: ['...B........', '..BbE.......', '.Bb..E......', '.B....E.....', 'Bb.....E....', 'B...SSSSSSSW', 'Bb.....E....', '.B....E.....', '.Bb..E......', '..BbE.......', '...B........'],
    leaf: ['.........GG.', '.......GGLG.', '.....GGLLGG.', '....GLLGGG..', '...GLGGGG...', '..GLGGgG....', '..GGGgG.....', '.GGgGG......', '.gGG........', 'g...........'],
    moon: ['....YYYY....', '..YYYO......', '.YYYO.......', '.YYO........', 'YYYO........', 'YYYO........', 'YYYO........', '.YYYO.......', '.YYYYO......', '..YYYYYOO...', '....YYYY....'],
    ghost: ['...EEEE...', '..EEEEEE..', '.EEEEEEEE.', '.EaEEEaEE.', '.EaEEEaEE.', '.EEEEEEEE.', '.EEEEEEEE.', '.EEEEEEEE.', '.EeEEeEEe.', '.e..e..e..'],
    // inventário
    boot: ['....bBBb....', '....bBBb....', '....bBBb....', '....bBBb....', '....bBBb....', '....bBBbb...', '...bBBBBBb..', '..bBBBBBBBb.', '..bBBBBBBBBb', '..bbbbbbbbbb', '..aaaaaaaaaa'],
    crystal: ['.....CW.....', '....CWCc....', '...CWCCCc...', '..CWCCCCcc..', '..CCCCCCcc..', '..cCCCCCcc..', '...cCCCcc...', '....cCcc....', '.....cc.....'],
    chest: ['..bbbbbbbb..', '.bBBBBBBBBb.', '.bBOOOOOOBb.', '.bbbbYYbbbb.', '.bBBBYoBBBb.', '.bBBBBBBBBb.', '.bBOOOOOOBb.', '.bbbbbbbbbb.'],
    quiver: ['.......s.W..', '......s.W.s.', '.....sWs.s..', '....bBbs....', '...bBBb.....', '..bBBb......', '.bBOBb......', '.bBBb.......', 'bBOb........', 'bBb.........', 'bb..........'],
    star: ['.....YY.....', '.....YY.....', '....YYYY....', 'YYYYYWYYYYYY', '.YYYYYYYYYY.', '..YYYYYYYY..', '..YYYYOYYY..', '.YYYO..OYYY.', '.YYO....OYY.', '.YO......OY.'],
  },
  // emoji → ícone (variações com e sem o seletor ️)
  MAP: {
    '🌲': 'tree', '💀': 'skull', '💍': 'ring', '🛒': 'potion', '⚒': 'hammer', '⚔': 'sword', '🗡': 'sword',
    '📜': 'scroll', '📈': 'bars', '🎒': 'pack', '🗺': 'map', '📊': 'lens', '📖': 'book', '📘': 'bookblue', '⚙': 'cog',
    '🔊': 'sound', '🔇': 'mute', '🔒': 'lock', '🔓': 'unlock', '🥋': 'armor', '🛡': 'shield', '🧣': 'cape',
    '🔥': 'fire', '❄': 'ice', '⚡': 'bolt', '🌑': 'dark', '✨': 'spark', '🌌': 'galaxy', '◆': 'frag', '✦': 'gold',
    '🎯': 'target', '❤': 'heart', '💚': 'hearth', '⏱': 'watch', '🚫': 'no', '🎁': 'gift', '👻': 'ghost',
    '💪': 'arm', '🌀': 'swirl', '🍀': 'clover', '🔮': 'orb', '🏹': 'bow', '🍃': 'leaf', '🌙': 'moon',
  },
  url: {},
  // over: troca de cores da paleta só para este desenho (ex.: a pedra do anel na cor do elemento)
  build(name, over) {
    const key = over ? name + '|' + Object.entries(over).join(',') : name;
    if (this.url[key]) return this.url[key];
    const rows = this.ART[name], h = rows.length, w = Math.max(...rows.map(r => r.length));
    const W = w + 2, H = h + 2, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'), solid = new Uint8Array(W * H);
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      const col = (over && over[ch]) || this.PAL[ch]; if (!col) return;
      g.fillStyle = col; g.fillRect(x + 1, y + 1, 1, 1); solid[(y + 1) * W + x + 1] = 1;
    }));
    // contorno escuro em volta de tudo, como nos sprites dos heróis
    g.fillStyle = this.OUT;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (solid[y * W + x]) continue;
      if ((x > 0 && solid[y * W + x - 1]) || (x < W - 1 && solid[y * W + x + 1]) || (y > 0 && solid[(y - 1) * W + x]) || (y < H - 1 && solid[(y + 1) * W + x])) g.fillRect(x, y, 1, 1);
    }
    return (this.url[key] = { src: cv.toDataURL(), w: W, h: H });
  },
  // anel da barra de skill: a pedra muda de cor conforme o elemento do anel equipado (C = pedra, c = sombra, W = brilho)
  GEM: {
    fogo: { C: '#ff3a2a', c: '#a01818', W: '#ffd0b0' },
    eletrico: { C: '#ffe040', c: '#b08a00', W: '#fffbe0' },
    gelo: { C: '#5ab8ff', c: '#1a5ad0', W: '#e8faff' },
    sombrio: { C: '#a050f0', c: '#4a1580', W: '#ecd0ff' },
  },
  ring(el) { return this.build('ring', this.GEM[el]); },
  RE: null,
  re() {
    if (this.RE) return this.RE;
    const keys = Object.keys(this.MAP).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return (this.RE = new RegExp(`(${keys.join('|')})️?`, 'gu'));
  },
  img(name, ch) {
    const b = this.build(name), im = document.createElement('img');
    im.className = 'pxi pxi-' + name; im.src = b.src; im.alt = ch; im.draggable = false;
    im.style.setProperty('--pw', b.w); im.style.setProperty('--ph', b.h);
    return im;
  },
  SKIP: { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, OPTION: 1, SELECT: 1, CANVAS: 1, INPUT: 1 },
  swapText(node) {
    const p = node.parentNode;
    if (!p || this.SKIP[p.nodeName] || !node.nodeValue) return;
    const re = this.re(); re.lastIndex = 0;
    if (!re.test(node.nodeValue)) return;
    re.lastIndex = 0;
    const frag = document.createDocumentFragment(), s = node.nodeValue; let last = 0, m;
    while ((m = re.exec(s))) {
      if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
      frag.appendChild(this.img(this.MAP[m[1]], m[0]));
      last = m.index + m[0].length;
    }
    if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
    p.replaceChild(frag, node);
  },
  scan(root) {
    if (root.nodeType === 3) return this.swapText(root);
    if (root.nodeType !== 1 || this.SKIP[root.nodeName]) return;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [];
    for (let n = tw.nextNode(); n; n = tw.nextNode()) list.push(n);
    for (const n of list) this.swapText(n);
  },
  start() {
    const app = document.getElementById('app') || document.body;
    this.scan(app);
    new MutationObserver(ms => {
      for (const m of ms) {
        if (m.type === 'characterData') this.swapText(m.target);
        else for (const n of m.addedNodes) this.scan(n);
      }
    }).observe(app, { childList: true, subtree: true, characterData: true });
  },
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => Icons.start()); else Icons.start();
