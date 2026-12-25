// HUD, minimap, full-screen map, dialogue and title screens.
import { WORLD, LANDMARKS, ROADS, QUESTS } from './config.js';
import { clamp } from './world.js';
import { star } from './render.js';

function panel(ctx, x, y, w, h, r = 16) {
  ctx.fillStyle = 'rgba(14,26,22,.78)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,150,.4)'; ctx.lineWidth = 1.6; ctx.stroke();
}
function heart(ctx, x, y, s, filled) {
  ctx.fillStyle = filled ? '#ff5f7a' : 'rgba(255,255,255,.22)';
  ctx.beginPath();
  ctx.moveTo(x, y + s * .85);
  ctx.bezierCurveTo(x - s * 1.15, y, x - s * .55, y - s * .95, x, y - s * .3);
  ctx.bezierCurveTo(x + s * .55, y - s * .95, x + s * 1.15, y, x, y + s * .85);
  ctx.fill();
}
export function questTarget(state) {
  const q = QUESTS[state.questIndex];
  if (!q) return null;
  if (q.id === 'shards') {
    let best = null, bd = 1e9;
    for (const s of state.world.shards) if (!s.taken) {
      const d = Math.hypot(s.x - state.player.x, s.y - state.player.y);
      if (d < bd) { bd = d; best = s; }
    }
    return best && { ...best, label: 'Star Shard' };
  }
  if (q.id === 'beacons') {
    const b = [{ id:'lake', x:1420, y:1010, label:'Mirror Lake Beacon' },
               { id:'ruins', x:1920, y:700, label:'Ruins Beacon' },
               { id:'light', x:3090, y:1180, label:'Gullwing Beacon' }]
      .find(b => !state.beaconsLit.has(b.id));
    return b || null;
  }
  if (q.id === 'wolves') return { x:760, y:620, label:'Whisperwood wolves' };
  const l = LANDMARKS.find(l => l.id === q.target);
  return l && { x:l.x, y:l.y, label:l.name };
}

export function drawHUD(ctx, state, W, H) {
  const p = state.player;
  // hearts + stamina
  panel(ctx, 16, 14, 218, 64);
  for (let i = 0; i < p.maxHp; i++) heart(ctx, 42 + i * 34, 40, 13, i < Math.ceil(p.hp));
  ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.roundRect(30, 60, 188, 8, 4); ctx.fill();
  ctx.fillStyle = '#8fe388'; ctx.beginPath(); ctx.roundRect(30, 60, 188 * clamp(p.stamina, 0, 1), 8, 4); ctx.fill();
  // purse
  panel(ctx, 16, 88, 218, 42);
  ctx.fillStyle = '#ffd76e'; ctx.beginPath(); ctx.ellipse(42, 109, 9, 11, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffe98a'; star(ctx, 118, 109, 5, 11, 4.5); ctx.fill();
  ctx.font = '700 18px Georgia'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff3d6';
  ctx.fillText(String(state.coins), 60, 116);
  ctx.fillText(`${state.shards}/12`, 138, 116);
  ctx.font = '15px Georgia'; ctx.fillStyle = '#bfe8c8';
  ctx.fillText(`🌿 ${state.herbs}`, 182, 115);
  // clock + compass
  const f = state.dayFrac, hh = Math.floor((f * 24 + 6) % 24), mm = Math.floor(((f * 24 + 6) % 1) * 60);
  panel(ctx, W / 2 - 108, 14, 216, 42);
  ctx.textAlign = 'center'; ctx.font = '700 17px Georgia'; ctx.fillStyle = '#fff3d6';
  const icon = f > 0.72 || f < 0.22 ? 'Night' : 'Day';
  ctx.fillText(`${icon} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}   ${state.rain > 0.3 ? '🌧 Rain' : 'Emberfall Vale'}`, W / 2, 41);
  // quest tracker
  const q = QUESTS[state.questIndex];
  if (q) {
    panel(ctx, 16, H - 134, Math.min(430, W - 32), 118);
    ctx.textAlign = 'left';
    ctx.font = '700 13px Georgia'; ctx.fillStyle = '#ffd76e';
    ctx.fillText(`✦ QUEST ${state.questIndex + 1}/${QUESTS.length} — ${q.giver.toUpperCase()}`, 34, H - 108);
    ctx.font = '700 21px Georgia'; ctx.fillStyle = '#fff7e0';
    ctx.fillText(q.title, 34, H - 82);
    ctx.font = '15px Georgia'; ctx.fillStyle = '#d8e8d8';
    wrapText(ctx, questProgressText(state), 34, H - 58, Math.min(394, W - 68), 19);
  }
  drawMinimap(ctx, state, W, H);
  // objective edge arrow
  const tgt = questTarget(state);
  if (tgt && state.mode === 'play') {
    const sx = tgt.x - state.cam.x, sy = tgt.y - state.cam.y;
    if (sx < 30 || sx > W - 30 || sy < 30 || sy > H - 30) {
      const cx = clamp(sx, 56, W - 56), cy = clamp(sy, 120, H - 150);
      const a = Math.atan2(sy - H / 2, sx - W / 2);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
      ctx.fillStyle = '#ffd76e'; ctx.beginPath();
      ctx.moveTo(20, 0); ctx.lineTo(-10, -12); ctx.lineTo(-4, 0); ctx.lineTo(-10, 12); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.font = '700 13px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff3d6';
      const d = Math.round(Math.hypot(tgt.x - p.x, tgt.y - p.y) / 10);
      ctx.fillText(`${tgt.label} · ${d}m`, cx, cy + 32);
    } else {
      const bob = Math.sin(state.t * 3.4) * 6;
      ctx.fillStyle = '#ffd76e'; star(ctx, sx, sy - 92 + bob, 5, 15, 6); ctx.fill();
    }
  }
  if (state.toast && state.toastT > 0) {
    ctx.globalAlpha = clamp(state.toastT, 0, 1);
    ctx.font = '700 20px Georgia';
    const w = ctx.measureText(state.toast).width + 44;
    panel(ctx, W / 2 - w / 2, 72, w, 46, 23);
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff3d6';
    ctx.fillText(state.toast, W / 2, 102);
    ctx.globalAlpha = 1;
  }
  if (state.prompt) {
    ctx.font = '700 17px Georgia';
    const w = ctx.measureText(state.prompt).width + 40;
    panel(ctx, W / 2 - w / 2, H - 176, w, 42, 21);
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff7e0';
    ctx.fillText(state.prompt, W / 2, H - 149);
  }
}
export function questProgressText(state) {
  const q = QUESTS[state.questIndex]; if (!q) return '';
  if (q.id === 'shards') return `Gather Star Shards — ${Math.min(state.shards, 5)}/5 found. ${q.text}`;
  if (q.id === 'beacons') return `Beacons lit — ${state.beaconsLit.size}/3. ${q.text}`;
  if (q.id === 'wolves') return `Wolves driven off — ${Math.min(state.wolvesDown, 6)}/6. ${q.text}`;
  return q.text;
}
function drawMinimap(ctx, state, W, H) {
  const mw = 196, mh = mw * WORLD.h / WORLD.w, x = W - mw - 16, y = 14;
  panel(ctx, x - 8, y - 8, mw + 16, mh + 40);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, mw, mh, 10); ctx.clip();
  ctx.drawImage(state.world.ground, x, y, mw, mh);
  ctx.strokeStyle = 'rgba(255,220,140,.85)'; ctx.lineWidth = 2;
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([rx, ry], i) => i ? ctx.lineTo(x + rx / WORLD.w * mw, y + ry / WORLD.h * mh)
                                     : ctx.moveTo(x + rx / WORLD.w * mw, y + ry / WORLD.h * mh));
    ctx.stroke();
  }
  for (const l of LANDMARKS) {
    ctx.fillStyle = l.color; ctx.beginPath();
    ctx.arc(x + l.x / WORLD.w * mw, y + l.y / WORLD.h * mh, 3.4, 0, 7); ctx.fill();
  }
  const tgt = questTarget(state);
  if (tgt) {
    ctx.fillStyle = '#ffd76e';
    star(ctx, x + tgt.x / WORLD.w * mw, y + tgt.y / WORLD.h * mh, 5, 8 + Math.sin(state.t * 4) * 1.6, 3.4); ctx.fill();
  }
  const px = x + state.player.x / WORLD.w * mw, py = y + state.player.y / WORLD.h * mh;
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#26303a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(px, py, 5, 0, 7); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.font = '700 13px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff3d6';
  ctx.fillText('MAP — press M', x + mw / 2, y + mh + 24);
}
export function drawFullMap(ctx, state, W, H) {
  ctx.fillStyle = 'rgba(10,18,16,.88)'; ctx.fillRect(0, 0, W, H);
  const mw = Math.min(W - 90, (H - 150) * WORLD.w / WORLD.h), mh = mw * WORLD.h / WORLD.w;
  const x = (W - mw) / 2, y = 74;
  ctx.font = '700 30px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff3d6';
  ctx.fillText('✦  Map of Emberfall Vale  ✦', W / 2, 48);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, mw, mh, 18); ctx.clip();
  ctx.drawImage(state.world.ground, x, y, mw, mh);
  ctx.strokeStyle = '#ffe1a0'; ctx.lineWidth = 3.4; ctx.setLineDash([9, 7]);
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([rx, ry], i) => i ? ctx.lineTo(x + rx / WORLD.w * mw, y + ry / WORLD.h * mh)
                                     : ctx.moveTo(x + rx / WORLD.w * mw, y + ry / WORLD.h * mh));
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,220,150,.7)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.roundRect(x, y, mw, mh, 18); ctx.stroke();
  ctx.font = '700 15px Georgia';
  for (const l of LANDMARKS) {
    const lx = x + l.x / WORLD.w * mw, ly = y + l.y / WORLD.h * mh;
    ctx.fillStyle = l.color; ctx.beginPath(); ctx.arc(lx, ly, 7, 0, 7); ctx.fill();
    ctx.strokeStyle = '#26303a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff7e0'; ctx.strokeStyle = 'rgba(10,20,16,.8)';
    ctx.lineWidth = 3.4; ctx.strokeText(l.name, lx, ly - 14); ctx.fillText(l.name, lx, ly - 14);
  }
  for (const s of state.world.shards) if (!s.taken) {
    ctx.fillStyle = '#ffe98a';
    star(ctx, x + s.x / WORLD.w * mw, y + s.y / WORLD.h * mh, 5, 7, 3); ctx.fill();
  }
  const tgt = questTarget(state);
  if (tgt) {
    ctx.strokeStyle = '#ffd76e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x + tgt.x / WORLD.w * mw, y + tgt.y / WORLD.h * mh, 17 + Math.sin(state.t * 4) * 3, 0, 7); ctx.stroke();
  }
  const px = x + state.player.x / WORLD.w * mw, py = y + state.player.y / WORLD.h * mh;
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#26303a'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(px, py, 8, 0, 7); ctx.fill(); ctx.stroke();
  ctx.font = '700 14px Georgia'; ctx.fillStyle = '#fff';
  ctx.fillText('YOU', px, py - 15);
  ctx.font = '16px Georgia'; ctx.fillStyle = '#d8e8d8';
  ctx.fillText('Golden dashed lines are roads · ✦ marks your quest · M or Esc to close', W / 2, y + mh + 36);
}
export function drawDialogue(ctx, state, W, H) {
  const d = state.dialogue; if (!d) return;
  const w = Math.min(760, W - 40), x = (W - w) / 2, y = H - 238;
  panel(ctx, x, y, w, 128, 20);
  ctx.fillStyle = d.npc.color; ctx.beginPath(); ctx.arc(x + 52, y + 52, 30, 0, 7); ctx.fill();
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(x + 52, y + 44, 17, 0, 7); ctx.fill();
  ctx.fillStyle = d.npc.hat; ctx.beginPath(); ctx.arc(x + 52, y + 38, 17.5, Math.PI, 0); ctx.fill();
  ctx.fillRect(x + 31, y + 35, 42, 5);
  ctx.textAlign = 'left'; ctx.font = '700 21px Georgia'; ctx.fillStyle = '#ffd76e';
  ctx.fillText(d.npc.name, x + 100, y + 40);
  ctx.font = 'italic 14px Georgia'; ctx.fillStyle = '#b8cdb8';
  ctx.fillText(d.npc.role, x + 100, y + 61);
  ctx.font = '19px Georgia'; ctx.fillStyle = '#fff7e0';
  wrapText(ctx, d.npc.lines[d.line % d.npc.lines.length], x + 100, y + 90, w - 130, 24);
  ctx.font = '700 13px Georgia'; ctx.fillStyle = '#9fd8a8'; ctx.textAlign = 'right';
  ctx.fillText('E / Click ▸', x + w - 22, y + 112);
}
export function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) { ctx.fillText(line, x, yy); line = ''; yy += lh; }
    line += word + ' ';
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}
export function drawTitle(ctx, state, W, H) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(16,32,52,.25)'); grad.addColorStop(0.55, 'rgba(16,32,52,.08)');
  grad.addColorStop(1, 'rgba(10,22,18,.72)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe98a'; star(ctx, W / 2, H * 0.16, 5, 30, 12); ctx.fill();
  ctx.font = '700 64px Georgia'; ctx.fillStyle = '#fff7e0';
  ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 14;
  ctx.fillText('EMBERFALL VALE', W / 2, H * 0.16 + 82);
  ctx.shadowBlur = 0;
  ctx.font = 'italic 21px Georgia'; ctx.fillStyle = '#ffe9b8';
  ctx.fillText('An open-world adventure — one fallen star, three beacons, a vale to wake.', W / 2, H * 0.16 + 120);
  const bw = 340, bx = W / 2 - bw / 2, by = H * 0.62;
  ctx.fillStyle = '#e8a93c'; ctx.beginPath(); ctx.roundRect(bx, by, bw, 62, 31); ctx.fill();
  ctx.fillStyle = '#3a2a12'; ctx.font = '700 25px Georgia';
  ctx.fillText('▶  Begin the Journey', W / 2, by + 40);
  ctx.font = '16px Georgia'; ctx.fillStyle = 'rgba(255,247,224,.92)';
  ctx.fillText('WASD / Arrows move · Shift sprint · Mouse aim, Click / Space swing sword', W / 2, by + 102);
  ctx.fillText('E talk & interact · V ride horse · Q eat herb · M map · P pause · Touch supported', W / 2, by + 128);
}
export function drawEndScreen(ctx, state, W, H, won) {
  ctx.fillStyle = won ? 'rgba(24,36,20,.72)' : 'rgba(30,14,14,.78)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe98a'; star(ctx, W / 2, H * 0.3, 5, 42, 17); ctx.fill();
  ctx.font = '700 54px Georgia'; ctx.fillStyle = '#fff7e0';
  ctx.fillText(won ? 'THE VALE BLOOMS AGAIN' : 'YOU FAINTED…', W / 2, H * 0.3 + 96);
  ctx.font = '20px Georgia'; ctx.fillStyle = '#ffe9b8';
  const mins = Math.floor(state.elapsed / 60), secs = Math.floor(state.elapsed % 60);
  ctx.fillText(won
    ? `Heart Tree awakened in ${mins}:${String(secs).padStart(2, '0')} · ${state.shards}/12 shards · ${state.coins} coins · ${state.kills} foes bested`
    : 'Kind villagers carry you back to Emberfall Village. The road still remembers you.',
    W / 2, H * 0.3 + 138);
  ctx.font = '700 22px Georgia'; ctx.fillStyle = '#fff';
  ctx.fillText(won ? 'Press Enter to keep exploring freely' : 'Press Enter to wake in the village', W / 2, H * 0.3 + 196);
}
