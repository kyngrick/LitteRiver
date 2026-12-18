/* Little Valley — world creation, creatures, logging */
function log(m) {
  logs.unshift(m);
  logs.length = Math.min(logs.length, 80);
  const lg = $('lg');
  if (lg) lg.innerHTML = logs.map(l => '<div>' + l + '</div>').join('');
  const tt = $('c-toasts');
  if (tt) tt.innerHTML = logs.slice(0, 3).map((l, i) => '<div class="toast" style="opacity:' + (1 - i * .25) + '">' + l + '</div>').join('');
}
const logOnce = (flag, msg) => { if (!civ.flags.has(flag)) { civ.flags.add(flag); log(msg); } };

function free() {
  let x, y, n = 0;
  do {
    x = R(80, W - 80); y = R(80, H - 80); n++;
  } while (n < 90 && (wet(x, y) || Math.abs(y - riverY(x)) < RW + 40 || Math.hypot(x - fire.x, y - fire.y) < 170 ||
    ((x - MTN.x) / MTN.rx) ** 2 + ((y - MTN.y) / MTN.ry) ** 2 < .5));
  return { x, y };
}
const addTree = (x, y) => trees.push({ x, y, r: R(34, 52), c: pick(TC), a: R(0, 60), L: R(70, 140), fr: 0 });
const addRock = (x, y) => rocks.push({ x, y, s: R(9, 20) });
const addFish = () => { const x = R(40, W - 40); fish.push({ x, y: riverY(x), v: R(15, 30) * (Math.random() < .5 ? -1 : 1), ph: R(0, 6) }); };

function mk(tp, x, y, age, sex) {
  sex = sex || (Math.random() < .5 ? 'f' : 'm');
  const tr = tp == 'h' ? pick(TRAITS) : 'curious';
  const dims = { cur: R(.2, .85), cre: R(.15, .8), soc: R(.25, .85), bra: R(.2, .9), kin: R(.25, .9), dil: R(.25, .9) };
  for (const k in (TRAIT_D[tr] || {})) dims[k] = clamp(dims[k] + TRAIT_D[tr][k], .1, 1);
  const a = {
    id: id++, t: tp, x, y, age, sex, tr, mnd: dims,
    hun: R(65, 95), thi: R(65, 95), ene: R(65, 95), soc: R(45, 90), love: R(0, 45), joy: R(45, 75), hp: 100,
    act: 'idle', timer: 0, tx: x, ty: y, fl: 1, say: '', sayT: 0, preg: 0, stuck: 0, walk: false,
    partner: null, pair: null, tgt: null, mem: [], sk: { chop: 0, mine: 0, fish: 0, hunt: 0, farm: 0, build: 0, dig: 0, store: 0 },
    work: 0, mom: '', dad: '', homeId: null, order: null, tip: null, faith: R(0, .45), fm: 0,
    q: { berry: R(.4, .7), crop: R(.4, .7), fruit: R(.35, .65), fish: R(.35, .7), hunt: R(.3, .65), cook: R(.45, .75), beg: R(.2, .4), herd: R(.3, .6) },
    fs: null, fh: 0, fst: 0, know: new Set(), toTeach: null, teachCount: 0,
    bonds: {}, why: '', sick: 0, chatWith: null, talked: false, mateInit: false, wasTeaching: false,
    visitedSage: 0, name: '', c: pick(CLOTH), hair: pick(HAIR), skin: pick(SKIN), scars: 0,
  };
  if (tp == 'h') {
    a.name = pick(NM[sex]);
    a.know.add('fire');
    if (age > 18) { for (const k in a.sk) a.sk[k] = R(0, .8); }
    else { for (const k in a.sk) a.sk[k] = R(0, .3); }
  } else {
    a.name = { d: sex == 'f' ? 'Doe' : 'Stag', c: sex == 'f' ? 'Hen' : 'Rooster', g: sex == 'f' ? 'Nanny' : 'Billy', f: 'Fox', w: 'Wolf', s: 'Yarrow' }[tp];
    a.joy = 80; a.hp = 100;
  }
  ags.push(a);
  return a;
}

/* ---------- the sage ---------- */
function makeSage() {
  const s = mk('s', sageCave.x, sageCave.y + 18, 999, 'm');
  s.name = 'Yarrow';
  s.know = new Set(allIdeaIds);
  s.faith = 1; s.joy = 88; s.mnd = { cur: 1, cre: .95, soc: .7, bra: .8, kin: 1, dil: .8 };
  s.tr = 'curious';
  s.age = 900; s.sage = true;
  s.why = 'Watching the valley from the mountain.';
  sage = s;
  return s;
}

/* ---------- initial world ---------- */
function initWorld() {
  for (let i = 0; i < 82; i++) { const p = free(); addTree(p.x, p.y); }
  for (let i = 0; i < 40; i++) { const p = free(); addRock(p.x, p.y); }
  for (let i = 0; i < 18; i++) { const p = free(); plants.push({ k: 'b', x: p.x, y: p.y, f: Math.random() }); }
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) plants.push({ k: 'c', x: 860 + j * 34 + i * 16, y: 600 + i * 22 - j * 6, f: Math.random() });
  for (let i = 0; i < 500; i++) tufts.push({ x: R(0, W), y: R(0, H) });
  for (let i = 0; i < 14; i++) addFish();
  for (let i = 0; i < 7; i++) birds.push({ a: R(0, 6.28), r: R(80, 200), cx: R(300, 2100), cy: R(200, 1400) });
  structs.push({ id: id++, k: 'house', x: hut.x, y: hut.y, b: 1, made: 0 });

  const seeds = [
    { age: 26, sex: 'f' }, { age: 24, sex: 'm' }, { age: 22, sex: 'f' }, { age: 31, sex: 'm' },
    { age: 9, sex: 'f' }, { age: 6, sex: 'm' }, { age: 19, sex: 'f' }, { age: 16, sex: 'm' },
  ];
  for (const s of seeds) {
    const p = mk('h', fire.x + R(-130, 130), fire.y + R(40, 160), s.age, s.sex);
    for (const k in p.q) p.q[k] = R(.3, .7);
    for (let j = 0; j < 4; j++) { const q = pick(plants); p.mem.push({ x: q.x, y: q.y, s: 1 }); }
    p.mem.push({ x: fire.x, y: fire.y, s: 1, kind: 'fire' });
  }
  // a founding pair
  const hs = ags.filter(a => a.t == 'h' && a.age >= 18);
  if (hs.length >= 2) { hs[0].pair = hs[1].id; hs[1].pair = hs[0].id; hs[0].love = 78; hs[1].love = 74; hs[0].bonds[hs[1].id] = 30; hs[1].bonds[hs[0].id] = 30; }

  for (let i = 0; i < 9; i++) { const p = free(); mk('d', p.x, p.y, R(2, 10), i % 2 ? 'f' : 'm'); }
  for (const [tp, n] of [['c', 9], ['g', 6], ['f', 2], ['w', 2]])
    for (let i = 0; i < n; i++) { const p = free(); mk(tp, p.x, p.y, R(1, 6), i % 2 ? 'f' : 'm'); }

  makeSage();
  log('🌅 A new day begins in Little Valley. A sage named Yarrow watches from Cloudpeak.');
  log('🧠 ' + ags.filter(a => a.t == 'h').length + ' people live by the fire. They know only fire, and each other.');
}
