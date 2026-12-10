// Entry: keyboard turns, plus deterministic ?shot= scenes that stage real game states
// (cover / encounter choice / changed return / run end) for screenshots.
import { buildWorld } from './world.js';
import { newRun, act } from './rules.js';
import { draw } from './render.js';
import { seedFromUrl } from './rng.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
let seed = seedFromUrl();
let state = newRun(buildWorld(seed));

function revealAll(s) { for (let y = 0; y < 27; y++) for (let x = 0; x < 45; x++) s.seen.add(x + ',' + y); }
function giveGear(s, ids) { for (const id of ids) { s.gear.add(id); for (const g of s.world.gearSpots) if (g.id === id) g.taken = true; } }
function stageShot(name, s) {
  const w = s.world;
  if (name === 'cover') { // mid-climb in Bell Chapel with gear, foes and the clue on screen
    giveGear(s, ['crampons', 'lantern', 'cloak']);
    s.x = w.centers[4].x - 2; s.y = w.centers[4].y; s.turn = 41; s.hp = 16;
    s.log = ['Picked up Storm Lantern — see 7 tiles in the Black Cave.', 'A mist wraith winds up (!) — move, brace (B) or shove (F).'];
    const foe = w.enemies.find((e) => e.alive && e.kind === 'W') || w.enemies[0];
    foe.x = s.x + 1; foe.y = s.y; foe.windup = true;
    revealAll(s);
  } else if (name === 'encounter') { // the ordinary tactical choice, on Goat Ledge scree
    giveGear(s, ['crampons']);
    s.x = w.centers[3].x; s.y = w.centers[3].y; s.turn = 23; s.hp = 18; s.stamina = 6;
    const goat = w.enemies.find((e) => e.kind === 'g') || w.enemies[0];
    goat.x = s.x + 1; goat.y = s.y; goat.windup = true;
    w.tiles[s.y][s.x + 2] = '^';
    s.log = ['The ledge goat winds up (!) — step away, brace (B), or shove (F+Right) onto scree (^).'];
    revealAll(s);
  } else if (name === 'return') { // quest done: avalanche, flood, enraged foes on the way back
    giveGear(s, ['crampons', 'lantern', 'rope', 'cloak', 'hammer']);
    s.x = w.shrine.x - 3; s.y = w.shrine.y;
    act(s, { type: 'move', dx: 1, dy: 0 }); act(s, { type: 'move', dx: 1, dy: 0 }); act(s, { type: 'move', dx: 1, dy: 0 });
    if (s.phase === 'out') { // beast seed: the shrine step alone does not finish it
      const beast = w.enemies.find((e) => e.kind === 'B');
      if (beast) { beast.hp = 2; beast.x = s.x + 1; beast.y = s.y; act(s, { type: 'move', dx: 1, dy: 0 }); }
    }
    s.hp = Math.max(s.hp, 12); revealAll(s);
  } else if (name === 'end') { // death ends the run, outcome reported
    giveGear(s, ['crampons']);
    s.x = w.centers[6].x; s.y = w.centers[6].y; s.turn = 87; s.hp = 0; s.phase = 'dead';
    s.outcome = 'Died in region 7 (Black Cave) on turn 87. The pass keeps its bells.';
    s.log = ['The mist wraith strikes (-3 HP)', 'Darkness takes the lantern light.'];
    revealAll(s);
  }
  return s;
}
const shot = params.get('shot');
if (shot) state = stageShot(shot, state);
draw(ctx, state);
document.getElementById('status').textContent = state.world.quest.title;

let shoveArmed = false;
const DIRS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
addEventListener('keydown', (ev) => {
  const key = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
  if (key === 'r' && (state.phase === 'dead' || state.phase === 'won')) {
    seed = (seed * 1103515245 + 12345) >>> 0; state = newRun(buildWorld(seed)); draw(ctx, state); return;
  }
  if (key === 'f') { shoveArmed = true; return; }
  if (DIRS[key]) {
    ev.preventDefault();
    const [dx, dy] = DIRS[key];
    act(state, { type: shoveArmed ? 'shove' : 'move', dx, dy });
    shoveArmed = false;
  } else if (key === 'b') act(state, { type: 'brace' });
  else if (key === 't') act(state, { type: 'throw' });
  else if (key === '.' || key === ' ') act(state, { type: 'wait' });
  else return;
  draw(ctx, state);
});
