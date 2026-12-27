'use strict';
// Gabriel e as 7 Velas: jogo de plataforma original, sem dependências.

const T = 16, ROWS = 12, H = ROWS * T;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W = 320;

// ---------- Pixel art ----------
const COLORS = {
  H: '#38221f', S: '#f0b48a', K: '#22151c', M: '#b34a4a', P: '#ff5f8f', Y: '#ffd45e', W: '#ffffff',
  R: '#e8413c', O: '#ff9838', N: '#38509c', G: '#4fae5b', D: '#2f7d4c', L: '#a5cf6b',
  C: '#8d93b8', B: '#646a94', V: '#9b5fd0', F: '#fff3dc', T: '#a4603c',
};
const HERO_TOP = [
  '......YY......',
  '......PP......',
  '.....PWWP.....',
  '....PPPPPP....',
  '...HHHHHHHH...',
  '..HHHHHHHHHH..',
  '..HHHHSHHSHH..',
  '..HHSSSSSSSH..',
  '..HSSKSSSKS...',
  '..SSSKSSSKS...',
  '...SSSSMMS....',
  '...RRRRRRR....',
  '.RRRRRRROO....',
  'RR.OOOOOOOO...',
  '...SOOYYOOS...',
  '...SOOOOOOS...',
  '....NNNNNN....',
];
const LEGS = {
  idle: ['....NN..NN....', '....SS..SS....', '....WWW.WWW...'],
  run1: ['...NN....NN...', '..SS......SS..', '..WWW.....WWW.'],
  run2: ['.....NNNN.....', '.....SSSS.....', '.....WWWWW....'],
  jump: ['...NNN..NN....', '...SS....SS...', '...WW.....WW..'],
};
const ART = {
  // Brócolis rabugento
  broc: ['....GGGGG.....', '..GGGLGGGGG...', '.GGLGGGGGLGG..', 'GGGGGGDGGGGGG.', 'GDGGGGGGGGDGG.', '.DDGGDDDGGDD..', '...LKLLLKL....', '...LWKLKWL....', '...LLLLLLL....', '...LLKKKLL....', '....LLLLL.....', '...TT...TT....'],
  broc2: ['....GGGGG.....', '..GGGLGGGGG...', '.GGLGGGGGLGG..', 'GGGGGGDGGGGGG.', 'GDGGGGGGGGDGG.', '.DDGGDDDGGDD..', '...LKLLLKL....', '...LWKLKWL....', '...LLLLLLL....', '...LLKKKLL....', '....LLLLL.....', '....TT.TT.....'],
  // Nuvem emburrada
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
for (const k in LEGS) sprites[k] = bake([...HERO_TOP, ...LEGS[k]]);
sprites.noCandle = bake(ART.candle, '#00000059');
sprites.noBalloon = bake(ART.balloon, '#00000059');

function draw(name, x, y, flip) {
  const s = sprites[name];
  x = Math.round(x); y = Math.round(y);
  if (!flip) return ctx.drawImage(s, x, y);
  ctx.save();
  ctx.translate(x + s.width, y);
  ctx.scale(-1, 1);
  ctx.drawImage(s, 0, 0);
  ctx.restore();
}

// ---------- Fase ----------
// [largura, linha do topo]; topo 99 = buraco
const GROUND = [[16, 10], [3, 99], [14, 10], [8, 8], [3, 99], [12, 9], [4, 99], [14, 10], [10, 7], [4, 99], [16, 10], [6, 99], [12, 9], [10, 10], [3, 99], [26, 10]];
const top = GROUND.flatMap(([n, row]) => Array(n).fill(row));
const COLS = top.length, WORLD = COLS * T, CAKE = 150 * T;
// [coluna, linha, largura]
const LEDGES = [[9, 7, 3], [24, 7, 3], [28, 4, 3], [48, 6, 3], [52, 3, 3], [57, 8, 2], [64, 7, 3], [68, 5, 3], [78, 4, 3], [92, 7, 3], [96, 4, 3], [106, 8, 2], [113, 6, 3], [126, 7, 3], [130, 4, 3]];
const CANDLES = [[10, 6], [29, 3], [53, 2], [79, 3], [97, 3], [114, 5], [131, 3]];
const CANDIES = [[6, 9], [7, 9], [17, 6], [22, 9], [25, 6], [35, 7], [38, 7], [42, 5], [46, 8], [49, 5], [58, 7], [62, 9], [65, 6], [69, 4], [76, 6], [82, 6], [86, 4], [90, 9], [93, 6], [101, 9], [107, 7], [111, 8], [119, 8], [124, 9], [127, 6], [133, 6], [138, 9], [144, 9]];
const BROCS = [25, 50, 66, 95, 117, 126, 141];
const CLOUDS = [[37, 5], [87, 5], [133, 7]];
const solid = (c, r) => c < 0 || c >= COLS || r >= top[c];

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
const input = { left: false, right: false, jump: false };
let hero, candles, candies, enemies, bits, lives, camera = 0, time = 0, mode = 'title', hint = 0;

function newHero(x = 40, y = 100) {
  return { x, y, w: 10, h: 18, vx: 0, vy: 0, jumps: 2, ground: false, coyote: 0, face: 1, safe: null, hurt: 0 };
}
function reset() {
  hero = newHero();
  lives = 3;
  bits = [];
  candles = CANDLES.map(([c, r]) => ({ x: c * T + 6, y: r * T + 4, got: false }));
  candies = CANDIES.map(([c, r]) => ({ x: c * T + 4, y: r * T + 5, got: false }));
  enemies = [
    ...BROCS.map(c => ({ kind: 'broc', x: c * T, y: top[c] * T - 12, w: 13, h: 12, vx: -.4, dead: 0 })),
    ...CLOUDS.map(([c, r]) => ({ kind: 'cloud', x: c * T, y: r * T, w: 16, h: 9, home: c * T, base: r * T, dead: 0 })),
  ];
}

// Movimento e colisão do herói
function moveHero(p, inp, pressed) {
  const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
  p.vx += (dir * 1.7 - p.vx) * .22;
  if (dir) p.face = dir;
  if (p.ground) { p.jumps = 2; p.coyote = 6; }
  else if (p.coyote > 0 && --p.coyote === 0 && p.jumps === 2) p.jumps = 1;
  let jumped = false;
  if (pressed && p.jumps > 0) {
    p.vy = p.jumps === 2 ? -5 : -4.5;
    p.jumps--; p.coyote = 0; p.ground = false; jumped = true;
  }
  p.vy = Math.min(p.vy + .28, 5);

  p.x += p.vx;
  const r0 = Math.floor(p.y / T), r1 = Math.floor((p.y + p.h - .01) / T);
  const side = p.vx > 0 ? p.x + p.w : p.x;
  const c = Math.floor(side / T);
  for (let r = r0; r <= r1; r++) if (solid(c, r)) {
    p.x = p.vx > 0 ? c * T - p.w - .01 : (c + 1) * T;
    p.vx = 0;
    break;
  }

  const before = p.y + p.h;
  p.y += p.vy;
  p.ground = false;
  if (p.vy > 0) {
    const row = Math.floor((p.y + p.h) / T), line = row * T;
    const c0 = Math.floor(p.x / T), c1 = Math.floor((p.x + p.w - .01) / T);
    const floor = solid(c0, row) || solid(c1, row);
    const ledge = LEDGES.some(([lc, lr, lw]) => lr === row && c1 >= lc && c0 < lc + lw);
    if (before <= line + .01 && (floor || ledge)) {
      p.y = line - p.h; p.vy = 0; p.ground = true;
      if (solid(c0, row) && solid(c1, row)) p.safe = { x: p.x, y: p.y };
    }
  }
  return jumped;
}

const hit = (a, b, bw = b.w, bh = b.h) => a.x < b.x + bw && a.x + a.w > b.x && a.y < b.y + bh && a.y + a.h > b.y;
function burst(x, y, n, colors) {
  for (let i = 0; i < n; i++) bits.push({ x, y, vx: (Math.random() - .5) * 3, vy: -Math.random() * 3, life: 30 + Math.random() * 30, color: colors[i % colors.length] });
}
function damage(fell) {
  if (hero.hurt > 0 && !fell) return;
  lives--;
  beep(260, 90, .25);
  if (lives <= 0) { hero = newHero(); lives = 3; } // volta ao início, mas guarda as velas
  else if (fell && hero.safe) Object.assign(hero, hero.safe, { vx: 0, vy: 0 });
  else hero.vy = -3;
  hero.hurt = 90;
}

let pressed = false;
function update() {
  time++;
  for (const b of bits) { b.x += b.vx; b.y += b.vy; b.vy += .1; b.life--; }
  bits = bits.filter(b => b.life > 0);
  if (mode === 'win' && time % 12 === 0) burst(CAKE + 20 + (Math.random() - .5) * 140, 60, 8, ['#ff5f8f', '#ffd45e', '#9b5fd0', '#4fae5b']);
  if (mode !== 'play') return;

  if (moveHero(hero, input, pressed)) beep(300, 620, .13);
  pressed = false;
  if (hero.hurt > 0) hero.hurt--;
  if (hero.y > H + 30) damage(true);

  for (const c of candles) if (!c.got && hit(hero, c, 5, 11)) {
    c.got = true;
    burst(c.x, c.y, 14, ['#ffd45e', '#ff9838']);
    [660, 880, 1100].forEach((f, i) => beep(f, f, .12, i * .08));
  }
  for (const c of candies) if (!c.got && hit(hero, c, 8, 6)) { c.got = true; beep(980, 1300, .07); }

  for (const e of enemies) {
    if (e.dead) { e.dead++; continue; }
    if (e.kind === 'broc') {
      e.x += e.vx;
      const c = Math.floor((e.vx > 0 ? e.x + e.w : e.x) / T), row = Math.round((e.y + e.h) / T);
      if (!solid(c, row) || solid(c, row - 1)) e.vx *= -1;
    } else {
      e.x = e.home + Math.sin(time / 50) * 30;
      e.y = e.base + Math.sin(time / 23) * 6;
    }
    if (!hit(hero, e)) continue;
    if (hero.vy > 0 && hero.y + hero.h < e.y + 9) {
      e.dead = 1; hero.vy = -4; hero.jumps = 1;
      burst(e.x + 6, e.y, 8, e.kind === 'broc' ? ['#4fae5b', '#a5cf6b'] : ['#8d93b8', '#fff']);
      beep(200, 420, .1);
    } else damage(false);
  }

  if (hero.x > CAKE - 12) {
    if (candles.every(c => c.got)) win();
    else hint = 90;
  }
  if (hint > 0) hint--;
}

// ---------- Desenho ----------
function hills(color, base, amp, speed) {
  ctx.fillStyle = color;
  for (let x = 0; x < W; x += 2) {
    const wx = x + Math.floor(camera * speed / 2) * 2;
    const y = Math.round(base + Math.sin(wx / 47) * amp + Math.sin(wx / 19) * amp * .3);
    ctx.fillRect(x, y, 2, H - y);
  }
}
function render() {
  const target = Math.max(0, Math.min(WORLD - W, hero.x - W * .42));
  camera += (target - camera) * .15;
  const cam = Math.round(camera);

  ['#4a2f6b', '#75407f', '#a9517f', '#dc6f73', '#f79a6b', '#ffc37a'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, i * 24, W, H); });
  ctx.fillStyle = '#ffe9ad';
  ctx.beginPath(); ctx.arc(Math.round(W * .7), 92, 17, 0, 7); ctx.fill();
  hills('#a24d7c', 122, 14, .15);
  hills('#6e3a72', 146, 11, .35);

  ctx.save();
  ctx.translate(-cam, 0);
  const c0 = Math.max(0, Math.floor(cam / T)), c1 = Math.min(COLS - 1, Math.ceil((cam + W) / T));

  // Bandeirinhas
  for (let c = c0 - 1; c <= c1; c++) {
    const x = c * T, y = 22 + Math.round(Math.sin(c * Math.PI / 6) ** 2 * 8);
    ctx.fillStyle = '#fff3dc'; ctx.fillRect(x, y, T, 1);
    ctx.fillStyle = ['#ff5f8f', '#ffd45e', '#5cc6c0'][((c % 3) + 3) % 3];
    for (let i = 0; i < 5; i++) ctx.fillRect(x + 3 + i, y + 1 + i, 10 - i * 2, 1);
  }

  for (let c = c0; c <= c1; c++) {
    if (top[c] === 99) continue;
    const x = c * T, y = top[c] * T;
    ctx.fillStyle = '#5b3151'; ctx.fillRect(x, y, T, H - y);
    ctx.fillStyle = '#7a4461';
    for (let r = y + 9; r < H; r += 10) { ctx.fillRect(x + (c * 5 + r) % 12, r, 3, 2); }
    ctx.fillStyle = '#2f9a8c'; ctx.fillRect(x, y, T, 5);
    ctx.fillRect(x + 2, y + 5, 3, 2); ctx.fillRect(x + 9, y + 5, 4, 1);
    ctx.fillStyle = '#6fd6a8'; ctx.fillRect(x, y, T, 2);
  }
  // Plataformas: presentes compridos
  for (const [c, r, w] of LEDGES) {
    const x = c * T, y = r * T;
    ctx.fillStyle = '#c93f6b'; ctx.fillRect(x, y, w * T, 9);
    ctx.fillStyle = '#ff7d9e'; ctx.fillRect(x, y, w * T, 3);
    ctx.fillStyle = '#ffd45e';
    for (let i = 0; i < w; i++) ctx.fillRect(x + i * T + 6, y, 4, 9);
  }

  drawCake();
  for (const c of candies) if (!c.got) draw('candy', c.x, c.y);
  for (const c of candles) if (!c.got) {
    const y = c.y + Math.sin(time / 15) * 2;
    ctx.fillStyle = '#ffe9ad40'; ctx.beginPath(); ctx.arc(c.x + 2.5, y + 3, 9, 0, 7); ctx.fill();
    draw('candle', c.x, y);
  }
  for (const e of enemies) if (!e.dead) draw(e.kind === 'broc' && time % 24 < 12 ? 'broc2' : e.kind, e.x, e.y);

  if (mode === 'win' || hero.hurt % 8 < 4) {
    const pose = !hero.ground ? 'jump' : Math.abs(hero.vx) < .3 ? 'idle' : time % 16 < 8 ? 'run1' : 'run2';
    draw(pose, hero.x - 2, hero.y - 2, hero.face < 0);
  }
  for (const b of bits) { ctx.fillStyle = b.color; ctx.fillRect(Math.round(b.x), Math.round(b.y), 2, 2); }
  ctx.restore();

  if (mode === 'title') return;
  for (let i = 0; i < 3; i++) draw(i < lives ? 'balloon' : 'noBalloon', 6 + i * 9, 6);
  const got = candles.filter(c => c.got).length;
  for (let i = 0; i < 7; i++) draw(i < got ? 'candle' : 'noCandle', W - 62 + i * 8, 5);
  if (hint > 0) {
    ctx.fillStyle = '#2a1b3d'; ctx.fillRect(W / 2 - 58, 44, 116, 20);
    ctx.fillStyle = '#fff3dc'; ctx.font = "12px 'Pixelify Sans', monospace"; ctx.textAlign = 'center';
    ctx.fillText(got === 6 ? 'Falta 1 vela!' : `Faltam ${7 - got} velas!`, W / 2, 58);
  }
}
function drawCake() {
  const y = top[150] * T, box = (c, x, dy, w, h) => { ctx.fillStyle = c; ctx.fillRect(CAKE + x, y - dy, w, h); };
  box('#fff3dc', -4, 4, 64, 4);
  box('#a4603c', 0, 24, 56, 20); box('#ff9ab5', 0, 26, 56, 7);
  for (let i = 0; i < 7; i++) box('#ff9ab5', 1 + i * 8, 19, 4, 3 + i % 2 * 2);
  box('#fff3dc', 0, 11, 56, 3);
  if (mode === 'win') for (let i = 0; i < 7; i++) draw('candle', CAKE + 2 + i * 8, y - 37);
}

// ---------- Telas ----------
const $ = id => document.getElementById(id);
function start() {
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();
  audio.resume();
  reset();
  pressed = false;
  mode = 'play';
  $('screen').hidden = true;
}
function win() {
  mode = 'win';
  time = 0;
  [523, 659, 784, 659, 880, 1047].forEach((f, i) => beep(f, f, .2, i * .13, 'triangle'));
  setTimeout(() => {
    const n = candies.filter(c => c.got).length;
    $('title').textContent = 'Parabéns!';
    $('text').textContent = `Você acendeu as 7 velas e pegou ${n} de ${candies.length} docinhos. Agora só falta vir para a festa!`;
    $('go').textContent = 'Jogar de novo';
    $('screen').hidden = false;
  }, 3000);
}
$('go').addEventListener('click', e => { e.currentTarget.blur(); start(); });

// ---------- Controles ----------
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump' };
addEventListener('keydown', e => {
  const k = KEYS[e.code];
  if (!k || mode !== 'play') return;
  e.preventDefault();
  if (k === 'jump' && !e.repeat) pressed = true;
  input[k] = true;
});
addEventListener('keyup', e => { if (KEYS[e.code]) input[KEYS[e.code]] = false; });
addEventListener('blur', () => { input.left = input.right = input.jump = false; });
const move = $('move');
const steer = e => {
  const r = move.getBoundingClientRect(), right = e.clientX > r.left + r.width / 2;
  input.right = right; input.left = !right;
};
move.addEventListener('pointerdown', e => { e.preventDefault(); move.setPointerCapture(e.pointerId); steer(e); });
move.addEventListener('pointermove', e => { if (move.hasPointerCapture(e.pointerId)) steer(e); });
for (const ev of ['pointerup', 'pointercancel']) move.addEventListener(ev, () => { input.left = input.right = false; });
$('jump').addEventListener('pointerdown', e => { e.preventDefault(); if (mode === 'play') pressed = true; });
addEventListener('contextmenu', e => e.preventDefault());

// Em pé: jogo em cima, botões embaixo. Deitado: tela cheia.
function resize() {
  const vw = innerWidth, vh = innerHeight;
  const height = vh > vw ? Math.min(vh - 130, vw * 1.15) : vh;
  W = Math.max(160, Math.min(400, Math.round(H * vw / height)));
  canvas.width = W; canvas.height = H;
  const scale = Math.min(vw / W, height / H);
  canvas.style.width = W * scale + 'px';
  canvas.style.height = H * scale + 'px';
  ctx.imageSmoothingEnabled = false;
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
