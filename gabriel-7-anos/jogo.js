'use strict';
// Gabriel e as 7 Velas: jogo original visto de cima, sem dependências.

const T = 16, COLS = 40, ROWS = 36, H = 176;
const $ = id => document.getElementById(id);
const canvas = $('game'), ctx = canvas.getContext('2d');
let W = 320, turned = false;

// ---------- Pixel art ----------
const COLORS = {
  H: '#38221f', S: '#f0b48a', K: '#22151c', M: '#b34a4a', P: '#ff5f8f', Y: '#ffd45e', W: '#ffffff',
  R: '#e8413c', O: '#ff9838', N: '#38509c', G: '#4fae5b', D: '#2f7d4c', L: '#a5cf6b',
  C: '#a9aed0', B: '#767ca6', V: '#9b5fd0', F: '#fff3dc', T: '#a4603c',
};
const HAT = ['......YY......', '.....PPPP.....', '....PPWWPP....'];
const BODY = {
  down: [...HAT, '...HHHHHHHH...', '..HHHHHHHHHH..', '..HHSHHSSHHH..', '..HSSSSSSSSH..', '..SSKSSSSKSS..', '...SKSSSSKS...', '...SSSMMSSS...', '...RRRRRRRR...', '..OORRROOOOO..', '..SOOOYYOOOS..', '..SOOOOOOOOS..', '....NNNNNN....'],
  up: [...HAT, '...HHHHHHHH...', '..HHHHHHHHHH..', '..HHHHHHHHHH..', '..HHHHHHHHHH..', '..SHHHHHHHHS..', '...HHHHHHHH...', '....HHHHHH....', '...RRRRRRRR...', '..OOOORROOOO..', '..SOOORROOOS..', '..SOOOORROOS..', '....NNNNNN....'],
  side: [...HAT, '...HHHHHHHH...', '..HHHHHHHHHH..', '..HHHHHSHHSH..', '..HHHSSSSSSS..', '..HHSSSKSSKS..', '...HSSSKSSKS..', '....SSSSMMS...', '...RRRRRRR....', '.RRRRRROOO....', 'RR..OOOSOO....', '....OOOSOO....', '....NNNNNN....'],
};
const FEET = {
  stand: ['....NN..NN....', '....WW..WW....'], walk: ['....NN..WW....', '....WW........'],
  sideStand: ['....NN.NN.....', '....WWWWWW....'], sideWalk: ['...NN...NN....', '...WW....WW...'],
};
const BROC = ['....GGGGG.....', '..GGGLGGGGG...', '.GGLGGGGGLGG..', 'GGGGGGDGGGGGG.', 'GDGGGGGGGGDGG.', '.DDGGDDDGGDD..', '...LKLLLKL....', '...LWKLKWL....', '...LLLLLLL....', '...LLKKKLL....', '....LLLLL.....'];
const ART = {
  down0: [...BODY.down, ...FEET.stand], down1: [...BODY.down, ...FEET.walk],
  up0: [...BODY.up, ...FEET.stand], up1: [...BODY.up, ...FEET.walk],
  side0: [...BODY.side, ...FEET.sideStand], side1: [...BODY.side, ...FEET.sideWalk],
  broc0: [...BROC, '...TT...TT....'], broc1: [...BROC, '....TT.TT.....'],
  cloud: ['.....CCCC.......', '...CCCCCCCC.....', '..CCCCCCCCCCCC..', '.CCCKCCCCKCCCCC.', 'CCCCWKCCKWCCCCCC', 'CCCCCCCCCCCCCCCC', 'CBCCCCKKCCCCCCBC', '.BBBCKCCKCCBBBB.', '...BBBBBBBBB....'],
  candle: ['..Y..', '.YOY.', '.YWY.', '..K..', '.PPP.', '.WPP.', '.PWP.', '.PPW.', '.WPP.', '.PWP.', '.PPP.'],
  candy: ['V......V', 'VVPPPPVV', '.PPWPPP.', '.PWPPPP.', 'VVPPPPVV', 'V......V'],
  balloon: ['.RRRR.', 'RRWRRR', 'RWRRRR', 'RRRRRR', '.RRRR.', '..RR..', '..F...', '...F..'],
};
function bake(rows, tint) {
  const c = document.createElement('canvas');
  c.width = rows[0].length; c.height = rows.length;
  const g = c.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    g.fillStyle = tint || COLORS[ch];
    g.fillRect(x, y, 1, 1);
  }));
  return c;
}
const sprites = {};
for (const k in ART) sprites[k] = bake(ART[k]);
sprites.noCandle = bake(ART.candle, '#2a1b3d80');
sprites.noBalloon = bake(ART.balloon, '#2a1b3d80');
function draw(id, x, y, flip) {
  const s = sprites[id];
  x = Math.round(x); y = Math.round(y);
  if (!flip) return ctx.drawImage(s, x, y);
  ctx.save();
  ctx.translate(x + s.width, y);
  ctx.scale(-1, 1);
  ctx.drawImage(s, 0, 0);
  ctx.restore();
}
const box = (color, x, y, w, h) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
const disc = (color, x, y, r) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };

// ---------- Mapa ----------
// . grama  - caminho  # cerca viva  ~ lago  = ponte  t árvore  p presente  m mesa  f flores  b bolo
const map = Array.from({ length: ROWS }, () => Array(COLS).fill('.'));
const put = (ch, c, r, w = 1, h = 1) => { for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) map[y][x] = ch; };
put('-', 19, 2, 2, 32); put('-', 2, 17, 36, 2); put('-', 16, 14, 8, 8);
put('#', 0, 0, COLS, 1); put('#', 0, ROWS - 1, COLS, 1); put('#', 0, 0, 1, ROWS); put('#', COLS - 1, 0, 1, ROWS);
// Quatro jardins nos cantos, cada um com duas entradas
put('#', 1, 11, 15); put('-', 7, 11, 2); put('#', 24, 11, 15); put('-', 31, 11, 2);
put('#', 1, 25, 15); put('-', 10, 25, 2); put('#', 24, 25, 15); put('-', 28, 25, 2);
put('#', 15, 1, 1, 10); put('-', 15, 5, 1, 2); put('#', 24, 1, 1, 10); put('-', 24, 4, 1, 2);
put('#', 15, 26, 1, 9); put('-', 15, 30, 1, 2); put('#', 24, 26, 1, 9); put('-', 24, 29, 1, 2);
// Oeste: caracol de cerca viva
put('#', 3, 14, 8); put('#', 3, 14, 1, 8); put('#', 3, 21, 8); put('#', 10, 14, 1, 5); put('.', 4, 15, 6, 6); put('#', 6, 17, 5);
// Leste: lago com ponte e ilha
put('~', 28, 14, 9, 8); put('=', 28, 17, 4); put('.', 32, 16, 3, 3);
for (const [c, r] of [[3, 3], [6, 2], [9, 4], [12, 3], [4, 7], [7, 6], [11, 8], [13, 7], [2, 9], [17, 3], [22, 5], [17, 9], [22, 10], [17, 25], [22, 27], [17, 31], [22, 32], [13, 14], [13, 21], [26, 13], [26, 22]]) put('t', c, r);
for (const [c, r] of [[27, 3], [31, 3], [35, 3], [27, 7], [35, 7]]) put('m', c, r, 2);
for (const [c, r] of [[27, 28], [28, 28], [27, 31], [30, 27], [30, 28], [30, 31], [31, 31], [33, 29], [33, 30], [33, 31], [36, 28], [35, 28], [27, 33], [36, 32]]) put('p', c, r);
for (const [c, r] of [[3, 27], [5, 28], [7, 27], [9, 29], [12, 28], [3, 31], [6, 32], [8, 31], [11, 33], [13, 32], [16, 12], [23, 23], [29, 9], [34, 10], [5, 5], [12, 23], [25, 15]]) put('f', c, r);
put('b', 19, 17, 2, 1);
const BLOCK = '#~tpmb';
const solid = (c, r) => c < 0 || r < 0 || c >= COLS || r >= ROWS || BLOCK.includes(map[r][c]);
const CAKE = { x: 19 * T, y: 17 * T };
const CANDLES = [[2, 2], [37, 2], [2, 33], [37, 33], [8, 15], [33, 17], [20, 2]];
const CANDIES = [[8, 9], [12, 5], [5, 9], [30, 6], [37, 9], [26, 9], [5, 30], [10, 31], [13, 27], [35, 30], [29, 33], [37, 27], [4, 20], [12, 17], [26, 18], [19, 32], [20, 8], [37, 23]];
const BROCS = [[8, 4], [10, 7], [33, 5], [28, 9], [12, 19], [34, 23], [29, 30], [35, 31], [19, 28]];
const CLOUDS = [[7, 30], [20, 6], [27, 12]];

// ---------- Som ----------
let audio;
function beep(freq, to = freq, dur = .12, delay = 0, type = 'square') {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + delay;
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(.05, t);
  g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g).connect(audio.destination);
  o.start(t); o.stop(t + dur);
}

// ---------- Estado ----------
// x, y de personagens = ponto entre os pés
const START = { x: 20 * T, y: 21 * T };
const input = { up: false, down: false, left: false, right: false };
let hero, candles, candies, foes, bits, lives, mode = 'title', time = 0, hint = 0, blowPressed = false;
const camera = { x: 0, y: 0 };
const at = ([c, r]) => ({ x: c * T + 8, y: r * T + 12, got: false });

function newHero() { return { ...START, face: 'down', walking: false, blow: 0, hurt: 0 }; }
function reset() {
  hero = newHero();
  lives = 3; bits = []; hint = 0; blowPressed = false;
  candles = CANDLES.map(at);
  candies = CANDIES.map(at);
  foes = [
    ...BROCS.map(p => ({ kind: 'broc', ...at(p), dx: 0, dy: 0, think: 0 })),
    ...CLOUDS.map(p => ({ kind: 'cloud', ...at(p), hx: p[0] * T, hy: p[1] * T, away: 0 })),
  ];
}
const free = (x, y) => ![[-5, -6], [4, -6], [-5, 0], [4, 0]].some(([a, b]) => solid(Math.floor((x + a) / T), Math.floor((y + b) / T)));
function walk(o, dx, dy) {
  let moved = false;
  if (dx && free(o.x + dx, o.y)) { o.x += dx; moved = true; }
  if (dy && free(o.x, o.y + dy)) { o.y += dy; moved = true; }
  return moved;
}
// Ajuda a entrar em passagens: desliza para o lado livre ao bater numa quina
function slide(dx, dy) {
  for (const s of [1, -1]) for (const n of [3, 6]) {
    if (dx && !dy && free(hero.x + dx, hero.y + s * n)) return walk(hero, 0, s * .8);
    if (dy && !dx && free(hero.x + s * n, hero.y + dy)) return walk(hero, s * .8, 0);
  }
}
const near = (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) < r;
const VEC = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
function burst(x, y, n, colors) {
  for (let i = 0; i < n; i++) bits.push({ x, y, vx: (Math.random() - .5) * 3, vy: (Math.random() - .7) * 3, life: 20 + Math.random() * 30, color: colors[i % colors.length] });
}
function damage(from) {
  if (hero.hurt > 0) return;
  beep(260, 90, .25);
  if (--lives <= 0) { hero = newHero(); lives = 3; } // recomeça do bolo, mas guarda as velas
  else {
    const d = Math.hypot(hero.x - from.x, hero.y - from.y) || 1;
    for (let i = 0; i < 10; i++) walk(hero, (hero.x - from.x) / d * 1.6, (hero.y - from.y) / d * 1.6);
  }
  hero.hurt = 100;
}

function updateHero() {
  let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0), dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  hero.walking = !!(dx || dy);
  if (dx && !(dy && VEC[hero.face][1] === dy)) hero.face = dx > 0 ? 'right' : 'left';
  else if (dy) hero.face = dy > 0 ? 'down' : 'up';
  const speed = 1.4 * (dx && dy ? .71 : 1);
  if (hero.walking && !walk(hero, dx * speed, dy * speed)) slide(dx, dy);
  if (hero.hurt > 0) hero.hurt--;
  if (hero.blow > 0) hero.blow--;
  if (blowPressed && !hero.blow) { hero.blow = 22; beep(420, 760, .2, 0, 'sawtooth'); }
  blowPressed = false;
}
function updateFoe(f) {
  const d = Math.hypot(hero.x - f.x, hero.y - f.y) || 1;
  if (hero.blow > 6) {
    const [vx, vy] = VEC[hero.face], tip = { x: hero.x + vx * 20, y: hero.y + vy * 20 };
    if (near(f, tip, 18)) {
      if (f.kind === 'broc') {
        f.gone = true;
        burst(f.x, f.y - 6, 14, ['#4fae5b', '#a5cf6b', '#ffd45e']);
        beep(200, 480, .12);
        return;
      }
      f.away = 200;
    }
  }
  if (f.kind === 'broc') {
    if (--f.think <= 0) {
      const a = Math.random() * 6.28;
      f.think = 40 + Math.random() * 60;
      f.dx = Math.cos(a) * .4; f.dy = Math.sin(a) * .4;
    }
    if (d < 62 && !hero.hurt) walk(f, (hero.x - f.x) / d * .65, (hero.y - f.y) / d * .65);
    else if (!walk(f, f.dx, f.dy)) f.think = 0;
    if (d < 11) damage(f);
  } else if (f.away > 0) {
    f.away--;
    if (f.away > 150) { f.x -= (hero.x - f.x) / d * 1.5; f.y -= (hero.y - f.y) / d * 1.5; }
  } else {
    const tx = f.hx + Math.sin(time / 90) * 60, ty = f.hy + Math.cos(time / 70) * 34;
    f.x += (tx - f.x) * .03; f.y += (ty - f.y) * .03;
    if (d < 10) damage(f);
  }
}
function update() {
  time++;
  for (const b of bits) { b.x += b.vx; b.y += b.vy; b.vy += .06; b.life--; }
  bits = bits.filter(b => b.life > 0);
  if (mode === 'win' && time % 12 === 0) burst(CAKE.x + 16 + (Math.random() - .5) * 120, CAKE.y - 40, 8, ['#ff5f8f', '#ffd45e', '#9b5fd0', '#ffffff']);
  if (mode !== 'play') return;
  updateHero();
  for (const f of foes) updateFoe(f);
  foes = foes.filter(f => !f.gone);
  for (const c of candles) if (!c.got && near(hero, c, 13)) {
    c.got = true;
    burst(c.x, c.y - 6, 14, ['#ffd45e', '#ff9838']);
    [660, 880, 1100].forEach((f, i) => beep(f, f, .12, i * .08));
  }
  for (const c of candies) if (!c.got && near(hero, c, 12)) {
    c.got = true;
    lives = Math.min(3, lives + 1);
    beep(980, 1300, .07);
  }
  if (hint > 0) hint--;
  if (near(hero, { x: CAKE.x + 16, y: CAKE.y + 14 }, 25)) {
    if (candles.every(c => c.got)) win();
    else if (time > 120) hint = 60;
  }
}

// ---------- Desenho ----------
function drawTile(c, r) {
  const ch = map[r][c], x = c * T, y = r * T, n = (c * 7 + r * 13) % 11;
  if (ch === '-') {
    box('#f0cf98', x, y, T, T);
    if (n < 4) box('#dcb57c', x + n * 3, y + 5 + n, 3, 2);
    return;
  }
  if (ch === '~') {
    box('#4f9fd6', x, y, T, T);
    box('#8fd0ee', x + (n + Math.floor(time / 20)) % 11, y + 4 + n % 8, 5, 1);
    if (map[r - 1][c] !== '~') box('#3a78ac', x, y, T, 4);
    return;
  }
  if (ch === '=') {
    box('#b9794a', x, y, T, T);
    for (let i = 0; i < 4; i++) box('#8f5636', x + i * 4, y, 1, T);
    return;
  }
  box((c + r) % 2 ? '#86cf86' : '#7fc97f', x, y, T, T);
  if (n < 3) { box('#5fae6a', x + 3 + n * 3, y + 6, 1, 3); box('#5fae6a', x + 5 + n * 3, y + 7, 1, 2); }
  if (ch === '#') {
    const open = r + 1 < ROWS && map[r + 1][c] !== '#';
    box('#2f8468', x, y, T, T);
    box('#48a57e', x, y, T, open ? 10 : T);
    box('#6cc596', x + n % 9 + 1, y + 3, 4, 2); box('#6cc596', x + (n * 5) % 11, y + 8, 3, 1);
    if (n === 5) box('#ff7d9e', x + 6, y + 5, 3, 3);
  }
  if (ch === 'f') for (const [a, b, k] of [[2, 3, '#ff5f8f'], [9, 2, '#ffd45e'], [5, 9, '#ffffff'], [11, 10, '#9b5fd0']]) { box(k, x + a, y + b, 3, 3); box('#ff9838', x + a + 1, y + b + 1, 1, 1); }
}
function drawTree(x, y) {
  box('#00000026', x, y + 12, 16, 4);
  box('#8a5138', x + 6, y + 4, 5, 11);
  disc('#d9628a', x + 8, y - 4, 12); disc('#f28bab', x + 6, y - 7, 8); disc('#ffc0d0', x + 4, y - 9, 3);
}
function drawGift(x, y, n) {
  const [a, b, k] = [['#9b5fd0', '#7b45ab', '#ffd45e'], ['#ff9838', '#d8722a', '#ffffff'], ['#3fa7a0', '#2c7f7c', '#ff7d9e']][n % 3];
  box(b, x, y + 2, 16, 14); box(a, x, y - 5, 16, 12); box(k, x + 6, y - 5, 4, 21); box(k, x, y, 16, 2);
  box(k, x + 3, y - 8, 4, 3); box(k, x + 9, y - 8, 4, 3);
}
function drawTable(x, y) {
  box('#00000026', x + 1, y + 13, 30, 3);
  box('#fff3dc', x, y - 1, 32, 13); box('#ff7d9e', x, y + 7, 32, 6);
  for (let i = 0; i < 4; i++) box('#fff3dc', x + 2 + i * 8, y + 7, 4, 6);
  disc('#5cc6c0', x + 8, y + 3, 3); disc('#ffd45e', x + 23, y + 3, 3); box('#e8413c', x + 14, y, 4, 5);
}
function drawCake() {
  const { x, y } = CAKE;
  box('#00000026', x - 8, y + 12, 48, 5);
  box('#fff3dc', x - 7, y + 10, 46, 4);
  box('#a4603c', x - 4, y - 6, 40, 16); box('#ff9ab5', x - 4, y - 12, 40, 10);
  for (let i = 0; i < 5; i++) box('#ff9ab5', x - 3 + i * 8, y - 2, 4, 3 + i % 2 * 2);
  box('#fff3dc', x - 4, y + 4, 40, 2);
  if (mode === 'win') for (let i = 0; i < 7; i++) draw('candle', x - 2 + i * 5.3, y - 21);
}
function drawHero() {
  const f = hero.face, [vx, vy] = VEC[f], step = hero.walking && time % 16 < 8 ? 1 : 0;
  const horn = () => {
    if (!hero.blow) return;
    const len = Math.min(24, (22 - hero.blow) * 5, hero.blow * 4);
    for (let i = 0; i < len; i += 3) box(i % 6 ? '#ffd45e' : '#ff5f8f', hero.x - 2 + vx * (6 + i), hero.y - 8 + vy * (4 + i), 4, 4);
  };
  box('#00000026', hero.x - 6, hero.y - 1, 12, 3);
  if (f === 'up') horn();
  if (mode === 'win' || hero.hurt % 8 < 4) {
    const side = vx !== 0, flip = side ? vx < 0 : step && time % 32 < 16;
    draw((side ? 'side' : f) + step, hero.x - 7, hero.y - 16, flip);
  }
  if (f !== 'up') horn();
}
function render() {
  const lim = (v, max) => Math.max(0, Math.min(max, v));
  const tx = lim(hero.x - W / 2, COLS * T - W), ty = lim(hero.y - H / 2, ROWS * T - H);
  camera.x += (tx - camera.x) * .15; camera.y += (ty - camera.y) * .15;
  const cx = Math.round(camera.x), cy = Math.round(camera.y);
  ctx.save();
  ctx.translate(-cx, -cy);
  const c0 = Math.floor(cx / T), c1 = Math.min(COLS - 1, Math.floor((cx + W) / T)), r0 = Math.floor(cy / T), r1 = Math.min(ROWS - 1, Math.floor((cy + H) / T));
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) drawTile(c, r);

  // Tudo que tem altura é desenhado de trás para a frente
  const items = [{ y: CAKE.y + 10, go: drawCake }, { y: hero.y, go: drawHero }];
  for (let r = r0; r <= Math.min(ROWS - 1, r1 + 1); r++) for (let c = Math.max(0, c0 - 1); c <= c1; c++) {
    const x = c * T, y = r * T, ch = map[r][c];
    if (ch === 't') items.push({ y: y + 14, go: () => drawTree(x, y) });
    if (ch === 'p') items.push({ y: y + 15, go: () => drawGift(x, y, c + r) });
    if (ch === 'm' && map[r][c - 1] !== 'm') items.push({ y: y + 13, go: () => drawTable(x, y) });
  }
  for (const c of candies) if (!c.got) items.push({ y: c.y, go: () => draw('candy', c.x - 4, c.y - 7) });
  for (const c of candles) if (!c.got) items.push({ y: c.y, go: () => {
    const y = c.y - 11 + Math.sin(time / 15) * 2;
    disc('#fff0b080', c.x, y + 4, 10); draw('candle', c.x - 2, y);
  } });
  for (const f of foes) if (f.kind === 'broc') items.push({ y: f.y, go: () => { box('#00000026', f.x - 6, f.y - 1, 12, 3); draw(time % 24 < 12 ? 'broc0' : 'broc1', f.x - 7, f.y - 12); } });
  items.sort((a, b) => a.y - b.y).forEach(i => i.go());

  for (const f of foes) if (f.kind === 'cloud') {
    ctx.globalAlpha = f.away ? .45 : 1;
    box('#00000026', f.x - 7, f.y - 1, 14, 4);
    if (!f.away) for (let i = 0; i < 4; i++) box('#4f9fd6', f.x - 6 + i * 4, f.y - 12 + (time + i * 5) % 12, 1, 3);
    draw('cloud', f.x - 8, f.y - 21);
    ctx.globalAlpha = 1;
  }
  for (const b of bits) box(b.color, b.x, b.y, 2, 2);
  ctx.restore();

  if (mode === 'title') return;
  for (let i = 0; i < 3; i++) draw(i < lives ? 'balloon' : 'noBalloon', 8 + i * 9, 6);
  const got = candles.filter(c => c.got).length;
  for (let i = 0; i < 7; i++) draw(i < got ? 'candle' : 'noCandle', W - 64 + i * 8, 5);
  if (hint > 0) {
    box('#2a1b3d', W / 2 - 60, 26, 120, 20);
    ctx.fillStyle = '#fff3dc'; ctx.font = "12px 'Pixelify Sans', monospace"; ctx.textAlign = 'center';
    ctx.fillText(got === 6 ? 'Falta 1 vela!' : `Faltam ${7 - got} velas!`, W / 2, 40);
  }
}

// ---------- Telas ----------
const INTRO = ['Gabriel e as 7 Velas', $('text').textContent];
let page = INTRO;
function showMenu([title, text]) {
  page = [title, text];
  $('title').textContent = title;
  $('text').textContent = text;
  $('menu').hidden = false;
  $('back').hidden = true;
  $('resume').hidden = mode !== 'paused';
  $('pause').hidden = true;
  $('panel').hidden = false;
}
function showCredits() {
  $('title').textContent = 'Créditos';
  $('text').textContent = 'Criado por Andrew Aguiar';
  $('menu').hidden = true;
  $('back').hidden = false;
}
function play() {
  mode = 'play';
  $('panel').hidden = true;
  $('pause').hidden = false;
  document.activeElement.blur();
}
function start() {
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();
  audio.resume();
  reset();
  time = 0;
  play();
}
function pause() {
  if (mode !== 'play') return;
  mode = 'paused';
  steer(0, 0);
  showMenu(['Pausa', 'As velas que você já achou estão guardadas.']);
}
function win() {
  mode = 'win';
  hero.walking = false; hero.blow = 0;
  $('pause').hidden = true;
  [523, 659, 784, 659, 880, 1047].forEach((f, i) => beep(f, f, .2, i * .13, 'triangle'));
  setTimeout(() => showMenu(['Parabéns!', `Você acendeu as 7 velas e pegou ${candies.filter(c => c.got).length} de ${candies.length} docinhos. Agora só falta vir para a festa!`]), 3000);
}
$('go').addEventListener('click', start);
$('resume').addEventListener('click', play);
$('credits').addEventListener('click', showCredits);
$('back').addEventListener('click', () => showMenu(page));
$('pause').addEventListener('click', pause);

// ---------- Controles ----------
const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
addEventListener('keydown', e => {
  if (e.code === 'Escape') pause();
  if (mode !== 'play') return;
  if (e.code === 'Space' || e.code === 'KeyX') { e.preventDefault(); if (!e.repeat) blowPressed = true; }
  if (KEYS[e.code]) { e.preventDefault(); input[KEYS[e.code]] = true; }
});
addEventListener('keyup', e => { if (KEYS[e.code]) input[KEYS[e.code]] = false; });

const dpad = $('dpad'), blow = $('blow');
function steer(dx, dy) {
  const d = Math.hypot(dx, dy), on = d > 12;
  input.left = on && dx < -d * .38; input.right = on && dx > d * .38;
  input.up = on && dy < -d * .38; input.down = on && dy > d * .38;
  for (const el of dpad.children) el.classList.toggle('on', input[el.dataset.d]);
}
function onPad(e) {
  const r = dpad.getBoundingClientRect();
  const sx = e.clientX - r.left - r.width / 2, sy = e.clientY - r.top - r.height / 2;
  if (turned) steer(sy, -sx); else steer(sx, sy);
}
dpad.addEventListener('pointerdown', e => { e.preventDefault(); dpad.setPointerCapture(e.pointerId); onPad(e); });
dpad.addEventListener('pointermove', e => { if (dpad.hasPointerCapture(e.pointerId)) onPad(e); });
for (const ev of ['pointerup', 'pointercancel']) dpad.addEventListener(ev, () => steer(0, 0));
blow.addEventListener('pointerdown', e => { e.preventDefault(); blow.classList.add('on'); if (mode === 'play') blowPressed = true; });
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) blow.addEventListener(ev, () => blow.classList.remove('on'));
addEventListener('blur', () => { steer(0, 0); pause(); });
addEventListener('contextmenu', e => e.preventDefault());

// Sempre deitado: com a tela em pé, gira o jogo inteiro
function resize() {
  const vw = innerWidth, vh = innerHeight;
  turned = vh > vw;
  const w = turned ? vh : vw, h = turned ? vw : vh, app = $('app');
  app.style.width = w + 'px';
  app.style.height = h + 'px';
  app.style.transform = turned ? `translateX(${vw}px) rotate(90deg)` : 'none';
  W = Math.min(COLS * T, Math.round(H * w / h));
  canvas.width = W; canvas.height = H;
}
addEventListener('resize', resize);

let last = 0, lag = 0;
function frame(now) {
  lag = Math.min(lag + now - last, 100);
  last = now;
  while (lag >= 1000 / 60) { update(); lag -= 1000 / 60; }
  render();
  requestAnimationFrame(frame);
}
reset();
resize();
requestAnimationFrame(frame);
