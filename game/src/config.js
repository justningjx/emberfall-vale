// Emberfall Vale — world constants, landmarks and the quest route.
export const WORLD = { w: 3400, h: 2500 };
export const DAY_LENGTH = 240; // seconds per full day-night cycle

export const LANDMARKS = [
  { id:'village',  name:'Emberfall Village', x:620,  y:1650, icon:'⌂', color:'#ffb45e' },
  { id:'lake',     name:'Mirror Lake',       x:1180, y:1080, icon:'≈', color:'#6fd3ff' },
  { id:'forest',   name:'Whisperwood',       x:760,  y:620,  icon:'♣', color:'#7fe08a' },
  { id:'ruins',    name:'Sunken Ruins',      x:1850, y:760,  icon:'♜', color:'#d8c9ff' },
  { id:'desert',   name:'Amber Dunes',       x:2550, y:1750, icon:'☀', color:'#ffd76e' },
  { id:'peaks',    name:'Frostfang Peaks',   x:2700, y:480,  icon:'▲', color:'#e8f4ff' },
  { id:'lighthouse',name:'Gullwing Light',   x:3050, y:1250, icon:'✦', color:'#ffe9a8' },
  { id:'grove',    name:'Starfall Grove',    x:1650, y:1950, icon:'✿', color:'#ffb7d9' },
];

// The golden route: roads the player can follow across the whole vale.
export const ROADS = [
  [[620,1650],[900,1450],[1180,1180],[1500,980],[1850,760],[2250,620],[2700,480]],
  [[620,1650],[1000,1800],[1650,1950],[2200,1880],[2550,1750],[2900,1500],[3050,1250]],
  [[760,620],[700,1100],[620,1650]],
  [[1850,760],[2050,1200],[2200,1880]],
  [[2700,480],[2950,850],[3050,1250]],
];

export const QUESTS = [
  { id:'meet',   title:'A Village in Need', giver:'Elder Mira',
    text:'Speak with Elder Mira in Emberfall Village.', target:'village', reward:'Trust of the vale' },
  { id:'shards', title:'Shards of the Fallen Star', giver:'Elder Mira',
    text:'Gather 5 Star Shards scattered across the vale (follow the ✦ markers).', need:5, reward:'Ember Charm (+speed)' },
  { id:'beacons',title:'Light the Three Beacons', giver:'Elder Mira',
    text:'Light the beacons at Mirror Lake, the Sunken Ruins and Gullwing Light. Press E beside each brazier.', need:3, reward:'Dawn Lantern' },
  { id:'wolves', title:'Shadows in the Whisperwood', giver:'Ranger Bram',
    text:'Drive off 6 shadow wolves prowling the Whisperwood. Click or press Space to swing.', need:6, reward:'40 coins + potion' },
  { id:'heart',  title:'Heart of the Vale', giver:'Elder Mira',
    text:'Carry the Dawn Lantern to the Starfall Grove and wake the Heart Tree. Press E at the great tree.', target:'grove', reward:'The vale blooms again' },
];

export const NPC_DEFS = [
  { name:'Elder Mira', role:'Village Elder', x:660, y:1600, color:'#c95d8f', hat:'#7a3b5e',
    lines:['The star fell, child, and the vale went dim.','Gather its shards, light the beacons, wake the Heart Tree.','Follow the golden road — it remembers every traveller.'] },
  { name:'Ranger Bram', role:'Whisperwood Ranger', x:820, y:700, color:'#4e7a4a', hat:'#33512f',
    lines:['Wolves with ember eyes hunt my wood now.','Swing with your mouse or Space. Mind your hearts.','Herbs heal. Shards sing when you near them.'] },
  { name:'Fisher Noor', role:'Mirror Lake Fisher', x:1120, y:1240, color:'#3f7fa6', hat:'#d9b45b',
    lines:['The lake mirrors the sky so well, fish get dizzy.','A beacon brazier waits on the east shore.','Rain makes the whole vale smell of pine.'] },
  { name:'Smith Petra', role:'Village Smith', x:540, y:1740, color:'#a65a3f', hat:'#5e4632',
    lines:['Your sword is honest steel. Swing it true.','Press V by the stable to ride Bramble the horse.','Coins buy nothing here — kindness is our currency.'] },
  { name:'Keeper Sef', role:'Gullwing Light Keeper', x:2990, y:1330, color:'#6b6fb0', hat:'#e8e4d8',
    lines:['I keep the light for ships that dream of home.','Light my brazier and the coast will glow again.','From the Frostfangs you can see the whole vale.'] },
  { name:'Hermit Yara', role:'Amber Dunes Hermit', x:2500, y:1830, color:'#c9a24e', hat:'#f0e2c0',
    lines:['The dunes shift, but the road remembers.','A shard sleeps in the warm sand nearby.','Night in the desert is a library of stars.'] },
];

export const BEACONS = [
  { id:'lake',  name:'Mirror Lake Beacon', x:1420, y:1010 },
  { id:'ruins', name:'Ruins Beacon',       x:1920, y:700 },
  { id:'light', name:'Gullwing Beacon',    x:3090, y:1180 },
];
