// Procedural world: seeded terrain painting, props, pickups and collision.
import { WORLD, ROADS, LANDMARKS } from './config.js';

export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const lerp = (a, b, t) => a + (b - a) * t;

// Smooth value-noise field for biome blending.
function noiseField(rng, cells) {
  const g = Array.from({ length: cells * cells }, () => rng());
  return (x, y) => {
    const fx = x / WORLD.w * (cells - 1), fy = y / WORLD.h * (cells - 1);
    const ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const at = (i, j) => g[clamp(j, 0, cells - 1) * cells + clamp(i, 0, cells - 1)];
    return lerp(lerp(at(ix, iy), at(ix + 1, iy), sx), lerp(at(ix, iy + 1), at(ix + 1, iy + 1), sx), sy);
  };
}

export function biomeAt(x, y, n) {
  const lake = Math.hypot((x - 1180) / 430, (y - 1080) / 300);
  const sea = x > 3120 - 160 * Math.sin(y / 420);
  if (sea) return 'sea';
  if (lake < 0.82) return 'water';
  if (lake < 1.0) return 'sand';
  if (y < 620 && x > 2150) return n > 0.42 ? 'snow' : 'rock';
  if (x > 2250 && y > 1350) return 'desert';
  if (x < 1250 && y < 1050) return 'forest';
  if (Math.hypot(x - 1650, y - 1950) < 430) return 'grove';
  if (Math.hypot(x - 1850, y - 760) < 380) return 'ruins';
  return n > 0.62 ? 'meadow2' : 'meadow';
}

const GROUND = {
  meadow:'#79b657', meadow2:'#8cc468', forest:'#4e8a4c', grove:'#6db56e', ruins:'#9aa578',
  desert:'#e8c98a', sand:'#eed9a4', snow:'#eef4f8', rock:'#9aa3ad', water:'#3d8fc4', sea:'#2f7fb8',
};

export function buildWorld(seed = 20261225) {
  const rng = makeRng(seed);
  const noise = noiseField(rng, 24), detail = noiseField(rng, 90);
  const props = [], colliders = [], shards = [], herbs = [], coins = [], houses = [];

  // --- pre-render the ground once at half resolution ---
  const S = 0.5, ground = document.createElement('canvas');
  ground.width = WORLD.w * S; ground.height = WORLD.h * S;
  const g = ground.getContext('2d'); g.scale(S, S);
  const TILE = 50;
  for (let y = 0; y < WORLD.h; y += TILE) for (let x = 0; x < WORLD.w; x += TILE) {
    const b = biomeAt(x + TILE / 2, y + TILE / 2, noise(x, y));
    g.fillStyle = GROUND[b]; g.fillRect(x - 1, y - 1, TILE + 2, TILE + 2);
    const d = detail(x, y);
    g.fillStyle = d > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,60,0,0.035)';
    g.fillRect(x - 1, y - 1, TILE + 2, TILE + 2);
  }
  // golden roads
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const road of ROADS) {
    for (const [w, col] of [[46, '#c8a86b'], [34, '#dcbd82'], [4, 'rgba(255,240,200,.55)']]) {
      g.strokeStyle = col; g.lineWidth = w; g.beginPath();
      road.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
    }
  }
  // village plaza + grove clearing
  for (const [x, y, r, col] of [[620, 1650, 210, '#d9c08d'], [1650, 1950, 150, '#a8d89a'], [1850, 760, 170, '#b7b294']]) {
    g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  // speckles: grass tufts, flowers, pebbles
  for (let i = 0; i < 5200; i++) {
    const x = rng() * WORLD.w, y = rng() * WORLD.h, b = biomeAt(x, y, noise(x, y));
    if (b === 'water' || b === 'sea') continue;
    g.fillStyle = b === 'desert' || b === 'sand' ? 'rgba(160,120,60,.35)'
      : rng() > 0.86 ? ['#ff9ec4', '#fff3a0', '#ffffff'][i % 3] : 'rgba(30,90,30,.35)';
    g.fillRect(x, y, 3, 5);
  }

  const nearRoad = (x, y) => ROADS.some(road => road.some(([rx, ry], i) => {
    if (!i) return false; const [px, py] = road[i - 1];
    const dx = rx - px, dy = ry - py, t = clamp(((x - px) * dx + (y - py) * dy) / (dx * dx + dy * dy), 0, 1);
    return Math.hypot(x - (px + dx * t), y - (py + dy * t)) < 60;
  }));
  const clearOf = (x, y, r) => !LANDMARKS.some(l => Math.hypot(x - l.x, y - l.y) < r) && !nearRoad(x, y);

  // --- scatter props by biome ---
  for (let i = 0; i < 2600; i++) {
    const x = 60 + rng() * (WORLD.w - 120), y = 60 + rng() * (WORLD.h - 120);
    const b = biomeAt(x, y, noise(x, y));
    if (b === 'water' || b === 'sea' || !clearOf(x, y, 130)) continue;
    const r = rng();
    let type = null;
    if ((b === 'forest' || b === 'grove') && r < 0.82) type = b === 'grove' && r < 0.2 ? 'blossom' : 'pine';
    else if ((b === 'meadow' || b === 'meadow2') && r < 0.34) type = 'oak';
    else if (b === 'desert' && r < 0.3) type = 'cactus';
    else if ((b === 'snow' || b === 'rock') && r < 0.55) type = r < 0.3 ? 'peak' : 'pine';
    else if (b === 'ruins' && r < 0.4) type = 'pillar';
    else if (r < 0.1) type = 'rock';
    if (!type) continue;
    const p = { type, x, y, s: 0.75 + rng() * 0.7, seed: rng() * 10 };
    props.push(p);
    if (type !== 'cactus') colliders.push({ x, y: y + 6, r: type === 'peak' ? 52 * p.s : 15 * p.s });
  }
  // village houses + lighthouse + heart tree + stable
  const houseAt = (x, y, wall, roof) => { houses.push({ x, y, wall, roof }); colliders.push({ x, y: y + 26, r: 62 }); };
  houseAt(500, 1560, '#f2e3c8', '#b5543c'); houseAt(740, 1540, '#f7ecd4', '#8a5aa0');
  houseAt(470, 1760, '#efe0c2', '#3f7fa6'); houseAt(780, 1760, '#f2e3c8', '#4e8a4c');
  houseAt(620, 1460, '#fbf3dd', '#c95d8f');
  props.push({ type:'lighthouse', x:3050, y:1250, s:1, seed:1 });
  props.push({ type:'hearttree', x:1650, y:1950, s:1, seed:2 });
  props.push({ type:'stable', x:860, y:1720, s:1, seed:3 });
  colliders.push({ x:3050, y:1270, r:44 }, { x:1650, y:1975, r:40 });

  // --- pickups: 12 shards (quest needs 5), herbs, coin trails ---
  const shardSpots = [[760,520],[1180,860],[1850,640],[2620,1820],[2920,620],[420,2050],
    [2050,1450],[1500,2250],[980,320],[2380,1050],[3050,1080],[350,950]];
  shardSpots.forEach(([x, y], i) => shards.push({ id:i, x, y, taken:false, phase:rng() * 6 }));
  for (let i = 0; i < 26; i++) {
    const x = 120 + rng() * (WORLD.w - 240), y = 120 + rng() * (WORLD.h - 240);
    const b = biomeAt(x, y, noise(x, y));
    if (b !== 'water' && b !== 'sea') herbs.push({ x, y, taken:false, phase:rng() * 6 });
  }
  for (const road of ROADS) for (let i = 1; i < road.length; i++) {
    const [ax, ay] = road[i - 1], [bx, by] = road[i];
    for (let t = 0.15; t < 1; t += 0.17)
      if (rng() > 0.45) coins.push({ x:lerp(ax, bx, t) + (rng() - .5) * 50, y:lerp(ay, by, t) + (rng() - .5) * 50, taken:false, phase:rng() * 6 });
  }
  return { ground, props, colliders, shards, herbs, coins, houses, noise };
}

export function isBlocked(world, x, y, r = 16) {
  if (x < 40 || y < 40 || x > WORLD.w - 40 || y > WORLD.h - 40) return true;
  const b = biomeAt(x, y, world.noise(x, y));
  if (b === 'water' || b === 'sea') return true;
  return world.colliders.some(c => Math.hypot(x - c.x, y - c.y) < c.r + r * 0.55);
}
