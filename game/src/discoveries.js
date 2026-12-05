// Discoveries: what a survey finds, and what it does to the ship.
// Each planet type has several findings; one is drawn at survey time.
// Every finding is original to this game.
import { CONFIG } from "./config.js";
import { makeRng } from "./random.js";

const FINDINGS = {
  barren: [
    { text: "Glass dunes that sing at dawn — the wind plays the sand like strings.", effect: "data" },
    { text: "A field of black monoliths, each one etched with a star map nobody made.", effect: "data" },
    { text: "Fossil seashells in dry rock, a mile above any sea that ever was.", effect: "data" },
  ],
  ice: [
    { text: "A frozen ocean with a city of bubbles locked a kilometre down.", effect: "data" },
    { text: "Ice caves that hum when the aurora passes overhead.", effect: "data" },
    { text: "A warm vent in the ice — something below is still alive and curious.", effect: "garden" },
  ],
  ocean: [
    { text: "Bioluminescent tides spelling out a repeating pattern. A greeting?", effect: "data" },
    { text: "A drowned archive: a library sealed in glass on the ocean floor.", effect: "data" },
    { text: "Floating kelp rafts as wide as cities, drifting in slow formation.", effect: "garden" },
  ],
  jungle: [
    { text: "Trees that grow in spirals, all leaning toward the same empty point in the sky.", effect: "garden" },
    { text: "A canopy chorus — birds answering each other in perfect fourths.", effect: "data" },
    { text: "Fruit that glows when picked. The crew eats well tonight.", effect: "garden" },
  ],
  ember: [
    { text: "Lava rivers running uphill, pulled by a magnetic heart.", effect: "data" },
    { text: "Ash that falls upward, back into the sky it came from.", effect: "storm" },
    { text: "A obsidian plain, still warm, stamped with footprints ten metres long.", effect: "data" },
  ],
  crystal: [
    { text: "A crystal forest that replays the last sound it heard, forever.", effect: "data" },
    { text: "Prisms focusing starlight into a single burning point — a natural lens.", effect: "data" },
    { text: "Singing shards: tap one and the whole valley answers in harmony.", effect: "storm" },
  ],
  gas: [
    { text: "Storm bands of gold and rust, wide enough to swallow a moon.", effect: "fuel" },
    { text: "A floating island of ice inside the storm, held up by wind alone.", effect: "fuel" },
    { text: "Lightning that writes the same shape, over and over, in the clouds.", effect: "fuel" },
  ],
  beacon: [
    { text: "The Mothlight Beacon: an ancient relay, still broadcasting a welcome.", effect: "beacon" },
    { text: "The relay's last log: 'We charted it all. The rest is yours.'", effect: "beacon" },
  ],
};

// Draw a finding for a planet. Returns { text, effect, bonusData }.
export function drawFinding(planet, seed) {
  const list = FINDINGS[planet.type] || FINDINGS.barren;
  const rng = makeRng(seed + planet.x + Math.floor(planet.y));
  const finding = list[Math.floor(rng() * list.length)];
  return { text: finding.text, effect: finding.effect, bonusData: 0 };
}

// Apply a finding's gameplay effect to the ship. Returns a short note.
export function applyFinding(ship, planet, finding) {
  const base = CONFIG.dataByType[planet.type] || 8;
  let note = "";
  let data = base;
  if (finding.effect === "fuel" || planet.type === "gas") {
    // Gas giants are the sector's fuel stations.
    const gained = planet.type === "gas" ? CONFIG.gasRefuel : CONFIG.bloomFuel;
    ship.fuel = Math.min(CONFIG.maxFuel, ship.fuel + gained);
    note = `+${gained} fuel`;
  } else if (finding.effect === "garden") {
    ship.hull = Math.min(CONFIG.maxHull, ship.hull + CONFIG.gardenHull);
    note = `+${CONFIG.gardenHull} hull`;
  } else if (finding.effect === "storm") {
    data += 4;
    note = "storm data +4";
  } else if (finding.effect === "beacon") {
    data = base;
    note = "sector charted";
  }
  ship.data += data;
  return { data, note };
}

// The derelict: a gamble. Half the time a rich salvage, half the time a
// hull-scraping tangle of debris. The caller decides the outcome by seed.
export function derelictOutcome(seed) {
  const rng = makeRng(seed * 31 + 7);
  if (rng() < 0.5) {
    return {
      text: "The derelict's log core is intact — a whole lost expedition's charts.",
      data: 18, hull: 0, note: "+18 data",
    };
  }
  return {
    text: "The derelict's hull gives way as you dock — debris rakes the Mothlight.",
    data: 6, hull: -CONFIG.derelictHullRisk, note: `-${CONFIG.derelictHullRisk} hull, +6 data`,
  };
}
