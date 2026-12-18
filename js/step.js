/* Little Valley — needs, behaviour, life, death, weather, world tick */
Object.assign(civ, { nf: 3 + R(0, 3), fon: 0, ft: 0, sh: 0, floodWarned: false });
const CHAT = ['Hello, friend!', 'The river is full', 'Seen any deer?', 'Careful at night', 'Your mother talks to nothing.', 'The rain came by itself.', 'Let\'s plant more', 'Strange dream last night', 'Stay by the fire', 'I found berries', 'The sage knows more than us', 'Do you hear that?', 'My hands are sore', 'The children grow so fast'];
const workMul = () => (known('stone') ? 1.12 : 1) * (done('workshop').length ? 1.15 : 1);

function learn(a, k, ok) {
  if (a.q[k] === undefined) a.q[k] = .5;
  a.q[k] = clamp(a.q[k] + .32 * ((ok ? 1 : 0) - a.q[k]), 0, 1);
  if (Math.random() < .3) { a.say = ok ? 'That worked!' : 'That did not work…'; a.sayT = 2.2; }
}

const FORD_X = [620, 1500];
/* If the goal lies across the river, walk to the nearest ford first, cross there, then continue. */
function navPoint(a, tx, ty) {
  const my = a.y - riverY(a.x), tg = ty - riverY(tx);
  const sa = my < 0 ? -1 : 1, sb = tg < 0 ? -1 : 1;
  if (sa === sb) return null;                       // same bank (or already moving off the ford) — go direct
  let fx = FORD_X[0], best = 1e9;
  for (const f of FORD_X) { const c = Math.abs(a.x - f) + Math.abs(tx - f); if (c < best) { best = c; fx = f; } }
  const rfy = riverY(fx), clear = floodW() + 26;
  if (Math.abs(a.x - fx) > 2.5) return { x: fx, y: rfy + sa * clear };  // walk along our bank to the ford
  return { x: fx, y: rfy + sb * clear };                                // cross the ford to the far bank
}

function go(a, sp, dt) {
  const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy);
  if (d < 5) { a.walk = false; return true; }
  a.walk = true;
  const s = Math.min(sp * dt, d);
  let gx = a.tx, gy = a.ty, gd = d;
  const via = navPoint(a, a.tx, a.ty);                // destination across the river → use a ford
  if (via) { gx = via.x; gy = via.y; gd = Math.hypot(gx - a.x, gy - a.y); }
  if (gd > 1) { const st = Math.min(s, gd); gx = a.x + (gx - a.x) / gd * st; gy = a.y + (gy - a.y) / gd * st; }
  let nx = gx, ny = gy;
  if (wet(nx, ny)) {
    if (!wet(nx, a.y)) ny = a.y;
    else if (!wet(a.x, ny)) nx = a.x;
    else { nx = a.x; ny = a.y; a.stuck += dt; if (a.stuck > 1) { a.timer = 0; a.stuck = 0; } }
  }
  if (Math.abs(dx) > 2) a.fl = dx < 0 ? -1 : 1;
  a.x = clamp(nx, 20, W - 20); a.y = clamp(ny, 20, H - 20);
  return false;
}

function die(a, why) {
  if (a.dead) return;
  a.dead = true;
  if (a.t == 's') { a.dead = false; return; }
  if (sel === a) { sel = null; follow = false; }
  fx.push({ x: a.x, y: a.y - 20, txt: '✝', l: 3 });
  if (a.t == 'h') {
    log('✝ <b>' + a.name + '</b> died' + why + '.');
    for (const q of ags) if (q.t == 'h' && !q.dead && q != a && ((q.bonds[a.id] || 0) > 8 || q.pair === a.id || q.mom === a.name || q.dad === a.name)) {
      q.joy = Math.max(0, q.joy - 16); q.soc = Math.max(0, q.soc - 6);
      if (q.pair === a.id) { q.pair = null; q.love = 0; }
    }
    if (a.preg > 0) log('💔 ' + a.name + ' died before her child was born.');
    a.homeId = null;
  } else {
    log('✝ A ' + ({ d: 'deer', c: 'hen', g: 'goat', f: 'fox', w: 'wolf' }[a.t] || 'creature') + ' died' + why + '.');
  }
}

function endPair(a, b) {
  if (!b || b.dead) { a.act = 'idle'; a.timer = 0; return; }
  a.love = 0; b.love = 0; a.pair = b.id; b.pair = a.id;
  const mom = a.sex == 'f' ? a : b;
  if (mom.preg <= 0) mom.preg = 30;
  a.act = 'idle'; b.act = 'idle'; a.timer = b.timer = 0;
  a.joy = Math.min(100, a.joy + 10); b.joy = Math.min(100, b.joy + 10);
  bondAdd(a, b, 12); bondAdd(b, a, 12);
  for (let i = 0; i < 5; i++) fx.push({ x: a.x + R(-16, 16), y: a.y - 30, txt: '❤', l: 1.6 + i * .15 });
}

function birth(mom) {
  const dad = mom.pair ? ags.find(q => q.id === mom.pair && !q.dead) : null;
  const c = mk('h', mom.x + R(-14, 14), mom.y + R(10, 22), 0, Math.random() < .5 ? 'f' : 'm');
  c.hun = c.thi = c.ene = c.soc = 90; c.joy = 78; c.love = 0;
  c.mom = mom.name; c.dad = dad ? dad.name : '';
  c.faith = mom.faith * .7 + .05;
  c.fm = mom.fm * .7;
  c.tr = Math.random() < .5 ? mom.tr : (dad ? dad.tr : c.tr);
  for (const k in c.sk) c.sk[k] = ((mom.sk[k] || 0) + (dad ? dad.sk[k] || 0 : 0)) * .35;
  for (const k in c.q) c.q[k] = .5 + ((mom.q[k] || .5) - .5) * .7;
  for (const k of mom.know) if (k != 'fire' && Math.random() < .6) c.know.add(k);
  if (dad) for (const k of dad.know) if (k != 'fire' && Math.random() < .6) c.know.add(k);
  mom.preg = 0;
  mom.joy = Math.min(100, mom.joy + 22);
  if (dad) dad.joy = Math.min(100, dad.joy + 18);
  civ.flags.add('birth');
  log('👶 <b>' + mom.name + '</b> and ' + (dad ? '<b>' + dad.name + '</b>' : 'the fire') + ' welcome <b>' + c.name + '</b> into the valley.');
  fx.push({ x: c.x, y: c.y - 30, txt: '👶', l: 2.6 });
  addCustom('welcoming');
  assignHomes();
}

function giveIdea(teacher, student, id) {
  if (!id || student.know.has(id) || id == 'fire') return;
  student.know.add(id);
  student.say = 'Oh! I see…'; student.sayT = 2.6;
  teacher.teachCount++;
  teacher.joy = Math.min(100, teacher.joy + 4);
  fx.push({ x: student.x, y: student.y - 38, txt: '💡', l: 1.6 });
  if (student.age >= 12 && Math.random() < .5) log('📖 <b>' + teacher.name + '</b> taught <b>' + student.name + '</b> the secret of ' + IDEAS[id].n + '.');
  if (teacher.toTeach === id && teacher.teachCount >= 4) teacher.toTeach = null;
  const adultsLeft = ags.filter(q => q.t == 'h' && q.age >= 12 && !q.know.has(id));
  if (!adultsLeft.length) { if (teacher.toTeach === id) teacher.toTeach = null; }
}

function topic(a, b) {
  if (civ.songs.length && Math.random() < .4) {
    const s = pick(civ.songs); s.heard++; a.say = '♪ ' + s.title; a.sayT = 3.4;
    a.joy = Math.min(100, a.joy + 4); b.joy = Math.min(100, b.joy + 5);
    fx.push({ x: a.x, y: a.y - 40, txt: '♪', l: 1.5 });
    return;
  }
  if (civ.tales.length && Math.random() < .5) { tellTale(a, b); return; }
  let line;
  if (a.mem.some(m => m.kind == 'fire') && Math.random() < .1) line = 'The fire is older than any of us.';
  else if (a.fm > .5 && Math.random() < .3) line = 'I still dream of the flood.';
  else if (rain) line = pick(['Rain is good for the crops', 'The river is swelling', 'I like the sound of rain']);
  else if (season() == 3) line = pick(['Winter is long this year', 'Keep close to the fire', 'My hands are cold']);
  else if (known('music')) line = pick(['Sing with me tonight', 'Did you hear the new song?', 'The drum keeps us together']);
  else line = pick(CHAT);
  a.say = line; a.sayT = 3.2;
  b.say = b.age < 12 ? pick(['Why?', 'Tell me more!', 'Really?']) : pick(['Mm.', 'True.', 'I was thinking that too.']);
  b.sayT = 2.2;
}

function exchange(a, b, dt) {
  a.soc = Math.min(100, a.soc + dt * 13); b.soc = Math.min(100, b.soc + dt * 8);
  a.joy = Math.min(100, a.joy + dt * 2.2); b.joy = Math.min(100, b.joy + dt * 1.7);
  bondAdd(a, b, dt * 2.3); bondAdd(b, a, dt * 2.1);
  if (a.sex != b.sex && a.age >= 16 && b.age >= 16) { a.love = Math.min(100, a.love + dt * 4); b.love = Math.min(100, b.love + dt * 2); }
  a.work += dt;
  if (a.work < 1.6) return;
  a.work = 0;
  if (a.toTeach && !b.know.has(a.toTeach)) { giveIdea(a, b, a.toTeach); return; }
  if (b.toTeach && !a.know.has(b.toTeach)) { giveIdea(b, a, b.toTeach); return; }
  if (Math.random() < .45) {
    const nov = [...a.know].filter(k => k != 'fire' && !b.know.has(k));
    if (nov.length && Math.random() < .55) { giveIdea(a, b, pick(nov)); return; }
  }
  topic(a, b);
}

const canChat = (a, b) => b && b.t == 'h' && b.act != 'sleep' && b.act != 'tosleep' && b.act != 'mate' && b.act != 'seek' &&
  b.act != 'flee' && b.act != 'defend' && b.act != 'seekSage' && b.act != 'withSage' && b.act != 'returnSage' &&
  b.hun > 12 && b.thi > 12 && !(b.act == 'talk' && b.tgt && b.tgt !== a);

function stepSage(a, dt) {
  a.sayT -= dt; a.timer -= dt;
  a.joy = Math.min(100, a.joy + dt * .2);
  if (a.act == 'withSage') { a.walk = false; return; }
  if (a.timer <= 0) {
    a.timer = R(7, 16);
    a.tx = sageCave.x + R(-46, 46); a.ty = sageCave.y + R(-2, 46);
    a.act = 'explore';
    if (Math.random() < .2) { a.say = pick(['The valley is restless.', 'Patience. All things come.', 'I have watched a thousand springs.']); a.sayT = 4; }
  }
  if (a.act == 'explore') go(a, 26, dt);
}

function step(a, dt) {
  if (a.t == 's') return stepSage(a, dt);
  const h = a.t == 'h', adult = a.age > (h ? 16 : 3), sl = a.act == 'sleep' ? .4 : ['seekSage', 'withSage', 'returnSage'].includes(a.act) ? .3 : 1;
  if (FL > 0 && wet(a.x, a.y)) { const ry = riverY(a.x); a.y += (a.y < ry ? -1 : 1) * dt * 90; a.hp -= dt * 5; }
  a.age += dt / 20;
  if (h) {
    a.hun -= dt * 1.55 * sl; a.thi -= dt * 1.75 * sl;
    if (a.act != 'sleep') a.ene -= dt * 1.05;
    a.soc -= dt * 1.05;
    a.joy -= dt * .14;
    if (season() == 3 && !known('weaving')) a.ene -= dt * .22;
    if (adult && a.love < 100) a.love += dt * 2.1 * (civ.fam ? 1.4 : 1);
    if (rain) a.thi = Math.min(100, a.thi + dt * 2.5);
    if (a.sick && Math.random() < dt * (known('medicine') ? .03 : .008)) { a.sick = 0; log('🌿 <b>' + a.name + '</b> recovered from illness.'); }
    else if (!a.sick && a.age > 5 && Math.random() < dt * .0005 * (season() == 3 ? 2.2 : 1) * (a.ene < 25 ? 1.6 : 1) * (known('medicine') ? .35 : 1)) {
      a.sick = 1; log('🤒 <b>' + a.name + '</b> has fallen ill.');
    }
  } else {
    a.hun -= dt * 1.35 * sl; a.thi -= dt * 1.7 * sl;
    if (a.act != 'sleep') a.ene -= dt * .8;
    if (adult && a.love < 100) a.love += dt * 2.1;
  }
  a.hun = Math.max(0, a.hun); a.thi = Math.max(0, a.thi);
  if (a.hun <= 0 || a.thi <= 0) a.hp -= dt * 2.5;
  else a.hp = Math.min(100, a.hp + dt * (known('medicine') ? .9 : .4) - (a.sick ? dt * .5 : 0));
  if (a.hp <= 0) return die(a, a.thi <= 0 ? ' of thirst' : a.hun <= 0 ? ' of hunger' : ' of illness');
  if (h && a.age > 75) return die(a, ' of old age');
  if (!h && a.age > 16) return die(a, ' of old age');
  if (a.preg > 0) { a.preg -= dt; if (a.preg <= 0) birth(a); }
  if (a.sayT > 0) a.sayT -= dt;
  a.timer -= dt;

  if (a.fs) {
    a.fst += dt;
    if (a.hun > a.fh + 18) { learn(a, a.fs, true); a.fs = null; }
    else if (a.fst > 32) { learn(a, a.fs, false); a.fs = null; }
  }

  // wolves → defenders and fleeing prey
  if (!h) {
    for (const q of ags) {
      if ((q.t == 'h' || q.t == 'f' || q.t == 'w') && ((q.act == 'hunt' && q.tgt == a && D(a, q) < 175) || ((a.t == 'f' || a.t == 'w') && q.t == 'h' && D(a, q) < 105))) {
        a.act = 'flee'; a.tx = clamp(a.x + (a.x - q.x) * 2, 40, W - 40); a.ty = clamp(a.y + (a.y - q.y) * 2, 40, H - 40); a.timer = 1.4; break;
      }
    }
  }
  if (h && a.age > 16 && !['sleep', 'mate', 'defend', 'seekSage', 'withSage', 'returnSage'].includes(a.act)) {
    const wf = ags.find(q => q.t == 'w' && !q.dead && q.act == 'hunt' && q.tgt && q.tgt.t == 'h' && D(a, q) < 280);
    if (wf && (a.mnd.bra > .35 || wf.tgt.age < 12)) {
      a.act = 'defend'; a.tgt = wf; a.timer = 4; a.why = 'A wolf threatens the village — drive it off.';
    }
  }
  const soft = ['explore', 'wander', 'talk', 'ponder', 'ritual', 'compose', 'perform', 'paint', 'tale', 'dance', 'chop', 'mine', 'fish', 'farm', 'build', 'dig', 'store', 'cook', 'seekSage'];
  if ((a.thi < 26 || (a.hun < 28 && !a.fs)) && soft.includes(a.act)) { if (a.act == 'seekSage') civ.sageCool = 0; a.timer = 0; }
  if (a.timer <= 0 || a.act == 'idle') { choose(a); if (!a.act) a.act = 'idle'; }
  if (a.act == 'idle') return;

  const night = nightF() > .5;
  const sp = (h ? (adult ? 85 : 72) : (adult ? 115 : 95)) * (SPEED[a.t] || 1) * (a.sick ? .7 : 1);

  switch (a.act) {
    case 'explore': case 'wander': case 'goto':
      if (go(a, sp, dt)) { a.timer = Math.min(a.timer, R(.4, 1.4)); if (a.act == 'goto') a.timer = 0; }
      break;
    case 'drink':
      if (go(a, sp, dt)) {
        a.thi = Math.min(100, a.thi + dt * 34);
        if (Math.random() < dt * 2) fx.push({ x: a.x, y: a.y - 28, txt: '💧', l: .8 });
        if (a.thi > 96) a.timer = 0;
      }
      break;
    case 'eat': {
      if (!h) { a.walk = false; a.hun += dt * 14 * (a.t == 'f' || a.t == 'w' ? .25 : 1); if (a.hun > 92) a.timer = 0; break; }
      const p = a.tgt;
      if (!p || p.f < 1) { a.timer = 0; break; }
      a.tx = p.x; a.ty = p.y + 8;
      if (go(a, sp, dt)) {
        p.f = 0; a.hun = Math.min(100, a.hun + (p.k == 'c' ? 52 : 56));
        if (p.k == 'b') civ.berry++;
        remember(a, p.x, p.y);
        if (known('basket') && granary() && Math.random() < .4) { S.food = Math.min(foodCap(), S.food + 1); fx.push({ x: p.x, y: p.y - 26, txt: '🧺', l: 1.2 }); }
        for (const z of ags) if (z.t == 'h' && z.age < 16 && z.hun < 55 && D(z, a) < 130) { z.hun = Math.min(100, z.hun + 26); fx.push({ x: z.x, y: z.y - 30, txt: '🫶', l: 1.2 }); }
        fx.push({ x: p.x, y: p.y - 24, txt: p.k == 'c' ? '🌾' : '🍓', l: 1.2 });
        a.timer = 0;
      }
      break;
    }
    case 'cook':
      if (go(a, sp, dt)) {
        a.walk = false; a.work += dt;
        if (Math.random() < dt * 2) fx.push({ x: fire.x + R(-12, 12), y: fire.y - 40, txt: '♨', l: .9 });
        if (S.food < 1) a.timer = 0;
        else if (a.work > 3) {
          S.food--; a.hun = Math.min(100, a.hun + 76); a.sk.cook = (a.sk.cook || 0) + .15;
          fx.push({ x: a.x, y: a.y - 30, txt: '🍲', l: 1.6 });
          for (const z of ags) if (z.t == 'h' && z != a && z.hun < 60 && D(z, a) < 115) z.hun = Math.min(100, z.hun + 32);
          a.timer = 0;
        }
      }
      break;
    case 'fruit': {
      const o = a.tgt;
      if (!o || !(o.fr >= 1) || !trees.includes(o)) { a.timer = 0; break; }
      a.tx = o.x; a.ty = o.y + 8;
      if (go(a, sp, dt)) { o.fr = 0; a.hun = Math.min(100, a.hun + 46); remember(a, o.x, o.y); fx.push({ x: o.x, y: o.y - 40, txt: '🍎', l: 1.4 }); a.timer = 0; }
      break;
    }
    case 'beg': {
      const b = a.tgt;
      if (!b || b.dead || b.hun < 38) { a.timer = 0; break; }
      a.tx = b.x; a.ty = b.y;
      if (go(a, sp, dt) || D(a, b) < 36) {
        const give = b.mnd.kin > .55 || bondOf(b, a) > 12 || b.hun > 78;
        if (give) { b.hun -= 12; a.hun = Math.min(100, a.hun + 32); b.say = 'Take some, friend'; b.sayT = 2.5; fx.push({ x: a.x, y: a.y - 30, txt: '🫶', l: 1.3 }); bondAdd(b, a, 3); bondAdd(a, b, 4); }
        else { b.say = 'Not now…'; b.sayT = 2; a.say = '…'; a.sayT = 1.5; }
        a.timer = 0;
      }
      break;
    }
    case 'store': {
      const p = a.tgt;
      if (!p || p.f < 1) { a.timer = 0; break; }
      a.tx = p.x; a.ty = p.y + 8;
      if (go(a, sp, dt)) {
        p.f = 0; S.food = Math.min(foodCap(), S.food + (known('basket') ? 1.4 : 1)); a.sk.store = (a.sk.store || 0) + .1; civ.store++;
        fx.push({ x: p.x, y: p.y - 24, txt: '🧺', l: 1.2 }); a.timer = 0;
      }
      break;
    }
    case 'tosleep':
      if (go(a, sp, dt)) a.act = 'sleep';
      break;
    case 'sleep':
      a.walk = false; a.ene += dt * (night ? 9 : 14);
      if (Math.random() < dt * .5) fx.push({ x: a.x + 8, y: a.y - 26, txt: 'z', l: 1.6 });
      if (a.ene >= 100 || (!night && a.ene > 85) || a.hun < 8 || a.thi < 8) { a.act = 'idle'; a.timer = .3; }
      break;
    case 'talk': {
      const b = a.tgt;
      if (!b || b.dead || b.act == 'sleep' || b.act == 'tosleep') { a.timer = 0; break; }
      if (D(a, b) > 40) { a.tx = b.x; a.ty = b.y; go(a, sp, dt); }
      else {
        a.walk = false; a.fl = b.x < a.x ? -1 : 1;
        if (!a.talked) {
          a.talked = true;
          if (canChat(a, b)) { b.act = 'talk'; b.tgt = a; b.timer = Math.max(b.timer, a.timer); b.talked = true; b.work = 0; b.play = a.play; }
        }
        exchange(a, b, dt);
      }
      break;
    }
    case 'seek': {
      const b = ags.find(q => q.id === a.partner && !q.dead);
      if (!b || b.act == 'sleep' || b.act == 'mate') { a.act = 'idle'; a.timer = 0; break; }
      a.tgt = b; a.tx = b.x; a.ty = b.y;
      if (D(a, b) < 30) { a.act = b.act = 'mate'; a.timer = b.timer = 3.6; b.partner = a.id; b.mateInit = false; a.walk = b.walk = false; }
      else go(a, sp * 1.1, dt);
      break;
    }
    case 'mate': {
      a.walk = false;
      if (Math.random() < dt * 3) fx.push({ x: a.x + R(-10, 10), y: a.y - 34, txt: '❤', l: 1.3 });
      if (a.mateInit) {
        const b = ags.find(q => q.id === a.partner && !q.dead);
        if (a.timer <= 0) endPair(a, b);
      } else {
        const b = ags.find(q => q.id === a.partner && !q.dead);
        if (!b || b.act != 'mate' || b.dead) { a.act = 'idle'; a.timer = 0; }
        else a.timer = Math.max(a.timer, .3);
      }
      break;
    }
    case 'teach': {
      const id2 = a.toTeach, b = a.tgt;
      if (!id2 || !b || b.dead || b.know.has(id2)) { a.timer = 0; break; }
      a.tx = b.x; a.ty = b.y;
      if (go(a, sp * 1.05, dt) || D(a, b) < 40) {
        a.walk = false; a.fl = b.x < a.x ? -1 : 1; a.work += dt;
        if (Math.random() < dt * 2) fx.push({ x: a.x, y: a.y - 34, txt: '💬', l: 1 });
        if (a.work > 1.1) { giveIdea(a, b, id2); a.work = 0; a.timer = 1.4; }
      }
      break;
    }
    case 'ponder': {
      if (go(a, sp, dt)) {
        a.walk = false; a.work += dt;
        civ.pond = a.id;
        const rate = (.34 + a.mnd.cur * .55) * (known('writing') ? 1.25 : 1) * (done('workshop').length ? 1.18 : 1);
        civ.insight += dt * rate;
        if (Math.random() < dt * .8) fx.push({ x: a.x + R(-10, 10), y: a.y - 36, txt: '💭', l: 1.3 });
        if (a.sayT <= 0 && Math.random() < dt * .25) { a.say = pick(['What if…', 'Hmm.', 'There is a pattern here', 'The river, the moon, the seed…']); a.sayT = 2.6; }
        if (a.timer <= 0) { checkDiscover(); a.timer = 0; }
      }
      break;
    }
    case 'compose':
      if (go(a, sp, dt)) {
        a.walk = false; a.work += dt;
        if (Math.random() < dt * 3) fx.push({ x: a.x + R(-16, 16), y: a.y - 36, txt: '♪', l: 1.4 });
        if (a.work > 5) { addSong(a); a.timer = 0; }
      }
      break;
    case 'perform': {
      if (go(a, sp, dt)) {
        a.walk = false;
        if (!a.song) a.song = pick(civ.songs);
        if (a.song) {
          if (a.work === 0) { a.song.plays++; a.song.heard++; if (a.song.plays === 1) log('🎶 <b>' + a.name + '</b> played <i>“' + a.song.title + '”</i> at the fire.'); }
          a.work += dt;
          a.joy = Math.min(100, a.joy + dt * 2);
          if (Math.random() < dt * 2.2) fx.push({ x: a.x + R(-18, 18), y: a.y - 40, txt: '♪', l: 1.4 });
          for (const z of ags) if (z.t == 'h' && D(z, a) < 150) z.joy = Math.min(100, z.joy + dt * 2.6);
        }
        if (a.work > 4) a.timer = 0;
      }
      break;
    }
    case 'paint':
      if (go(a, sp, dt)) {
        a.walk = false; a.work += dt;
        if (Math.random() < dt * 2) fx.push({ x: a.paintX + R(-16, 16), y: a.paintY + R(-16, 16), txt: '🎨', l: 1.3 });
        if (a.work > 6) { const art = addArt(a); if (art) { art.x = a.paintX; art.y = a.paintY; } a.timer = 0; }
      }
      break;
    case 'tale':
      if (go(a, sp, dt)) {
        a.walk = false; a.work += dt;
        if (Math.random() < dt * 2) fx.push({ x: a.x + R(-14, 14), y: a.y - 38, txt: '📖', l: 1.4 });
        if (a.work > 5) { addTale(a); a.timer = 0; }
      }
      break;
    case 'ritual':
      if (go(a, sp, dt)) {
        a.walk = false; a.fl = a.x < fire.x ? 1 : -1;
        a.soc = Math.min(100, a.soc + dt * 9); a.love += dt * 2.2; a.joy = Math.min(100, a.joy + dt * 1.6);
        a.faith = Math.min(1, a.faith + dt * .012);
        if (Math.random() < dt * 1.5) fx.push({ x: a.x + R(-10, 10), y: a.y - 34, txt: '🙏', l: 1.3 });
        if (a.faith > .7) for (const z of ags) if (z.t == 'h' && D(z, a) < 130) z.faith = Math.min(1, z.faith + dt * .008);
        if (a.sayT <= 0 && Math.random() < dt * .3) { a.say = pick(['Spirits of the river…', 'Thank you, rain', 'Ancestors, hear us']); a.sayT = 3; }
      }
      break;
    case 'dance':
      if (go(a, sp, dt)) {
        a.walk = false; a.joy = Math.min(100, a.joy + dt * 4); a.soc = Math.min(100, a.soc + dt * 5);
        a.faith = Math.min(1, a.faith + dt * .004); a.love = Math.min(100, a.love + dt * 1.5);
        if (Math.random() < dt * 2.5) fx.push({ x: a.x + R(-18, 18), y: a.y - 36, txt: pick(['♪', '💃', '🕺', '♫']), l: 1.4 });
      }
      break;
    case 'seekSage':
      if (go(a, sp, dt)) {
        a.act = 'withSage'; a.timer = 10; a.work = 0; a.walk = false; a.fl = sage ? (sage.x < a.x ? -1 : 1) : 1;
        a.say = 'I have come with a question.'; a.sayT = 4;
      }
      break;
    case 'withSage':
      a.walk = false; a.timer -= dt;
      if (a.timer <= 0) {
        sageGift(a);
        a.act = 'returnSage'; a.tx = fire.x; a.ty = fire.y + 46; a.timer = 999;
        a.say = a.toTeach ? 'I must tell the others!' : 'The mountain remembers.'; a.sayT = 4;
      }
      break;
    case 'returnSage':
      if (go(a, sp, dt)) {
        a.joy = Math.min(100, a.joy + 12); a.faith = Math.min(1, a.faith + .08);
        a.timer = 0; a.say = 'The sage says…'; a.sayT = 3;
        log('🏔 <b>' + a.name + '</b> returns from Cloudpeak' + (a.toTeach ? ' with the secret of ' + IDEAS[a.toTeach].n : '') + '.');
      }
      break;
    case 'defend': {
      const w2 = a.tgt;
      if (!w2 || w2.dead || w2.act != 'hunt') { a.timer = 0; break; }
      a.tx = w2.x; a.ty = w2.y;
      if (go(a, sp * 1.2, dt) || D(a, w2) < 32) {
        w2.act = 'flee'; w2.tx = clamp(w2.x + (w2.x - a.x) * 4, 40, W - 40); w2.ty = clamp(w2.y + (w2.y - a.y) * 4, 40, H - 40); w2.timer = 3;
        a.say = 'Away from the children!'; a.sayT = 2.5; a.timer = 0;
        if (Math.random() < .3) die(w2, ' (driven off and killed by ' + a.name + ')');
      }
      break;
    }
    case 'flee': go(a, sp * 1.2, dt); break;
    case 'chop': {
      const o = a.tgt;
      if (!o || !trees.includes(o)) { a.timer = 0; break; }
      a.tx = o.x; a.ty = o.y + 8;
      if (go(a, sp, dt)) {
        a.walk = false; a.work += dt * (1 + a.sk.chop * .3) * workMul();
        if (Math.random() < dt * 3) fx.push({ x: o.x + R(-10, 10), y: o.y - 20, txt: '🪓', l: .6 });
        if (a.work > 2.8) {
          trees.splice(trees.indexOf(o), 1); S.wood += 3; civ.chop++; a.sk.chop += .2;
          fx.push({ x: o.x, y: o.y - 30, txt: '🪵', l: 1.5 });
          const sx = o.x + R(-40, 40), sy = o.y + R(-40, 40);
          if (Math.random() < .7 && !wet(sx, sy)) trees.push({ x: sx, y: sy, r: 12, tr: R(34, 52), c: pick(TC), a: 0, L: R(70, 140), fr: 0 });
          a.timer = 0;
          if (Math.random() < .18) log('🪓 <b>' + a.name + '</b> felled a tree.');
        }
      }
      break;
    }
    case 'mine': {
      const o = a.tgt;
      if (!o || !rocks.includes(o)) { a.timer = 0; break; }
      a.tx = o.x; a.ty = o.y + 10;
      if (go(a, sp, dt)) {
        a.walk = false; a.work += dt * (1 + a.sk.mine * .3) * workMul();
        if (Math.random() < dt * 3) fx.push({ x: o.x + R(-8, 8), y: o.y - 14, txt: '⛏', l: .6 });
        if (a.work > 2.6) {
          S.stone += 2; civ.mine++; a.sk.mine += .2; o.s -= R(2, 4);
          if (o.s < 5) rocks.splice(rocks.indexOf(o), 1);
          fx.push({ x: o.x, y: o.y - 24, txt: '🪨', l: 1.4 }); a.timer = 0;
        }
      }
      break;
    }
    case 'fish': {
      const f = a.tgt;
      if (!f || !fish.includes(f)) { a.timer = 0; break; }
      const sx = clamp(f.x, 40, W - 40), ry = riverY(sx);
      a.tx = sx; a.ty = ry + (a.y < ry ? -1 : 1) * (floodW() + 10);
      if (go(a, sp, dt) && Math.abs(a.x - f.x) < 110) {
        a.walk = false; a.work += dt * (1 + a.sk.fish * .3) * (known('fishing') ? 1.5 : 1) * workMul();
        if (Math.random() < dt * 1.4) fx.push({ x: a.x, y: a.y - 28, txt: '💦', l: .8 });
        if (a.work > (known('fishing') ? 1.9 : 2.9)) {
          fish.splice(fish.indexOf(f), 1);
          a.hun = Math.min(100, a.hun + (known('fishing') ? 62 : 50));
          a.sk.fish += .2; civ.fish++;
          if (granary()) S.food = Math.min(foodCap(), S.food + (known('fishing') ? 1 : .5));
          fx.push({ x: a.x, y: a.y - 30, txt: '🐟', l: 1.5 }); a.timer = 0;
        }
      } else a.work = 0;
      break;
    }
    case 'hunt': {
      const q = a.tgt;
      if (!q || q.dead) { a.timer = 0; break; }
      a.tx = q.x; a.ty = q.y;
      if (go(a, sp * 1.12, dt) || D(a, q) < 26) {
        const chance = (known('hunting') ? .93 : .72) + (a.mnd.bra - .5) * .1;
        if (Math.random() < chance) {
          die(q, ' (hunted by ' + a.name + ')');
          a.hun = Math.min(100, a.hun + 70); a.sk.hunt += .2; civ.hunt++;
          if (a.t == 'h') {
            if (granary()) S.food = Math.min(foodCap(), S.food + 1 + (known('hunting') ? 1 : 0));
            for (const z of ags) if (z.t == 'h' && z != a && D(z, a) < 150 && z.hun < 70) { z.hun = Math.min(100, z.hun + 30); fx.push({ x: z.x, y: z.y - 30, txt: '🍖', l: 1.2 }); }
          }
          fx.push({ x: q.x, y: q.y - 30, txt: '🍖', l: 1.5 });
        } else {
          q.act = 'flee'; q.tx = clamp(q.x + R(-250, 250), 40, W - 40); q.ty = clamp(q.y + R(-250, 250), 40, H - 40); q.timer = 3;
          a.say = 'It got away…'; a.sayT = 2.2;
        }
        a.timer = 0;
      }
      break;
    }
    case 'farm':
      if (go(a, sp, dt)) {
        plants.push({ k: 'c', x: a.tx, y: a.ty, f: 0 }); a.sk.farm += .2; civ.farm++;
        if (known('farming') && Math.random() < .5) {
          const x2 = clamp(a.tx + R(-30, 30), 40, W - 40), y2 = clamp(a.ty + R(-26, 26), 40, H - 40);
          if (!wet(x2, y2)) plants.push({ k: 'c', x: x2, y: y2, f: 0 });
        }
        fx.push({ x: a.tx, y: a.ty - 20, txt: '🌱', l: 1.2 }); a.timer = 0;
      }
      break;
    case 'build': {
      const q = a.tgt && a.tgt.b < 1 ? a.tgt : structs.find(z => z.b < 1);
      if (!q) { a.timer = 0; break; }
      a.tgt = q; a.tx = q.x; a.ty = q.y + 18;
      if (go(a, sp, dt)) {
        a.walk = false; a.work += dt;
        const dur = (PROJ[q.k] ? PROJ[q.k].time : 11) / (1 + a.sk.build * .3) / workMul();
        q.b = Math.min(1, q.b + dt / dur);
        if (Math.random() < dt * 3) fx.push({ x: q.x + R(-20, 20), y: q.y - 40, txt: '🔨', l: .6 });
        if (q.b >= 1) {
          a.sk.build += .3; civ.build++; a.timer = 0; civ.insight += 1;
          log('🏠 <b>' + a.name + '</b> finished the ' + (PROJ[q.k] ? PROJ[q.k].n : 'building') + '.');
          assignHomes(); checkCulture();
        }
      }
      break;
    }
    case 'dig': {
      const q = a.tgt && a.tgt.b < 1 ? a.tgt : trenches.find(z => z.b < 1);
      if (!q) { a.timer = 0; break; }
      a.tgt = q; a.tx = q.x1 + (q.x2 - q.x1) * q.b; a.ty = q.y1 + (q.y2 - q.y1) * q.b + 12;
      if (go(a, sp, dt)) {
        a.walk = false;
        q.b = Math.min(1, q.b + dt / (13 / (1 + (a.sk.dig || 0) * .3)));
        if (Math.random() < dt * 3) fx.push({ x: a.x, y: a.y - 30, txt: '⛏', l: .6 });
        if (q.b >= 1) { a.sk.dig = (a.sk.dig || 0) + .3; civ.dig++; a.timer = 0; log('💧 <b>' + a.name + '</b> finished an irrigation trench.'); }
      }
      break;
    }
    case 'graze': a.walk = false; a.hun = Math.min(100, a.hun + dt * 11); if (a.hun > 92) a.timer = 0; break;
    default: a.timer = 0;
  }
}

/* ---------- weather & flood ---------- */
function weather(dt) {
  if (rain) { wx.h -= dt * .04; if (wx.h <= 0) rain = false; }
  else { wx.h += dt * [.03, .015, .022, .018][season()]; if (wx.h >= 1) rain = true; }
  if (civ.fon || civ.nf - dayNum() < 1.5) { rain = true; wx.h = Math.max(wx.h, .3); }
}

function flood(dt) {
  const day = t / DAY;
  if (!civ.fon && known('calendar') && !civ.floodWarned && day >= civ.nf - 1) {
    civ.floodWarned = true;
    log('🌙 The sky calendar warns: the river will rise within a day.');
    for (const a of ags) if (a.t == 'h') a.faith = Math.min(1, a.faith + .1);
  }
  if (!civ.fon && day >= civ.nf) {
    civ.fon = 1; civ.ft = 0; civ.flags.add('flood');
    log('🌊 The river is flooding!');
    for (const a of ags) if (a.t == 'h' && a.age > 8) { a.fm++; a.faith = Math.min(1, a.faith + .2); }
    addCustom('floodmemory');
  }
  if (civ.fon) {
    civ.ft += dt;
    const p = civ.ft / 60;
    FL = Math.sin(Math.PI * Math.min(1, p));
    if (!civ.sh && p > .5) { civ.sh = 1; RP += R(-.25, .25); log('🏞 The flood changed the river\'s course.'); }
    if (FL > .2) {
      plants = plants.filter(q => !wet(q.x, q.y));
      rocks = rocks.filter(q => !wet(q.x, q.y));
      trees = trees.filter(q => !wet(q.x, q.y));
    }
    if (p >= 1) {
      civ.fon = 0; civ.sh = 0; FL = 0; civ.nf = day + R(4, 8); civ.floodWarned = false;
      log('🌱 The waters retreat. The river is changed.');
      for (let i = 0; i < 6; i++) addFish();
      civ.insight += 2;
    }
  }
}

/* ---------- world tick ---------- */
function update(dt) {
  t += dt;
  flood(dt); weather(dt);
  civ.cool -= dt; civ.createCool -= dt; civ.sageCool -= dt; civ.festCd -= dt;
  if (civ.fest > 0) {
    civ.fest -= dt;
    if (civ.fest <= 0) { log('🎉 The festival ends. The valley hums with songs.'); for (const a of ags) if (a.t == 'h') a.joy = Math.min(100, a.joy + 5); }
  }
  civ.gt -= dt;
  if (civ.gt <= 0) { civ.gt = 5; think(); checkCulture(); }
  if (fish.length < (known('fishing') ? 22 : 16) && Math.random() < dt * .3) addFish();

  for (const f of fish) {
    f.x += f.v * dt; if (f.x < 0 || f.x > W) f.v *= -1;
    f.y = riverY(f.x) + Math.sin(t * .8 + f.ph) * 28;
  }
  for (const o of trees) {
    if (o.tr && o.r < o.tr) o.r += dt * .9;
    if (o.r >= 30 && season() < 3) o.fr = Math.min(1, (o.fr || 0) + dt / 55);
    o.a = (o.a || 0) + dt / 100;
    if (o.a > (o.L || 120)) o.dead = 1;
  }
  if (trees.some(o => o.dead)) {
    for (const o of trees) if (o.dead && Math.random() < .7) {
      const sx = o.x + R(-60, 60), sy = o.y + R(-60, 60);
      if (!wet(sx, sy)) trees.push({ x: sx, y: sy, r: 12, tr: R(34, 52), c: pick(TC), a: 0, L: R(70, 140), fr: 0 });
    }
    trees = trees.filter(o => !o.dead);
    if (Math.random() < .4) log('🍂 An old tree has fallen.');
  }
  if (trees.length < 100 && trees.length && Math.random() < dt * .06) {
    const o = pick(trees), sx = o.x + R(-120, 120), sy = o.y + R(-120, 120);
    if (!wet(sx, sy) && sx > 40 && sx < W - 40 && sy > 40 && sy < H - 40) trees.push({ x: sx, y: sy, r: 12, tr: R(34, 52), c: pick(TC), a: 0, L: R(70, 140), fr: 0 });
  }
  if (rocks.length < 28 && Math.random() < dt * .03) { const p = free(); addRock(p.x, p.y); }
  for (const b of birds) b.a += dt * .5;

  for (const a of ags) if (!a.dead) step(a, dt);
  ags = ags.filter(a => !a.dead);

  for (const p of plants) {
    const tr = trenches.some(q => q.b >= 1 && nearT(p, q));
    p.f = Math.min(1, p.f + dt / (p.k == 'c' ? 35 : 30) * (rain ? 2.5 : 1) * SEASONS[season()].g * (known('farming') ? 1.35 : 1) * (p.k == 'c' && tr ? 2 : 1));
  }
  if (known('herding') && (pop('g') + pop('c')) > 0) {
    civ.herdT += dt;
    if (civ.herdT > 5) {
      civ.herdT -= 5; S.food = Math.min(foodCap(), S.food + 1);
      const g0 = ags.find(q => q.t == 'g' && !q.dead);
      if (g0 && Math.random() < .5) fx.push({ x: g0.x, y: g0.y - 26, txt: '🥛', l: 1.2 });
    }
  }
  for (const f of fx) { f.l -= dt; f.y -= dt * 18; }
  fx = fx.filter(f => f.l > 0);
  checkDiscover();
}

function nearT(p, q) {
  const dx = q.x2 - q.x1, dy = q.y2 - q.y1;
  const u = clamp(((p.x - q.x1) * dx + (p.y - q.y1) * dy) / (dx * dx + dy * dy), 0, 1);
  return Math.hypot(p.x - (q.x1 + dx * u), p.y - (q.y1 + dy * u)) < 72;
}
