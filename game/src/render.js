// Scene renderer: terrain, water, props, characters, lighting and weather.
import { WORLD, LANDMARKS, BEACONS } from './config.js';
import { clamp } from './world.js';

function shadow(ctx, x, y, rx) {
  ctx.fillStyle = 'rgba(20,40,20,.25)';
  ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.36, 0, 0, 7); ctx.fill();
}
function tree(ctx, p, t) {
  const sway = Math.sin(t * 1.1 + p.seed) * 2;
  shadow(ctx, p.x, p.y + 8, 30 * p.s);
  ctx.fillStyle = '#6b4a2f'; ctx.fillRect(p.x - 4 * p.s, p.y - 26 * p.s, 8 * p.s, 34 * p.s);
  if (p.type === 'pine') {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = ['#2e6b3e', '#357a47', '#3f8a52'][i];
      const w = (44 - i * 11) * p.s, y = p.y - (18 + i * 26) * p.s;
      ctx.beginPath(); ctx.moveTo(p.x - w + sway * i * .4, y); ctx.lineTo(p.x + w + sway * i * .4, y);
      ctx.lineTo(p.x + sway * i * .4, y - 44 * p.s); ctx.closePath(); ctx.fill();
    }
  } else {
    const cols = p.type === 'blossom' ? ['#f2a7c3', '#f7bed4', '#ffd9e8'] : ['#3f7d3a', '#4c9445', '#5fae52'];
    [[0, -62, 40], [-30, -42, 28], [30, -42, 28], [0, -38, 32]].forEach(([dx, dy, r], i) => {
      ctx.fillStyle = cols[i % 3];
      ctx.beginPath(); ctx.arc(p.x + dx * p.s + sway, p.y + dy * p.s, r * p.s, 0, 7); ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    ctx.beginPath(); ctx.arc(p.x - 12 * p.s + sway, p.y - 74 * p.s, 16 * p.s, 0, 7); ctx.fill();
  }
}
function prop(ctx, p, t, state) {
  const { x, y, s } = p;
  if (p.type === 'pine' || p.type === 'oak' || p.type === 'blossom') return tree(ctx, p, t);
  shadow(ctx, x, y + 6, 26 * s);
  if (p.type === 'peak') {
    ctx.fillStyle = '#8d99a6'; ctx.beginPath();
    ctx.moveTo(x - 70 * s, y + 10); ctx.lineTo(x, y - 150 * s); ctx.lineTo(x + 70 * s, y + 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4f9fc'; ctx.beginPath();
    ctx.moveTo(x - 26 * s, y - 96 * s); ctx.lineTo(x, y - 150 * s); ctx.lineTo(x + 26 * s, y - 96 * s);
    ctx.lineTo(x + 10 * s, y - 84 * s); ctx.lineTo(x - 8 * s, y - 90 * s); ctx.closePath(); ctx.fill();
  } else if (p.type === 'cactus') {
    ctx.fillStyle = '#4e9a5f';
    ctx.beginPath(); ctx.roundRect(x - 8 * s, y - 52 * s, 16 * s, 58 * s, 8 * s); ctx.fill();
    ctx.beginPath(); ctx.roundRect(x - 24 * s, y - 38 * s, 10 * s, 26 * s, 5 * s); ctx.fill();
    ctx.beginPath(); ctx.roundRect(x + 14 * s, y - 44 * s, 10 * s, 30 * s, 5 * s); ctx.fill();
    ctx.fillStyle = '#ff9ec4'; ctx.beginPath(); ctx.arc(x, y - 56 * s, 5 * s, 0, 7); ctx.fill();
  } else if (p.type === 'pillar') {
    ctx.fillStyle = '#cfc9b4'; ctx.fillRect(x - 13 * s, y - 74 * s, 26 * s, 80 * s);
    ctx.fillStyle = '#e6e0cb'; ctx.fillRect(x - 19 * s, y - 86 * s, 38 * s, 13 * s);
    ctx.fillRect(x - 19 * s, y - 2, 38 * s, 10 * s);
    ctx.fillStyle = 'rgba(90,110,70,.5)'; ctx.fillRect(x - 13 * s, y - 40 * s, 7 * s, 42 * s);
  } else if (p.type === 'rock') {
    ctx.fillStyle = '#939da6'; ctx.beginPath();
    ctx.moveTo(x - 24 * s, y + 6); ctx.lineTo(x - 12 * s, y - 20 * s); ctx.lineTo(x + 8 * s, y - 28 * s);
    ctx.lineTo(x + 24 * s, y + 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath();
    ctx.moveTo(x - 12 * s, y - 20 * s); ctx.lineTo(x + 8 * s, y - 28 * s); ctx.lineTo(x + 2 * s, y - 4); ctx.closePath(); ctx.fill();
  } else if (p.type === 'lighthouse') {
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#e8e2d2' : '#c94f4f'; ctx.fillRect(x - 26 + i * 2, y - 40 - i * 34, 52 - i * 4, 34); }
    ctx.fillStyle = '#33404f'; ctx.beginPath(); ctx.moveTo(x - 30, y - 210); ctx.lineTo(x + 30, y - 210); ctx.lineTo(x, y - 252); ctx.closePath(); ctx.fill();
    const glow = state.beaconsLit.has('light') || state.dayFrac > 0.72 || state.dayFrac < 0.22;
    ctx.fillStyle = glow ? '#ffe98a' : '#b9c6cf'; ctx.fillRect(x - 15, y - 208, 30, 26);
    if (glow) {
      const a = t * 0.5, grad = ctx.createRadialGradient(x, y - 195, 4, x, y - 195, 260);
      grad.addColorStop(0, 'rgba(255,233,138,.5)'); grad.addColorStop(1, 'rgba(255,233,138,0)');
      ctx.fillStyle = grad; ctx.beginPath(); ctx.moveTo(x, y - 195);
      ctx.arc(x, y - 195, 260, a - 0.22, a + 0.22); ctx.closePath(); ctx.fill();
    }
  } else if (p.type === 'hearttree') {
    ctx.fillStyle = '#5e4230';
    ctx.beginPath(); ctx.moveTo(x - 26, y + 14); ctx.quadraticCurveTo(x - 12, y - 90, x - 34, y - 150);
    ctx.lineTo(x - 8, y - 150); ctx.quadraticCurveTo(x, y - 90, x + 8, y - 150); ctx.lineTo(x + 36, y - 150);
    ctx.quadraticCurveTo(x + 14, y - 80, x + 28, y + 14); ctx.closePath(); ctx.fill();
    const bloom = state.won ? 1 : 0.35;
    [[0, -215, 88], [-72, -168, 58], [72, -168, 58], [0, -150, 66]].forEach(([dx, dy, r], i) => {
      ctx.fillStyle = ['#e58bb4', '#f2a7c3', '#f7bed4', '#ffd9e8'][i];
      ctx.globalAlpha = 0.55 + bloom * 0.45;
      ctx.beginPath(); ctx.arc(x + dx + Math.sin(t + i) * 3, y + dy, r, 0, 7); ctx.fill();
    });
    ctx.globalAlpha = 1;
    for (let i = 0; i < 14; i++) {
      const px = x + Math.sin(t * 0.7 + i * 2.4) * 110, py = y - 120 + ((t * 22 + i * 37) % 150);
      ctx.fillStyle = 'rgba(255,200,225,.85)'; ctx.beginPath(); ctx.arc(px, py, 3.4, 0, 7); ctx.fill();
    }
  } else if (p.type === 'stable') {
    ctx.fillStyle = '#a97c50'; ctx.fillRect(x - 62, y - 56, 124, 62);
    ctx.fillStyle = '#7c4a32'; ctx.beginPath(); ctx.moveTo(x - 74, y - 52); ctx.lineTo(x, y - 102); ctx.lineTo(x + 74, y - 52); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4a3220'; ctx.fillRect(x - 24, y - 44, 48, 50);
    ctx.fillStyle = '#e8c98a'; ctx.fillRect(x - 58, y - 18, 26, 14); ctx.fillRect(x + 34, y - 18, 26, 14);
  }
}
function house(ctx, h, t, night) {
  shadow(ctx, h.x, h.y + 34, 74);
  ctx.fillStyle = h.wall; ctx.fillRect(h.x - 58, h.y - 44, 116, 78);
  ctx.fillStyle = h.roof; ctx.beginPath();
  ctx.moveTo(h.x - 70, h.y - 40); ctx.lineTo(h.x, h.y - 104); ctx.lineTo(h.x + 70, h.y - 40); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.beginPath();
  ctx.moveTo(h.x, h.y - 104); ctx.lineTo(h.x + 70, h.y - 40); ctx.lineTo(h.x, h.y - 40); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6b4a2f'; ctx.fillRect(h.x - 13, h.y - 8, 26, 42);
  ctx.fillStyle = night ? '#ffd76e' : '#a8d4e8';
  ctx.fillRect(h.x - 44, h.y - 26, 22, 22); ctx.fillRect(h.x + 22, h.y - 26, 22, 22);
  ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 3;
  ctx.strokeRect(h.x - 44, h.y - 26, 22, 22); ctx.strokeRect(h.x + 22, h.y - 26, 22, 22);
  ctx.fillStyle = '#8a8f96'; ctx.fillRect(h.x + 34, h.y - 96, 16, 34);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.35 - i * 0.1})`;
    ctx.beginPath(); ctx.arc(h.x + 42 + Math.sin(t * 1.4 + i * 2) * 6, h.y - 108 - ((t * 16 + i * 18) % 52), 7 + i * 3, 0, 7); ctx.fill();
  }
}
export function drawPerson(ctx, e, t, opts = {}) {
  const bob = e.moving ? Math.abs(Math.sin(t * 11 + (e.phase || 0))) * 4 : Math.sin(t * 2 + (e.phase || 0)) * 1.2;
  const y = e.y - bob, flip = e.face < 0 ? -1 : 1;
  shadow(ctx, e.x, e.y + 16, 17);
  ctx.save(); ctx.translate(e.x, y); ctx.scale(flip, 1);
  ctx.fillStyle = opts.legs || '#4a4238';
  const stride = e.moving ? Math.sin(t * 11 + (e.phase || 0)) * 8 : 0;
  ctx.fillRect(-8 + stride * .6, 2, 6, 15); ctx.fillRect(3 - stride * .6, 2, 6, 15);
  ctx.fillStyle = e.color; ctx.beginPath(); ctx.roundRect(-12, -22, 24, 28, 9); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(-12, -22, 8, 28);
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(0, -33, 12, 0, 7); ctx.fill();
  ctx.fillStyle = e.hat || '#5e4632';
  ctx.beginPath(); ctx.arc(0, -37, 12.5, Math.PI, 0); ctx.fill();
  ctx.fillRect(-15, -39, 30, 4);
  ctx.fillStyle = '#26303a'; ctx.beginPath(); ctx.arc(5, -32, 1.9, 0, 7); ctx.fill();
  if (opts.sword) {
    const sw = e.swing > 0 ? Math.sin((1 - e.swing) * Math.PI) * 1.9 - 0.6 : 0.5;
    ctx.save(); ctx.translate(12, -14); ctx.rotate(sw);
    ctx.fillStyle = '#cfd8de'; ctx.fillRect(0, -2.5, 34, 5);
    ctx.fillStyle = '#8a6a3b'; ctx.fillRect(-7, -2, 8, 4);
    ctx.restore();
  }
  ctx.restore();
  if (opts.name) {
    ctx.font = '600 13px Georgia'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,20,16,.55)';
    const w = ctx.measureText(opts.name).width + 14;
    ctx.beginPath(); ctx.roundRect(e.x - w / 2, e.y - 74 - bob, w, 19, 9); ctx.fill();
    ctx.fillStyle = '#fff7e0'; ctx.fillText(opts.name, e.x, e.y - 60 - bob);
  }
}
function drawHorse(ctx, e, t) {
  const bob = e.moving ? Math.abs(Math.sin(t * 13)) * 5 : 0, flip = e.face < 0 ? -1 : 1;
  shadow(ctx, e.x, e.y + 18, 34);
  ctx.save(); ctx.translate(e.x, e.y - bob); ctx.scale(flip, 1);
  ctx.fillStyle = '#8a5f3d';
  const st = e.moving ? Math.sin(t * 13) * 10 : 0;
  ctx.fillRect(-26 + st * .5, 0, 7, 20); ctx.fillRect(18 - st * .5, 0, 7, 20);
  ctx.beginPath(); ctx.ellipse(0, -12, 36, 19, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(30, -24); ctx.rotate(-0.5);
  ctx.beginPath(); ctx.ellipse(10, 0, 19, 10, 0, 0, 7); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#5e3d24';
  ctx.beginPath(); ctx.ellipse(18, -34, 16, 7, -0.6, 0, 7); ctx.fill();
  ctx.fillRect(-40, -26, 7, 30);
  ctx.fillStyle = '#c94f4f'; ctx.fillRect(-13, -30, 26, 12);
  ctx.fillStyle = '#26303a'; ctx.beginPath(); ctx.arc(40, -30, 2.4, 0, 7); ctx.fill();
  ctx.restore();
}
function drawEnemy(ctx, e, t) {
  const hop = Math.abs(Math.sin(t * 6 + e.phase)) * (e.type === 'slime' ? 9 : 3);
  shadow(ctx, e.x, e.y + 14, 18);
  if (e.type === 'slime') {
    ctx.fillStyle = 'rgba(90,220,150,.88)';
    ctx.beginPath(); ctx.ellipse(e.x, e.y - hop, 20, 15 - hop * .3, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.beginPath(); ctx.ellipse(e.x - 7, e.y - 7 - hop, 6, 4, -0.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#173d28';
    ctx.beginPath(); ctx.arc(e.x - 6, e.y - 2 - hop, 2.4, 0, 7); ctx.arc(e.x + 6, e.y - 2 - hop, 2.4, 0, 7); ctx.fill();
  } else {
    const flip = e.face < 0 ? -1 : 1;
    ctx.save(); ctx.translate(e.x, e.y - hop); ctx.scale(flip, 1);
    ctx.fillStyle = '#3a4152';
    ctx.fillRect(-20, -2, 6, 16); ctx.fillRect(13, -2, 6, 16);
    ctx.beginPath(); ctx.ellipse(0, -12, 27, 15, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(26, -20, 14, 10, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(16, -28); ctx.lineTo(20, -40); ctx.lineTo(25, -28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffb03a'; ctx.beginPath(); ctx.arc(29, -22, 2.6, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(34, -14); ctx.lineTo(37, -7); ctx.lineTo(39, -14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2b3140'; ctx.fillRect(-34, -24, 7, 22);
    ctx.restore();
  }
  if (e.hp < e.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(e.x - 18, e.y - 44 - hop, 36, 5);
    ctx.fillStyle = '#ff6b6b'; ctx.fillRect(e.x - 17, e.y - 43 - hop, 34 * clamp(e.hp / e.maxHp, 0, 1), 3);
  }
}

export function drawScene(ctx, state, W, H) {
  const { cam, world, t } = state;
  ctx.fillStyle = '#2f7fb8'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(-cam.x, -cam.y);
  ctx.drawImage(world.ground, 0, 0, WORLD.w, WORLD.h);
  // animated water sparkle on lake + sea edge
  ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 26; i++) {
    const x = 830 + ((i * 173) % 700), y = 830 + ((i * 211) % 500) + Math.sin(t * 1.6 + i) * 4;
    if (Math.hypot((x - 1180) / 430, (y - 1080) / 300) < 0.78) {
      ctx.beginPath(); ctx.arc(x, y, 16 + (i % 4) * 6, 0.15 * Math.PI, 0.7 * Math.PI); ctx.stroke();
    }
  }
  // pickups
  for (const c of world.coins) if (!c.taken && onScreen(c, cam, W, H)) {
    const bob = Math.sin(t * 3 + c.phase) * 3;
    ctx.fillStyle = '#ffd76e'; ctx.beginPath(); ctx.ellipse(c.x, c.y + bob, 7, 9, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#e8a93c'; ctx.beginPath(); ctx.ellipse(c.x, c.y + bob, 4, 6, 0, 0, 7); ctx.fill();
  }
  for (const h of world.herbs) if (!h.taken && onScreen(h, cam, W, H)) {
    ctx.strokeStyle = '#2e7d46'; ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(h.x, h.y + 6); ctx.quadraticCurveTo(h.x + i * 8, h.y - 8, h.x + i * 11, h.y - 16); ctx.stroke(); }
    ctx.fillStyle = '#ff8fb5'; ctx.beginPath(); ctx.arc(h.x, h.y - 17, 4.5, 0, 7); ctx.fill();
  }
  for (const s of world.shards) if (!s.taken && onScreen(s, cam, W, H)) {
    const bob = Math.sin(t * 2.4 + s.phase) * 6;
    const grad = ctx.createRadialGradient(s.x, s.y + bob, 2, s.x, s.y + bob, 44);
    grad.addColorStop(0, 'rgba(255,240,170,.75)'); grad.addColorStop(1, 'rgba(255,240,170,0)');
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(s.x, s.y + bob, 44, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(s.x, s.y + bob); ctx.rotate(Math.sin(t * 1.8 + s.phase) * 0.35);
    ctx.fillStyle = '#ffe98a'; star(ctx, 0, 0, 5, 17, 7); ctx.fill();
    ctx.fillStyle = '#fff7d0'; star(ctx, 0, 0, 5, 10, 4); ctx.fill(); ctx.restore();
  }
  // beacons
  for (const b of BEACONS) {
    const lit = state.beaconsLit.has(b.id);
    shadow(ctx, b.x, b.y + 12, 26);
    ctx.fillStyle = '#7d7466'; ctx.beginPath();
    ctx.moveTo(b.x - 20, b.y + 12); ctx.lineTo(b.x - 11, b.y - 34); ctx.lineTo(b.x + 11, b.y - 34); ctx.lineTo(b.x + 20, b.y + 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4a4238'; ctx.beginPath(); ctx.ellipse(b.x, b.y - 36, 19, 7, 0, 0, 7); ctx.fill();
    if (lit) {
      const fl = Math.sin(t * 9 + b.x) * 4;
      const grad = ctx.createRadialGradient(b.x, b.y - 58, 3, b.x, b.y - 58, 120);
      grad.addColorStop(0, 'rgba(255,190,90,.65)'); grad.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(b.x, b.y - 58, 120, 0, 7); ctx.fill();
      ctx.fillStyle = '#ff9a3c'; flame(ctx, b.x, b.y - 34, 34 + fl);
      ctx.fillStyle = '#ffd76e'; flame(ctx, b.x, b.y - 34, 20 - fl * .5);
    }
  }
  // y-sorted drawables
  const night = state.dayFrac > 0.74 || state.dayFrac < 0.2;
  const drawables = [];
  for (const h of world.houses) if (onScreen(h, cam, W, H, 180)) drawables.push({ y: h.y + 34, fn: () => house(ctx, h, t, night) });
  for (const p of world.props) if (onScreen(p, cam, W, H, 220)) drawables.push({ y: p.y + 10, fn: () => prop(ctx, p, t, state) });
  for (const n of state.npcs) drawables.push({ y: n.y, fn: () => drawPerson(ctx, n, t, { name: n.name }) });
  for (const e of state.enemies) if (e.hp > 0 && onScreen(e, cam, W, H, 90)) drawables.push({ y: e.y, fn: () => drawEnemy(ctx, e, t) });
  if (state.horse && !state.riding) drawables.push({ y: state.horse.y, fn: () => drawHorse(ctx, state.horse, t) });
  drawables.push({ y: state.player.y + 1, fn: () => {
    if (state.riding) { drawHorse(ctx, state.player, t); const p = { ...state.player, y: state.player.y - 34 }; drawPerson(ctx, p, t, { sword: true }); }
    else drawPerson(ctx, state.player, t, { sword: true });
  } });
  drawables.sort((a, b) => a.y - b.y).forEach(d => d.fn());
  // particles
  for (const pt of state.particles) {
    ctx.globalAlpha = clamp(pt.life, 0, 1); ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // landmark labels
  ctx.font = '700 17px Georgia'; ctx.textAlign = 'center';
  for (const l of LANDMARKS) if (onScreen(l, cam, W, H, 60)) {
    ctx.fillStyle = 'rgba(12,24,18,.5)';
    const w = ctx.measureText(l.name).width + 22;
    ctx.beginPath(); ctx.roundRect(l.x - w / 2, l.y - 128, w, 26, 13); ctx.fill();
    ctx.fillStyle = '#fff3d6'; ctx.fillText(`${l.icon} ${l.name}`, l.x, l.y - 110);
  }
  ctx.restore();
  drawSky(ctx, state, W, H);
}
function onScreen(o, cam, W, H, m = 70) {
  return o.x > cam.x - m && o.x < cam.x + W + m && o.y > cam.y - m && o.y < cam.y + H + m;
}
export function star(ctx, x, y, points, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? inner : outer, a = i * Math.PI / points - Math.PI / 2;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
}
function flame(ctx, x, y, h) {
  ctx.beginPath(); ctx.moveTo(x - h * .42, y);
  ctx.quadraticCurveTo(x - h * .4, y - h * .6, x, y - h);
  ctx.quadraticCurveTo(x + h * .4, y - h * .6, x + h * .42, y);
  ctx.quadraticCurveTo(x, y + h * .16, x - h * .42, y); ctx.fill();
}
function drawSky(ctx, state, W, H) {
  const f = state.dayFrac; // 0 dawn, .25 noon, .5 dusk, .75 midnight
  const sun = Math.sin(f * Math.PI * 2 - Math.PI / 2) * -1; // 1 at noon-ish
  const dark = clamp(0.62 - sun * 0.62, 0, 0.62);
  if (dark > 0.02) { ctx.fillStyle = `rgba(16,24,64,${dark})`; ctx.fillRect(0, 0, W, H); }
  const dusk = clamp(1 - Math.abs(f - 0.5) * 9, 0, 1) + clamp(1 - Math.abs(f) * 9, 0, 1);
  if (dusk > 0.02) { ctx.fillStyle = `rgba(255,130,60,${dusk * 0.16})`; ctx.fillRect(0, 0, W, H); }
  if (dark > 0.3) { // stars + fireflies glow handled by particles; sky stars at edges
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    for (let i = 0; i < 60; i++) {
      const x = (i * 197) % W, y = (i * 131) % (H * 0.5);
      ctx.globalAlpha = (dark - 0.3) * (0.5 + 0.5 * Math.sin(state.t * 2 + i));
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  if (state.rain > 0) {
    ctx.strokeStyle = `rgba(190,220,255,${0.5 * state.rain})`; ctx.lineWidth = 1.6; ctx.beginPath();
    for (let i = 0; i < 130 * state.rain; i++) {
      const x = (i * 173 + state.t * 420) % (W + 60) - 30, y = (i * 271 + state.t * 760) % (H + 40) - 20;
      ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 17);
    }
    ctx.stroke();
    ctx.fillStyle = `rgba(60,80,110,${0.18 * state.rain})`; ctx.fillRect(0, 0, W, H);
  }
  const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(8,16,24,.34)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}
