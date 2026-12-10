// Turn rules. The tactical heart: foes telegraph (windup "!") a turn before they strike,
// so every ordinary encounter is a choice — step away, brace (B), shove (F+dir) onto scree,
// or trade blows. Gear answers hazards; finishing the quest changes the pass for the way back.
import { W, H, regionAt } from './world.js';
import { ENEMY_KINDS, GEAR } from './regions.js';

export function newRun(world) {
  return {
    world, x: world.start.x, y: world.start.y, hp: 20, maxHp: 20, stamina: 6,
    gear: new Set(), pebbles: 5, turn: 0, phase: 'out', // out -> back -> won | dead
    log: ['The mountain calls. Read the signpost, gear up, climb east.'],
    seen: new Set(), braced: false, outcome: '',
  };
}
const tile = (s, x, y) => (x < 0 || y < 0 || x >= W || y >= H ? '#' : s.world.tiles[y][x]);
const foeAt = (s, x, y) => s.world.enemies.find((e) => e.alive && e.x === x && e.y === y);
function say(s, msg) { s.log.push(msg); if (s.log.length > 6) s.log.shift(); }
function hurt(s, n, why) {
  if (s.braced) n = Math.ceil(n / 2);
  s.hp -= n; say(s, `${why} (-${n} HP)`);
  if (s.hp <= 0) { s.phase = 'dead'; s.outcome = `Died in region ${regionAt(s.x, s.y) + 1} (${s.world.regionName(regionAt(s.x, s.y))}) on turn ${s.turn}. The pass keeps its bells.`; }
}
export function sightRadius(s) {
  const r = regionAt(s.x, s.y);
  if (r === 6 && !s.gear.has('lantern')) return 2;      // Black Cave without a lantern
  if (r === 4) return 5;                                 // curse-mist
  return 8;
}
function passable(s, x, y) {
  const t = tile(s, x, y);
  if (t === '#' || t === 'T') return false;
  if (t === '%') return false;                           // cracked wall: hammer + bump
  if (t === ':') return false;                           // open chasm
  if (t === '=' && !s.gear.has('rope')) return false;    // rope line needs the Fixed Rope
  return true;
}
function finishQuest(s, how) {
  s.phase = 'back';
  say(s, how);
  // The pass changes for the return: avalanche seals the chapel corridor, a crack opens,
  // tarn ice melts to floodwater, and every surviving foe is enraged (+1 damage).
  const w = s.world;
  for (let x = w.centers[4].x; x < w.centers[5].x; x++) if (w.tiles[w.centers[4].y][x] === '.') w.tiles[w.centers[4].y][x] = '%';
  w.tiles[w.crack.y][w.crack.x] = '.';                  // the crack is now the way through
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (w.tiles[y][x] === '~') w.tiles[y][x] = 'w';
  for (const e of w.enemies) if (e.alive) e.enraged = true;
  say(s, 'AVALANCHE! The chapel corridor is sealed (% rubble), a crack opened, the Tarn flooded (w). Get back west!');
}
function afterMove(s) {
  const w = s.world, t = tile(s, s.x, s.y);
  for (const g of w.gearSpots) if (!g.taken && g.x === s.x && g.y === s.y) {
    g.taken = true;
    if (g.id === 'salve') { s.hp = Math.min(s.maxHp, s.hp + 6); say(s, 'Pine Salve: +6 HP.'); }
    else { s.gear.add(g.id); say(s, `Picked up ${GEAR[g.id].name} — ${GEAR[g.id].answers}.`); }
  }
  if (t === '~' && !s.gear.has('crampons')) hurt(s, 1, 'Bare boots on black ice');
  if (t === 'w') hurt(s, 1, 'Floodwater numbs your legs');
  if (t === '^') hurt(s, 1, 'Scree cuts your ankles');
  if (t === '*' && s.phase === 'out') {
    if (w.quest.id === 'relic') finishQuest(s, 'You lift the Sun Bell from the shrine. It tolls once, by itself.');
    else if (w.quest.id === 'curse') {
      if (s.gear.has('hammer')) finishQuest(s, 'The Bell Hammer rings the curse bell true — the mist tears open.');
      else say(s, 'The curse bell will not ring for bare hands. The clue named the Bell Hammer.');
    } else say(s, 'The Beast guards this shrine. Drive it out first.');
  }
  if (t === '<' && s.phase === 'back') {
    s.phase = 'won';
    s.outcome = `Quest complete in ${s.turn} turns with ${s.hp} HP left. The gate shuts behind you; the mountain stops calling.`;
  } else if (t === '<') say(s, 'The west gate. Not yet — the quest is unfinished.');
}
function enemyTurn(s) {
  for (const e of s.world.enemies) {
    if (!e.alive || s.phase === 'dead') continue;
    const dx = s.x - e.x, dy = s.y - e.y, dist = Math.abs(dx) + Math.abs(dy);
    if (dist > 9) { e.windup = false; continue; }
    if (e.windup) { // the telegraphed strike lands only if you stayed in reach
      e.windup = false;
      if (dist === 1) hurt(s, ENEMY_KINDS[e.kind].dmg + (e.enraged ? 1 : 0), `The ${ENEMY_KINDS[e.kind].name} strikes`);
      else say(s, `The ${ENEMY_KINDS[e.kind].name} lunges at empty air — you read the tell.`);
      continue;
    }
    if (dist === 1) { e.windup = true; say(s, `The ${ENEMY_KINDS[e.kind].name} winds up (!) — move, brace (B) or shove (F).`); continue; }
    const stepX = Math.sign(dx), stepY = Math.sign(dy);
    const tries = Math.abs(dx) >= Math.abs(dy) ? [[stepX, 0], [0, stepY]] : [[0, stepY], [stepX, 0]];
    for (const [mx, my] of tries) {
      const nx = e.x + mx, ny = e.y + my;
      if ((mx || my) && passable(s, nx, ny) && !foeAt(s, nx, ny) && !(nx === s.x && ny === s.y)) { e.x = nx; e.y = ny; break; }
    }
    if (tile(s, e.x, e.y) === '^') damageFoe(s, e, 2, 'scree');
  }
  // Wind Ridge weather: a gust every 4th turn shoves the uncloaked.
  if (regionAt(s.x, s.y) === 5 && s.turn % 4 === 0 && !s.gear.has('cloak') && s.phase !== 'dead') {
    if (passable(s, s.x - 1, s.y) && !foeAt(s, s.x - 1, s.y)) { s.x -= 1; say(s, 'A ridge gust shoves you west. A Lead Cloak would anchor you.'); }
  }
}
function damageFoe(s, e, n, how) {
  e.hp -= n;
  if (e.hp <= 0) {
    e.alive = false;
    say(s, `The ${ENEMY_KINDS[e.kind].name} falls (${how}).`);
    if (e.kind === 'B' && s.phase === 'out') finishQuest(s, 'The Beast flees over the ridge, driven out of the pass!');
  } else say(s, `You hit the ${ENEMY_KINDS[e.kind].name} (${how}, ${e.hp} HP left).`);
}
export function act(s, action) {
  if (s.phase === 'dead' || s.phase === 'won') return s;
  s.turn += 1;
  const wasBraced = s.braced; s.braced = false;
  if (action.type === 'brace') { s.braced = true; s.stamina = Math.min(6, s.stamina + 2); say(s, 'You brace behind your pack. Next hit is halved.'); }
  else if (action.type === 'wait') say(s, 'You wait, listening to the bells.');
  else if (action.type === 'throw') {
    if (s.pebbles <= 0) say(s, 'No pebbles left.');
    else {
      s.pebbles -= 1;
      const near = s.world.enemies.filter((e) => e.alive && Math.abs(e.x - s.x) + Math.abs(e.y - s.y) <= 5)
        .sort((a, b) => (Math.abs(a.x - s.x) + Math.abs(a.y - s.y)) - (Math.abs(b.x - s.x) + Math.abs(b.y - s.y)))[0];
      if (near) damageFoe(s, near, 2, 'thrown stone'); else say(s, 'The stone clatters into the dark.');
    }
  } else if (action.type === 'move' || action.type === 'shove') {
    const nx = s.x + action.dx, ny = s.y + action.dy;
    const foe = foeAt(s, nx, ny);
    if (action.type === 'shove') {
      if (!foe) say(s, 'Nothing there to shove.');
      else if (s.stamina < 2) say(s, 'Too winded to shove (brace or wait to recover).');
      else {
        s.stamina -= 2;
        const px = nx + action.dx, py = ny + action.dy;
        if (tile(s, px, py) === ':' || tile(s, px, py) === '^') { foe.x = px; foe.y = py; damageFoe(s, foe, 4, 'shoved onto sharp ground'); }
        else if (passable(s, px, py) && !foeAt(s, px, py)) { foe.x = px; foe.y = py; foe.windup = false; say(s, `You shove the ${ENEMY_KINDS[foe.kind].name} back and break its windup.`); }
        else damageFoe(s, foe, 1, 'slammed into rock');
      }
    } else if (foe) damageFoe(s, foe, 2 + (s.gear.has('hammer') ? 1 : 0), 'bump attack');
    else if (tile(s, nx, ny) === '%' && s.gear.has('hammer')) { s.world.tiles[ny][nx] = '.'; say(s, 'The Bell Hammer cracks the wall open.'); }
    else if (passable(s, nx, ny)) {
      s.x = nx; s.y = ny;
      if (tile(s, nx, ny) === '~' && !s.gear.has('crampons') && passable(s, nx + action.dx, ny + action.dy) && !foeAt(s, nx + action.dx, ny + action.dy)) {
        s.x += action.dx; s.y += action.dy; say(s, 'You slide on the ice!');
      }
      afterMove(s);
    } else say(s, tile(s, nx, ny) === '=' ? 'The rope line sways: you need the Fixed Rope to cross.' : 'Blocked.');
  }
  s.stamina = Math.min(6, s.stamina + (wasBraced ? 0 : 0) + 0); // stamina returns via brace/wait only
  if (action.type === 'wait') s.stamina = Math.min(6, s.stamina + 2);
  if (s.phase !== 'dead' && s.phase !== 'won') enemyTurn(s);
  return s;
}
