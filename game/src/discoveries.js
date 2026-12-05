// Discoveries: what a survey finds is written on the world itself (its
// `finding`, in world.js). This file applies what the finding DOES — the
// trait effects that change the next move — and works out the derelict.
import { CONFIG } from "./config.js";

// Apply a slow survey of `planet`: full data, plus its trait.
// Mutates the ship and the world; returns { data, note } for the log.
export function applySurvey(ship, world, planet) {
  const data = planet.flownBy
    ? Math.round(planet.data * (1 - CONFIG.flybyShare))
    : planet.data;
  ship.data += data;
  let note = "";
  if (planet.trait === "resin") {
    ship.hull = Math.min(CONFIG.maxHull, ship.hull + CONFIG.gardenHull);
    note = `+${CONFIG.gardenHull} hull`;
  } else if (planet.trait === "scoop" && !planet.scooped) {
    planet.scooped = true;
    ship.fuel = Math.min(CONFIG.maxFuel, ship.fuel + CONFIG.gasRefuel);
    note = `+${CONFIG.gasRefuel} fuel scooped`;
  } else if (planet.trait === "relay") {
    const beacon = world.planets.find((p) => p.type === "beacon");
    if (beacon && beacon.hidden) {
      beacon.hidden = false;
      beacon.revealed = true;
      note = "the Beacon is on the chart";
    }
  } else if (planet.trait === "vent") {
    const bloom = world.blooms.find((b) => !b.spent);
    if (bloom) {
      bloom.x = planet.x + 190;
      bloom.y = planet.y + 130;
      note = "a fuel bloom surfaces nearby";
    }
  } else if (planet.trait === "echo") {
    world.scanBoost = true;
    note = "the next scan reaches farther";
  } else if (planet.trait === "beacon") {
    note = "sector banked";
  }
  return { data, note };
}

// A flyby: a fast pass that charts part of a world without stopping.
// Returns the data charted (40% of the world's value).
export function applyFlyby(ship, planet) {
  const data = Math.round(planet.data * CONFIG.flybyShare);
  ship.data += data;
  return data;
}

// The derelict's split hold: one charge. Boarding costs fuel (the caller
// spends it) and retrieves the hold's chart archive; if the hull is hurt,
// the crew also spends the hold's patch kit on the Mothlight.
export function derelictSalvage(ship) {
  ship.data += CONFIG.derelictData;
  let note = `+${CONFIG.derelictData} data`;
  if (ship.hull < CONFIG.maxHull) {
    ship.hull = Math.min(CONFIG.maxHull, ship.hull + CONFIG.derelictPatchHull);
    note += ` · +${CONFIG.derelictPatchHull} hull patch`;
  }
  return {
    text: "The split hold gives up a lost expedition's chart archive — and a patch kit, still sealed.",
    note,
  };
}
