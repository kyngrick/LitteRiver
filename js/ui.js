/* Little Valley — panel, tabs, selection, commands, main loop */
const LB = {
  idle: 'Thinking', explore: 'Wandering', wander: 'Wandering', goto: 'On a way', drink: 'Going to drink', eat: 'Looking for food',
  tosleep: 'Going to bed', sleep: 'Sleeping', talk: 'Talking', seek: 'Seeking a partner', mate: 'Together', teach: 'Teaching',
  ponder: 'Pondering', compose: 'Composing a song', perform: 'Playing music', paint: 'Painting', tale: 'Telling a tale',
  ritual: 'Giving thanks', dance: 'Dancing', seekSage: 'Climbing to the sage', withSage: 'Listening to the sage', returnSage: 'Returning with wisdom',
  defend: 'Defending the village', flee: 'Fleeing', chop: 'Cutting wood', mine: 'Quarrying stone', fish: 'Fishing', hunt: 'Hunting',
  farm: 'Planting', build: 'Building', dig: 'Digging a trench', store: 'Harvesting', cook: 'Cooking', beg: 'Asking for food',
  fruit: 'Picking fruit', graze: 'Grazing', sick: 'Resting ill',
};
const SPECIES = { h: 'person', d: 'deer', c: 'chicken', g: 'goat', f: 'fox', w: 'wolf', s: 'sage' };
const ICON_ACT = { ponder: '💭', compose: '🎵', paint: '🎨', tale: '📖', seekSage: '🏔', withSage: '🏔', dance: '💃', build: '🔨', teach: '📖', mine: '⛏' };

function size() { dpr = window.devicePixelRatio || 1; cw = cv.clientWidth; ch = cv.clientHeight; cv.width = cw * dpr; cv.height = ch * dpr; }

function switchTab(name) {
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab == name));
  document.querySelectorAll('.tab').forEach(s => s.classList.toggle('on', s.id == 'tab-' + name));
  const p = $('p'); if (p) p.scrollTop = 0;
}

function all(kind) {
  for (const a of ags) {
    if (a.t != 'h' || a.dead) continue;
    if (kind == 'feed') { a.hun = 100; a.thi = 100; }
    else if (a.age >= 16) a.love = 100;
  }
  log(kind == 'feed' ? '🍓 Everyone has been fed.' : '💞 Romance fills the air.');
}
function act2(k) {
  if (!sel || sel.dead) return;
  if (k == 'feed') sel.hun = 100;
  if (k == 'water') sel.thi = 100;
  if (k == 'rest') { sel.ene = 12; sel.timer = 0; }
  if (k == 'love' && sel.t == 'h') sel.love = 100;
}

const SAGE_LINES = [
  'I am Yarrow. I have watched this valley longer than your oldest tale.',
  'A question honestly asked is already half an answer.',
  'The river does not hurry, and yet it arrives.',
  'Plant what you can eat. Teach what you know. Sit with the fire.',
  'Every tool is a borrowed bone. Every song is a borrowed breath.',
  'When the water rises, climb. When it falls, plant.',
  'The mountain keeps a little of everyone who climbs it.',
  'A village that remembers is older than its oldest person.',
];
function sageTalk(s, v) {
  s.sayT = 6;
  if (/flood|river|rain|water|rise/.test(v)) {
    const days = Math.max(0, Math.ceil(civ.nf - dayNum()));
    s.say = 'The river will rise in ' + days + ' day' + (days == 1 ? '' : 's') + '.';
    log('🏔 Yarrow says: “The river will rise in ' + days + ' day' + (days == 1 ? '' : 's') + '.”');
    for (const a of ags) if (a.t == 'h') a.faith = Math.min(1, a.faith + .05);
    return;
  }
  if (/teach|wisdom|help|know|learn|idea|invent/.test(v)) {
    sageRemote(s);
    s.say = 'Then carry this down the mountain.';
    return;
  }
  if (/who|you|name|old|age/.test(v)) { s.say = 'I am Yarrow. I have watched a thousand springs.'; return; }
  if (/death|die|lose|grief|sad/.test(v)) { s.say = 'Grief is love with nowhere to go. Give it to a story.'; return; }
  if (/thank/.test(v)) { s.say = 'Thank the valley. It fed you.'; return; }
  s.say = pick(SAGE_LINES);
}

function tell() {
  const s = sel, inp = $('tx'), v = (inp.value || '').trim().toLowerCase();
  if (!s || s.dead || !v) return;
  inp.value = '';
  if (s.t == 's') { sageTalk(s, v); return; }
  if (s.t != 'h') { s.say = '🦌'; s.sayT = 2; return; }
  let o = null;
  for (const [r, k] of [
    [/build|house|home/, 'build'], [/cut|wood|tree|chop/, 'chop'], [/mine|stone|rock|quarry/, 'mine'],
    [/fish/, 'fish'], [/hunt|deer|meat/, 'hunt'], [/dig|trench|irrigat/, 'dig'], [/store|harvest|granary/, 'store'],
    [/farm|plant|grow|crop|seed/, 'farm'], [/eat|food|hungry|feed/, 'eat'], [/sleep|rest|tired|bed/, 'sleep'],
    [/love|kiss|mate|baby|romance/, 'love'], [/ponder|think|idea|invent|wonder/, 'ponder'], [/sing|song|music|drum|play/, 'sing'],
    [/paint|art|draw|mural|colour|color/, 'paint'], [/tale|story|stories|legend/, 'tale'], [/teach|show|explain/, 'teach'],
    [/sage|mountain|wisdom|climb|yarrow/, 'sage'], [/dance|festival|celebrate/, 'dance'], [/pray|ritual|spirit|thanks/, 'ritual'],
  ]) if (r.test(v)) { o = k; break; }

  if (/hate|stupid|ugly|bad|die|kill/.test(v)) {
    s.soc = Math.max(0, s.soc - 20); s.joy = Math.max(0, s.joy - 15);
    s.say = 'That hurts…'; s.sayT = 3; log('💔 Your words hurt <b>' + s.name + '</b>.');
    return;
  }
  if (o) {
    s.order = o; s.timer = 0; s.act = 'idle'; s.sayT = 3;
    s.say = pick(['Okay!', 'On it!', 'Good idea', 'Yes!']);
    if (o == 'sage') s.say = 'I will climb Cloudpeak.';
    if (o == 'ponder') s.say = 'Let me think…';
    if (o == 'sing') s.say = 'Listen!';
    if (o == 'paint') s.say = 'I have just the colour.';
    log('🗣 You told <b>' + s.name + '</b> to ' + ({ eat: 'eat', sleep: 'rest', love: 'find love', ponder: 'ponder', sing: 'make music', paint: 'paint', tale: 'tell a tale', teach: 'teach', sage: 'seek the sage', dance: 'dance', ritual: 'pray' }[o] || GN[o] || o) + '.');
  } else {
    s.soc = Math.min(100, s.soc + 25); s.joy = Math.min(100, s.joy + 6);
    s.say = pick(['Thank you for talking…', 'I hear you.', 'The valley is kind today.']); s.sayT = 3;
  }
}

/* ---------- selection & input ---------- */
const tolW = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left - r.width / 2) / cam.z + cam.x, y: (e.clientY - r.top - r.height / 2) / cam.z + cam.y }; };
let dr = null;
function clickWorld(p) {
  if (tool == 'select') {
    let b = null, bd = 38;
    for (const a of ags) { if (a.dead) continue; const d = Math.hypot(a.x - p.x, a.y - p.y - 14); if (d < bd) { bd = d; b = a; } }
    sel = b;
    if (!b) { follow = false; const bf = $('bf'); if (bf) bf.classList.remove('on'); }
    else switchTab('sel');
  } else if (tool == 'goto') {
    if (sel && !wet(p.x, p.y)) { sel.act = 'goto'; sel.tx = p.x; sel.ty = p.y; sel.timer = 28; sel.order = null; sel.say = 'On my way'; sel.sayT = 2; }
  } else if (tool == 'h') { const a = mk('h', p.x, p.y, 20); log('➕ <b>' + a.name + '</b> arrived in the valley.'); }
  else if (tool.length == 1 && 'dcgfw'.includes(tool)) mk(tool, p.x, p.y, 5);
  else if (tool == 'tree') addTree(p.x, p.y);
  else if (tool == 'rock') addRock(p.x, p.y);
  else if (tool == 'bush') plants.push({ k: 'b', x: p.x, y: p.y, f: 1 });
}

function bind() {
  cv.onpointerdown = e => { dr = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, m: false }; cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = e => {
    if (!dr) return;
    const dx = e.clientX - dr.x, dy = e.clientY - dr.y;
    if (Math.hypot(dx, dy) > 5) dr.m = true;
    if (dr.m) { follow = false; const bf = $('bf'); if (bf) bf.classList.remove('on'); cam.x = dr.cx - dx / cam.z; cam.y = dr.cy - dy / cam.z; }
  };
  cv.onpointerup = e => { if (dr && !dr.m) clickWorld(tolW(e)); dr = null; };
  cv.onwheel = e => { e.preventDefault(); cam.z = clamp(cam.z * (e.deltaY < 0 ? 1.1 : .9), .35, 2.2); };

  document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
    tool = b.dataset.t;
    document.querySelectorAll('[data-t]').forEach(x => x.classList.toggle('on', x == b));
  });
  document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => switchTab(b.dataset.tab));
  document.querySelectorAll('[data-tm]').forEach(b => b.onclick = () => { t = Math.floor(t / DAY) * DAY + +b.dataset.tm * DAY; });
  $('bp').onclick = () => { paused = !paused; $('bp').textContent = paused ? 'Play' : 'Pause'; $('bp').classList.toggle('on', paused); };
  $('br').onclick = () => { rain = !rain; wx.h = rain ? 1 : 0; };
  $('sl').oninput = e => { speed = +e.target.value; $('sv').textContent = speed + 'x'; };
  $('bf').onclick = () => { follow = !follow; $('bf').classList.toggle('on', follow); };
  $('bfl').onclick = () => { civ.nf = t / DAY; };
  $('ts').onclick = tell;
  $('tx').onkeydown = e => { if (e.key == 'Enter') tell(); };
  addEventListener('resize', () => { size(); });
}

/* ---------- panel rendering ---------- */
const bars = (a, list) => list.map(([k, n, c]) => {
  const v = clamp(a[k], 0, 100);
  return '<div class="bar"><span>' + n + '</span><i><u style="width:' + v + '%;background:' + c + '"></u></i><b>' + Math.round(v) + '</b></div>';
}).join('');

const HUMAN_BARS = [['hun', 'Food', '#e0894b'], ['thi', 'Water', '#4bb0e0'], ['ene', 'Energy', '#e0cf4b'], ['soc', 'Social', '#9c7be0'], ['joy', 'Joy', '#e8a2e0'], ['love', 'Love', '#e05a8a'], ['hp', 'Health', '#5ac15a']];

function roleOf(a) {
  if (a.age < 16) return 'Child';
  if (a.faith > .7) return a.sex == 'f' ? 'Priestess' : 'Priest';
  let b = 'Villager', m = .55;
  for (const k in ROLE) if ((a.sk[k] || 0) > m) { m = a.sk[k]; b = ROLE[k]; }
  if ((a.sk.music || 0) > .8) b = 'Singer';
  if ((a.sk.art || 0) > .8) b = 'Painter';
  if ((a.sk.lore || 0) > .8) b = 'Storyteller';
  return a.age > 55 ? 'Elder ' + b : b;
}

function selPanel() {
  const s = sel && !sel.dead ? sel : null;
  $('ia').style.display = s ? 'block' : 'none';
  $('tw').style.display = s && (s.t == 'h' || s.t == 's') ? 'block' : 'none';
  if (!s) { $('in').innerHTML = 'Nothing selected. Click a villager, the sage, or an animal.'; return; }
  if (s.t == 's') {
    $('in').innerHTML = '<b style="font-size:15px">Yarrow</b> <span class="mu">the sage of Cloudpeak · ageless</span>' +
      '<div class="why">' + (s.sayT > 0 ? s.say : pick(SAGE_LINES)) + '</div>' +
      '<div class="mu">He has shared <b>' + civ.sageGifts + '</b> pieces of old wisdom with the valley. The curious climb to his cave when the village is stuck.</div>' +
      '<div class="tip">Ask him about <b>the river</b>, <b>wisdom</b>, or <b>who he is</b>.</div>';
    $('t-tip').textContent = 'Try: “the river”, “teach us”, “who are you”.';
    return;
  }
  if (s.t != 'h') {
    $('in').innerHTML = '<b style="font-size:15px">' + s.name + '</b> <span class="mu">' + SPECIES[s.t] + ', ' + (s.sex == 'f' ? 'female' : 'male') + ', age ' + (s.age | 0) + '</span>' +
      '<div style="margin:4px 0 6px">' + (LB[s.act] || s.act) + '</div>' +
      bars(s, [['hun', 'Food', '#e0894b'], ['thi', 'Water', '#4bb0e0'], ['hp', 'Health', '#5ac15a']]);
    return;
  }
  const ideas = [...s.know].filter(k => k != 'fire');
  const bonds = Object.entries(s.bonds).filter(([k, v]) => v > 3).sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([k, v]) => nameOf(+k) + ' (' + Math.round(v) + ')').join(', ');
  const kids = ags.filter(q => q.t == 'h' && !q.dead && (q.mom == s.name || q.dad == s.name)).length;
  $('in').innerHTML =
    '<b style="font-size:15px">' + s.name + '</b> <span class="mu">' + (s.sex == 'f' ? 'female' : 'male') + ', age ' + (s.age | 0) + (s.preg > 0 ? ', expecting' : '') + '</span>' +
    '<div><b>' + roleOf(s) + '</b> · ' + s.tr + (s.sick ? ' · 🤒 ill' : '') + (s.fm > .5 ? ' · remembers floods' : '') + '</div>' +
    '<div class="mu">' + (s.mom ? 'child of ' + s.mom : '') + (s.dad ? ' & ' + s.dad : '') + (kids ? (s.mom || s.dad ? ' · ' : '') + kids + ' child' + (kids > 1 ? 'ren' : '') : '') + (s.pair ? ' · with ' + nameOf(s.pair) : '') + '</div>' +
    '<div class="why">“' + (s.why || 'Just being.') + '”</div>' +
    '<div style="margin:2px 0 5px"><span class="pill">' + (ICON_ACT[s.act] || '·') + ' ' + (LB[s.act] || s.act) + '</span>' + (s.toTeach ? '<span class="pill wn">wants to teach ' + IDEAS[s.toTeach].n + '</span>' : '') + (s.visitedSage ? '<span class="pill cu">met the sage</span>' : '') + '</div>' +
    bars(s, HUMAN_BARS) +
    '<div class="mu" style="margin-top:6px"><b>Skills:</b> ' + (Object.entries(s.sk).filter(e => e[1] > .15).sort((a, b) => b[1] - a[1]).slice(0, 5).map(e => e[0] + ' ' + e[1].toFixed(1)).join(', ') || 'none yet') + '</div>' +
    '<div class="mu"><b>Ideas known:</b> ' + (ideas.length ? ideas.map(k => IDEAS[k].i + ' ' + IDEAS[k].n).join(', ') : 'only fire') + '</div>' +
    (bonds ? '<div class="mu"><b>Bonds:</b> ' + bonds + '</div>' : '') +
    '<div class="mu"><b>Memories:</b> ' + s.mem.length + ' places</div>';
  $('t-tip').textContent = 'Try: build, cut wood, mine, fish, hunt, plant, eat, sleep, love, ponder, sing, paint, tell a tale, teach, seek the sage.';
}

function villagePanel() {
  const m = civ.metrics || {};
  const goalTxt = civ.goal == 'ponder' ? 'ponder a new idea' : (GN[civ.goal] || civ.goal);
  $('v-why').innerHTML = '<b>Now:</b> ' + (goalTxt || '—') + '<br><span class="mu">' + (civ.why || 'The village is content.') + '</span>';
  const hs = ags.filter(a => a.t == 'h' && !a.dead);
  const n = hs.length, hcap = beds(), avgHun = m.avgHun || 0, avgJoy = m.avgJoy || 0;
  const avgFaith = n ? hs.reduce((s, a) => s + a.faith, 0) / n : 0;
  const next = availableIdeas().sort((a, b) => IDEAS[a].cost - IDEAS[b].cost)[0];
  const insightGoal = next ? IDEAS[next].cost : 1;
  const insightPct = clamp(civ.insight / insightGoal * 100, 0, 100);
  $('v-needs').innerHTML =
    '<div class="bar"><span>Housing</span><i><u style="width:' + clamp(hcap / Math.max(1, n) * 100, 0, 100) + '%;background:#c9a66b"></u></i><b>' + n + '/' + hcap + '</b></div>' +
    '<div class="bar"><span>Fed</span><i><u style="width:' + avgHun + '%;background:#e0894b"></u></i><b>' + Math.round(avgHun) + '</b></div>' +
    '<div class="bar"><span>Joy</span><i><u style="width:' + avgJoy + '%;background:#e8a2e0"></u></i><b>' + Math.round(avgJoy) + '</b></div>' +
    '<div class="bar"><span>Faith</span><i><u style="width:' + avgFaith * 100 + '%;background:#b7a58a"></u></i><b>' + Math.round(avgFaith * 100) + '</b></div>' +
    '<div class="bar"><span>Insight</span><i><u style="width:' + insightPct + '%;background:#9c7be0"></u></i><b>' + Math.floor(civ.insight) + '</b></div>' +
    '<div class="mu">' + (next ? 'Next idea within reach: <b>' + IDEAS[next].i + ' ' + IDEAS[next].n + '</b> (' + Math.ceil(Math.max(0, IDEAS[next].cost - civ.insight)) + ' insight to go)' : (unknownIdeas().length ? 'Ideas are blocked — the sage could help.' : 'Every idea is known.')) + '</div>';
  $('v-store').innerHTML =
    '<div class="kv"><span>🪵 Wood</span><b>' + (S.wood | 0) + '</b></div>' +
    '<div class="kv"><span>🪨 Stone</span><b>' + (S.stone | 0) + '</b></div>' +
    '<div class="kv"><span>🍓 Food</span><b>' + (S.food | 0) + ' / ' + foodCap() + '</b></div>' +
    '<div class="kv"><span>🏠 Houses · beds</span><b>' + done('house').length + ' · ' + hcap + '</b></div>' +
    '<div class="kv"><span>🌾 Granary</span><b>' + (granary() ? (known('pottery') ? 'clay jars' : 'woven baskets') : 'none yet') + '</b></div>' +
    '<div class="kv"><span>💡 Ideas known</span><b>' + civ.know.size + ' / ' + allIdeaIds.length + '</b></div>';
  const counts = jobCounts();
  const unfinished = structs.filter(q => q.b < 1).map(q => PROJ[q.k].n + ' ' + Math.round(q.b * 100) + '%').join(', ');
  $('v-work').innerHTML = JOBS.filter(j => counts[j]).map(j => '<span class="pill">' + ROLE[j] + ' ' + counts[j] + '</span>').join(' ') +
    (unfinished ? '<div class="tip">Building: ' + unfinished + '</div>' : '') +
    (trenches.some(q => q.b < 1) ? '<div class="tip">A trench is being dug.</div>' : '');
  $('v-ideas').innerHTML = allIdeaIds.map(id => {
    const d = IDEAS[id], kn = known(id), ad = adoption(id);
    if (!kn) {
      const ok = d.pre.every(p => known(p));
      return '<div class="idea lock"><div class="ic">' + d.i + '</div><div style="flex:1"><div class="nm">' + (ok ? '???' : d.n) + '</div><div class="ds">' + (ok ? 'Someone in the valley is close to this idea…' : 'Locked — needs ' + d.pre.map(p => IDEAS[p].n).join(' + ')) + '</div></div></div>';
    }
    return '<div class="idea"><div class="ic">' + d.i + '</div><div style="flex:1"><div class="nm">' + d.n + '</div><div class="ds">' + d.d + '</div></div><div class="ad">' + Math.round(ad * 100) + '%</div></div>';
  }).join('');
}

function culturePanel() {
  const score = cultureScore(), e = eraIndex(), era = ERAS[e], nx = ERAS[e + 1];
  const hs = ags.filter(a => a.t == 'h' && !a.dead);
  const avgJoy = hs.length ? hs.reduce((s, a) => s + a.joy, 0) / hs.length : 0;
  $('cu-spirit').innerHTML = '<div class="card"><b>' + era.i + ' ' + era.n + '</b><div class="mu">Culture ' + score + (nx ? ' · ' + Math.max(0, nx.at - score) + ' until ' + nx.n : ' · the valley is wise') + '</div><div class="meter"><u style="width:' + (nx ? clamp((score - era.at) / (nx.at - era.at) * 100, 0, 100) : 100) + '%"></u></div></div>' +
    '<div class="kv"><span>Average joy</span><b>' + Math.round(avgJoy) + '%</b></div>' +
    '<div class="kv"><span>Songs · artworks · tales</span><b>' + civ.songs.length + ' · ' + civ.artworks.length + ' · ' + civ.tales.length + '</b></div>' +
    '<div class="kv"><span>Customs</span><b>' + civ.customs.length + '</b></div>' +
    '<div class="kv"><span>Festivals</span><b>' + (civ.fest > 0 ? '🎉 now!' : 'between') + '</b></div>';
  $('cu-sage').innerHTML = '<div class="mu">Yarrow, the hermit of Cloudpeak, has shared <b>' + civ.sageGifts + '</b> wisdoms. Villagers climb the trail when their curiosity or the village\'s need grows strong.</div>' +
    '<div class="mu" style="margin-top:3px">' + (civ.sageCool > 0 ? 'The trail is quiet for a while (' + Math.ceil(civ.sageCool) + 's).' : 'Someone may set out soon.') + '</div>';
  $('cu-songs').innerHTML = civ.songs.length ? civ.songs.map(s => '<div class="culture-item"><b>♪ ' + s.title + '</b><div class="mu">by ' + s.by + ' · ' + s.inst + ' · played ' + s.plays + '×, heard ' + s.heard + '×</div></div>').join('') : 'No songs yet. Someone must first dream up music.';
  $('cu-art').innerHTML = civ.artworks.length ? civ.artworks.map(a => '<div class="culture-item"><b>🎨 ' + a.title + '</b><div class="mu">by ' + a.by + '</div></div>').join('') : 'Bare rocks wait for colour.';
  $('cu-tales').innerHTML = civ.tales.length ? civ.tales.map(t => '<div class="culture-item"><b>“' + t.title + '”</b><div class="mu">by ' + t.by + ' · told ' + t.tells + '× · generation ' + t.gen + '</div><div class="mu" style="color:var(--tx)">' + t.text + '</div></div>').join('') : 'No tales yet. The valley has no story to tell.';
  $('cu-customs').innerHTML = civ.customs.length ? civ.customs.map(c => '<div class="culture-item"><b>' + c.i + ' ' + c.n + '</b><div class="mu">' + c.d + '</div></div>').join('') : 'No customs yet.';
}

function statsPanel() {
  const ph = hourF(), hh = (ph * 24) | 0, mm = ((ph * 24 - hh) * 60) | 0;
  $('stats').innerHTML = '<span>Year <b>' + (Math.floor(t / DAY / 12) + 1) + '</b></span><span>Day <b>' + (dayNum() + 1) + '</b></span><span class="mu">' + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') + '</span>' +
    '<span>👥 <b>' + pop('h') + '</b></span><span>🦌 <b>' + pop('d') + '</b></span>' +
    '<span>🪵 <b>' + (S.wood | 0) + '</b></span><span>🪨 <b>' + (S.stone | 0) + '</b></span><span>🍓 <b>' + (S.food | 0) + '</b></span><span>🏠 <b>' + done('house').length + '</b></span>';
  const era = ERAS[eraIndex()];
  $('c-era').textContent = era.i + ' ' + era.n;
  $('c-season').textContent = SEASONS[season()].n + ' · day ' + (dayNum() + 1);
  $('c-wx').textContent = (rain ? '🌧 rain' : '☀ dry') + (civ.fon ? ' · 🌊 FLOOD' : '') + (civ.fest > 0 ? ' · 🎉 festival' : '');
}

function ui() {
  statsPanel(); villagePanel(); culturePanel(); selPanel();
  $('br').classList.toggle('on', rain);
}

/* ---------- boot ---------- */
initWorld();
size();
if (cw < 600) cam.z = .5;
bind();
ui();
setInterval(ui, 240);

let last = performance.now();
function loop(n) {
  const r = Math.min(.05, (n - last) / 1000);
  last = n;
  if (!paused) { let s = r * speed; while (s > 1e-4) { const q = Math.min(.05, s); update(q); s -= q; } }
  if (follow && sel && !sel.dead) { cam.x += (sel.x - cam.x) * .1; cam.y += (sel.y - cam.y) * .1; }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
