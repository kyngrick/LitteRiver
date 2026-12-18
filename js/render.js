/* Little Valley — drawing */
const ell = (x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
const lerp = (a, b, u) => a + (b - a) * u;
const trail = (() => {
  const p = [];
  const x0 = fire.x + 70, y0 = fire.y - 60, x1 = sageCave.x - 30, y1 = sageCave.y + 60;
  const cx = 1660, cy = 380;
  for (let i = 0; i <= 44; i++) {
    const u = i / 44;
    p.push({ x: (1 - u) ** 2 * x0 + 2 * (1 - u) * u * cx + u * u * x1, y: (1 - u) ** 2 * y0 + 2 * (1 - u) * u * cy + u * u * y1 });
  }
  return p;
})();

function dMountains() {
  const base = MTN.y + MTN.ry * .95;
  g.fillStyle = 'rgba(90,110,95,.35)';
  g.beginPath(); g.ellipse(MTN.x, base + 30, MTN.rx * 1.15, 90, 0, 0, 7); g.fill();
  const peaks = [
    { x: MTN.x - 200, y: base, h: 235, w: 230 },
    { x: MTN.x - 20, y: base + 12, h: 345, w: 270 },
    { x: MTN.x + 175, y: base + 6, h: 250, w: 220 },
  ];
  for (const p of peaks) {
    g.fillStyle = '#5e6f66';
    g.beginPath(); g.moveTo(p.x - p.w / 2, p.y); g.lineTo(p.x, p.y - p.h); g.lineTo(p.x + p.w / 2, p.y); g.closePath(); g.fill();
    g.fillStyle = '#75867a';
    g.beginPath(); g.moveTo(p.x, p.y - p.h); g.lineTo(p.x + p.w / 2, p.y); g.lineTo(p.x + p.w * .1, p.y); g.closePath(); g.fill();
    const sn = p.h * .3;
    g.fillStyle = '#eef4f6';
    g.beginPath(); g.moveTo(p.x - p.w * .16, p.y - p.h + sn); g.lineTo(p.x, p.y - p.h); g.lineTo(p.x + p.w * .17, p.y - p.h + sn);
    g.lineTo(p.x + p.w * .08, p.y - p.h + sn * .78); g.lineTo(p.x - p.w * .03, p.y - p.h + sn * 1.02); g.lineTo(p.x - p.w * .09, p.y - p.h + sn * .8); g.closePath(); g.fill();
  }
  // cave mouth & hermitage
  const cx = sageCave.x, cy = sageCave.y;
  ell(cx, cy + 6, 54, 15, 'rgba(0,0,0,.28)');
  g.fillStyle = '#4d5b52';
  g.beginPath(); g.moveTo(cx - 46, cy + 8); g.quadraticCurveTo(cx - 38, cy - 44, cx, cy - 50); g.quadraticCurveTo(cx + 38, cy - 44, cx + 46, cy + 8); g.closePath(); g.fill();
  g.fillStyle = '#1c2523';
  g.beginPath(); g.moveTo(cx - 24, cy + 6); g.quadraticCurveTo(cx - 22, cy - 26, cx, cy - 30); g.quadraticCurveTo(cx + 22, cy - 26, cx + 24, cy + 6); g.closePath(); g.fill();
  // warm glow inside
  const gr = g.createRadialGradient(cx, cy - 6, 2, cx, cy - 6, 30);
  gr.addColorStop(0, 'rgba(255,170,80,.32)'); gr.addColorStop(1, 'rgba(255,120,30,0)');
  g.fillStyle = gr; g.fillRect(cx - 34, cy - 40, 68, 50);
  // little stone cairn
  ell(cx + 56, cy + 4, 16, 6, 'rgba(0,0,0,.2)');
  ell(cx + 56, cy - 4, 12, 7, '#8b95a0'); ell(cx + 56, cy - 12, 8, 5, '#9aa5ad');
  g.fillStyle = 'rgba(232,241,230,.5)'; g.font = 'italic 13px Georgia,serif'; g.textAlign = 'center';
  g.fillText('Cloudpeak', cx, base + 66);
}

function dTrail() {
  g.fillStyle = 'rgba(120,100,70,.34)';
  for (let i = 2; i < trail.length; i += 2) ell(trail[i].x, trail[i].y, 3.2, 2, 'rgba(120,100,70,.34)');
}

function dTree(o) {
  const old = o.L && o.a > o.L * .8;
  if (old) o = { ...o, c: '#8a7a4a', r: o.r * .8 };
  ell(o.x, o.y + 4, o.r * .8, o.r * .28, 'rgba(0,0,0,.22)');
  g.fillStyle = '#6b4a36'; g.fillRect(o.x - 5, o.y - o.r * .9, 10, o.r * .9);
  const r = o.r;
  ell(o.x, o.y - r * 1.35, r * .95, r * .8, o.c);
  ell(o.x - r * .45, o.y - r * 1.05, r * .55, r * .5, o.c);
  ell(o.x + r * .5, o.y - r * 1.1, r * .5, r * .45, o.c);
  g.globalAlpha = .3; ell(o.x - r * .25, o.y - r * 1.65, r * .42, r * .22, '#fff'); g.globalAlpha = 1;
  if (o.fr >= 1) for (let i = 0; i < 4; i++) ell(o.x - r * .5 + i * r * .33, o.y - r * (1.1 + (i % 2) * .4), 3, 3, '#e8453c');
}
function dRock(o) {
  ell(o.x, o.y + 2, o.s * 1.1, o.s * .4, 'rgba(0,0,0,.2)');
  ell(o.x, o.y - o.s * .3, o.s, o.s * .65, '#8b95a0');
  ell(o.x - o.s * .25, o.y - o.s * .5, o.s * .45, o.s * .28, '#a9b3bd');
}
function dPlant(p) {
  if (p.k == 'b') {
    ell(p.x, p.y + 2, 17, 6, 'rgba(0,0,0,.2)');
    ell(p.x, p.y - 9, 17, 12, '#2e7d3e'); ell(p.x - 8, p.y - 12, 9, 7, '#3b9650');
    if (p.f >= 1) for (let i = 0; i < 5; i++) ell(p.x - 9 + i * 5, p.y - 8 + (i % 2) * 5, 2.6, 2.6, '#d63a4a');
  } else {
    g.fillStyle = '#5a3a26'; g.fillRect(p.x - 12, p.y - 3, 24, 6);
    const s = 3 + p.f * 8;
    g.fillStyle = '#4fae4b'; g.fillRect(p.x - 8, p.y - 3 - s, 2, s); g.fillRect(p.x, p.y - 3 - s * 1.1, 2, s * 1.1); g.fillRect(p.x + 7, p.y - 3 - s, 2, s);
    if (p.f >= 1) ell(p.x + 1, p.y - 15, 3, 3, '#f2c94c');
  }
}

function dHouse(q) {
  const x = q.x, y = q.y;
  ell(x + 8, y + 4, 62, 12, 'rgba(0,0,0,.22)');
  g.fillStyle = '#8a6a45'; g.fillRect(x - 45, y - 60, 90, 60);
  g.strokeStyle = '#6c5033'; g.lineWidth = 1;
  for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(x - 45, y - 60 + i * 10); g.lineTo(x + 45, y - 60 + i * 10); g.stroke(); }
  g.fillStyle = '#5a3b27'; g.beginPath(); g.moveTo(x - 58, y - 56); g.lineTo(x, y - 104); g.lineTo(x + 58, y - 56); g.closePath(); g.fill();
  g.fillStyle = '#2a1d16'; g.fillRect(x - 11, y - 38, 22, 38);
  g.fillStyle = nightF() > .5 ? '#f6c453' : '#4b3a2c'; g.fillRect(x + 22, y - 44, 14, 14);
  if (q.b < 1) {
    g.fillStyle = 'rgba(20,26,24,.55)'; g.fillRect(x - 48, y - 108, 96, 116);
    g.fillStyle = '#c9a66b'; g.fillRect(x - 46, y - 6, 92, 7);
    g.fillStyle = '#e8f1e6'; g.font = 'bold 11px system-ui'; g.textAlign = 'center'; g.fillText(Math.round(q.b * 100) + '%', x, y - 118);
  }
}
function dGranary(q) {
  const x = q.x, y = q.y;
  ell(x, y + 3, 46, 10, 'rgba(0,0,0,.22)');
  g.fillStyle = '#a58553'; g.fillRect(x - 34, y - 44, 68, 44);
  g.fillStyle = '#7a5a32'; g.beginPath(); g.ellipse(x, y - 44, 40, 14, 0, Math.PI, 0); g.fill();
  g.fillStyle = '#3b2a1a'; g.fillRect(x - 8, y - 24, 16, 24);
  g.fillStyle = '#5a3b27'; g.fillRect(x - 38, y - 48, 76, 5);
  if (q.b >= 1) { g.fillStyle = '#fff'; g.font = 'bold 11px system-ui'; g.textAlign = 'center'; g.fillText('🌾 ' + (S.food | 0), x, y - 58); }
  else { g.fillStyle = 'rgba(20,26,24,.5)'; g.fillRect(x - 38, y - 52, 76, 56); g.fillStyle = '#e8f1e6'; g.font = 'bold 11px system-ui'; g.textAlign = 'center'; g.fillText(Math.round(q.b * 100) + '%', x, y - 60); }
}
function dWell(q) {
  const x = q.x, y = q.y;
  ell(x, y + 2, 24, 8, 'rgba(0,0,0,.25)');
  ell(x, y - 4, 20, 10, '#8b95a0');
  ell(x, y - 5, 15, 7, '#3d9ccc');
  g.fillStyle = '#6b4a2c'; g.fillRect(x - 18, y - 34, 3, 28); g.fillRect(x + 15, y - 34, 3, 28);
  g.fillStyle = '#5a3b27'; g.beginPath(); g.moveTo(x - 24, y - 32); g.lineTo(x, y - 48); g.lineTo(x + 24, y - 32); g.closePath(); g.fill();
  g.fillStyle = '#4a3a30'; g.fillRect(x - 1, y - 32, 2, 18); ell(x, y - 14, 3.5, 3, '#7a5a32');
  if (q.b < 1) { g.fillStyle = 'rgba(20,26,24,.5)'; g.fillRect(x - 26, y - 52, 52, 56); g.fillStyle = '#e8f1e6'; g.font = 'bold 10px system-ui'; g.textAlign = 'center'; g.fillText(Math.round(q.b * 100) + '%', x, y - 56); }
}
function dWorkshop(q) {
  const x = q.x, y = q.y;
  ell(x, y + 3, 44, 10, 'rgba(0,0,0,.22)');
  g.fillStyle = '#8a6a45'; g.fillRect(x - 38, y - 34, 76, 34);
  g.fillStyle = '#5a3b27'; g.fillRect(x - 44, y - 36, 88, 5);
  g.fillStyle = '#3b2a1a'; g.fillRect(x - 8, y - 22, 16, 22);
  g.fillStyle = '#8b95a0'; g.fillRect(x + 16, y - 18, 18, 5); g.fillRect(x + 24, y - 26, 3, 10);
  g.fillStyle = '#7a5a32'; g.fillRect(x - 34, y - 20, 16, 4); g.fillRect(x - 32, y - 26, 3, 9);
  if (q.b < 1) { g.fillStyle = 'rgba(20,26,24,.5)'; g.fillRect(x - 46, y - 40, 92, 44); g.fillStyle = '#e8f1e6'; g.font = 'bold 11px system-ui'; g.textAlign = 'center'; g.fillText(Math.round(q.b * 100) + '%', x, y - 48); }
}
function dRing(q) {
  const x = q.x, y = q.y;
  ell(x, y + 2, 52, 18, 'rgba(0,0,0,.18)');
  ell(x, y, 48, 16, '#a99c7d');
  ell(x, y, 34, 10, '#c4b48d');
  g.strokeStyle = '#8a7a55'; g.lineWidth = 2;
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; ell(x + Math.cos(a) * 42, y + Math.sin(a) * 13, 4, 3, '#8a7a55'); }
  ell(x, y - 6, 9, 5, '#6b4a2c'); ell(x, y - 12, 8, 4, '#d9a441');
  if (q.b < 1) { g.fillStyle = 'rgba(20,26,24,.5)'; g.fillRect(x - 50, y - 24, 100, 36); g.fillStyle = '#e8f1e6'; g.font = 'bold 11px system-ui'; g.textAlign = 'center'; g.fillText(Math.round(q.b * 100) + '%', x, y - 28); }
}
function dAtelier(q) {
  const x = q.x, y = q.y;
  ell(x, y + 3, 46, 10, 'rgba(0,0,0,.22)');
  g.fillStyle = '#8b95a0';
  g.beginPath(); g.moveTo(x - 44, y); g.lineTo(x - 30, y - 48); g.lineTo(x + 22, y - 54); g.lineTo(x + 46, y - 6); g.closePath(); g.fill();
  g.fillStyle = '#a9b3bd'; g.beginPath(); g.moveTo(x - 30, y - 48); g.lineTo(x + 22, y - 54); g.lineTo(x + 30, y - 40); g.lineTo(x - 22, y - 34); g.closePath(); g.fill();
  // little painted marks
  const cols = ['#c8553d', '#e08a3c', '#f2c94c', '#3aa56a', '#2d7f95', '#8e4a9e'];
  for (let i = 0; i < 4; i++) ell(x - 22 + i * 13, y - 24 + (i % 2) * 6, 5, 3.4, cols[i % cols.length]);
  if (q.b < 1) { g.fillStyle = 'rgba(20,26,24,.45)'; g.fillRect(x - 48, y - 58, 98, 60); g.fillStyle = '#e8f1e6'; g.font = 'bold 11px system-ui'; g.textAlign = 'center'; g.fillText(Math.round(q.b * 100) + '%', x, y - 62); }
}
function dRune(q) {
  const x = q.x, y = q.y;
  ell(x, y + 2, 18, 6, 'rgba(0,0,0,.25)');
  g.fillStyle = '#8b95a0';
  g.beginPath(); g.moveTo(x - 12, y); g.lineTo(x - 8, y - 62); g.lineTo(x + 2, y - 70); g.lineTo(x + 13, y - 58); g.lineTo(x + 14, y); g.closePath(); g.fill();
  g.fillStyle = '#a9b3bd'; g.beginPath(); g.moveTo(x - 8, y - 62); g.lineTo(x + 2, y - 70); g.lineTo(x + 13, y - 58); g.lineTo(x + 4, y - 50); g.closePath(); g.fill();
  g.strokeStyle = nightF() > .4 ? '#ffd98a' : '#6b6a5a'; g.lineWidth = 2;
  for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x - 4, y - 50 + i * 10); g.lineTo(x + 5, y - 46 + i * 10); g.moveTo(x + 5, y - 50 + i * 10); g.lineTo(x - 2, y - 44 + i * 10); g.stroke(); }
  if (q.b < 1) { g.fillStyle = 'rgba(20,26,24,.5)'; g.fillRect(x - 18, y - 74, 36, 78); g.fillStyle = '#e8f1e6'; g.font = 'bold 10px system-ui'; g.textAlign = 'center'; g.fillText(Math.round(q.b * 100) + '%', x, y - 78); }
}
function dLevee(q) {
  const x = q.x, y = q.y;
  const w = 120;
  g.fillStyle = 'rgba(0,0,0,.18)'; ell(x, y + 14, w * .6, 10, 'rgba(0,0,0,.18)');
  g.fillStyle = '#9a8a63';
  g.beginPath(); g.moveTo(x - w / 2, y + 12); g.lineTo(x - w * .3, y - 26 * q.b - 4); g.lineTo(x + w * .3, y - 26 * q.b - 4); g.lineTo(x + w / 2, y + 12); g.closePath(); g.fill();
  g.fillStyle = '#b3a175';
  g.beginPath(); g.moveTo(x - w * .3, y - 26 * q.b - 4); g.lineTo(x + w * .3, y - 26 * q.b - 4); g.lineTo(x + w * .36, y - 8); g.lineTo(x - w * .36, y - 8); g.closePath(); g.fill();
  if (q.b < 1) { g.fillStyle = '#e8f1e6'; g.font = 'bold 10px system-ui'; g.textAlign = 'center'; g.fillText(Math.round(q.b * 100) + '%', x, y - 36); }
}
function dStruct(q) {
  if (q.k == 'house') dHouse(q);
  else if (q.k == 'granary') dGranary(q);
  else if (q.k == 'well') dWell(q);
  else if (q.k == 'workshop') dWorkshop(q);
  else if (q.k == 'ring') dRing(q);
  else if (q.k == 'atelier') dAtelier(q);
  else if (q.k == 'rune') dRune(q);
  else if (q.k == 'levee') dLevee(q);
}

function dFire() {
  const x = fire.x, y = fire.y, f = Math.sin(t * 20) * 4;
  ell(x, y + 3, 22, 7, 'rgba(0,0,0,.25)');
  g.strokeStyle = '#5b3a24'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x + 14, y - 4); g.moveTo(x - 14, y - 4); g.lineTo(x + 14, y); g.stroke();
  g.fillStyle = '#f0782a'; g.beginPath(); g.moveTo(x - 11, y - 3); g.quadraticCurveTo(x - 12, y - 24, x, y - 34 - f); g.quadraticCurveTo(x + 12, y - 22, x + 11, y - 3); g.fill();
  g.fillStyle = '#ffd45a'; g.beginPath(); g.moveTo(x - 5, y - 3); g.quadraticCurveTo(x - 5, y - 16, x, y - 22 - f / 2); g.quadraticCurveTo(x + 6, y - 14, x + 5, y - 3); g.fill();
}

function dHuman(a) {
  const adult = a.age > 16, k = adult ? 1 : .6 + .4 * a.age / 16, sl = a.act == 'sleep';
  const bob = a.walk ? Math.abs(Math.sin(t * 12 + a.id)) * 3 : (a.act == 'dance' ? Math.abs(Math.sin(t * 8 + a.id)) * 4 : 0);
  const sw = a.walk ? Math.sin(t * 12 + a.id) * 4 : 0;
  g.save(); g.translate(a.x, a.y); g.scale(k * a.fl, k);
  ell(0, 2, 12, 5, 'rgba(0,0,0,.25)');
  if (sl) { g.rotate(-Math.PI / 2 * .95); g.translate(8, 0); }
  g.strokeStyle = '#4a3a30'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(-4, -9); g.lineTo(-4 + sw, 0); g.moveTo(4, -9); g.lineTo(4 - sw, 0); g.stroke();
  g.fillStyle = a.c;
  g.beginPath();
  if (a.sex == 'f') { g.moveTo(-6, -28 - bob); g.lineTo(6, -28 - bob); g.lineTo(10, -8); g.lineTo(-10, -8); }
  else g.roundRect(-8, -28 - bob, 16, 21, 4);
  g.fill();
  if (a.preg > 0) ell(6, -16, 5, 5, a.c);
  ell(0, -35 - bob, 8, 8, a.skin);
  g.fillStyle = a.hair; g.beginPath(); g.arc(0, -36 - bob, 8.5, Math.PI, 0); g.fill();
  if (a.sex == 'f') ell(-9, -32 - bob, 4, 5, a.hair);
  if (a.act == 'dance') { g.strokeStyle = a.skin; g.lineWidth = 3; g.beginPath(); g.moveTo(-7, -24 - bob); g.lineTo(-13, -34 - bob); g.moveTo(7, -24 - bob); g.lineTo(13, -34 - bob); g.stroke(); }
  if (!sl) ell(3.5, -35 - bob, 1.4, 1.4, '#222');
  if (a.sick) { g.fillStyle = 'rgba(160,200,120,.9)'; ell(-10, -44 - bob, 4, 2, 'rgba(160,200,120,.9)'); }
  g.restore();
}

function dSage(a) {
  const bob = a.walk ? Math.abs(Math.sin(t * 9 + a.id)) * 2 : 0;
  g.save(); g.translate(a.x, a.y); g.scale(a.fl, 1);
  ell(0, 2, 14, 5, 'rgba(0,0,0,.25)');
  g.fillStyle = '#7d7f72';
  g.beginPath(); g.moveTo(-9, -30 - bob); g.lineTo(9, -30 - bob); g.lineTo(14, 0); g.lineTo(-14, 0); g.closePath(); g.fill();
  g.fillStyle = '#9a9c8c'; g.beginPath(); g.moveTo(-9, -30 - bob); g.lineTo(0, -22 - bob); g.lineTo(9, -30 - bob); g.closePath(); g.fill();
  g.strokeStyle = '#6b4a2c'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(12, 0); g.lineTo(10, -46 - bob); g.stroke();
  ell(10, -50 - bob, 3.5, 3.5, '#cfe0e8');
  ell(0, -37 - bob, 8, 8, '#d8b48e');
  g.fillStyle = '#e9eef0'; g.beginPath(); g.moveTo(-7, -35 - bob); g.quadraticCurveTo(0, -18 - bob, 7, -35 - bob); g.closePath(); g.fill();
  g.fillStyle = '#dfe6e8'; g.beginPath(); g.arc(0, -39 - bob, 8.5, Math.PI, 0); g.fill();
  ell(3.5, -38 - bob, 1.3, 1.3, '#222');
  g.restore();
}

function dDeer(a) {
  const adult = a.age > 3, k = adult ? 1 : .55 + .45 * a.age / 3, sl = a.act == 'sleep', w = a.walk ? Math.sin(t * 14 + a.id) * 4 : 0;
  g.save(); g.translate(a.x, a.y); g.scale(k * a.fl, k);
  ell(0, 2, 18, 6, 'rgba(0,0,0,.25)');
  const C = '#d98c52';
  if (sl) { ell(0, -8, 17, 8, C); ell(14, -10, 7, 5, C); }
  else {
    g.strokeStyle = '#a9683a'; g.lineWidth = 2.5;
    g.beginPath(); [[-10, w], [-6, -w], [8, -w], [12, w]].forEach(([x, s]) => { g.moveTo(x, -11); g.lineTo(x + s, 0); }); g.stroke();
    ell(0, -17, 17, 9, C);
    g.fillStyle = C; g.beginPath(); g.moveTo(10, -20); g.lineTo(16, -33); g.lineTo(22, -31); g.lineTo(15, -16); g.fill();
    ell(19, -31, 7, 5, C);
    ell(-16, -20, 3, 3, '#fff'); ell(-3, -20, 1.5, 1.5, '#f4d2ae'); ell(4, -15, 1.5, 1.5, '#f4d2ae'); ell(22, -31, 1.3, 1.3, '#222');
    if (a.sex == 'm' && adult) {
      g.strokeStyle = '#7a5230'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(17, -35); g.lineTo(15, -46); g.moveTo(15, -42); g.lineTo(10, -45); g.moveTo(20, -35); g.lineTo(24, -46); g.moveTo(23, -42); g.lineTo(28, -44); g.stroke();
    }
  }
  if (a.preg > 0) ell(0, -14, 10, 6, '#e49a60');
  g.restore();
}
function dAni(a) {
  const T = a.t, k = (a.age > 3 ? 1 : .6) * ({ c: .55, g: .85, f: .7, w: .95 }[T]);
  const sl = a.act == 'sleep', w = a.walk ? Math.sin(t * 14 + a.id) * 3 : 0;
  const C = { c: '#f4ecd8', g: '#cfc6b8', f: '#e2682a', w: '#7d8794' }[T];
  const by = sl ? -8 : -16, hy = sl ? by - 1 : by - 9;
  g.save(); g.translate(a.x, a.y); g.scale(k * a.fl, k);
  ell(0, 2, 18, 6, 'rgba(0,0,0,.25)');
  if (!sl) {
    g.strokeStyle = T == 'c' ? '#e0a23a' : '#5a4a3a'; g.lineWidth = 2.5;
    g.beginPath(); [[-9, w], [-5, -w], [7, -w], [11, w]].forEach(([x, s]) => { g.moveTo(x, -10); g.lineTo(x + s, 0); }); g.stroke();
  }
  ell(-19, by - (T == 'f' ? 3 : T == 'w' ? -2 : 5), T == 'f' ? 10 : T == 'c' ? 7 : 4, T == 'f' ? 5 : 4, T == 'c' ? '#e8e0c8' : C);
  if (T == 'f') ell(-27, by - 3, 4, 3, '#fff');
  ell(0, by, 17, sl ? 8 : 9, C); ell(17, hy, 7, 5.5, C);
  if (T == 'c') { ell(17, hy - 5, 3, 3, '#d33'); ell(23, hy, 3, 1.5, '#f0b429'); }
  if (T == 'g') { g.strokeStyle = '#6b5a47'; g.lineWidth = 2; g.beginPath(); g.moveTo(15, hy - 4); g.lineTo(13, hy - 13); g.moveTo(19, hy - 4); g.lineTo(22, hy - 13); g.stroke(); ell(22, hy + 5, 2, 4, '#fff'); }
  if (T == 'f' || T == 'w') {
    g.fillStyle = C; g.beginPath();
    g.moveTo(14, hy - 4); g.lineTo(16, hy - 12); g.lineTo(19, hy - 4); g.moveTo(19, hy - 4); g.lineTo(22, hy - 12); g.lineTo(24, hy - 3); g.fill();
    ell(24, hy + 2, 5, 3, T == 'f' ? '#fff' : '#9aa3ad');
  }
  ell(19, hy - 1, 1.3, 1.3, '#111');
  g.restore();
}

function bub(a) {
  g.font = 'bold 12px system-ui,sans-serif';
  const w = g.measureText(a.say).width + 16, x = a.x - w / 2, y = a.y - (a.t == 'h' ? 66 : 62);
  g.fillStyle = 'rgba(38,28,52,.93)';
  g.beginPath(); g.roundRect(x, y, w, 22, 8); g.fill();
  g.beginPath(); g.moveTo(a.x - 5, y + 22); g.lineTo(a.x, y + 29); g.lineTo(a.x + 5, y + 22); g.fill();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(a.say, a.x, y + 15);
}

function draw() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#2f7a3a'; g.fillRect(0, 0, cw, ch);
  g.translate(cw / 2, ch / 2); g.scale(cam.z, cam.z); g.translate(-cam.x, -cam.y);
  g.fillStyle = SEASONS[season()].c; g.fillRect(0, 0, W, H);

  dMountains();
  dTrail();

  g.strokeStyle = 'rgba(76,154,67,.65)'; g.lineWidth = 1.5; g.beginPath();
  for (const u of tufts) { g.moveTo(u.x - 3, u.y - 4); g.lineTo(u.x, u.y); g.lineTo(u.x + 3, u.y - 4); }
  g.stroke();

  const rv = (lw, c) => {
    g.lineWidth = lw; g.strokeStyle = c; g.beginPath();
    for (let x = -60; x <= W + 60; x += 30) x < -59 ? g.moveTo(x, riverY(x)) : g.lineTo(x, riverY(x));
    g.stroke();
  };
  g.lineCap = 'round';
  const RF = floodW();
  rv(RF * 2 + 16, '#ecdca4'); rv(RF * 2, '#3d9ccc'); rv(RF * 1.1, '#52b6df');
  g.lineCap = 'butt';
  for (const fx0 of [620, 1500]) for (let i = -1; i <= 1; i++) ell(fx0 + i * 4, riverY(fx0) + i * 34, 18, 8, '#9aa5ad');

  for (const q of trenches) {
    const e = q.b, ex = q.x1 + (q.x2 - q.x1) * e, ey = q.y1 + (q.y2 - q.y1) * e;
    g.lineCap = 'round'; g.lineWidth = 16; g.strokeStyle = '#6b4a2c';
    g.beginPath(); g.moveTo(q.x1, q.y1); g.lineTo(ex, ey); g.stroke();
    g.lineWidth = 9; g.strokeStyle = '#4fb3dc'; g.globalAlpha = e >= 1 ? 1 : .5;
    g.beginPath(); g.moveTo(q.x1, q.y1); g.lineTo(ex, ey); g.stroke();
    g.globalAlpha = 1; g.lineCap = 'butt';
  }
  for (const f of fish) {
    const d = Math.sign(f.v);
    ell(f.x, f.y, 8, 3.5, '#f2a65a');
    g.fillStyle = '#f2a65a'; g.beginPath(); g.moveTo(f.x - 7 * d, f.y); g.lineTo(f.x - 13 * d, f.y - 4); g.lineTo(f.x - 13 * d, f.y + 4); g.fill();
  }

  // artworks painted in the world
  for (const art of civ.artworks) if (art.x) {
    g.fillStyle = 'rgba(40,30,25,.55)'; g.fillRect(art.x - 16, art.y - 12, 32, 22);
    g.fillStyle = art.colors[0]; ell(art.x - 6, art.y - 2, 5, 4, art.colors[0]);
    g.fillStyle = art.colors[1]; ell(art.x + 6, art.y - 6, 4, 3, art.colors[1]);
    g.strokeStyle = '#f2c94c'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(art.x - 10, art.y + 6); g.lineTo(art.x + 10, art.y - 4); g.stroke();
  }

  const L = [...trees, ...rocks, ...plants, ...structs.map(q => ({ x: q.x, y: q.y, d: () => dStruct(q) })), { x: fire.x, y: fire.y, d: dFire }, ...ags];
  L.sort((a, b) => a.y - b.y);
  for (const o of L) {
    if (o.d) o.d();
    else if (o.r) dTree(o);
    else if (o.s) dRock(o);
    else if (o.k) dPlant(o);
    else if (o.t == 'h') dHuman(o);
    else if (o.t == 's') dSage(o);
    else if (o.t == 'd') dDeer(o);
    else dAni(o);
  }

  g.strokeStyle = '#2b2f3a'; g.lineWidth = 2;
  for (const b of birds) {
    const x = b.cx + Math.cos(b.a) * b.r * 1.6, y = b.cy + Math.sin(b.a) * b.r * .7, w = Math.sin(t * 10 + b.a * 5) * 4;
    g.beginPath(); g.moveTo(x - 8, y - w); g.lineTo(x, y); g.lineTo(x + 8, y - w); g.stroke();
  }

  if (sel && !sel.dead) {
    g.strokeStyle = '#ffe27a'; g.lineWidth = 2.5;
    g.beginPath(); g.ellipse(sel.x, sel.y + 2, 20, 8, 0, 0, 7); g.stroke();
  }

  const nf = nightF();
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = 'rgba(8,14,50,' + nf * .62 + ')'; g.fillRect(0, 0, cw, ch);
  g.translate(cw / 2, ch / 2); g.scale(cam.z, cam.z); g.translate(-cam.x, -cam.y);
  if (nf > .05) {
    g.globalCompositeOperation = 'lighter';
    const glow = (x, y, r, a) => {
      const q = g.createRadialGradient(x, y - 10, 5, x, y - 10, r + Math.sin(t * 9) * 8);
      q.addColorStop(0, 'rgba(255,170,70,' + nf * a + ')'); q.addColorStop(1, 'rgba(255,120,30,0)');
      g.fillStyle = q; g.fillRect(x - r - 30, y - r - 30, r * 2 + 60, r * 2 + 60);
    };
    glow(fire.x, fire.y, 230, .55);
    const ring = done('ring')[0]; if (ring) glow(ring.x, ring.y - 10, 120, .35);
    const rune = done('rune')[0]; if (rune) glow(rune.x, rune.y - 30, 80, .3);
    g.globalCompositeOperation = 'source-over';
  }
  if (civ.fest > 0) {
    g.globalCompositeOperation = 'lighter';
    const q = g.createRadialGradient(fire.x, fire.y - 20, 10, fire.x, fire.y - 20, 260);
    q.addColorStop(0, 'rgba(255,200,110,.12)'); q.addColorStop(1, 'rgba(255,120,30,0)');
    g.fillStyle = q; g.fillRect(fire.x - 280, fire.y - 300, 560, 560);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#ffe9b0'; g.font = 'italic 14px Georgia,serif'; g.textAlign = 'center';
    g.fillText('🎵 ' + civ.festName, fire.x, fire.y - 150);
  }

  for (const a of ags) if (a.sayT > 0) bub(a);

  g.font = '18px system-ui,sans-serif'; g.textAlign = 'center';
  for (const f of fx) { g.globalAlpha = Math.min(1, f.l); g.fillStyle = '#fff'; g.fillText(f.txt, f.x, f.y); }
  g.globalAlpha = 1;

  if (rain) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.strokeStyle = 'rgba(190,220,255,.5)'; g.lineWidth = 1; g.beginPath();
    for (let i = 0; i < 140; i++) { const x = Math.random() * cw, y = Math.random() * ch; g.moveTo(x, y); g.lineTo(x - 3, y + 12); }
    g.stroke();
  }
}
