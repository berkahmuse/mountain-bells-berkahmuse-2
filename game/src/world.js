// World generation: a seeded pass of nine connected regions (3x3), one quest, one true clue.
import { makeRng } from './rng.js';
import { REGION_NAMES, REGION_HAZARD, QUESTS, ENEMY_KINDS } from './regions.js';

export const W = 45, H = 27, RW = 15, RH = 9; // map size; region size
export const regionAt = (x, y) => Math.floor(y / RH) * 3 + Math.floor(x / RW); // 0..8

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const tiles = Array.from({ length: H }, () => Array(W).fill('#'));
  const centers = [];
  // Carve each region as a rough cavern room around its centre.
  for (let r = 0; r < 9; r++) {
    const ox = (r % 3) * RW, oy = Math.floor(r / 3) * RH;
    const cx = ox + 7, cy = oy + 4;
    centers.push({ x: cx, y: cy });
    for (let y = oy + 1; y < oy + RH - 1; y++)
      for (let x = ox + 1; x < ox + RW - 1; x++) {
        const d = Math.abs(x - cx) / 6.4 + Math.abs(y - cy) / 3.4;
        if (d < 1 || (d < 1.25 && rng.chance(0.55))) tiles[y][x] = '.';
      }
    tiles[cy][cx] = '.';
  }
  // Connect neighbouring regions with bent corridors so all nine are reachable.
  const corridor = (a, b) => {
    let { x, y } = a;
    while (x !== b.x) { tiles[y][x] = '.'; x += Math.sign(b.x - x); }
    while (y !== b.y) { tiles[y][x] = '.'; y += Math.sign(b.y - y); }
    tiles[y][x] = '.';
  };
  for (let r = 0; r < 9; r++) {
    if (r % 3 < 2) corridor(centers[r], centers[r + 1]);
    if (r < 6) corridor(centers[r], centers[r + 3]);
  }
  const freeIn = (r) => {
    const ox = (r % 3) * RW, oy = Math.floor(r / 3) * RH;
    for (let tries = 0; tries < 200; tries++) {
      const x = ox + rng.range(2, RW - 3), y = oy + rng.range(1, RH - 2);
      if (tiles[y][x] === '.') return { x, y };
    }
    return centers[r];
  };
  // Signature hazards painted into their regions.
  const paint = (r, glyph, n) => { for (let i = 0; i < n; i++) { const p = freeIn(r); tiles[p.y][p.x] = glyph; } };
  paint(2, '~', 26);            // Frozen Tarn: ice
  paint(3, '^', 12);            // Goat Ledge: scree (hurts, shove foes onto it)
  paint(4, ',', 16);            // Bell Chapel: curse-mist grass
  paint(6, '.', 0);             // Black Cave: darkness is a sight rule, not a tile
  // Scree Chasm: a vertical crack across region 8 with one rope line.
  const chasmX = RW + 7; // region 8 spans x 15..29
  for (let y = 2 * RH; y < H; y++) if (tiles[y][chasmX] !== '#') tiles[y][chasmX] = ':';
  tiles[centers[7].y][chasmX] = '='; // the rope line crossing
  // A cracked shortcut wall between Bell Chapel and Summit Shrine.
  const crack = { x: centers[4].x + 3, y: centers[4].y + 4 };
  tiles[crack.y][crack.x] = '%';
  // Trees and boulders for legibility.
  paint(1, 'T', 10); paint(0, 'T', 5); paint(5, '^', 6);

  const quest = QUESTS[seed % 3];
  const start = { x: 2, y: centers[0].y };
  tiles[start.y][start.x] = '.';
  tiles[start.y][1] = '<'; // west gate: leave here once the quest is done
  const shrine = { ...centers[8] };
  tiles[shrine.y][shrine.x] = '*';
  // Gear is seeded into earlier regions so each find opens a later danger.
  const gearSpots = [
    ['crampons', 1], ['lantern', 3], ['rope', 4], ['cloak', 2], ['hammer', 5],
    ['salve', 1], ['salve', 6], ['salve', 7],
  ].map(([id, r]) => ({ id, ...freeIn(r), taken: false }));
  // Enemies thicken toward the summit; the Beast waits there on a beast seed.
  const enemies = [];
  const kindsByRegion = [[], ['w'], ['w'], ['g'], ['W'], ['g', 'w'], ['W'], ['g'], ['W']];
  for (let r = 1; r < 9; r++) {
    const n = r === 8 ? 1 : 1 + (r > 4 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const kind = rng.pick(kindsByRegion[r]);
      enemies.push({ kind, ...freeIn(r), hp: ENEMY_KINDS[kind].hp, windup: false, alive: true });
    }
  }
  if (quest.id === 'beast')
    enemies.push({ kind: 'B', x: shrine.x - 2, y: shrine.y, hp: ENEMY_KINDS.B.hp, windup: false, alive: true });
  // The true clue: a signpost in region 1 naming the quest and where its answer lies.
  const clueByQuest = {
    relic: 'Signpost: "The Sun Bell hangs in region 9, Summit Shrine. Crampons first: the Tarn (3) bites bare boots."',
    curse: 'Signpost: "The curse bell is in region 9. Only the Bell Hammer (found on Wind Ridge, 6) rings it true."',
    beast: 'Signpost: "The Beast lairs in region 9. It fears scree (^): shove it (F) onto sharp ground."',
  };
  return {
    seed, tiles, centers, quest, start, shrine, gearSpots, enemies,
    clue: clueByQuest[quest.id], crack, chasmX,
    regionName: (r) => REGION_NAMES[r], hazard: (r) => REGION_HAZARD[r],
  };
}
