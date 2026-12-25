// Emberfall Vale — game loop, input, quests, combat and world simulation.
import { WORLD, DAY_LENGTH, NPC_DEFS, BEACONS, QUESTS } from './config.js';
import { buildWorld, isBlocked, clamp, dist, makeRng } from './world.js';
import { drawScene } from './render.js';
import { drawHUD, drawFullMap, drawDialogue, drawTitle, drawEndScreen } from './hud.js';
import { initAudio, sfx, updateMusic } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
let W = 0, H = 0;
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize); resize();

const params = new URLSearchParams(location.search);
const rng = makeRng(987654);
const world = buildWorld();

const state = {
  mode: 'title', t: 0, elapsed: 0, cam: { x: 0, y: 0 }, world,
  player: { x: 620, y: 1720, face: 1, moving: false, hp: 5, maxHp: 5, stamina: 1, swing: 0, phase: 0, color: '#3f6fb5', hat: '#c94f4f' },
  horse: { x: 900, y: 1760, face: -1, moving: false },
  riding: false, coins: 0, shards: 0, herbs: 1, kills: 0, wolvesDown: 0,
  questIndex: 0, beaconsLit: new Set(), won: false,
  npcs: NPC_DEFS.map((d, i) => ({ ...d, homeX: d.x, homeY: d.y, face: i % 2 ? -1 : 1, moving: false, phase: i * 1.7, wanderT: rng() * 4 })),
  enemies: [], particles: [], dialogue: null, toast: '', toastT: 0, prompt: '',
  dayFrac: 0.12, rain: 0, rainTarget: 0, weatherT: 50, mapOpen: false, paused: false,
  keys: new Set(), mouse: { x: W / 2, y: H / 2, down: false },
  touch: { joyId: null, joyX: 0, joyY: 0, dx: 0, dy: 0 },
};
function spawnEnemies() {
  state.enemies = [];
  for (let i = 0; i < 9; i++) state.enemies.push(mkEnemy('slime', 900 + rng() * 1900, 500 + rng() * 1600));
  for (let i = 0; i < 8; i++) state.enemies.push(mkEnemy('wolf', 420 + rng() * 700, 340 + rng() * 620));
  for (let i = 0; i < 4; i++) state.enemies.push(mkEnemy('wolf', 2300 + rng() * 700, 300 + rng() * 700));
}
function mkEnemy(type, x, y) {
  return { type, x, y, homeX: x, homeY: y, face: 1, hp: type === 'wolf' ? 3 : 2, maxHp: type === 'wolf' ? 3 : 2,
           phase: rng() * 6, hurtT: 0, atkT: 0, wanderT: rng() * 3, vx: 0, vy: 0 };
}
spawnEnemies();

function toast(msg) { state.toast = msg; state.toastT = 3.2; statusEl.textContent = msg; }
function burst(x, y, color, n = 16, speed = 130) {
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2, v = speed * (0.3 + rng());
    state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.9, r: 2.4 + rng() * 3, color });
  }
}
function advanceQuest() {
  state.questIndex++;
  sfx.quest();
  const q = QUESTS[state.questIndex];
  toast(q ? `✦ New quest: ${q.title}` : '✦ The vale is awake!');
}
function checkQuest() {
  const q = QUESTS[state.questIndex]; if (!q) return;
  if (q.id === 'shards' && state.shards >= 5) { toast('✦ Ember Charm earned — you run swifter!'); advanceQuest(); }
  else if (q.id === 'beacons' && state.beaconsLit.size >= 3) { toast('✦ Dawn Lantern earned!'); advanceQuest(); }
  else if (q.id === 'wolves' && state.wolvesDown >= 6) {
    state.coins += 40; state.herbs += 1; toast('✦ Whisperwood is safe — +40 coins, +1 herb'); advanceQuest();
  }
}

// ---------- input ----------
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  initAudio();
  if (state.mode === 'title' && (k === 'enter' || k === ' ')) return startGame();
  if ((state.mode === 'won' || state.mode === 'fainted') && k === 'enter') return resumeAfterEnd();
  if (k === 'm') state.mapOpen = !state.mapOpen;
  if (k === 'escape') { state.mapOpen = false; state.dialogue = null; }
  if (k === 'p') state.paused = !state.paused;
  if (k === 'e') interact();
  if (k === 'v') toggleHorse();
  if (k === 'q') eatHerb();
  if (k === ' ') swing();
  state.keys.add(k);
});
addEventListener('keyup', e => state.keys.delete(e.key.toLowerCase()));
canvas.addEventListener('mousemove', e => { state.mouse.x = e.clientX; state.mouse.y = e.clientY; });
canvas.addEventListener('mousedown', e => {
  initAudio();
  if (state.mode === 'title') return startGame();
  if (state.mode === 'won' || state.mode === 'fainted') return resumeAfterEnd();
  if (state.dialogue) return interact();
  if (state.mapOpen) { state.mapOpen = false; return; }
  swing();
});
canvas.addEventListener('touchstart', e => {
  initAudio();
  if (state.mode !== 'play') { if (state.mode === 'title') startGame(); else resumeAfterEnd(); return; }
  for (const t of e.changedTouches) {
    if (t.clientX < W * 0.45 && state.touch.joyId === null) {
      state.touch.joyId = t.identifier; state.touch.joyX = t.clientX; state.touch.joyY = t.clientY;
    } else if (t.clientX > W - 110 && t.clientY > H - 240) swing();
    else if (t.clientX > W - 110) interact();
  }
  e.preventDefault();
}, { passive: false });
canvas.addEventListener('touchmove', e => {
  for (const t of e.changedTouches) if (t.identifier === state.touch.joyId) {
    const dx = t.clientX - state.touch.joyX, dy = t.clientY - state.touch.joyY;
    const m = Math.hypot(dx, dy) || 1, c = Math.min(m, 52);
    state.touch.dx = dx / m * (c / 52); state.touch.dy = dy / m * (c / 52);
  }
  e.preventDefault();
}, { passive: false });
const endTouch = e => {
  for (const t of e.changedTouches) if (t.identifier === state.touch.joyId) {
    state.touch.joyId = null; state.touch.dx = state.touch.dy = 0;
  }
};
canvas.addEventListener('touchend', endTouch); canvas.addEventListener('touchcancel', endTouch);

function startGame() {
  state.mode = 'play';
  toast('✦ Quest: A Village in Need — find Elder Mira');
}
function resumeAfterEnd() {
  if (state.mode === 'fainted') {
    state.player.x = 620; state.player.y = 1720; state.player.hp = state.player.maxHp;
    state.coins = Math.max(0, state.coins - 10);
  }
  state.mode = 'play';
}
function swing() {
  const p = state.player;
  if (state.mode !== 'play' || p.swing > 0) return;
  p.swing = 1; sfx.swing();
  const aimX = p.x + (state.mouse.x - W / 2), aimY = p.y + (state.mouse.y - H / 2);
  p.face = aimX >= p.x ? 1 : -1;
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    const d = dist(p, e), ang = Math.abs(Math.atan2(e.y - p.y, e.x - p.x) - Math.atan2(aimY - p.y, aimX - p.x));
    if (d < 92 && (ang < 1.25 || ang > Math.PI * 2 - 1.25)) {
      e.hp--; e.hurtT = 0.35;
      const kb = 190 / Math.max(d, 1);
      e.x += (e.x - p.x) * kb * 0.16; e.y += (e.y - p.y) * kb * 0.16;
      burst(e.x, e.y - 14, e.type === 'wolf' ? '#9fb4d8' : '#8fe8ae', 12);
      sfx.hit();
      if (e.hp <= 0) {
        state.kills++; state.coins += e.type === 'wolf' ? 8 : 4;
        burst(e.x, e.y - 10, '#ffd76e', 24, 170);
        if (e.type === 'wolf' && Math.hypot(e.homeX - 760, e.homeY - 620) < 900) state.wolvesDown++;
        toast(e.type === 'wolf' ? 'Shadow wolf driven off! +8 coins' : 'Slime splatted! +4 coins');
        setTimeout(() => { if (e.hp <= 0) Object.assign(e, mkEnemy(e.type, e.homeX, e.homeY)); }, 45000);
        checkQuest();
      }
    }
  }
}
function eatHerb() {
  const p = state.player;
  if (state.herbs > 0 && p.hp < p.maxHp) {
    state.herbs--; p.hp = Math.min(p.maxHp, p.hp + 2);
    burst(p.x, p.y - 30, '#8fe388', 18, 90); sfx.heal(); toast('🌿 Herb eaten — hearts restored');
  } else if (state.herbs <= 0) toast('No herbs — gather glowing pink herbs in the wilds');
}
function toggleHorse() {
  if (state.riding) {
    state.riding = false;
    state.horse = { x: state.player.x + 46, y: state.player.y + 10, face: state.player.face, moving: false };
    toast('You dismount Bramble');
  } else if (dist(state.player, state.horse) < 110) {
    state.riding = true; toast('🐴 Riding Bramble — swift as the wind! V to dismount');
    sfx.quest();
  } else toast('Bramble waits by the village stable (east of the village)');
}
function interact() {
  if (state.mode !== 'play') return;
  const p = state.player;
  if (state.dialogue) {
    const d = state.dialogue;
    sfx.talk();
    if (d.line < d.npc.lines.length - 1) { d.line++; return; }
    state.dialogue = null;
    if (d.npc.name === 'Elder Mira' && state.questIndex === 0) advanceQuest();
    return;
  }
  for (const b of BEACONS) {
    if (dist(p, b) < 86 && !state.beaconsLit.has(b.id)) {
      state.beaconsLit.add(b.id); sfx.beacon();
      burst(b.x, b.y - 60, '#ffb45e', 42, 210);
      toast(`🔥 ${b.name} lit! (${state.beaconsLit.size}/3)`);
      checkQuest(); return;
    }
  }
  if (Math.hypot(p.x - 1650, p.y - 1950) < 130 && state.questIndex === 4 && !state.won) {
    state.won = true; state.mode = 'won'; sfx.win();
    for (let i = 0; i < 5; i++) burst(1650 + (rng() - .5) * 320, 1820 + rng() * 160, ['#ffb7d9', '#ffe98a', '#8fe388'][i % 3], 40, 240);
    state.questIndex = QUESTS.length;
    return;
  }
  let best = null, bd = 96;
  for (const n of state.npcs) { const d = dist(p, n); if (d < bd) { bd = d; best = n; } }
  if (best) { state.dialogue = { npc: best, line: 0 }; best.face = p.x >= best.x ? 1 : -1; sfx.talk(); }
}

// ---------- simulation ----------
function moveEntity(e, dx, dy, dt, radius = 16) {
  const nx = e.x + dx * dt, ny = e.y + dy * dt;
  if (!isBlocked(world, nx, e.y, radius)) e.x = nx;
  if (!isBlocked(world, e.x, ny, radius)) e.y = ny;
}
function update(dt) {
  state.t += dt;
  if (state.toastT > 0) state.toastT -= dt;
  for (const pt of state.particles) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 260 * dt; pt.life -= dt * 1.1;
  }
  state.particles = state.particles.filter(pt => pt.life > 0);
  if (state.mode === 'title') { // slow cinematic pan across the vale
    const a = state.t * 0.045;
    state.cam.x = clamp(1500 + Math.cos(a) * 850 - W / 2, 0, WORLD.w - W);
    state.cam.y = clamp(1250 + Math.sin(a) * 520 - H / 2, 0, WORLD.h - H);
    state.dayFrac = 0.1 + Math.sin(state.t * 0.05) * 0.03;
    return;
  }
  if (state.paused || state.mapOpen || state.mode !== 'play') return;
  state.elapsed += dt;
  state.dayFrac = (state.dayFrac + dt / DAY_LENGTH) % 1;
  state.weatherT -= dt;
  if (state.weatherT <= 0) { state.weatherT = 45 + rng() * 70; state.rainTarget = rng() > 0.62 ? 1 : 0; }
  state.rain += clamp(state.rainTarget - state.rain, -dt * 0.25, dt * 0.25);
  updateMusic(dt, state.dayFrac > 0.72 || state.dayFrac < 0.22);

  const p = state.player, k = state.keys;
  let dx = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0) + state.touch.dx;
  let dy = (k.has('s') || k.has('arrowdown') ? 1 : 0) - (k.has('w') || k.has('arrowup') ? 1 : 0) + state.touch.dy;
  const mag = Math.hypot(dx, dy);
  if (mag > 1) { dx /= mag; dy /= mag; }
  const sprinting = (k.has('shift')) && mag > 0.1 && p.stamina > 0.02 && !state.riding;
  p.stamina = clamp(p.stamina + (sprinting ? -dt * 0.34 : dt * 0.22), 0, 1);
  const charm = state.questIndex > 1 ? 1.14 : 1;
  const speed = (state.riding ? 430 : sprinting ? 335 : 218) * charm;
  p.moving = mag > 0.08;
  if (p.moving) {
    if (Math.abs(dx) > 0.08) p.face = dx > 0 ? 1 : -1;
    moveEntity(p, dx * speed, dy * speed, dt, state.riding ? 22 : 16);
    if (state.riding && rng() > 0.6) burst(p.x - dx * 30, p.y + 14, 'rgba(210,190,150,.8)', 1, 26);
  }
  if (p.swing > 0) p.swing = Math.max(0, p.swing - dt * 4.4);
  state.cam.x = clamp(p.x - W / 2 + dx * 46, 0, Math.max(0, WORLD.w - W));
  state.cam.y = clamp(p.y - H / 2 + dy * 34, 0, Math.max(0, WORLD.h - H));
  if (WORLD.w < W) state.cam.x = (WORLD.w - W) / 2;
  if (WORLD.h < H) state.cam.y = (WORLD.h - H) / 2;

  // pickups
  for (const c of world.coins) if (!c.taken && dist(p, c) < 34) { c.taken = true; state.coins++; sfx.coin(); burst(c.x, c.y, '#ffd76e', 7, 70); }
  for (const h of world.herbs) if (!h.taken && dist(p, h) < 36) {
    h.taken = true; state.herbs++; sfx.heal(); toast(`🌿 Herb gathered (${state.herbs}) — Q to eat`);
    setTimeout(() => h.taken = false, 60000);
  }
  for (const s of world.shards) if (!s.taken && dist(p, s) < 42) {
    s.taken = true; state.shards++; sfx.shard();
    burst(s.x, s.y, '#ffe98a', 34, 190);
    toast(`✦ Star Shard ${state.shards}/12 gathered!`);
    checkQuest();
  }
  // npcs wander near home
  for (const n of state.npcs) {
    n.wanderT -= dt;
    if (n.wanderT <= 0) { n.wanderT = 2.4 + rng() * 3; n.tx = n.homeX + (rng() - .5) * 150; n.ty = n.homeY + (rng() - .5) * 110; }
    const d = Math.hypot((n.tx ?? n.x) - n.x, (n.ty ?? n.y) - n.y);
    n.moving = d > 8 && dist(p, n) > 90;
    if (n.moving) {
      const vx = (n.tx - n.x) / d * 44, vy = (n.ty - n.y) / d * 44;
      n.face = vx >= 0 ? 1 : -1; moveEntity(n, vx, vy, dt);
    }
  }
  // enemies: chase in range, wander otherwise, bite on contact
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    e.hurtT = Math.max(0, e.hurtT - dt); e.atkT = Math.max(0, e.atkT - dt);
    const d = dist(p, e), aggro = e.type === 'wolf' ? 330 : 240;
    let vx = 0, vy = 0;
    if (d < aggro && d > 40) { vx = (p.x - e.x) / d; vy = (p.y - e.y) / d; }
    else {
      e.wanderT -= dt;
      if (e.wanderT <= 0) { e.wanderT = 2 + rng() * 3; e.tx = e.homeX + (rng() - .5) * 320; e.ty = e.homeY + (rng() - .5) * 320; }
      const wd = Math.hypot((e.tx ?? e.x) - e.x, (e.ty ?? e.y) - e.y);
      if (wd > 12) { vx = (e.tx - e.x) / wd * 0.4; vy = (e.ty - e.y) / wd * 0.4; }
    }
    const sp = (e.type === 'wolf' ? 148 : 92) * (e.hurtT > 0 ? 0.25 : 1);
    if (vx || vy) { e.face = vx >= 0 ? 1 : -1; moveEntity(e, vx * sp, vy * sp, dt, 15); }
    if (d < 46 && e.atkT <= 0 && !state.riding) {
      e.atkT = 1.05; p.hp -= e.type === 'wolf' ? 1 : 0.5; sfx.hurt();
      burst(p.x, p.y - 24, '#ff8f9e', 14, 110);
      toast(e.type === 'wolf' ? '🐺 The shadow wolf bites! Fight back — click to swing' : 'A slime bumps you!');
      if (p.hp <= 0) { state.mode = 'fainted'; }
    }
  }
  // fireflies at night, petals by day in the grove
  const night = state.dayFrac > 0.72 || state.dayFrac < 0.22;
  if (rng() > 0.72) {
    state.particles.push({ x: p.x + (rng() - .5) * W, y: p.y + (rng() - .5) * H,
      vx: (rng() - .5) * 22, vy: -8 - rng() * 16, life: 1.6, r: 2.2,
      color: night ? '#ffe98a' : 'rgba(255,255,255,.75)' });
  }
  // contextual prompt
  state.prompt = '';
  if (!state.dialogue) {
    const npc = state.npcs.find(n => dist(p, n) < 92);
    const beacon = BEACONS.find(b => dist(p, b) < 86 && !state.beaconsLit.has(b.id));
    if (beacon) state.prompt = `E — Light the ${beacon.name} 🔥`;
    else if (Math.hypot(p.x - 1650, p.y - 1950) < 130 && state.questIndex === 4) state.prompt = 'E — Wake the Heart Tree ✿';
    else if (npc) state.prompt = `E — Talk to ${npc.name}`;
    else if (!state.riding && dist(p, state.horse) < 110) state.prompt = 'V — Ride Bramble 🐴';
  }
}

// ---------- screenshot scenes (deterministic, for shots.json) ----------
function applyShot(name) {
  const p = state.player;
  state.mode = 'play';
  if (name === 'cover') {
    p.x = 980; p.y = 1420; p.face = 1; state.questIndex = 1; state.shards = 2; state.coins = 23;
    state.dayFrac = 0.16; state.toast = '✦ Star Shard 2/12 gathered!'; state.toastT = 99;
  } else if (name === 'village') {
    p.x = 700; p.y = 1660; state.questIndex = 0; state.dayFrac = 0.2;
    state.dialogue = { npc: state.npcs[0], line: 1 };
  } else if (name === 'beacon') {
    p.x = 3010; p.y = 1240; p.face = 1; state.questIndex = 2;
    state.beaconsLit = new Set(['lake', 'ruins', 'light']); state.shards = 6; state.coins = 41;
    state.dayFrac = 0.5; state.riding = true;
    state.toast = '🔥 Gullwing Beacon lit! (3/3)'; state.toastT = 99;
  } else if (name === 'map') {
    p.x = 1850; p.y = 900; state.questIndex = 2; state.shards = 5;
    state.beaconsLit = new Set(['lake']); state.mapOpen = true; state.dayFrac = 0.18;
  }
  state.cam.x = clamp(p.x - W / 2, 0, Math.max(0, WORLD.w - W));
  state.cam.y = clamp(p.y - H / 2, 0, Math.max(0, WORLD.h - H));
}
if (params.get('shot')) applyShot(params.get('shot'));

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  update(dt);
  drawScene(ctx, state, W, H);
  if (state.mode === 'title') drawTitle(ctx, state, W, H);
  else {
    drawHUD(ctx, state, W, H);
    drawDialogue(ctx, state, W, H);
    if (state.mapOpen) drawFullMap(ctx, state, W, H);
    if (state.paused) {
      ctx.fillStyle = 'rgba(10,18,16,.6)'; ctx.fillRect(0, 0, W, H);
      ctx.font = '700 42px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff7e0';
      ctx.fillText('❚❚ Paused — P to resume', W / 2, H / 2);
    }
    if (state.mode === 'won') drawEndScreen(ctx, state, W, H, true);
    if (state.mode === 'fainted') drawEndScreen(ctx, state, W, H, false);
  }
  // touch joystick + buttons
  if (state.touch.joyId !== null) {
    ctx.fillStyle = 'rgba(255,255,255,.16)';
    ctx.beginPath(); ctx.arc(state.touch.joyX, state.touch.joyY, 54, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.beginPath(); ctx.arc(state.touch.joyX + state.touch.dx * 44, state.touch.joyY + state.touch.dy * 44, 24, 0, 7); ctx.fill();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
