/* Little Valley — core: utilities, world geometry, data tables, initial state */
const W = 2400, H = 1600, DAY = 100;
const R = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const $ = id => document.getElementById(id);
const cv = document.getElementById('c'), g = cv.getContext('2d');

/* ---------- river & flood geometry ---------- */
let RP = 0, FL = 0;
const ford = x => Math.abs(x - 1500) < 45 || Math.abs(x - 620) < 40;
const riverY = x => 850 + Math.sin(x / 340 + RP) * 190 + Math.sin(x / 130) * 25;
const RW = 48;
const leveeDone = () => structs.filter(q => q.k == 'levee' && q.b >= 1).length;
const floodW = () => RW + FL * 70 * (1 - 0.42 * leveeDone());
const wet = (x, y) => !ford(x) && Math.abs(y - riverY(x)) < floodW();

/* ---------- mountains & the sage ---------- */
const MTN = { x: 1880, y: 205, rx: 360, ry: 190 };
const sageCave = { x: 1846, y: 300 };
const inMtn = (x, y) => ((x - MTN.x) / MTN.rx) ** 2 + ((y - MTN.y) / MTN.ry) ** 2 < 1;

/* ---------- time / camera / globals ---------- */
let cam = { x: 1200, y: 750, z: .8 }, speed = 2, paused = false, rain = false, t = DAY * .3;
let tool = 'select', sel = null, follow = false, id = 0, dpr = 1, cw = 0, ch = 0;
let trees = [], rocks = [], plants = [], ags = [], fx = [], logs = [], tufts = [], fish = [], birds = [];
let structs = [], trenches = [], sage = null;
let S = { wood: 6, stone: 0, food: 0 };
let wx = { h: .3 };
const fire = { x: 1220, y: 570 }, hut = { x: 1140, y: 500 };
const SPEED = { c: .62, g: .8, f: 1.15, w: 1.2 }, CAP = { d: 40, c: 36, g: 28, f: 8, w: 6 };
const SEASONS = [{ n: 'Spring', c: '#62b350', g: 1.3 }, { n: 'Summer', c: '#6cb84a', g: 1 }, { n: 'Autumn', c: '#b0a24e', g: .6 }, { n: 'Winter', c: '#dbe7ec', g: .3 }];
const season = () => Math.floor(t / DAY / 3) % 4;
const nightF = () => { const s = -Math.cos(2 * Math.PI * ((t / DAY) % 1)); return Math.max(0, Math.min(1, .55 - s * .8)); };
const dayNum = () => Math.floor(t / DAY);
const hourF = () => (t / DAY) % 1;
const isNight = () => nightF() > .5;
const dayPart = () => { const h = hourF() * 24; return h < 5 ? 'night' : h < 7.5 ? 'dawn' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : h < 20 ? 'evening' : 'night'; };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- ideas (inventions) ---------- */
const IDEAS = {
  fire:      { n: 'Fire Keeping',    i: '🔥', cost: 0,  pre: [],                    d: 'Cook meals and gather around the hearth.' },
  stone:     { n: 'Stone Tools',     i: '🪨', cost: 6,  pre: ['fire'],              d: 'Sharper axes and hammers. Unlocks stone and stone buildings.' },
  basket:    { n: 'Basketry',        i: '🧺', cost: 6,  pre: ['fire'],              d: 'More berries, carried home to the granary.' },
  music:     { n: 'Drums & Song',    i: '🎵', cost: 8,  pre: ['fire'],              d: 'Compose songs and play them together at the fire.' },
  art:       { n: 'Earth Pigments',  i: '🎨', cost: 8,  pre: ['fire'],              d: 'Paint the stories of the valley on stone.' },
  fishing:   { n: 'Fish Weirs',      i: '🐟', cost: 8,  pre: ['basket'],            d: 'Catch more fish, faster and cleaner.' },
  hunting:   { n: 'Bow & Spear',     i: '🏹', cost: 8,  pre: ['stone'],             d: 'Hunt deer with less danger and more meat.' },
  farming:   { n: 'Crop Tillage',    i: '🌾', cost: 10, pre: ['basket'],            d: 'Crops grow faster and fields yield more.' },
  pottery:   { n: 'Pottery',         i: '🏺', cost: 10, pre: ['basket', 'stone'],   d: 'Store grain in fired clay. The granary holds more.' },
  weaving:   { n: 'Weaving',         i: '🧶', cost: 8,  pre: ['basket'],            d: 'Warm cloth for winter and beautiful things.' },
  herding:   { n: 'Herding',         i: '🐐', cost: 10, pre: ['farming'],           d: 'Goats give milk and hens lay eggs for the village.' },
  medicine:  { n: 'Herbal Lore',     i: '🌿', cost: 10, pre: ['basket'],            d: 'Healers ease fevers and mend the sick.' },
  irrigation:{ n: 'Water Channels',  i: '💧', cost: 12, pre: ['farming', 'stone'],  d: 'Irrigation trenches keep crops green in drought.' },
  writing:   { n: 'Rune Stones',     i: '🪶', cost: 14, pre: ['art'],               d: 'Carve memory into stone so knowledge outlives the elders.' },
  calendar:  { n: 'Sky Calendar',    i: '🌙', cost: 14, pre: ['writing'],           d: 'Read the seasons and foresee the floods.' },
  levee:     { n: 'Embankments',     i: '🧱', cost: 16, pre: ['calendar', 'irrigation'], d: 'Stone banks shield the village from the swollen river.' },
};
const known = id => civ.know.has(id);
const allIdeaIds = Object.keys(IDEAS);
const adults = () => ags.filter(a => a.t == 'h' && a.age >= 12 && !a.dead);
const adoption = id => { const ad = adults(); return ad.length ? ad.filter(a => a.know.has(id)).length / ad.length : 0; };
const availableIdeas = () => allIdeaIds.filter(i => !known(i) && IDEAS[i].pre.every(p => known(p)));
const unknownIdeas = () => allIdeaIds.filter(i => !known(i));

/* ---------- eras ---------- */
const ERAS = [
  { n: 'Age of Embers', at: 0, i: '🔥' },
  { n: 'Age of Song', at: 14, i: '🎵' },
  { n: 'Age of Artisans', at: 34, i: '🎨' },
  { n: 'Age of Scribes', at: 58, i: '📜' },
  { n: 'Age of Wisdom', at: 90, i: '🏔' },
];
const cultureScore = () => civ.know.size * 2 + civ.songs.length * 3 + civ.artworks.length * 3 + civ.tales.length * 2 + civ.customs.length * 2 + (civ.eraFest ? 2 : 0);
const eraIndex = () => { const s = cultureScore(); let k = 0; for (let i = 0; i < ERAS.length; i++) if (s >= ERAS[i].at) k = i; return k; };

/* ---------- customs (traditions) ---------- */
const CUSTOMS = {
  songnight:    { n: 'Song Night',              i: '🎵', d: 'Every dusk, voices rise around the fire.' },
  floodmemory:  { n: 'Flood Remembrance',       i: '🌊', d: 'The elders tell of the night the river rose.' },
  pilgrimage:   { n: 'Pilgrimage to Cloudpeak', i: '🏔', d: 'The curious climb the mountain to seek the sage.' },
  harvest:      { n: 'Harvest Feast',           i: '🌾', d: 'When the granary fills in autumn, the village feasts.' },
  paintedrocks: { n: 'Painted Rocks',           i: '🎨', d: 'The valley keeps its memory in colour.' },
  firstwords:   { n: 'Rune Reading',            i: '🪶', d: 'Children learn the marks that speak without mouths.' },
  welcoming:    { n: 'Welcoming of Children',   i: '👶', d: 'A newborn is shown to the fire and given a story.' },
};

/* ---------- buildings (village projects) ---------- */
const PROJ = {
  house:    { n: 'house',       c: { w: 6 },          time: 11, cap: 99, build: 'A warm house for a family' },
  granary:  { n: 'granary',     c: { w: 4, s: 2 },     time: 12, cap: 1,  build: 'A granary to keep food safe' },
  well:     { n: 'well',        c: { s: 3 },           time: 10, cap: 1,  build: 'A village well, so no one walks far to drink' },
  workshop: { n: 'workshop',    c: { w: 8, s: 4 },     time: 14, cap: 1,  build: 'A workshop for tools and crafts' },
  ring:     { n: 'song circle', c: { w: 4, s: 2 },     time: 11, cap: 1,  build: 'A circle for music and festivals' },
  atelier:  { n: 'painters\' rock', c: { w: 3, s: 2 }, time: 10, cap: 1,  build: 'A smooth rock face for painting' },
  rune:     { n: 'rune stone',  c: { s: 3 },           time: 10, cap: 1,  build: 'A standing stone for carved memory' },
  levee:    { n: 'levee',       c: { s: 4 },           time: 12, cap: 2,  build: 'A stone embankment against the flood' },
};
const done = k => structs.filter(q => q.k == k && q.b >= 1);
const pending = k => structs.filter(q => q.k == k && q.b < 1);
const granary = () => done('granary')[0] || null;
const foodCap = () => 10 + (granary() ? (known('pottery') ? 36 : 24) : 0) + (known('weaving') ? 0 : 0);
const beds = () => done('house').length * 4 + 2;

/* ---------- names, colours, text ---------- */
const NM = {
  f: ['Mira', 'Anya', 'Lila', 'Sana', 'Noor', 'Eva', 'Tara', 'Iris', 'Juna', 'Mae', 'Odile', 'Pia', 'Rhea', 'Sela', 'Vera', 'Yara', 'Wren', 'Alba', 'Cora', 'Della'],
  m: ['Kai', 'Oren', 'Dax', 'Rafi', 'Teo', 'Bram', 'Joss', 'Niko', 'Ash', 'Cato', 'Emil', 'Finn', 'Galen', 'Hugo', 'Ivo', 'Juno', 'Kit', 'Lark', 'Milo', 'Rune'],
};
const TC = ['#2f8f5b', '#3aa56a', '#c8553d', '#8e4a9e', '#2d7f95', '#e08a3c'];
const CLOTH = ['#e07a5f', '#3d9a8b', '#8e6bbf', '#d9a441', '#4a7fb5', '#c95d8a'];
const HAIR = ['#2b1b17', '#4a2c1d', '#1a1a1a', '#6b3f1f', '#b7a58a'];
const SKIN = ['#c68a5e', '#a8693e', '#e0ac80', '#8a5a3a'];
const TRAITS = ['curious', 'kind', 'brave', 'social', 'dreamer', 'diligent', 'stubborn'];
const TRAIT_D = {
  curious: { cur: .45 }, kind: { kin: .45 }, brave: { bra: .45 }, social: { soc: .45 },
  dreamer: { cre: .45 }, diligent: { dil: .45 }, stubborn: { dil: .15, cre: .1 },
};
const JOBS = ['chop', 'mine', 'fish', 'hunt', 'farm', 'build', 'dig', 'store'];
const GN = { chop: 'gather wood', mine: 'quarry stone', fish: 'fish the river', hunt: 'hunt game', farm: 'plant crops', build: 'build', dig: 'dig irrigation trenches', store: 'store food for winter', ponder: 'ponder a new idea' };
const ROLE = { chop: 'Woodcutter', mine: 'Stoneworker', fish: 'Fisher', hunt: 'Hunter', farm: 'Farmer', build: 'Builder', dig: 'Waterkeeper', store: 'Harvester' };
const JOBTRAIT = { chop: 'diligent', mine: 'diligent', fish: 'diligent', hunt: 'brave', farm: 'diligent', build: 'diligent', dig: 'diligent', store: 'kind' };

const HUNGRY_TALK = {
  berry: ['Try the berries', 'The bushes are ripe'], crop: ['The field is ready', 'Golden grain!'], fruit: ['Fruit on the ridge', 'The trees are sweet today'],
  fish: ['Let me fish', 'The river is generous'], hunt: ['I will hunt', 'Deer tracks!'], cook: ['Fire and food', 'I\'ll cook for us'],
  beg: ['Can you spare food?', 'A morsel, please'], herd: ['The goats need milking', 'Fresh eggs!'],
};
const FOOD_WHY = {
  berry: 'remembered a berry bush', crop: 'the fields are ripe', fruit: 'fruit trees on the ridge', fish: 'fish in the river',
  hunt: 'game in the valley', cook: 'a cooked meal at the hearth', beg: 'hoping a neighbour shares', herd: 'the goats and hens are yielding',
};

/* ---------- world population helpers ---------- */
const pop = tp => ags.filter(a => a.t == tp && !a.dead).length;
const alive = a => a && !a.dead;

/* ---------- village & culture state ---------- */
const civ = {
  goal: 'chop', why: '', gt: 0, need: 3, insight: 0, know: new Set(['fire']),
  songs: [], artworks: [], tales: [], customs: [], flags: new Set(),
  era: 0, cool: 0, createCool: 0, sageCool: 8, sageCall: false, sageGifts: 0,
  fest: 0, festName: '', festCd: 30, pond: null, herdT: 0, project: null, built: 0,
  floodWarn: 0, lastFlood: -999, noble: 0, insightRate: 0,
};
