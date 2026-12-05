// Sector generation: the star, the planets worth reaching, the asteroid
// field, fuel blooms and the far beacon world. One seed builds one sky.
import { CONFIG } from "./config.js";
import { makeRng, pick, range, STAR_NAMES, WORLD_NAMES, BEACON_NAMES } from "./random.js";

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

const NEAR_TYPES = ["barren", "ice", "ocean", "jungle"];
const FAR_TYPES = ["ember", "crystal", "gas", "ocean", "jungle"];

export function createWorld(seed) {
  const rng = makeRng(seed);
  const starName = pick(rng, STAR_NAMES);
  const beaconName = pick(rng, BEACON_NAMES);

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

  // Planets: four near worlds, three far worlds, and the beacon far away.
  const planets = [];
  const usedNames = new Set();
  function uniqueName() {
    let name = pick(rng, WORLD_NAMES);
    while (usedNames.has(name)) name = pick(rng, WORLD_NAMES);
    usedNames.add(name);
    return name;
  }
  function placePlanet(type, minX, maxX, minY, maxY, radius) {
    for (let attempt = 0; attempt < 40; attempt++) {
      const x = range(rng, minX, maxX);
      const y = range(rng, minY, maxY);
      const clear = planets.every((p) => Math.hypot(p.x - x, p.y - y) > p.radius + radius + 260);
      if (clear) {
        return { name: uniqueName(), type, x, y, radius, revealed: false, surveyed: false,
          storm: type === "ember" || type === "crystal" ? rng() < 0.45 : false,
          stormPhase: rng() * Math.PI * 2, angle: rng() * Math.PI * 2 };
      }
    }
    return null;
  }
  const nearSpots = [
    [500, 1100, 500, 1000], [1300, 2000, 400, 900], [600, 1200, 1300, 1900], [1500, 2200, 1200, 1800],
  ];
  NEAR_TYPES.forEach((type, i) => {
    const spot = nearSpots[i];
    const p = placePlanet(type, spot[0], spot[1], spot[2], spot[3], range(rng, 42, 58));
    if (p) planets.push(p);
  });
  const farSpots = [
    [2300, 2900, 500, 1000], [2400, 3000, 1300, 1900], [1400, 2000, 1800, 2100],
  ];
  FAR_TYPES.slice(0, 3).forEach((type, i) => {
    const spot = farSpots[i];
    const p = placePlanet(type, spot[0], spot[1], spot[2], spot[3], range(rng, 50, 66));
    if (p) planets.push(p);
  });
  // The beacon: the far world the whole sector points at.
  const beacon = {
    name: beaconName, type: "beacon", x: 3120, y: 300, radius: 58,
    revealed: false, surveyed: false, storm: false, stormPhase: 0, angle: 0,
  };
  planets.push(beacon);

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
