/* Little Valley — knowledge, invention, culture, the sage's wisdom */
const SONG_ADJ = ['River', 'Ember', 'Deer', 'Moon', 'Rain', 'Harvest', 'Mountain', 'Wind', 'Dawn', 'Wolf', 'Golden', 'Quiet', 'Bright', 'Ashen', 'Hollow'];
const SONG_KIND = ['Lullaby', 'Song', 'Chant', 'Dance', 'Hymn', 'Ballad', 'Round', 'March'];
const INST = ['drum', 'clapper', 'bone flute', 'horn', 'many voices'];
const ART_THEMES = ['the Great Flood', 'Deer at Dawn', 'the First Fire', 'the Sage\'s Beard', 'the Long Winter', 'the Wolf at the Gate', 'the Harvest', 'Mothers and Children', 'the Rising River', 'the Singing Circle', 'Cloudpeak', 'the First House'];
const TALE_SEEDS = [
  { id: 'flood', title: 'The Night the River Rose', lines: ['The river climbed its banks like a waking giant.', 'Water took the low fields, and the people ran for high ground.', 'Since then the elders watch the clouds with older eyes.'] },
  { id: 'fire', title: 'How Fire Came to the Valley', lines: ['A spark fell from a dry branch in a storm.', 'The first people fed it carefully, and it did not die.', 'That is why no one lets the hearth go cold.'] },
  { id: 'sage', title: 'The Sage on the Mountain', lines: ['High on Cloudpeak lives one who remembers what the valley forgot.', 'Those who climb with an honest question come down with an answer.', 'But the mountain keeps a little of everyone who climbs it.'] },
  { id: 'song', title: 'The First Song', lines: ['One evening a woman hummed while she worked, and the valley listened.', 'Others joined, and the work grew lighter.', 'That is how the people learned that a song is also food.'] },
  { id: 'deer', title: 'The Deer Who Led Us Home', lines: ['A lost child followed a white doe through the fog.', 'The doe stopped at the edge of the firelight and vanished.', 'The child came home, and the hunters never took a white doe again.'] },
  { id: 'winter', title: 'The Long Winter', lines: ['Snow lay on the valley for more days than anyone could count.', 'The people shared the last grain and told stories to keep warm.', 'When spring came, they kept the stories and gave the hunger back to winter.'] },
  { id: 'wolf', title: 'The Wolf at the Gate', lines: ['A grey wolf came down when the deer were gone.', 'A brave one stood between the wolf and the children.', 'The wolf left, and the valley learned the price of being kind and careless.'] },
  { id: 'harvest', title: 'The First Harvest', lines: ['The first seed was planted with more hope than skill.', 'When the grain came up, the whole village sat and looked at it for a long time.', 'Then they ate, and someone laughed, and that was the first feast.'] },
  { id: 'mountain', title: 'The Treasure in Cloudpeak', lines: ['They say the sage keeps a treasure in the cave.', 'Those who climb expecting gold come back with empty hands.', 'Those who climb with a question come back rich.'] },
];
const FLOURISH = ['Some say the fish was as large as a goat.', 'Others swear the moon came down to watch.', 'The children still act it out by the fire.', 'Every telling makes the river a little wider.', 'The sage smiled, and said nothing.', 'A grey bird carried the last word away.', 'In the newest version, a fox helps.', 'By now the deer has seven antlers.'];

const randTitle = (a, k) => a[Math.random() * a.length | 0] + ' ' + k[Math.random() * k.length | 0];

function checkEra(silent) {
  const e = eraIndex();
  if (e > civ.era) {
    civ.era = e;
    const er = ERAS[e];
    log(er.i + ' The valley enters the <b>' + er.n + '</b>.');
    if (!silent) startFestival('the ' + er.n);
    civ.insight += 4;
  }
}

function addCustom(id) {
  if (civ.customs.some(c => c.id == id)) return;
  const c = CUSTOMS[id]; if (!c) return;
  civ.customs.push({ id, ...c, born: dayNum() });
  log(c.i + ' A custom takes root: <b>' + c.n + '</b> — ' + c.d);
  checkEra();
}

function addSong(a, inst) {
  const song = { title: randTitle(SONG_ADJ, SONG_KIND), by: a.name, inst: inst || pick(INST.slice(0, known('weaving') ? 5 : 4)), plays: 0, heard: 0, born: dayNum() };
  civ.songs.push(song);
  a.sk.music = (a.sk.music || 0) + .4;
  a.joy = Math.min(100, a.joy + 14);
  civ.insight += 2; civ.createCool = 9;
  log('🎵 <b>' + a.name + '</b> composed <i>“' + song.title + '”</i> on the ' + song.inst + '.');
  for (const z of ags) if (z.t == 'h' && D(z, a) < 170) { z.joy = Math.min(100, z.joy + 9); z.soc = Math.min(100, z.soc + 8); }
  for (let i = 0; i < 5; i++) fx.push({ x: a.x + R(-24, 24), y: a.y - 34 - i * 4, txt: '♪', l: 2 + i * .2 });
  addCustom('songnight'); checkEra(); checkCulture();
  return song;
}

function addArt(a) {
  const theme = pick(ART_THEMES);
  const art = { title: '“' + theme.replace(/^the /, 'The ') + '”', theme, by: a.name, born: dayNum(), colors: [pick(['#c8553d', '#e08a3c', '#f2c94c', '#3aa56a', '#2d7f95', '#8e4a9e']) , pick(['#c8553d', '#e08a3c', '#f2c94c', '#3aa56a', '#2d7f95', '#8e4a9e'])] };
  civ.artworks.push(art);
  a.sk.art = (a.sk.art || 0) + .4;
  a.joy = Math.min(100, a.joy + 12);
  civ.insight += 2; civ.createCool = 10;
  log('🎨 <b>' + a.name + '</b> painted ' + art.title + ' on the rock.');
  for (const z of ags) if (z.t == 'h' && D(z, a) < 160) z.joy = Math.min(100, z.joy + 6);
  fx.push({ x: a.x, y: a.y - 40, txt: '🎨', l: 2.2 });
  addCustom('paintedrocks'); checkEra(); checkCulture();
  return art;
}

function taleSeedAvailable() {
  const used = new Set(civ.tales.map(x => x.seed));
  const fresh = TALE_SEEDS.filter(s => !used.has(s.id));
  if (!fresh.length) return null;
  // prefer a seed whose event actually happened
  const flags = { flood: 'flood', fire: 'invent', sage: 'sageVisit', song: 'song', deer: 'hunt', winter: 'winter', wolf: 'wolf', harvest: 'harvest' };
  const hot = fresh.filter(s => civ.flags.has(flags[s.id]));
  return pick(hot.length ? hot : fresh);
}

function addTale(a, seed) {
  seed = seed || taleSeedAvailable();
  if (!seed) {
    if (civ.tales.length) {
      const tl = pick(civ.tales); tl.tells++; a.joy = Math.min(100, a.joy + 6);
      a.say = '“' + tl.title + '”'; a.sayT = 3.5;
    }
    return null;
  }
  const tale = { seed: seed.id, title: seed.title, text: seed.lines.join(' '), by: a.name, tells: 0, gen: 1, born: dayNum(), flourishes: 0 };
  civ.tales.push(tale);
  a.sk.lore = (a.sk.lore || 0) + .35;
  a.joy = Math.min(100, a.joy + 10); civ.insight += 1; civ.createCool = 12;
  log('📖 <b>' + a.name + '</b> wove a new tale: <i>“' + tale.title + '”</i>');
  a.say = '“' + tale.title + '”'; a.sayT = 4;
  fx.push({ x: a.x, y: a.y - 38, txt: '📖', l: 2 });
  checkEra(); checkCulture();
  return tale;
}

function tellTale(a, b) {
  if (!civ.tales.length) return false;
  const tale = pick(civ.tales);
  tale.tells++;
  a.say = '“' + tale.title + '”'; a.sayT = 4; a.joy = Math.min(100, a.joy + 5);
  if (b) { b.joy = Math.min(100, b.joy + 7); b.soc = Math.min(100, b.soc + 4); }
  if (tale.tells % 4 === 0 && tale.flourishes < 2) {
    tale.flourishes++;
    tale.text += ' ' + pick(FLOURISH);
    log('📖 The tale <i>“' + tale.title + '”</i> grows in the telling…');
  }
  return true;
}

function startFestival(name) {
  if (civ.fest > 0) return;
  civ.fest = 17; civ.festName = name; civ.festCd = 55;
  civ.eraFest = true;
  log('🎉 The village holds a festival — <b>' + name + '</b>!');
  for (const a of ags) if (a.t == 'h') a.joy = Math.min(100, a.joy + 8);
}

function checkCulture() {
  if (civ.songs.length) addCustom('songnight');
  if (civ.artworks.length) addCustom('paintedrocks');
  if (civ.flags.has('flood')) addCustom('floodmemory');
  if (civ.flags.has('sageVisit')) addCustom('pilgrimage');
  if (civ.flags.has('birth')) addCustom('welcoming');
  if (known('writing')) addCustom('firstwords');
  if (S.food >= 14 && season() == 2) addCustom('harvest');
  checkEra();
  // seasonal festivals
  if (civ.lastSeason === undefined) civ.lastSeason = season();
  if (civ.lastSeason !== season()) {
    civ.lastSeason = season();
    if (civ.fest <= 0 && civ.festCd <= 0 && (known('music') || civ.tales.length >= 2)) {
      startFestival(season() == 2 ? 'the Harvest Feast' : season() == 0 ? 'the Greening' : 'the ' + SEASONS[season()].n + ' Gathering');
    }
  }
}

/* ---------- discovery ---------- */
function ideaWeight(i) {
  const d = IDEAS[i];
  let w = 14 / Math.max(4, d.cost);
  if (i == 'stone') w += (civ.chop || 0) / 4;
  if (i == 'basket') w += (civ.berry || 0) / 3;
  if (i == 'fishing') w += (civ.fish || 0) / 3;
  if (i == 'hunting') w += (civ.hunt || 0) / 2;
  if (i == 'farming') w += (civ.farm || 0) / 2;
  if (i == 'pottery') w += S.food > 8 ? 2 : 0;
  if (i == 'weaving') w += season() == 3 ? 2.5 : 0;
  if (i == 'medicine') w += ags.filter(a => a.t == 'h' && a.sick).length * 2;
  if (i == 'irrigation') w += plants.filter(p => p.k == 'c').length / 8;
  if (i == 'music') w += civ.songs.length ? 0 : 1.4;
  if (i == 'art') w += civ.artworks.length ? 0 : 1.4;
  if (i == 'herding') w += (pop('g') + pop('c')) / 12;
  return w;
}

function checkDiscover() {
  if (civ.insight <= 0) return;
  let guard = 0;
  while (guard++ < 4) {
    const av = availableIdeas();
    if (!av.length) return;
    const cost = Math.min(...av.map(i => IDEAS[i].cost));
    if (civ.insight < cost) return;
    let best = null, bs = -1;
    for (const i of av) { const w = ideaWeight(i) * (civ.insight >= IDEAS[i].cost ? 1 : .25); if (w > bs) { bs = w; best = i; } }
    if (!best || civ.insight < IDEAS[best].cost) {
      // save up for the weighted favourite
      if (civ.insight >= IDEAS[best].cost) return;
      return;
    }
    civ.insight -= IDEAS[best].cost;
    const pond = civ.pond && alive(ags.find(a => a.id === civ.pond)) ? ags.find(a => a.id === civ.pond) : null;
    const who = pond || pick(adults().filter(a => a.mnd.cur > .5)) || pick(adults()) || null;
    discover(best, who, 'pond');
  }
}

function discover(id, by, source) {
  if (known(id)) return;
  const d = IDEAS[id];
  civ.know.add(id);
  if (by) {
    by.know.add(id); by.toTeach = id; by.teachCount = 0;
    by.say = 'I have an idea!'; by.sayT = 4; by.joy = Math.min(100, by.joy + 18);
    fx.push({ x: by.x, y: by.y - 44, txt: '💡', l: 2.6 });
  }
  civ.flags.add('invent');
  log('💡 ' + (by ? '<b>' + by.name + '</b> has an idea' : 'The village discovers') + ': ' + d.i + ' <b>' + d.n + '</b> — ' + d.d);
  if (id == 'writing') log('📜 With rune stones, the valley can remember what it learns.');
  civ.insight += .5;
  checkEra();
  checkCulture();
}

/* ---------- sage ---------- */
const SAGE_ORDER = ['music', 'art', 'medicine', 'writing', 'calendar', 'pottery', 'irrigation', 'levee', 'herding', 'weaving', 'basket', 'stone', 'farming', 'fishing', 'hunting'];
function sageGift(a, silent) {
  if (!a || a.t != 'h' || a.dead) return null;
  const unk = SAGE_ORDER.filter(i => !known(i));
  let id = null;
  if (unk.length) {
    const top = unk.slice(0, 3);
    id = pick(top);
    discover(id, a, 'sage');
    civ.insight += 3; civ.sageGifts++;
    a.visitedSage++; a.faith = Math.min(1, a.faith + .18); a.joy = Math.min(100, a.joy + 16);
    civ.sageCool = 40; civ.sageCall = false;
    civ.flags.add('sageVisit');
    log('🏔 Sage Yarrow teaches <b>' + a.name + '</b> the old wisdom of ' + IDEAS[id].i + ' <b>' + IDEAS[id].n + '</b>.');
    a.say = 'The sage taught me ' + IDEAS[id].n + '!'; a.sayT = 5;
    addCustom('pilgrimage');
    return id;
  }
  // everything known: give counsel
  a.joy = Math.min(100, a.joy + 20); a.faith = Math.min(1, a.faith + .15);
  civ.insight += 4; civ.sageCool = 25;
  if (!silent) log('🏔 Sage Yarrow speaks with <b>' + a.name + '</b> of stars, rivers and the long memory of stone.');
  a.say = 'The mountain remembers.'; a.sayT = 4;
  if (civ.tales.length < 8) {
    const seed = TALE_SEEDS.find(s => s.id == 'mountain');
    if (seed) addTale(a, seed);
  }
  return null;
}

function sageRemote(a) {
  // the sage sends wisdom on a grey bird to a chosen villager
  if (civ.sageCool > 0) { log('🕊 The sage is silent for now.'); return; }
  const cand = a && a.t == 'h' && !a.dead ? a : pick(adults());
  if (!cand) return;
  const id = sageGift(cand, true);
  if (id) log('🕊 A grey bird carries the sage\'s wisdom to <b>' + cand.name + '</b>: ' + IDEAS[id].i + ' ' + IDEAS[id].n);
  else log('🕊 A grey bird circles the valley, but the sage has already given all he knows.');
  for (let i = 0; i < 3; i++) fx.push({ x: sageCave.x + R(-30, 30), y: sageCave.y - R(20, 80), txt: '🕊', l: 3 });
}
