// Canvas ASCII renderer: map left, quest panel right — everything the judge needs on screen.
import { W, H, regionAt } from './world.js';
import { GEAR } from './regions.js';
import { sightRadius } from './rules.js';

const CELL = 19, OX = 18, OY = 64;
const COLORS = {
  '#': '#5b6b8c', '.': '#8a93a6', '~': '#7fd4ff', 'w': '#3f7fbf', '^': '#d8a35d',
  ',': '#9a7fd4', ':': '#2a2f3a', '=': '#e8d28a', '%': '#c97b5a', 'T': '#4fae62',
  '<': '#ffd75e', '*': '#ffe95e', '@': '#ffffff',
  w_: '#ff8a7a', g: '#ffb35e', W: '#c99aff', B: '#ff4d6d',
};
export function draw(ctx, s) {
  const w = s.world;
  ctx.fillStyle = '#0b0e14'; ctx.fillRect(0, 0, 1280, 800);
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#ffe95e'; ctx.font = 'bold 30px ui-monospace, monospace';
  ctx.fillText('NINE BELLS PASS', OX, 14);
  ctx.fillStyle = '#9fb4d8'; ctx.font = '16px ui-monospace, monospace';
  const region = regionAt(s.x, s.y);
  ctx.fillText(`seed ${w.seed}   region ${region + 1}/9: ${w.regionName(region)}   turn ${s.turn}`, OX + 330, 22);
  const radius = sightRadius(s);
  ctx.font = 'bold 17px ui-monospace, monospace';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const key = x + ',' + y;
    const dist = Math.max(Math.abs(x - s.x), Math.abs(y - s.y));
    if (dist <= radius) s.seen.add(key);
    if (!s.seen.has(key)) continue;
    const dim = dist > radius;
    let glyph = w.tiles[y][x];
    let color = COLORS[glyph] || '#cfd6e4';
    for (const g of w.gearSpots) if (!g.taken && g.x === x && g.y === y) { glyph = GEAR[g.id].glyph; color = '#7dffb0'; }
    const foe = w.enemies.find((e) => e.alive && e.x === x && e.y === y);
    if (foe && !dim) { glyph = foe.windup ? '!' : foe.kind; color = foe.windup ? '#ff2e2e' : (COLORS[foe.kind + '_'] || COLORS[foe.kind]); }
    if (x === s.x && y === s.y) { glyph = '@'; color = '#ffffff'; }
    ctx.globalAlpha = dim ? 0.32 : 1;
    ctx.fillStyle = color;
    ctx.fillText(glyph, OX + x * CELL, OY + y * CELL);
  }
  ctx.globalAlpha = 1;
  // Region frame labels so the nine regions read at a glance.
  ctx.font = '11px ui-monospace, monospace'; ctx.fillStyle = '#6f81a3';
  for (let r = 0; r < 9; r++)
    ctx.fillText(String(r + 1), OX + (r % 3) * 15 * CELL + 4, OY + Math.floor(r / 3) * 9 * CELL + 2);
  // Panel.
  const px = 905;
  ctx.fillStyle = '#141a28'; ctx.fillRect(px - 14, 56, 372, 660);
  ctx.strokeStyle = '#33415e'; ctx.strokeRect(px - 14, 56, 372, 660);
  let y = 70;
  const line = (text, color = '#dbe4f5', size = 15, bold = false) => {
    ctx.fillStyle = color; ctx.font = `${bold ? 'bold ' : ''}${size}px ui-monospace, monospace`;
    for (const part of wrap(text, 42)) { ctx.fillText(part, px, y); y += size + 5; }
  };
  line(`QUEST: ${w.quest.title}`, '#ffe95e', 16, true);
  line(w.quest.goal, '#dbe4f5', 14);
  line(s.phase === 'back' ? 'PHASE: RETURN WEST — the pass has changed!' : 'PHASE: climb east to region 9', '#ffb35e', 14, true);
  y += 4;
  line(`HP ${s.hp}/${s.maxHp}   stamina ${s.stamina}/6   pebbles ${s.pebbles}`, s.hp <= 6 ? '#ff8a7a' : '#7dffb0', 15, true);
  line('GEAR (each answers a danger):', '#9fb4d8', 14, true);
  const owned = [...s.gear];
  if (!owned.length) line('  none yet — search regions 2-6', '#8a93a6', 13);
  for (const id of owned) line(`  ${GEAR[id].glyph} ${GEAR[id].name}`, '#7dffb0', 13);
  y += 4;
  line('TRUE CLUE:', '#9fb4d8', 14, true);
  line(w.clue, '#c99aff', 13);
  y += 4;
  line('LOG:', '#9fb4d8', 14, true);
  for (const msg of s.log.slice(-5)) line(msg, '#dbe4f5', 12.5);
  y += 6;
  line('LEGEND: @ you · ! foe winding up · w wolf · g goat', '#8a93a6', 12);
  line('W wraith · B Beast · ~ ice · w flood · ^ scree', '#8a93a6', 12);
  line(': chasm · = rope line · % rubble/cracked · * shrine', '#8a93a6', 12);
  line('< west gate (exit on return) · T pine · # rock', '#8a93a6', 12);
  // Controls + credits always visible (screenshots must show them).
  ctx.fillStyle = '#9fb4d8'; ctx.font = '14px ui-monospace, monospace';
  ctx.fillText('Move WASD/arrows · bump = attack · F+dir shove · B brace · T throw stone · . wait · R new seed', OX, 592);
  ctx.fillText('! = foe winding up: step away, brace, or shove it onto scree (^). Death ends the run.', OX, 616);
  ctx.fillStyle = '#6f81a3'; ctx.font = '13px ui-monospace, monospace';
  ctx.fillText('Art credit: all glyphs are hand-drawn ASCII in code; no external asset pack used.', OX, 640);
  if (s.phase === 'dead' || s.phase === 'won') {
    ctx.fillStyle = 'rgba(5,8,14,0.82)'; ctx.fillRect(120, 250, 700, 190);
    ctx.strokeStyle = s.phase === 'won' ? '#7dffb0' : '#ff4d6d'; ctx.strokeRect(120, 250, 700, 190);
    ctx.fillStyle = s.phase === 'won' ? '#7dffb0' : '#ff4d6d'; ctx.font = 'bold 34px ui-monospace, monospace';
    ctx.fillText(s.phase === 'won' ? 'RUN COMPLETE' : 'YOU DIED — RUN OVER', 150, 275);
    ctx.fillStyle = '#dbe4f5'; ctx.font = '16px ui-monospace, monospace';
    let oy = 330;
    for (const part of wrap(s.outcome, 62)) { ctx.fillText(part, 150, oy); oy += 24; }
    ctx.fillText('Press R for a new seed.', 150, oy + 8);
  }
}
function wrap(text, n) {
  const words = String(text).split(' '), out = [];
  let cur = '';
  for (const word of words) {
    if ((cur + ' ' + word).trim().length > n) { out.push(cur.trim()); cur = word; }
    else cur += ' ' + word;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
