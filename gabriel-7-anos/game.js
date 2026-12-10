'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const VW = 960, VH = 540;
const GRAVITY = 0.65, SPEED = 5, JUMP = -12.8;

// ---------- Assets ----------
const img = {};
const sources = {
  body: 'assets/body.png',
  legL: 'assets/leg_left.png',
  legR: 'assets/leg_right.png',
  photo: 'Gemini_Generated_Image_c5anwhc5anwhc5an.jpeg',
};
for (const [name, src] of Object.entries(sources)) {
  img[name] = new Image();
  img[name].src = src;
}

// Sprite measurements (pixels in the 635x900 cutout)
const SPRITE = { w: 635, h: 900, cx: 382, feet: 894, hipY: 564, hipL: 337, hipR: 432 };
const HERO_SCALE = 90 / SPRITE.h;

// ---------- Sound ----------
let audio;
function beep(freq, dur = 0.1, type = 'square', slide = 0, vol = 0.06) {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, audio.currentTime);
  if (slide) o.frequency.exponentialRampToValueAtTime(freq + slide, audio.currentTime + dur);
  g.gain.setValueAtTime(vol, audio.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(audio.currentTime + dur);
}

// ---------- Input ----------
const keys = {}, pressed = {};
const keymap = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'jump', KeyW: 'jump', Space: 'jump',
  KeyX: 'attack', KeyJ: 'attack',
  Enter: 'start',
};
function press(k) {
  if (!audio && window.AudioContext) audio = new AudioContext();
  if (!keys[k]) pressed[k] = true;
  keys[k] = true;
}
function release(k) { keys[k] = false; }
addEventListener('keydown', e => {
  const k = keymap[e.code];
  if (k) { e.preventDefault(); press(k); }
});
addEventListener('keyup', e => { const k = keymap[e.code]; if (k) release(k); });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
canvas.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  press('start'); release('start');
  if (e.pointerType === 'mouse') { press('attack'); release('attack'); }
});
for (const b of document.querySelectorAll('#touch button')) {
  b.addEventListener('pointerdown', e => { e.preventDefault(); press(b.dataset.key); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave'])
    b.addEventListener(ev, () => release(b.dataset.key));
}

// ---------- Level ----------
const GROUND = 470;
const LEVEL_END = 6000;
const MAX_HEARTS = 5;
const ENEMY = {
  slime:   { w: 46, h: 32, hp: 1, color: '#c63d63' },
  bat:     { w: 40, h: 28, hp: 1, color: '#7a52c7' },
  goblin:  { w: 40, h: 62, hp: 3, color: '#5e9b3a' },
  spitter: { w: 40, h: 50, hp: 2, color: '#d97a1e' },
  boss:    { w: 100, h: 110, hp: 15, color: '#8a2b2b' },
};

function buildLevel() {
  const ground = (x, w) => ({ x, y: GROUND, w, h: 200, ground: true });
  const ledge = (x, y, w) => ({ x, y, w, h: 22 });
  const platforms = [
    ground(-200, 1100), ground(1030, 620), ground(1800, 500),
    ground(2850, 650), ground(3650, 450), ground(4700, 1500),
    ledge(420, 370, 150), ledge(640, 280, 150),
    ledge(1250, 360, 170), ledge(1500, 270, 120),
    ledge(2000, 360, 140),
    ledge(2370, 410, 110), ledge(2540, 340, 110), ledge(2700, 400, 100),
    ledge(3100, 360, 160), ledge(3330, 265, 140),
    ledge(4160, 390, 100), ledge(4330, 310, 110), ledge(4510, 390, 110),
    ledge(4950, 370, 130), ledge(5150, 285, 130),
  ];
  const gems = [
    [300, 430], [470, 330], [520, 330], [690, 240], [740, 240],
    [965, 360], [1150, 430], [1300, 320], [1370, 320], [1560, 230],
    [1725, 360], [2070, 320], [2425, 370], [2595, 300], [2750, 360],
    [2950, 430], [3180, 320], [3400, 225], [3575, 360], [3850, 430],
    [4210, 350], [4385, 270], [4565, 350], [5015, 330], [5215, 245],
    [5500, 430], [5560, 430],
  ].map(([x, y]) => ({ x, y, taken: false }));
  const make = (type, x, min, max, speed, extra) => ({
    type, x, y: GROUND, min, max, vx: speed, vy: 0, dead: 0, flash: 0, shot: 60, ...ENEMY[type], maxHp: ENEMY[type].hp, ...extra,
  });
  const slime = (x, min, max, speed = 1.2) => make('slime', x, min, max, speed);
  const bat = (x, y, range) => make('bat', x, x - range, x + range, 1.8, { y, baseY: y });
  const goblin = (x, min, max) => make('goblin', x, min, max, 1.2);
  const spitter = (x, y = GROUND) => make('spitter', x, x, x, 0, { y });
  const enemies = [
    slime(700, 600, 860), bat(980, 340, 90),
    slime(1350, 1150, 1600, 1.5), goblin(1500, 1200, 1620),
    bat(1720, 300, 100), slime(2050, 1880, 2250, 1.6), spitter(2230),
    bat(2480, 260, 120), bat(2750, 280, 100),
    goblin(3050, 2920, 3450), slime(3250, 2920, 3450, 1.8), spitter(3400, 265),
    bat(3580, 300, 90), goblin(3850, 3720, 4050), spitter(4060),
    bat(4300, 220, 130), bat(4520, 260, 100),
    slime(4950, 4850, 5100, 2), goblin(5050, 4850, 5250), bat(5150, 200, 120),
    make('boss', 5520, 5250, 5720, 1.4),
  ];
  return { platforms, gems, enemies, checkpoints: [80, 1850, 2900, 4750] };
}

// ---------- State ----------
let level, hero, camX, score, hearts, state = 'title', frame = 0, particles, time, shots, kills, shake;

function reset() {
  level = buildLevel();
  score = 0; hearts = MAX_HEARTS; camX = 0; particles = []; time = 0; shots = []; kills = 0; shake = 0;
  spawn(80);
}

function spawn(x) {
  hero = { x, y: GROUND, vx: 0, vy: 0, w: 24, h: 70, face: 1, onGround: true,
           jumps: 0, coyote: 0, buffer: 0, attack: 0, invul: 90, walk: 0, checkpoint: x };
}

function burst(x, y, color, n = 10) {
  for (let i = 0; i < n; i++)
    particles.push({ x, y, vx: (Math.random() - 0.5) * 7, vy: -Math.random() * 6, life: 30, color });
}

function hurt(fell) {
  if (!fell && hero.invul > 0) return;
  hearts--;
  shake = 12;
  beep(220, 0.3, 'sawtooth', -150);
  if (hearts <= 0) { state = 'over'; return; }
  if (fell) {
    shots = [];
    spawn(hero.checkpoint);
  } else {
    hero.invul = 90;
    hero.vy = -8;
  }
}

// ---------- Enemies ----------
const boss = () => level.enemies.filter(e => e.type === 'boss' && !e.dead);

function moveEnemy(e) {
  const dx = hero.x - e.x;
  const near = Math.abs(dx) < 300 && Math.abs(hero.y - e.y) < 140;
  if (e.type === 'spitter') {
    e.face = Math.sign(dx) || 1;
    if (--e.shot <= 0 && Math.abs(dx) < 450) {
      e.shot = 110;
      shots.push({ x: e.x + e.face * 22, y: e.y - 36, vx: e.face * 4.5, vy: 0, life: 150 });
      beep(260, 0.1, 'sine', 200);
    }
    return;
  }
  if (e.type === 'goblin' && near) e.vx = Math.sign(dx) * 2.1;
  if (e.type === 'boss') {
    const rage = e.hp <= e.maxHp / 2;
    if (e.flash <= 0 && Math.abs(dx) < 450) e.vx = Math.sign(dx) * (rage ? 2.4 : 1.4);
    if (--e.shot <= 0 && Math.abs(dx) < 500) {
      e.shot = rage ? 80 : 130;
      if (Math.abs(dx) > 160) shots.push({ x: e.x, y: GROUND - 40, vx: Math.sign(dx) * 5, vy: 0, life: 150 });
      else e.vy = -11;
    }
    e.vy += GRAVITY;
    e.y = Math.min(GROUND, e.y + e.vy);
    if (e.y === GROUND) e.vy = 0;
  }
  e.x += e.vx;
  if (e.x < e.min) { e.x = e.min; e.vx = Math.abs(e.vx); }
  if (e.x > e.max) { e.x = e.max; e.vx = -Math.abs(e.vx); }
  if (e.type === 'bat') e.y = e.baseY + Math.sin(frame * 0.05 + e.min) * 45 + (near ? 35 : 0);
}

function damage(e, amount, dir) {
  e.hp -= amount;
  e.flash = 18;
  shake = 5;
  burst(e.x, e.y - e.h / 2, '#fff3a0', 8);
  if (e.hp <= 0) {
    e.dead = 1; kills++;
    burst(e.x, e.y - e.h / 2, e.color, e.type === 'boss' ? 60 : 18);
    beep(160, 0.2, 'square', -80, 0.1);
    if (e.type === 'goblin') hearts = Math.min(MAX_HEARTS, hearts + 1);
  } else {
    beep(300, 0.08, 'square', -100, 0.1);
    if (e.type !== 'spitter' && e.type !== 'boss')
      e.x = Math.max(e.min, Math.min(e.max, e.x + dir * 35));
  }
}

// ---------- Update ----------
function update() {
  frame++;
  if (shake > 0) shake--;
  if (state !== 'play') {
    if (pressed.start || pressed.jump) { reset(); state = 'play'; }
    return;
  }
  time++;
  const h = hero;

  const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  h.vx += (dir * SPEED - h.vx) * 0.3;
  if (dir) h.face = dir;

  h.coyote = h.onGround ? 7 : h.coyote - 1;
  h.buffer = pressed.jump ? 7 : h.buffer - 1;
  if (h.buffer > 0) {
    if (h.coyote > 0) {
      h.vy = JUMP; h.jumps = 1; h.coyote = 0; h.buffer = 0;
      beep(320, 0.12, 'square', 300);
    } else if (h.jumps < 2 && pressed.jump) {
      h.vy = JUMP * 0.88; h.jumps = 2; h.buffer = 0;
      burst(h.x, h.y, '#fff', 8);
      beep(480, 0.12, 'square', 360);
    }
  }
  if (!keys.jump && h.vy < -5) h.vy = -5; // short hop

  if (pressed.attack && h.attack <= 4) {
    h.combo = h.comboTimer > 0 ? (h.combo + 1) % 3 : 0;
    h.attack = 18; h.comboTimer = 36; h.swing = (h.swing || 0) + 1;
    beep(700 + h.combo * 180, 0.1, 'triangle', -450, 0.1);
  }
  h.attack--;
  h.comboTimer--;
  h.invul--;

  h.vy = Math.min(h.vy + GRAVITY, 14);
  h.x = Math.max(20, h.x + h.vx);
  // solid sides for ground blocks
  for (const p of level.platforms) {
    if (!p.ground) continue;
    if (h.y > p.y + 1 && h.x + h.w / 2 > p.x && h.x - h.w / 2 < p.x + p.w) {
      h.x = h.x < p.x + p.w / 2 ? p.x - h.w / 2 : p.x + p.w + h.w / 2;
    }
  }
  const prevY = h.y;
  h.y += h.vy;
  h.onGround = false;
  for (const p of level.platforms) {
    if (h.vy >= 0 && prevY <= p.y && h.y >= p.y && h.x + h.w / 2 > p.x && h.x - h.w / 2 < p.x + p.w) {
      h.y = p.y; h.vy = 0; h.onGround = true; h.jumps = 0;
    }
  }
  if (h.onGround && Math.abs(h.vx) > 0.5) h.walk += 0.22;
  else h.walk = 0;

  for (const c of level.checkpoints)
    if (h.onGround && h.x > c && c > h.checkpoint) h.checkpoint = c;

  if (h.y > VH + 160) { hurt(true); return; }

  for (const g of level.gems) {
    if (!g.taken && Math.abs(g.x - h.x) < 32 && g.y > h.y - h.h - 20 && g.y < h.y + 14) {
      g.taken = true; score++;
      burst(g.x, g.y, '#5dffa0');
      beep(900, 0.15, 'sine', 600, 0.12);
    }
  }

  const swinging = h.attack > 6;
  const finisher = h.combo === 2;
  const reach = finisher ? 100 : 80;
  const inSword = (x, top, bottom, halfW) => {
    const d = (x - h.x) * h.face;
    return swinging && d + halfW > -10 && d - halfW < reach && bottom > h.y - h.h - 35 && top < h.y + 8;
  };

  for (const e of level.enemies) {
    if (e.dead) { e.dead++; continue; }
    if (Math.abs(e.x - h.x) > VW) continue; // asleep until nearby
    e.flash--;
    moveEnemy(e);

    const dx = e.x - h.x;
    const top = e.y - e.h;
    const touching = Math.abs(dx) < (e.w + h.w) / 2 - 4 && h.y > top && h.y - h.h < e.y;
    const stomp = touching && h.vy > 0 && prevY <= top + 16;

    if (inSword(e.x, top, e.y, e.w / 2) && e.lastSwing !== h.swing) {
      e.lastSwing = h.swing;
      damage(e, finisher ? 2 : 1, h.face);
    } else if (stomp) {
      damage(e, 1, h.face);
      h.vy = -10; h.jumps = 1; h.invul = Math.max(h.invul, 20);
    } else if (touching && h.invul <= 0 && e.flash <= 0) {
      h.vx = -Math.sign(dx || 1) * 12;
      hurt(false);
    }
  }

  for (const s of shots) {
    s.x += s.vx; s.y += s.vy; s.life--;
    if (!s.friendly && inSword(s.x, s.y - 8, s.y + 8, 8)) {
      s.friendly = true; s.vx = h.face * 9; s.vy = 0; s.life = 90;
      beep(1200, 0.08, 'square', 400, 0.08);
    } else if (s.friendly) {
      const e = level.enemies.find(e => !e.dead && Math.abs(e.x - s.x) < e.w / 2 + 8 && s.y > e.y - e.h && s.y < e.y);
      if (e) { damage(e, 2, Math.sign(s.vx)); s.life = 0; }
    } else if (h.invul <= 0 && Math.abs(s.x - h.x) < h.w / 2 + 6 && s.y > h.y - h.h && s.y < h.y) {
      s.life = 0;
      hurt(false);
    }
  }
  shots = shots.filter(s => s.life > 0);

  if (h.x > LEVEL_END - 250 && h.onGround && !boss().length) {
    state = 'win';
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.25, 'square'), i * 130));
  }

  for (const p of particles) { p.x += p.vx; p.y += p.vy; p.vy += 0.3; p.life--; }
  particles = particles.filter(p => p.life > 0);

  const target = Math.max(0, Math.min(LEVEL_END - VW, h.x - VW * 0.4));
  camX += (target - camX) * 0.12;
}

// ---------- Draw ----------
function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, VH);
  sky.addColorStop(0, '#6fb1e4');
  sky.addColorStop(1, '#e4f1f4');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VW, VH);

  ctx.fillStyle = '#fffc';
  for (let i = 0; i < 6; i++) {
    const x = ((i * 250 - camX * 0.1 + frame * 0.15) % 1500 + 1500) % 1500 - 200;
    const y = 60 + (i * 47) % 130;
    ctx.beginPath();
    ctx.ellipse(x, y, 60, 18, 0, 0, 7);
    ctx.ellipse(x + 35, y - 14, 38, 24, 0, 0, 7);
    ctx.ellipse(x + 75, y + 2, 45, 15, 0, 0, 7);
    ctx.fill();
  }

  const range = (parallax, base, amp, freq, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, VH);
    for (let x = 0; x <= VW + 12; x += 12) {
      const wx = (x + camX * parallax) * freq;
      ctx.lineTo(x, base - amp * (Math.sin(wx) * 0.6 + Math.sin(wx * 2.3 + 1) * 0.3 + Math.sin(wx * 5.1) * 0.1));
    }
    ctx.lineTo(VW, VH);
    ctx.fill();
  };
  range(0.15, 300, 80, 0.008, '#9db9cf');

  // distant tower
  const tx = 700 - camX * 0.15;
  ctx.fillStyle = '#6f8699';
  ctx.fillRect(tx - 9, 150, 18, 230);
  ctx.fillRect(tx - 24, 170, 48, 14);
  ctx.beginPath();
  ctx.moveTo(tx - 20, 150); ctx.lineTo(tx, 105); ctx.lineTo(tx + 20, 150);
  ctx.fill();

  range(0.3, 380, 55, 0.01, '#82ac7c');
  range(0.55, 450, 40, 0.016, '#659658');
}

function drawPlatform(p) {
  const x = p.x - camX;
  if (x > VW || x + p.w < 0) return;
  if (p.ground) {
    ctx.fillStyle = '#7a5a3a';
    ctx.fillRect(x, p.y, p.w, p.h);
    ctx.fillStyle = '#664a30';
    for (let i = 20; i < p.w - 20; i += 57) ctx.fillRect(x + i, p.y + 28 + (i % 31), 14, 8);
  } else {
    ctx.fillStyle = '#8d938c';
    ctx.beginPath();
    ctx.roundRect(x, p.y, p.w, p.h, 7);
    ctx.fill();
  }
  ctx.fillStyle = '#5cab3f';
  ctx.fillRect(x, p.y, p.w, 9);
  ctx.fillStyle = '#7cca52';
  for (let i = 4; i < p.w - 6; i += 13) {
    ctx.beginPath();
    ctx.moveTo(x + i, p.y + 1);
    ctx.lineTo(x + i + 3, p.y - 7 - (i % 5));
    ctx.lineTo(x + i + 7, p.y + 1);
    ctx.fill();
  }
}

function drawGem(x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#25c46a';
  ctx.strokeStyle = '#0d6b38';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -15); ctx.lineTo(9, -7); ctx.lineTo(9, 7);
  ctx.lineTo(0, 15); ctx.lineTo(-9, 7); ctx.lineTo(-9, -7);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#b9ffd6';
  ctx.fillRect(-4, -7, 3, 12);
  ctx.restore();
}

function oval(x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill();
}
function triangle(color, ...p) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[2], p[3]); ctx.lineTo(p[4], p[5]); ctx.fill();
}
function eyes(x, y, gap, r, look, iris = '#111') {
  for (const ex of [-gap, gap]) {
    oval(x + ex + look, y, r, r, '#fff');
    oval(x + ex + look * 1.4, y + 1, r / 2, r / 2, iris);
  }
}

function drawEnemy(e) {
  if (e.dead > 12) return;
  const x = e.x - camX;
  if (x < -100 || x > VW + 100) return;
  const wob = Math.sin(frame * 0.18 + e.min);
  const dir = e.type === 'spitter' ? e.face || -1 : Math.sign(e.vx) || 1;
  const color = e.flash > 12 ? '#fff' : e.color;
  ctx.save();
  ctx.translate(x, e.y);
  if (e.dead) { ctx.globalAlpha = 1 - e.dead / 13; ctx.scale(1 + e.dead / 12, 1 - e.dead / 14); }

  if (e.type === 'slime') {
    ctx.scale(1 - wob * 0.1, 1 + wob * 0.1);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-23, 0);
    ctx.bezierCurveTo(-25, -44, 25, -44, 23, 0);
    ctx.fill();
    eyes(0, -18, 8, 6, dir * 4);
  } else if (e.type === 'bat') {
    const flap = Math.sin(frame * 0.4 + e.min) * 18;
    for (const s of [-1, 1]) triangle(color, s * 10, -20, s * 42, -22 - flap, s * 24, -4);
    for (const s of [-1, 1]) triangle(color, s * 4, -26, s * 13, -40, s * 15, -20);
    oval(0, -16, 15, 15, color);
    eyes(0, -18, 6, 4, dir * 2, '#d00');
  } else if (e.type === 'goblin') {
    ctx.scale(dir, 1);
    ctx.fillStyle = '#4a3520';
    ctx.fillRect(-13, -14, 9, 14 + wob * 2);
    ctx.fillRect(5, -14, 9, 14 - wob * 2);
    oval(0, -26, 17, 18, '#7a5230');
    for (const s of [-1, 1]) triangle(color, s * 12, -54, s * 33, -62, s * 14, -42);
    oval(0, -48, 18, 15, color);
    eyes(3, -51, 6, 4, 2, '#a00');
    triangle('#fff', 2, -40, 6, -34, 10, -40);
    ctx.translate(17, -26);
    ctx.rotate(0.5 + wob * 0.3);
    ctx.fillStyle = '#8b5a2b';
    ctx.fillRect(-4, -30, 8, 34);
    oval(0, -32, 9, 12, '#6b421c');
  } else if (e.type === 'spitter') {
    ctx.scale(dir, 1);
    ctx.fillStyle = '#3f7d2c';
    ctx.fillRect(-4, -30, 8, 30);
    for (const s of [-1, 1]) triangle('#4f9b36', 0, -4, s * 28, -16, s * 12, 0);
    const open = e.shot < 25 ? 10 : 3;
    oval(0, -36, 20, 17, color);
    triangle('#4a0f0f', 2, -36, 24, -36 - open, 24, -36 + open);
    eyes(-4, -44, 5, 4, 2);
  } else {
    ctx.scale(dir, 1);
    ctx.fillStyle = '#3b1616';
    ctx.fillRect(-35, -22, 22, 22 + wob * 3);
    ctx.fillRect(15, -22, 22, 22 - wob * 3);
    for (const s of [-1, 1]) triangle('#f0e2b6', s * 22, -92, s * 58, -138, s * 42, -78);
    oval(0, -62, 50, 48, color);
    oval(8, -45, 28, 25, e.flash > 12 ? '#fff' : '#c4624a');
    eyes(12, -82, 13, 9, 4, '#f00');
    ctx.strokeStyle = '#200'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-10, -102); ctx.lineTo(12, -90); ctx.lineTo(36, -102); ctx.stroke();
    for (const t of [-2, 16, 28]) triangle('#fff', t, -58, t + 5, -46, t + 10, -58);
  }
  ctx.restore();

  if (!e.dead && e.type !== 'boss' && e.hp < e.maxHp) {
    ctx.fillStyle = '#300';
    ctx.fillRect(x - 20, e.y - e.h - 14, 40, 6);
    ctx.fillStyle = '#ff5252';
    ctx.fillRect(x - 20, e.y - e.h - 14, 40 * e.hp / e.maxHp, 6);
  }
}

function drawHero() {
  const h = hero;
  if (h.invul > 0 && Math.floor(frame / 5) % 2) return;
  const x = h.x - camX;
  const air = !h.onGround;
  const swing = h.walk ? Math.sin(h.walk) * 0.35 : 0;
  const bob = h.walk ? -Math.abs(Math.cos(h.walk)) * 4 : Math.sin(frame * 0.05) * 1.2;
  const lunge = h.attack > 0 ? Math.sin((18 - h.attack) / 18 * Math.PI) : 0;

  ctx.save();
  ctx.translate(x, h.y);
  // the photo holds the sword on the left side, so mirror it when facing right
  ctx.scale(h.face > 0 ? -HERO_SCALE : HERO_SCALE, HERO_SCALE);
  ctx.translate(-SPRITE.cx, -SPRITE.feet);

  const leg = (image, hipX, angle, lift) => {
    ctx.save();
    ctx.translate(hipX, SPRITE.hipY - lift);
    ctx.rotate(angle);
    ctx.drawImage(image, -hipX, -SPRITE.hipY);
    ctx.restore();
  };
  leg(img.legL, SPRITE.hipL, air ? 0.3 : swing, air ? 40 : Math.max(0, Math.cos(h.walk || 1.6)) * 25);
  leg(img.legR, SPRITE.hipR, air ? -0.2 : -swing, air ? 15 : Math.max(0, -Math.cos(h.walk || 1.6)) * 25);

  ctx.translate(SPRITE.cx, SPRITE.hipY);
  ctx.rotate(-lunge * 0.2 - (h.walk ? 0.04 : 0));
  ctx.translate(-SPRITE.cx - lunge * 40, -SPRITE.hipY + bob / HERO_SCALE * (air ? 0 : 1));
  ctx.drawImage(img.body, 0, 0);
  ctx.restore();

  if (h.attack > 4) {
    const t = Math.min(1, (18 - h.attack) / 9);
    const big = h.combo === 2 ? 1 : 0.75;
    const from = h.combo === 1 ? 1.1 : -2.1;
    const to = h.combo === 1 ? -1.6 : 1.0;
    const angle = from + (to - from) * t;
    ctx.save();
    ctx.translate(x + h.face * 15, h.y - 38);
    ctx.scale(h.face * big, big);
    for (const [r, w, c] of [[62, 28, '#7fd4ff55'], [70, 12, '#bfeaffaa'], [76, 4, '#fff']]) {
      ctx.lineWidth = w;
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.arc(0, 0, r, from, angle, h.combo === 1);
      ctx.stroke();
    }
    ctx.rotate(angle);
    ctx.fillStyle = '#e8f2ff';
    ctx.strokeStyle = '#4a5a70';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(24, -6); ctx.lineTo(74, -5); ctx.lineTo(88, 0); ctx.lineTo(74, 5); ctx.lineTo(24, 6);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3d2f8f';
    ctx.fillRect(18, -14, 7, 28);
    ctx.fillRect(2, -4, 17, 8);
    ctx.restore();
  }
}

function drawGoal() {
  const x = LEVEL_END - 220 - camX;
  if (x > VW + 100) return;
  ctx.fillStyle = '#8b8f94';
  ctx.fillRect(x - 55, GROUND - 160, 26, 160);
  ctx.fillRect(x + 35, GROUND - 160, 26, 160);
  ctx.fillRect(x - 65, GROUND - 190, 136, 32);
  const rgb = boss().length ? '255, 70, 70' : '120, 220, 255';
  ctx.fillStyle = `rgba(${rgb}, ${0.35 + Math.sin(frame * 0.07) * 0.2})`;
  ctx.fillRect(x - 29, GROUND - 158, 64, 158);
}

function text(str, x, y, size, color = '#fff', align = 'center') {
  ctx.font = `bold ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.lineWidth = size / 6;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#142338';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function drawHUD() {
  for (let i = 0; i < MAX_HEARTS; i++) text('♥', 30 + i * 34, 42, 34, i < hearts ? '#ff4d5e' : '#556');
  drawGem(VW - 120, 30);
  text(`${score} / ${level.gems.length}`, VW - 100, 39, 24, '#fff', 'left');
  text(`⚔ ${kills}`, VW - 190, 39, 24);
  const b = boss()[0];
  if (b && Math.abs(b.x - hero.x) < 600) {
    text('OGRE KING', VW / 2, 70, 22, '#ffb0a0');
    ctx.fillStyle = '#300';
    ctx.fillRect(VW / 2 - 160, 80, 320, 14);
    ctx.fillStyle = '#ff4040';
    ctx.fillRect(VW / 2 - 160, 80, 320 * b.hp / b.maxHp, 14);
  }
}

function drawTitle() {
  drawBackground();
  const p = img.photo;
  if (p.complete && p.naturalWidth) {
    const h = 480, w = h * p.naturalWidth / p.naturalHeight;
    ctx.fillStyle = '#fff';
    ctx.fillRect(54, 24, w + 12, h + 12);
    ctx.drawImage(p, 60, 30, w, h);
  }
  text("Little Hero's", 690, 130, 56, '#ffe27a');
  text('Adventure', 690, 195, 56, '#ffe27a');
  text('Defeat the Ogre King to open the gate!', 690, 255, 22);
  text('← →  or  A D : run', 690, 310, 22);
  text('SPACE / ↑ : jump (twice for double jump)', 690, 345, 22);
  text('Left click / X / J : sword combo', 690, 380, 22);
  if (Math.floor(frame / 30) % 2 === 0) text('Press ENTER or tap to start', 690, 460, 28, '#8ff0ff');
}

function draw() {
  if (state === 'title') { drawTitle(); return; }
  ctx.save();
  if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  drawBackground();
  drawGoal();
  level.platforms.forEach(drawPlatform);
  for (const g of level.gems)
    if (!g.taken) drawGem(g.x - camX, g.y + Math.sin(frame * 0.08 + g.x) * 4);
  level.enemies.forEach(drawEnemy);
  for (const s of shots) {
    oval(s.x - camX, s.y, 10, 10, s.friendly ? '#8ff0ff' : '#5a1d08');
    oval(s.x - camX, s.y, 5, 5, s.friendly ? '#fff' : '#ff9d2e');
  }
  drawHero();
  for (const p of particles) {
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - camX - 3, p.y - 3, 6, 6);
  }
  ctx.restore();
  drawHUD();

  if (state === 'over' || state === 'win') {
    ctx.fillStyle = '#000a';
    ctx.fillRect(0, 0, VW, VH);
    const win = state === 'win';
    text(win ? 'You did it, hero!' : 'Game Over', VW / 2, 210, 60, win ? '#ffe27a' : '#ff7b86');
    text(`Gems: ${score} / ${level.gems.length}   Enemies: ${kills} / ${level.enemies.length}`, VW / 2, 280, 30);
    if (win) text(`Time: ${(time / 60).toFixed(1)} s`, VW / 2, 325, 30);
    text('Press ENTER or tap to play again', VW / 2, 400, 26, '#8ff0ff');
  }
}

// ---------- Loop (fixed 60 updates per second) ----------
reset();
let last = performance.now(), acc = 0;
function loop(now) {
  acc += Math.min(now - last, 100);
  last = now;
  while (acc >= 1000 / 60) {
    update();
    for (const k in pressed) delete pressed[k];
    acc -= 1000 / 60;
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
