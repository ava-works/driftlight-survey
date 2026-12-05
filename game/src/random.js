// Seeded randomness and the name banks. Every sector is generated from one
// seed so a screenshot scene (shots.js) can replay the exact same sky.
export function makeRng(seed) {
  let state = seed >>> 0;
  if (state === 0) state = 0x9e3779b9;
  return function next() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function range(rng, min, max) {
  return min + rng() * (max - min);
}

// Original names for this game only — no names borrowed from other games.
export const STAR_NAMES = [
  "Aureline",
  "Kestrel's Lantern",
  "Vesper",
  "The Widow Star",
  "Halcyon",
  "Ember Crown",
];

export const WORLD_NAMES = [
  "Vireo",
  "Callow",
  "Thessa",
  "Ilmar",
  "Pyrra",
  "Cindral",
  "Halvorn",
  "Sable",
  "Ondine",
  "Marlow",
  "Tessell",
  "Briar",
  "Nerys",
  "Quill",
  "Sorrel",
  "Vanthe",
];

export const BEACON_NAMES = [
  "The Mothlight Beacon",
  "The Long Relay",
  "The Pale Lantern",
  "The First Signal",
];
