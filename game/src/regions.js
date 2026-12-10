// The nine regions of the pass, west gate to summit shrine, and the gear that gates them.
export const REGION_NAMES = [
  'Gate of First Snow', 'Pine Hollow', 'Frozen Tarn',
  'Goat Ledge', 'Bell Chapel', 'Wind Ridge',
  'Black Cave', 'Scree Chasm', 'Summit Shrine',
];
// Each region has one signature hazard; one piece of gear answers it.
export const REGION_HAZARD = [
  'none', 'wolves', 'ice', 'scree', 'curse-mist', 'wind', 'dark', 'chasm', 'shrine',
];
export const GEAR = {
  crampons: { glyph: 'c', name: 'Iron Crampons', answers: 'ice: cross the Frozen Tarn without sliding or bleeding' },
  lantern:  { glyph: 'L', name: 'Storm Lantern', answers: 'dark: see 7 tiles in the Black Cave instead of 2' },
  rope:     { glyph: 'r', name: 'Fixed Rope', answers: 'chasm: cross the Scree Chasm on the rope line' },
  cloak:    { glyph: 'k', name: 'Lead Cloak', answers: 'wind: the Wind Ridge cannot shove you' },
  hammer:   { glyph: 'h', name: 'Bell Hammer', answers: 'cracked walls break; curse bells ring true' },
  salve:    { glyph: '!', name: 'Pine Salve', answers: 'use with U: mend 6 HP' },
};
export const QUESTS = [
  { id: 'relic', title: 'Recover the Sun Bell',
    goal: 'Take the Sun Bell (*) from the Summit Shrine (region 9), then walk back to the west gate (<).' },
  { id: 'curse', title: 'Break the Ninth Curse',
    goal: 'Ring the curse bell (*) in the Summit Shrine with the Bell Hammer, then return to the west gate (<).' },
  { id: 'beast', title: 'Drive Out the Pass Beast',
    goal: 'Wound the Beast (B) at the Summit Shrine until it flees the pass, then return to the west gate (<).' },
];
export const ENEMY_KINDS = {
  w: { name: 'pass wolf', hp: 4, dmg: 2, speed: 1 },
  g: { name: 'ledge goat', hp: 5, dmg: 3, speed: 1 },
  W: { name: 'mist wraith', hp: 6, dmg: 3, speed: 1 },
  B: { name: 'the Pass Beast', hp: 14, dmg: 4, speed: 1 },
};
