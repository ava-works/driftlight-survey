// Sector generation: the star, the eight named worlds of the Pale Reach,
// the asteroid field, fuel blooms and a derelict. The worlds themselves are
// a fixed roster — same names, types, traits and data every sector — while
// the seed decides where they sit and what the sky around them looks like.
import { CONFIG } from "./config.js";
import { makeRng, pick, range, STAR_NAMES } from "./random.js";

// Look of each planet type: the colours the renderer paints it with.
export const PLANET_STYLE = {
  barren: { base: "#8a7a63", light: "#c9b48f", dark: "#4a3f30", glow: "#6b5b45" },
  ice: { base: "#a8d4e6", light: "#e8f6ff", dark: "#5d8aa5", glow: "#7fb8d4" },
  ocean: { base: "#2a7fa8", light: "#7fd0e8", dark: "#123c55", glow: "#2f9ec7" },
  jungle: { base: "#3f8f4f", light: "#8fd08a", dark: "#1d4d2a", glow: "#4fae62" },
  ember: { base: "#c8552a", light: "#ff9a55", dark: "#6e2410", glow: "#e86a2f" },
  crystal: { base: "#9a7fe0", light: "#d9c8ff", dark: "#4d3485", glow: "#a98ef0" },
  gas: { base: "#d8b06a", light: "#f4dc9e", dark: "#8a6a2e", glow: "#d9b76e" },
  beacon: { base: "#e8e4d2", light: "#ffffff", dark: "#8f8a72", glow: "#ffe9a8" },
};

// The roster. `zone` is near (cheap to reach, modest data) or far (costly,
// rich). `trait` is what a slow survey triggers; `finding` is what the
// survey log records. All names and findings are original to this game.
export const ROSTER = [
  { name: "Tavren Silt", type: "barren", zone: "near", data: 25, trait: "broad",
    traitText: "Broad approach — the flyby band is half again as wide",
    finding: "Dust lifts from the flats in sheets thin enough to see the stars through." },
  { name: "Nivren Lace", type: "ice", zone: "near", data: 35, trait: "echo",
    traitText: "Echoing rime — the next scan reaches half again as far",
    finding: "A crack beneath the ice echoes back from the opposite pole." },
  { name: "Orvessa Mere", type: "ocean", zone: "near", data: 45, trait: "vent",
    traitText: "Vent plume — a fuel bloom surfaces nearby",
    finding: "A warm current carries beads of fuel that burn blue on the surface." },
  { name: "Istral Loom", type: "jungle", zone: "near", data: 55, trait: "resin",
    traitText: "Resin canopy — the sap seals the hull (+24 hull)",
    finding: "Copper-coloured sap threads itself across a split in the Mothlight's hull." },
  { name: "Vey Sinterwake", type: "ember", zone: "far", data: 75, trait: "storm",
    traitText: "Ash front — survey in the storm and it costs dear",
    finding: "Lightning stitches the ash into a bright seam from pole to pole." },
  { name: "Kelveth Chime", type: "crystal", zone: "far", data: 85, trait: "relay",
    traitText: "Buried relay — surveying it locates the Mothlight Beacon",
    finding: "A buried spire rings three times as the Mothlight passes overhead." },
  { name: "Ulnara Bell", type: "gas", zone: "far", data: 40, trait: "scoop",
    traitText: "Scoop band — the first survey scoops +30 fuel",
    finding: "A pale gap in the clouds reveals a river of violet gas." },
  { name: "Sovrel Spindle", type: "beacon", zone: "beacon", data: 25, trait: "beacon",
    traitText: "The Mothlight Beacon — survey it to bank the sector",
    finding: "The dark face blinks back in the Mothlight's launch cadence." },
];

export function createWorld(seed) {
  const rng = makeRng(seed);
  const starName = pick(rng, STAR_NAMES);

  // Starfield: three depths of stars for parallax.
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({
      x: rng() * CONFIG.worldWidth,
      y: rng() * CONFIG.worldHeight,
      depth: 0.2 + rng() * 0.8,
      size: 0.6 + rng() * 1.8,
      twinkle: rng() * Math.PI * 2,
    });
  }
  // Nebula washes: big soft colour patches behind everything.
  const nebulae = [];
  const nebulaColours = ["#1b2f5e", "#3d1f4d", "#123f3a", "#4d2a1a"];
  for (let i = 0; i < 7; i++) {
    nebulae.push({
      x: rng() * CONFIG.worldWidth,
      y: rng() * CONFIG.worldHeight,
      radius: range(rng, 320, 640),
      colour: nebulaColours[i % nebulaColours.length],
    });
  }

  // Place the roster: near worlds in the home half, far worlds beyond, and
  // the Beacon hidden in the far corner until the relay finds it.
  const nearSpots = [
    [500, 1100, 500, 1000], [1300, 2000, 400, 900], [600, 1200, 1300, 1900], [1500, 2200, 1200, 1800],
  ];
  const farSpots = [
    [2300, 2900, 500, 1000], [2400, 3000, 1300, 1900], [1400, 2000, 1800, 2100],
  ];
  const planets = [];
  function place(entry, spot, radius) {
    for (let attempt = 0; attempt < 40; attempt++) {
      const x = range(rng, spot[0], spot[1]);
      const y = range(rng, spot[2], spot[3]);
      const clear = planets.every((p) => Math.hypot(p.x - x, p.y - y) > p.radius + radius + 260);
      if (clear) {
        planets.push({
          ...entry, x, y, radius,
          revealed: false, surveyed: false, flownBy: false,
          hidden: entry.type === "beacon",
          storm: entry.type === "ember",
          stormPhase: rng() * Math.PI * 2,
          angle: rng() * Math.PI * 2,
          scooped: false,
        });
        return;
      }
    }
  }
  ROSTER.filter((e) => e.zone === "near").forEach((entry, i) => place(entry, nearSpots[i], range(rng, 42, 58)));
  ROSTER.filter((e) => e.zone === "far").forEach((entry, i) => place(entry, farSpots[i], range(rng, 50, 66)));
  ROSTER.filter((e) => e.zone === "beacon").forEach((entry) => {
    planets.push({
      ...entry, x: 3120, y: 300, radius: 58,
      revealed: false, surveyed: false, flownBy: false, hidden: true,
      storm: false, stormPhase: 0, angle: 0, scooped: false,
    });
  });

  // Asteroids: drifting rocks, mostly between the near and far worlds.
  const asteroids = [];
  for (let i = 0; i < 46; i++) {
    asteroids.push({
      x: range(rng, 120, CONFIG.worldWidth - 120),
      y: range(rng, 120, CONFIG.worldHeight - 120),
      radius: range(rng, 9, 22),
      angle: rng() * Math.PI * 2,
      spin: range(rng, -0.4, 0.4),
      vx: range(rng, -8, 8),
      vy: range(rng, -8, 8),
      seed: rng() * 10,
    });
  }

  // Fuel blooms: glowing gas pockets that refill fuel when flown through.
  const blooms = [];
  for (let i = 0; i < 4; i++) {
    blooms.push({
      x: range(rng, 300, CONFIG.worldWidth - 300),
      y: range(rng, 300, CONFIG.worldHeight - 300),
      radius: 34,
      spent: false,
      phase: rng() * Math.PI * 2,
    });
  }

  // A derelict ship, adrift, waiting to be found by a scan.
  const derelict = {
    x: range(rng, 1800, 2800), y: range(rng, 1400, 2000),
    revealed: false, visited: false, angle: rng() * Math.PI * 2,
  };

  return {
    seed, starName, planets, stars, nebulae, asteroids, blooms, derelict,
    startX: 700, startY: 700,
  };
}

export function nearestPlanet(world, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const planet of world.planets) {
    if (planet.hidden) continue;
    const d = Math.hypot(planet.x - x, planet.y - y) - planet.radius;
    if (d < bestDist) { bestDist = d; best = planet; }
  }
  return best ? { planet: best, distance: bestDist } : null;
}

export function stormActive(planet, missionTime) {
  if (!planet.storm) return false;
  // A storm world is dangerous for roughly half its cycle.
  return Math.sin(missionTime * 0.25 + planet.stormPhase) > 0;
}

export function surveyedCount(world) {
  return world.planets.filter((p) => p.surveyed).length;
}

export function allSurveyed(world) {
  return world.planets.every((p) => p.surveyed);
}
