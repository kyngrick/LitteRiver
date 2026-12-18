/* Little Valley — the human mind: needs, reasoning, choices, intentions */
function nameOf(pid) { const a = ags.find(q => q.id === pid); return a && !a.dead ? a.name : 'someone'; }
function bondAdd(a, b, amt) { if (!a.bonds || !b) return; a.bonds[b.id] = clamp((a.bonds[b.id] || 0) + amt, 0, 100); }
function bondOf(a, b) { return (a.bonds && a.bonds[b.id]) || 0; }
function remember(a, x, y, kind) {
  const m = a.mem.find(z => Math.hypot(z.x - x, z.y - y) < 30);
  if (m) { m.s = 1; if (kind) m.kind = kind; }
  else { a.mem.push({ x, y, s: 1, kind }); if (a.mem.length > 14) a.mem.shift(); }
}
const hasNovel = (a, b) => { for (const k of a.know) if (!b.know.has(k)) return true; for (const k of b.know) if (!a.know.has(k)) return true; return false; };
const hasFoodMem = (a, p) => D(a, p) < 330 || a.mem.some(m => m.s > .2 && Math.hypot(m.x - p.x, m.y - p.y) < 38);

/* ---------- food reasoning ---------- */
function chooseFood(a) {
  const O = [];
  for (const p of plants) if (p.f >= 1 && p.k == 'b' && hasFoodMem(a, p)) O.push({ k: 'berry', t: p });
  for (const p of plants) if (p.f >= 1 && p.k == 'c' && hasFoodMem(a, p)) O.push({ k: 'crop', t: p });
  for (const o of trees) if (o.fr >= 1 && D(a, o) < 380) O.push({ k: 'fruit', t: o });
  if (known('fire') && S.food >= 1 && granary() && D(a, fire) < 950) O.push({ k: 'cook', t: fire });
  if (a.age >= 12 && (pop('d') + pop('g') + pop('c')) > 6) {
    let bf = null, bd = 620;
    for (const f of fish) { const d = D(a, f); if (d < bd) { bd = d; bf = f; } }
    if (bf) O.push({ k: 'fish', t: bf });
    let bq = null, bqd = 700;
    for (const q of ags) if ('dgc'.includes(q.t) && q.age > 2 && !q.dead) { const d = D(a, q); if (d < bqd) { bqd = d; bq = q; } }
    if (bq) O.push({ k: 'hunt', t: bq });
  }
  let bb = null, bbd = 620;
  for (const q of ags) if (q != a && q.t == 'h' && !q.dead && q.hun > 65 && D(a, q) < bbd) { bbd = D(a, q); bb = q; }
  if (bb && (a.hun < 45 || O.length < 2)) O.push({ k: 'beg', t: bb });
  if (!O.length) return null;
  let best = null, bs = -1e9;
  for (const o of O) {
    let s = (a.q[o.k] !== undefined ? a.q[o.k] : .5) + R(0, .28);
    const d = D(a, o.t);
    s -= d / (a.hun < 25 ? 460 : 1000);
    if (o.k == 'berry' || o.k == 'crop' || o.k == 'fruit') s += (a.tr == 'stubborn' ? .1 : 0);
    if (o.k == 'cook') s += .55 + (a.sk.cook || 0) * .3 + (D(a, fire) < 260 ? .6 : 0);
    if (o.k == 'fish') s += (a.sk.fish || 0) * .45 + (known('fishing') ? .55 : -.1);
    if (o.k == 'hunt') s += (a.sk.hunt || 0) * .5 + (a.mnd.bra - .5) * .5 + (known('hunting') ? .5 : -.25);
    if (o.k == 'beg') s -= .4 + (a.mnd.kin - .5) * .4 + (a.tr == 'stubborn' ? .5 : 0);
    if (Math.random() < .12) s += R(0, .5);
    if (s > bs) { bs = s; best = o; }
  }
  return best;
}

/* ---------- partner ---------- */
function findPartner(a) {
  const pool = ags.filter(q => q.t == 'h' && q.sex != a.sex && q.age >= 16 && !q.dead && !(q.sex == 'f' && q.preg > 0) &&
    !['sleep', 'tosleep', 'mate', 'seek', 'seekSage', 'withSage', 'returnSage', 'flee'].includes(q.act) && q.love > 40);
  if (!pool.length) return null;
  let best = null, bs = -1e9;
  for (const q of pool) {
    const s = bondOf(a, q) * 3 + q.love * .04 - D(a, q) * .012 + (a.pair === q.id ? 60 : 0) + (a.sex != q.sex ? 4 : 0);
    if (s > bs) { bs = s; best = q; }
  }
  return best;
}

/* ---------- starting intentions ---------- */
function waterSpot(a) {
  let best = null, bd = 1e9;
  const wl = done('well')[0];
  if (wl) { const d = D(a, wl); if (d < bd) { bd = d; best = { x: wl.x + R(-8, 8), y: wl.y + 24 }; } }
  for (const tr of trenches) if (tr.b >= 1) { const d = Math.hypot(a.x - tr.x2, a.y - tr.y2); if (d < bd * 1.25) { bd = d; best = { x: tr.x2 + R(-8, 8), y: tr.y2 + R(6, 18) }; } }
  if (!best || bd > 260) {
    const x = clamp(a.x + R(-26, 26), 50, W - 50);
    const side = a.y < riverY(x) ? -1 : 1;
    best = { x, y: riverY(x) + side * (floodW() + 14) };
  }
  return best;
}

function startDrink(a) {
  const w = waterSpot(a);
  a.act = 'drink'; a.tx = w.x; a.ty = w.y; a.timer = 18; a.work = 0;
  a.say = pick(['Thirsty…', 'To the water', 'The river calls']); a.sayT = 2.4;
  return true;
}

function startEat(a) {
  const o = chooseFood(a);
  if (!o) return false;
  a.fs = o.k; a.fh = a.hun; a.fst = 0; a.work = 0; a.tgt = o.t;
  if (o.k == 'cook') { a.act = 'cook'; a.tx = fire.x + R(-46, 46); a.ty = fire.y + R(26, 56); }
  else if (o.k == 'fish') a.act = 'fish';
  else if (o.k == 'hunt') a.act = 'hunt';
  else if (o.k == 'beg') a.act = 'beg';
  else a.act = 'eat';
  a.timer = 26;
  a.say = pick(HUNGRY_TALK[o.k] || ['Hungry…']); a.sayT = 2.6;
  a.why = 'Hungry (' + Math.round(a.hun) + '% fed) — ' + FOOD_WHY[o.k];
  return true;
}

function startSleep(a) {
  a.act = 'tosleep';
  const h = a.homeId ? done('house').find(q => q.id === a.homeId) : null;
  if (h) { a.tx = h.x + 58; a.ty = h.y + 12; }
  else { a.tx = fire.x + R(-60, 60); a.ty = fire.y + R(36, 76); }
  a.timer = 30; a.say = pick(['So sleepy…', 'Bed time', 'Rest now']); a.sayT = 2.2;
  return true;
}

function startTalk(a, play) {
  let best = null, bs = 1e9;
  for (const q of ags) {
    if (q == a || q.dead || q.t != 'h') continue;
    if (q.act == 'sleep' || q.act == 'tosleep' || q.act == 'mate') continue;
    let s = D(a, q) - bondOf(a, q) * 12;
    if (play) { if (q.age >= 16) s += 300; else s -= 90; }
    else {
      if (q.age < 12) s += 260;
      if (hasNovel(a, q)) s -= 170;
      if (q.toTeach && !a.know.has(q.toTeach)) s -= 120;
    }
    if (s < bs) { bs = s; best = q; }
  }
  if (!best) return false;
  a.act = 'talk'; a.tgt = best; a.timer = 15; a.play = !!play; a.talked = false; a.work = 0;
  a.say = play ? pick(['Let\'s play!', 'Tag! You\'re it!', 'Watch this!']) : pick(['Let\'s talk', 'Have a moment?', 'Walk with me']);
  a.sayT = 2.4;
  return true;
}

function startSeek(a) {
  const b = findPartner(a);
  if (!b) return false;
  a.act = 'seek'; a.partner = b.id; a.tgt = b; a.timer = 20; a.mateInit = true;
  a.say = pick(['I like you…', 'Come here', 'Stay with me']); a.sayT = 2.4;
  return true;
}

function farmSpot(a) {
  for (let i = 0; i < 30; i++) {
    const x = hut.x + R(-340, -60), y = hut.y + R(40, 220);
    if (x < 60 || y > H - 60) continue;
    if (wet(x, y) || Math.abs(y - riverY(x)) < RW + 45) continue;
    if (structs.some(q => Math.hypot(q.x - x, q.y - y) < 46)) continue;
    if (plants.some(p => p.k == 'c' && Math.hypot(p.x - x, p.y - y) < 18)) continue;
    return { x, y };
  }
  return null;
}

function startJob(a, k) {
  a.act = k; a.work = 0; a.timer = 26; a.tgt = null;
  if (k == 'chop') {
    let b = null, bd = 1e9;
    for (const o of trees) if (o.r >= 30 && Math.hypot(o.x - fire.x, o.y - fire.y) > 130) { const d = D(a, o); if (d < bd) { bd = d; b = o; } }
    if (!b) return 0; a.tgt = b; a.tx = b.x; a.ty = b.y + 8; return 1;
  }
  if (k == 'mine') {
    let b = null, bd = 1e9;
    for (const o of rocks) if (o.s >= 6) { const d = D(a, o); if (d < bd) { bd = d; b = o; } }
    if (!b) return 0; a.tgt = b; a.tx = b.x; a.ty = b.y + 10; return 1;
  }
  if (k == 'fish') {
    let b = null, bd = 1e9;
    for (const f of fish) { const d = D(a, f); if (d < bd) { bd = d; b = f; } }
    if (!b) return 0; a.tgt = b; return 1;
  }
  if (k == 'hunt') {
    let b = null, bd = 1e9;
    for (const q of ags) if ('dgc'.includes(q.t) && q.age > 2 && !q.dead) { const d = D(a, q); if (d < bd) { bd = d; b = q; } }
    if (!b) return 0; a.tgt = b; a.tx = b.x; a.ty = b.y; return 1;
  }
  if (k == 'farm') {
    if (plants.filter(p => p.k == 'c').length > (known('farming') ? 44 : 30)) return 0;
    const sp = farmSpot(a); if (!sp) return 0; a.tx = sp.x; a.ty = sp.y; return 1;
  }
  if (k == 'build') {
    const q = structs.find(z => z.b < 1);
    if (!q) return 0; a.tgt = q; a.tx = q.x; a.ty = q.y + 18; return 1;
  }
  if (k == 'dig') {
    const q = trenches.find(z => z.b < 1);
    if (!q) return 0; a.tgt = q; a.tx = q.x1 + (q.x2 - q.x1) * q.b; a.ty = q.y1 + (q.y2 - q.y1) * q.b + 12; return 1;
  }
  if (k == 'store') {
    if (!granary()) return 0;
    let b = null, bd = 1e9;
    for (const p of plants) if (p.f >= 1) { const d = D(a, p); if (d < bd) { bd = d; b = p; } }
    if (!b) return 0; a.tgt = b; a.tx = b.x; a.ty = b.y + 8; return 1;
  }
  return 0;
}

function startPonder(a) {
  if (!unknownIdeas().length) return false;
  a.act = 'ponder'; a.timer = 15; a.work = 0;
  const near = D(a, fire) < 200;
  a.tx = near ? a.x : fire.x + R(-95, 95); a.ty = near ? a.y : fire.y + R(42, 100);
  a.say = pick(['Hmm… what if…', 'There must be a better way', 'Why does the river rise?', 'What if we wove reeds?', 'How do birds find the dawn?']); a.sayT = 3;
  civ.pond = a.id;
  return true;
}

function startCompose(a) {
  if (!known('music') || civ.songs.length >= 9 || civ.createCool > 0) return false;
  a.act = 'compose'; a.timer = 15; a.work = 0; a.tx = fire.x + R(-46, 46); a.ty = fire.y + R(28, 60);
  a.say = pick(['A melody…', 'Listen to this', 'I have a new song']); a.sayT = 2.8;
  return true;
}
function startPerform(a) {
  if (!known('music') || !civ.songs.length) return false;
  a.act = 'perform'; a.timer = 12; a.work = 0; a.tx = fire.x + R(-46, 46); a.ty = fire.y + R(28, 60);
  a.song = pick(civ.songs); a.say = '♪ ' + a.song.title; a.sayT = 3;
  return true;
}
function startPaint(a) {
  if (!known('art') || civ.artworks.length >= 9 || civ.createCool > 0) return false;
  const at = done('atelier')[0];
  if (at) { a.tx = at.x + R(-20, 20); a.ty = at.y + 16; a.paintX = at.x; a.paintY = at.y - 20; }
  else {
    let b = null, bd = 1e9;
    for (const r of rocks) if (r.s >= 12) { const d = D(a, r); if (d < bd) { bd = d; b = r; } }
    if (!b) return false;
    a.tx = b.x; a.ty = b.y + 10; a.paintX = b.x; a.paintY = b.y - 14;
  }
  a.act = 'paint'; a.timer = 16; a.work = 0;
  a.say = pick(['The colours of the valley…', 'I will paint this', 'Look at this red earth']); a.sayT = 2.8;
  return true;
}
function startTale(a) {
  if (civ.tales.length >= 8 || !taleSeedAvailable()) return false;
  a.act = 'tale'; a.timer = 15; a.work = 0; a.tx = fire.x + R(-50, 50); a.ty = fire.y + R(30, 64);
  a.say = pick(['Let me tell you a story', 'Gather round', 'This happened long ago']); a.sayT = 2.8;
  return true;
}
function startRitual(a) {
  a.act = 'ritual'; a.timer = 14; a.work = 0; a.tx = fire.x + R(-80, 80); a.ty = fire.y + R(30, 72);
  return true;
}
function startDance(a) {
  a.act = 'dance'; a.timer = 14; a.work = 0; a.tx = fire.x + R(-95, 95); a.ty = fire.y + R(30, 90);
  return true;
}
function startSage(a) {
  if (civ.sageCool > 0) return false;
  if (a.hun < 50 || a.thi < 50) return false;
  a.act = 'seekSage'; a.tx = sageCave.x + R(-18, 18); a.ty = sageCave.y + 26; a.timer = 999; a.work = 0;
  civ.sageCool = 34;
  a.say = 'I will climb to the sage.'; a.sayT = 4;
  log('🧭 <b>' + a.name + '</b> sets off up Cloudpeak to seek the sage.');
  return true;
}
function startTeach(a) {
  if (!a.toTeach) return false;
  let b = null, bd = 1e9;
  for (const q of ags) if (q.t == 'h' && q != a && q.age >= 10 && !q.dead && !q.know.has(a.toTeach) && q.act != 'sleep' && q.act != 'seekSage') {
    const d = D(a, q); if (d < bd) { bd = d; b = q; }
  }
  if (!b) return false;
  a.act = 'teach'; a.tgt = b; a.timer = 22; a.work = 0; a.wasTeaching = false;
  a.say = 'Let me show you ' + IDEAS[a.toTeach].n; a.sayT = 3;
  return true;
}
function startExplore(a, hungry) {
  let x, y, k = 0;
  do { x = a.x + R(-330, 330); y = a.y + R(-330, 330); k++; }
  while (k < 30 && (wet(x, y) || x < 45 || y < 45 || x > W - 45 || y > H - 45));
  a.act = 'explore'; a.tx = x; a.ty = y; a.timer = R(5, 9); a.work = 0;
  if (hungry) { a.say = pick(['Where is the food?', 'I smell berries…', 'Nothing here']); a.sayT = 2.6; }
  else if (Math.random() < .45) { a.say = pick(['What\'s over there?', 'Exploring!', 'Nice day', 'Hmm…', 'The mountain is quiet']); a.sayT = 2.6; }
  return true;
}

/* ---------- the decision ---------- */
function choose(a) {
  if (a.t != 'h') return chooseAnimal(a);
  const night = isNight(), adult = a.age >= 16, teen = a.age >= 12, kid = a.age < 12;
  a.tgt = null; a.wasTeaching = false;
  const workers = jobCounts();

  // player command
  if (a.order) {
    const o = a.order; a.order = null;
    if (o == 'love') a.love = 100;
    else if (o == 'eat') a.hun = Math.min(a.hun, 15);
    else if (o == 'sleep') a.ene = Math.min(a.ene, 10);
    else if (o == 'ponder' && startPonder(a)) return;
    else if (o == 'sing' && (startCompose(a) || startPerform(a))) return;
    else if (o == 'paint' && startPaint(a)) return;
    else if (o == 'tale' && startTale(a)) return;
    else if (o == 'sage' && startSage(a)) return;
    else if (o == 'ritual' && startRitual(a)) return;
    else if (o == 'teach' && startTeach(a)) return;
    else if (JOBS.includes(o) && startJob(a, o)) return;
  }

  // flood escape
  const ry = riverY(a.x);
  const warning = (FL > .02) || (known('calendar') && dayNum() >= civ.nf - 1);
  if (warning && Math.abs(a.y - ry) < floodW() + 150) {
    a.act = 'goto'; a.tx = a.x + R(-40, 40); a.ty = a.y < ry ? Math.max(60, ry - RW - 230) : Math.min(H - 60, ry + RW + 230);
    a.timer = 16; a.say = a.fm > .5 ? 'I remember — the river will rise!' : 'The water! Run!'; a.sayT = 3;
    a.why = 'The river is rising — get to high ground.';
    return;
  }

  // emergency: nothing matters more than water and food
  if (a.thi < 30) { if (startDrink(a)) { a.why = 'Very thirsty (' + Math.round(a.thi) + '% water) — must drink now'; return; } }
  if (a.hun < 30 && !a.fs) { if (startEat(a)) return; }

  const opts = [];
  const add = (s, why, run) => { if (s > 0) opts.push({ s: s + R(0, 3), why, run }); };
  const avail = availableIdeas().length > 0;
  const urg = (v, low) => Math.pow(100 - v, 1.35) / 6 + (v < 32 ? 46 : v < 45 ? 20 : v < low ? 6 : 0);

  if (a.thi < 78) add(urg(a.thi, 60), a.thi < 45 ? 'Very thirsty (' + Math.round(a.thi) + '% water)' : 'Thirsty (' + Math.round(a.thi) + '% water)', () => startDrink(a));

  if (a.hun < 84) {
    add(urg(a.hun, 60) + (a.hun > 72 ? -8 : 0), 'Hungry (' + Math.round(a.hun) + '% fed)', () => { if (!startEat(a)) { a.act = 'explore'; startExplore(a, true); } });
  }

  const nightSleep = night && a.ene < 80;
  if (a.ene < 46 || nightSleep) add(Math.pow(100 - a.ene, 1.3) / 7 + (night ? 30 : 0) + (a.ene < 25 ? 34 : 0) + (a.sick ? 12 : 0),
    a.ene < 30 ? 'Exhausted — needs rest' : night ? 'Night falls — time to sleep' : 'Tired (' + Math.round(100 - a.ene) + '% energy spent)', () => startSleep(a));

  if (a.soc < 74) add(Math.pow(100 - a.soc, 1.2) / 10 + (a.tr == 'social' ? 9 : 0) + (a.tr == 'kind' ? 3 : 0) + (kid ? 6 : 0),
    kid ? 'Wants to play with the other children' : a.soc < 35 ? 'Feels lonely — needs company' : 'Wants to talk with someone', () => { if (!startTalk(a, kid)) startExplore(a); });

  const mateP = adult && a.love > 62 && a.hun > 35 && a.thi > 35 && a.ene > 30 && !(a.sex == 'f' && a.preg > 0) && pop('h') < beds() + 4 ? findPartner(a) : null;
  if (mateP) add(36 + a.love * .32 + (a.pair ? 10 : 0), a.pair ? 'Longs for ' + nameOf(a.pair) : 'Feels love stirring — looking for a partner', () => startSeek(a));

  if (teen && !night && a.hun > 20 && a.thi > 20 && a.ene > 22) {
    const g = civ.goal;
    if (JOBS.includes(g)) {
      const doing = workers[g] || 0;
      let s = 18 + (doing < civ.need ? 15 : 0) + (a.sk[g] || 0) * 10 + (a.tr == 'diligent' ? 8 : 0) + (a.tr == JOBTRAIT[g] ? 6 : 0) + a.joy * .04 + (a.mnd.dil - .5) * 6;
      if ((a.sk[g] || 0) < .2 && doing >= civ.need) s -= 12;
      add(s, 'The village needs to ' + GN[g] + ' — ' + (doing < civ.need ? 'my hands can help' : 'I will do my part'), () => { if (!startJob(a, g)) startExplore(a); });
    }
  }

  if (teen && a.hun > 30 && a.thi > 30 && a.ene > 28 && avail) {
    let s = 6 + a.mnd.cur * 20 + (a.tr == 'curious' ? 10 : 0) + (a.tr == 'dreamer' ? 6 : 0) + (civ.goal == 'ponder' ? 24 : 0) + (known('writing') ? 3 : 0) - a.mnd.dil * 4;
    add(s, 'Pondering: “' + pick(['What if we wove reeds?', 'Why does the river rise?', 'How do birds find the dawn?', 'What makes a seed grow?', 'Could stone hold a memory?']) + '”', () => startPonder(a));
  }

  if (!night && a.hun > 40 && a.thi > 40 && a.ene > 30) {
    const creative = a.mnd.cre + (a.tr == 'dreamer' ? .35 : 0);
    if (known('music') && civ.songs.length < 9 && civ.createCool <= 0)
      add(5 + creative * 20 + a.joy * .06 + (a.tr == 'dreamer' ? 7 : 0) + (civ.songs.length < 3 ? 6 : 0),
        'Feels a melody coming — wants to compose a song', () => startCompose(a));
    if (known('art') && civ.artworks.length < 9 && civ.createCool <= 0)
      add(5 + creative * 20 + (a.tr == 'dreamer' ? 7 : 0) + (civ.artworks.length < 2 ? 6 : 0),
        'Wants to paint the valley\'s story on stone', () => startPaint(a));
    if (civ.tales.length < 8 && civ.createCool <= 0 && taleSeedAvailable())
      add(4 + creative * 10 + a.mnd.soc * 8 + (a.tr == 'social' ? 7 : 0), 'Feels a story taking shape — wants to tell it', () => startTale(a));
    if (known('music') && civ.songs.length && civ.createCool <= 0)
      add(4 + creative * 6 + a.mnd.soc * 8 + (civ.fest > 0 ? 10 : 0), 'Wants to play a song for the village', () => startPerform(a));
  }

  if (adult && a.faith > .3 && a.hun > 35 && a.thi > 35 && a.ene > 25)
    add(5 + a.faith * 12 + (a.tr == 'dreamer' ? 4 : 0) + (civ.fest > 0 ? 6 : 0) + (night ? 6 : 0), 'Feels the spirits near — wants to give thanks', () => startRitual(a));

  if (adult && !night && a.hun > 40 && a.thi > 40 && a.ene > 35 && civ.sageCool <= 0 && unknownIdeas().length)
    add(4 + a.mnd.cur * 18 + (a.tr == 'curious' ? 10 : 0) + a.faith * 7 + (civ.sageCall ? 26 : 0) + (civ.sageGifts === 0 ? 10 : 0),
      civ.sageCall ? 'The village is stuck — I will climb Cloudpeak to seek the sage' : 'Feels called to seek the sage on the mountain', () => startSage(a));

  if (a.toTeach && !night && a.hun > 25 && a.thi > 25)
    add(36 + (a.tr == 'kind' ? 6 : 0) + a.mnd.soc * 4, 'Learned something new — wants to teach it', () => { if (!startTeach(a)) { a.toTeach = null; startExplore(a); } });

  if (civ.fest > 0 && a.hun > 32 && a.thi > 32 && a.ene > 25)
    add(30 + a.mnd.soc * 8 + a.joy * .08, 'A festival is underway — dance and sing', () => startDance(a));

  add(7 + a.mnd.cur * 8 + (kid ? 7 : 0) + (a.tr == 'curious' ? 4 : 0) - (night ? 4 : 0),
    pick(['Curious what lies beyond the ridge', 'Wants to stretch their legs', 'Following a whim', 'Watching the clouds']), () => startExplore(a));

  opts.sort((x, y) => y.s - x.s);
  const chosen = opts[0];
  if (!chosen) { startExplore(a); a.why = 'Idle — wandering.'; return; }
  a.why = chosen.why;
  chosen.run();
  if (!a.why) a.why = chosen.why;
}

/* ---------- animals ---------- */
function chooseAnimal(a) {
  const night = isNight();
  a.tgt = null;
  if ((a.t == 'f' || a.t == 'w') && a.hun < 58) {
    const prey = a.t == 'f' ? 'c' : 'd';
    let b = null, bd = 540;
    for (const q of ags) if (!q.dead && ((q.t == prey && q.age > .5) || (a.t == 'w' && a.hun < 35 && q.t == 'g' && Math.random() < .4))) {
      const d = D(a, q); if (d < bd) { bd = d; b = q; }
    }
    if (b && pop(prey) <= (a.t == 'f' ? 3 : 4) && b.t == prey) b = null;
    if (!b && a.t == 'w' && a.hun < 30) {
      for (const q of ags) if (q.t == 'h' && q.age < 10 && Math.hypot(q.x - fire.x, q.y - fire.y) > 180) {
        const d = D(a, q); if (d < 520) { bd = d; b = q; }
      }
      if (b) log('🐺 A wolf stalks ' + b.name + '!');
    }
    if (b) { a.act = 'hunt'; a.tgt = b; a.timer = 14; a.say = ''; return; }
  }
  if (a.thi < 36) {
    const x = clamp(a.x + R(-24, 24), 50, W - 50), side = a.y < riverY(x) ? -1 : 1;
    a.act = 'drink'; a.tx = x; a.ty = riverY(x) + side * (floodW() + 12); a.timer = 14; return;
  }
  if (a.hun < 42) { a.act = 'graze'; a.timer = 12; a.say = ''; return; }
  if (a.age > 3 && a.love > 68 && pop(a.t) < CAP[a.t]) {
    const p = ags.find(q => q != a && q.t == a.t && q.sex != a.sex && q.age > 3 && !q.dead && q.love > 50 && q.act != 'sleep' && q.act != 'mate' && D(a, q) < 700);
    if (p) { a.act = 'seek'; a.partner = p.id; a.tgt = p; a.timer = 14; return; }
  }
  a.act = 'explore'; a.timer = a.t == 'c' ? R(1.5, 3) : R(3, 7);
  let x, y, k = 0;
  do { x = a.x + R(-240, 240); y = a.y + R(-240, 240); k++; } while (k < 20 && (wet(x, y) || x < 45 || y < 45 || x > W - 45 || y > H - 45));
  a.tx = x; a.ty = y;
}
