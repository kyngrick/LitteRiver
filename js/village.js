/* Little Valley — village reasoning: needs, plans, building, homes */
Object.assign(civ, { chop: 0, mine: 0, fish: 0, hunt: 0, farm: 0, berry: 0, store: 0, build: 0, dig: 0 });

function costOf(k) {
  const c = { ...PROJ[k].c };
  if (k == 'granary' && !known('stone')) return { w: 6 };
  if ((k == 'ring' || k == 'atelier') && !known('stone')) return { w: 6 };
  if (k == 'rune' && !known('stone')) return { w: 4 };
  return c;
}
const afford = c => S.wood >= (c.w || 0) && S.stone >= (c.s || 0);
const lackTxt = c => { const p = []; if (S.wood < (c.w || 0)) p.push((c.w - S.wood) + ' more wood'); if (S.stone < (c.s || 0)) p.push(((c.s || 0) - S.stone) + ' more stone'); return p.join(' and ') || 'nothing more'; };
const pay = c => { S.wood -= c.w || 0; S.stone -= c.s || 0; };
const hasStruct = k => structs.some(q => q.k == k);

function freeSpot(x, y, minD = 112, nearRiver = false) {
  for (let r = 0; r < 10; r++) for (let k = 0; k < 12; k++) {
    const ang = k / 12 * 6.283 + r * .63, rad = r * 44;
    const nx = clamp(x + Math.cos(ang) * rad, 90, W - 90), ny = clamp(y + Math.sin(ang) * rad, 90, H - 90);
    if (!nearRiver && (wet(nx, ny) || Math.abs(ny - riverY(nx)) < RW + 42)) continue;
    if (Math.hypot(nx - fire.x, ny - fire.y) < 92) continue;
    if (structs.some(q => Math.hypot(q.x - nx, q.y - ny) < minD)) continue;
    return { x: nx, y: ny };
  }
  return null;
}

function siteFor(k) {
  if (k == 'levee') {
    const xs = [1120, 1330];
    for (const x of xs) if (!structs.some(q => q.k == 'levee' && Math.abs(q.x - x) < 60)) {
      const y = riverY(x) - RW - 22;
      return { x, y };
    }
    return null;
  }
  if (k == 'granary') return freeSpot(fire.x + 112, fire.y - 26);
  if (k == 'well') return freeSpot(fire.x - 126, fire.y + 52);
  if (k == 'workshop') return freeSpot(fire.x + 176, fire.y + 96);
  if (k == 'ring') return freeSpot(fire.x - 6, fire.y + 146);
  if (k == 'atelier') return freeSpot(fire.x - 196, fire.y - 96);
  if (k == 'rune') return freeSpot(fire.x + 66, fire.y + 92);
  // house
  for (let i = 0; i < 50; i++) {
    const x = fire.x + R(-510, 510), y = fire.y + R(-190, 330);
    if (x < 90 || x > W - 90 || y < 90 || y > H - 90) continue;
    if (wet(x, y) || Math.abs(y - riverY(x)) < RW + 48) continue;
    if (Math.hypot(x - fire.x, y - fire.y) < 115) continue;
    if (structs.some(q => Math.hypot(q.x - x, q.y - y) < 112)) continue;
    return { x, y };
  }
  return freeSpot(fire.x + R(-300, 300), fire.y + R(-100, 250), 112);
}

function startProject(k, reason) {
  const P = PROJ[k];
  if (!P) return false;
  if (done(k).length + pending(k).length >= P.cap) return false;
  const c = costOf(k);
  if (!afford(c)) return false;
  const site = siteFor(k);
  if (!site) return false;
  pay(c);
  structs.push({ id: id++, k, x: site.x, y: site.y, b: .02, made: t, colors: [] });
  civ.flags.add('project' + k);
  log('📜 The village plans a <b>' + P.n + '</b> — ' + (reason || P.build) + '.');
  return true;
}

function assignHomes() {
  const hs = done('house');
  const cnt = new Map(); hs.forEach(h => cnt.set(h.id, 0));
  for (const a of ags) {
    if (a.t != 'h' || a.dead) continue;
    if (a.homeId) {
      const h = hs.find(q => q.id === a.homeId);
      if (h && cnt.get(h.id) < 4) cnt.set(h.id, cnt.get(h.id) + 1); else a.homeId = null;
    }
  }
  for (const a of ags) {
    if (a.t != 'h' || a.dead || a.homeId || a.age < 10) continue;
    const free = hs.find(h => cnt.get(h.id) < 4);
    if (free) { a.homeId = free.id; cnt.set(free.id, cnt.get(free.id) + 1); }
  }
}

function jobCounts() {
  const o = {};
  for (const k of JOBS) o[k] = 0;
  for (const a of ags) if (a.t == 'h' && !a.dead && JOBS.includes(a.act)) o[a.act]++;
  return o;
}

function think() {
  const hs = ags.filter(a => a.t == 'h' && !a.dead);
  const n = hs.length;
  if (!n) return;
  assignHomes();
  const avg = k => hs.reduce((s, a) => s + a[k], 0) / n;
  const avgHun = avg('hun'), avgThi = avg('thi'), avgJoy = avg('joy');
  const hcap = beds(), hgap = n - hcap;
  const ripe = plants.filter(p => p.f >= 1).length;
  const workers = jobCounts();
  const unfinished = structs.filter(q => q.b < 1);
  const set = (goal, why, need) => { civ.goal = goal; civ.why = why; civ.need = need || 3; };
  let planned = false;
  const plan = (k, reason) => { if (startProject(k, reason)) { planned = true; return true; } return false; };

  civ.metrics = {
    n, avgHun, avgThi, avgJoy, beds: hcap, housingGap: hgap, ripe,
    wood: S.wood, stone: S.stone, food: S.food, cap: foodCap(),
    insight: civ.insight, know: civ.know.size,
  };

  // 1 — finish what is half-built
  if (unfinished.length) {
    set('build', unfinished.length > 1 ? unfinished.length + ' structures are half-built; builders are needed' : 'a ' + (PROJ[unfinished[0].k] ? PROJ[unfinished[0].k].n : 'building') + ' is half-built; a builder is needed', Math.min(4, 1 + unfinished.length));
    civ.project = unfinished[0].k;
    return;
  }

  // 2 — housing
  const houseGap = hgap - pending('house').length * 4;
  if (houseGap > 0) {
    if (afford(costOf('house'))) {
      if (plan('house', n + ' people share ' + hcap + ' beds — a new house is needed')) { set('build', 'a new house is going up for a growing family', 2); civ.project = 'house'; return; }
    }
    const c = costOf('house');
    const miss = [];
    if (S.wood < (c.w || 0)) miss.push('wood');
    if (S.stone < (c.s || 0)) miss.push('stone');
    set(miss.includes('stone') ? 'mine' : 'chop', 'housing is short (' + n + ' people, ' + hcap + ' beds) — we need ' + miss.join(' and '), 3);
    civ.project = 'house';
    return;
  }

  // 3 — food security
  if (!hasStruct('granary') && n >= 5) {
    const c = costOf('granary');
    if (afford(c)) {
      if (plan('granary', 'the harvest spoils without a dry store')) { set('build', 'a granary is being raised to keep food through winter', 2); civ.project = 'granary'; return; }
    }
    const miss = [];
    if (S.wood < (c.w || 0)) miss.push('wood');
    if (S.stone < (c.s || 0)) miss.push('stone');
    set(miss.includes('stone') ? 'mine' : 'chop', 'we need a granary to store food (' + miss.join(' and ') + ' lacking)', 2);
    civ.project = 'granary';
    return;
  }
  if (hasStruct('granary') && S.food < foodCap() * .55 && ripe > 1 && season() != 3) {
    set('store', 'the granary is ' + Math.round(S.food / foodCap() * 100) + '% full and ' + ripe + ' plants are ripe — harvest while we can', 2);
    return;
  }

  // 4 — water
  if (known('stone') && !hasStruct('well') && n >= 8) {
    const c = costOf('well');
    if (afford(c)) { if (plan('well', 'the river is far and the children are thirsty')) { set('build', 'a well is being dug so no one walks to the river', 2); civ.project = 'well'; return; } }
    set('mine', 'a village well needs ' + lackTxt(c), 2);
    civ.project = 'well';
    return;
  }

  // 5 — workshop and tools
  if (known('stone') && !hasStruct('workshop') && n >= 9) {
    const c = costOf('workshop');
    if (afford(c)) { if (plan('workshop', 'good tools would make every hand stronger')) { set('build', 'a workshop is being raised for tools and crafts', 2); civ.project = 'workshop'; return; } }
    set(S.wood < (c.w || 0) ? 'chop' : 'mine', 'a workshop needs ' + lackTxt(c), 3);
    civ.project = 'workshop';
    return;
  }

  // 6 — culture buildings
  const cultureBuilds = [
    ['ring', 'music', 'the songs need a circle where everyone can hear'],
    ['atelier', 'art', 'the painters need a smooth rock and a place to work'],
    ['rune', 'writing', 'our memory should be carved where the rain cannot wash it away'],
  ];
  for (const [k, idea, why] of cultureBuilds) {
    if (known(idea) && !hasStruct(k)) {
      const c = costOf(k);
      if (afford(c)) { if (plan(k, why)) { set('build', 'the village is building ' + (k == 'ring' ? 'a song circle' : k == 'atelier' ? 'a painters\' rock' : 'a rune stone'), 2); civ.project = k; return; } }
      set(S.wood < (c.w || 0) ? 'chop' : (S.stone < (c.s || 0) ? 'mine' : 'chop'), 'we need ' + lackTxt(c) + ' for ' + PROJ[k].n, 2);
      civ.project = k;
      return;
    }
  }

  // 7 — levees
  if (known('levee') && done('levee').length < 2) {
    const c = costOf('levee');
    if (afford(c)) { if (plan('levee', 'the river will rise again — stone banks will hold it back')) { set('build', 'a levee is rising along the north bank', 2); civ.project = 'levee'; return; } }
    set('mine', 'levees need ' + lackTxt(c), 2);
    civ.project = 'levee';
    return;
  }

  // 8 — irrigation
  if (known('irrigation') && trenches.length < 3 && plants.filter(p => p.k == 'c').length >= 4 && !trenches.some(q => q.b < 1)) {
    const cs = plants.filter(p => p.k == 'c');
    const cx = cs.reduce((s, p) => s + p.x, 0) / cs.length + (trenches.length - 1) * 70;
    const cy = cs.reduce((s, p) => s + p.y, 0) / cs.length;
    trenches.push({ x1: cx, y1: riverY(cx) - RW - 4, x2: cx, y2: cy + 25, b: .01 });
    log('📜 The village plans an irrigation trench to carry river water to the fields.');
    set('dig', 'the fields are thirsty — dig the irrigation trench', 2);
    return;
  }
  if (trenches.some(q => q.b < 1)) { set('dig', 'an irrigation trench is half-dug', 2); return; }

  // 9 — wisdom / stuck
  if (!availableIdeas().length && unknownIdeas().length) {
    civ.sageCall = true;
    set('ponder', 'our knowledge has stalled — perhaps the sage on Cloudpeak knows more', 2);
    return;
  }

  // 10 — everyday work
  if (avgHun < 55 || ripe > 6) {
    const g = season() == 3 ? 'fish' : pick(['fish', 'hunt', 'farm', 'fish', 'store']);
    set(JOBS.includes(g) ? g : 'fish', 'people are hungry (average ' + Math.round(avgHun) + '% fed) and ' + ripe + ' plants are ripe', 3);
    return;
  }
  if (S.wood < 10) { set('chop', 'the wood pile is low (' + S.wood + ') — winter is always coming', 3); return; }
  if (known('stone') && S.stone < 5) { set('mine', 'only ' + S.stone + ' stone in store — tools and walls need more', 2); return; }
  if (known('farming') && plants.filter(p => p.k == 'c').length < 26 && season() != 3) { set('farm', 'the fields could feed more mouths — plant more crops', 2); return; }
  if (ripe > 2) { set('store', 'ripe food is waiting to be gathered into the granary', 2); return; }
  const idleGoal = pick(['chop', 'fish', 'farm', 'mine']);
  set(known('stone') && S.stone < 8 ? 'mine' : idleGoal, 'there is always work: ' + GN[known('stone') && S.stone < 8 ? 'mine' : idleGoal], 2);
}
