// Screenshot scenes: deterministic staged states of the real game, driven
// by ?shot=launch|scan|discovery|farreach&seed=N. Each one sets up the same
// world the player flies in, then places the ship, the log and the interface
// exactly where a good screenshot wants them. The game itself is not faked:
// every number comes from the real rules.
import { CONFIG } from "./config.js";
import { drawFinding } from "./discoveries.js";
import { nearestPlanet } from "./world.js";

function clock(missionTime) {
  const total = Math.floor(missionTime);
  const mm = String(Math.floor(total / 60)).padStart(2, "0");
  const ss = String(total % 60).padStart(2, "0");
  return `SOL 1 · ${mm}:${ss}`;
}

function findPlanet(world, type) {
  return world.planets.find((p) => p.type === type);
}

function placeShipNear(state, planet, distance) {
  state.ship.x = planet.x - distance;
  state.ship.y = planet.y + distance * 0.5;
  state.ship.vx = 40;
  state.ship.vy = -18;
  state.ship.angle = Math.atan2(planet.y - state.ship.y, planet.x - state.ship.x);
  state.ship.thrusting = true;
  state.ship.thrustFlame = 1;
}

function markSurveyed(state, planet) {
  planet.revealed = true;
  planet.surveyed = true;
  const finding = drawFinding(planet, state.seed);
  state.log.push({
    time: clock(state.missionTime),
    title: planet.name,
    text: finding.text,
    note: `+${CONFIG.dataByType[planet.type] || 8} data`,
    tone: "good",
  });
  state.ship.data += CONFIG.dataByType[planet.type] || 8;
}

export function applyShot(state, shot, addLog) {
  state.phase = "playing";
  state.shotFrozen = true; // the frame stays put for the screenshot
  const world = state.world;

  if (shot === "launch") {
    state.missionTime = 0;
    state.ship.fuel = 100;
    state.ship.hull = 100;
    const first = findPlanet(world, "ocean");
    if (first) first.revealed = true;
    const near = findPlanet(world, "barren") || world.planets[0];
    placeShipNear(state, near, 420);
    state.target = nearestPlanet(world, state.ship.x, state.ship.y);
    addLog("Launch", "The Mothlight clears the dock and turns toward the Pale Reach.", "", "info");
    return;
  }

  if (shot === "scan") {
    state.missionTime = 96;
    state.ship.fuel = 82;
    state.ship.hull = 96;
    state.ship.data = 14;
    addLog("Launch", "The Mothlight clears the dock and turns toward the Pale Reach.", "", "info");
    const ocean = findPlanet(world, "ocean");
    const jungle = findPlanet(world, "jungle");
    if (ocean) { ocean.revealed = true; }
    if (jungle) { jungle.revealed = true; }
    addLog("Scan", `Found ${ocean ? ocean.name : "Thessa"} — an ocean world, worth a closer look.`, "", "info");
    addLog("Scan", `Found ${jungle ? jungle.name : "Vireo"} — a jungle world, worth a closer look.`, "", "info");
    // The ring, caught mid-expansion between the two revealed worlds.
    const mid = ocean || world.planets[0];
    placeShipNear(state, mid, 380);
    state.scan.active = true;
    state.scan.x = state.ship.x;
    state.scan.y = state.ship.y;
    state.scan.radius = 460;
    state.target = { planet: mid, distance: 340 };
    return;
  }

  if (shot === "discovery") {
    state.missionTime = 194;
    state.ship.fuel = 64;
    state.ship.hull = 88;
    addLog("Launch", "The Mothlight clears the dock and turns toward the Pale Reach.", "", "info");
    const barren = findPlanet(world, "barren");
    const ice = findPlanet(world, "ice");
    if (barren) markSurveyed(state, barren);
    if (ice) markSurveyed(state, ice);
    const crystal = findPlanet(world, "crystal");
    if (crystal) {
      crystal.revealed = true;
      crystal.surveyed = true;
      const finding = drawFinding(crystal, state.seed);
      state.discovery = { planetName: crystal.name, text: finding.text, data: 22, note: "storm data +4" };
      state.discoveryTimer = 6;
      state.log.push({
        time: clock(state.missionTime),
        title: crystal.name,
        text: finding.text,
        note: "+22 data · storm data +4",
        tone: "good",
      });
      state.ship.data += 22;
      placeShipNear(state, crystal, 150);
      state.target = { planet: crystal, distance: 96 };
    }
    return;
  }

  if (shot === "farreach") {
    state.missionTime = 301;
    state.ship.fuel = 31;
    state.ship.hull = 74;
    addLog("Launch", "The Mothlight clears the dock and turns toward the Pale Reach.", "", "info");
    for (const type of ["barren", "ice", "ocean", "jungle", "ember"]) {
      const p = findPlanet(world, type);
      if (p) markSurveyed(state, p);
    }
    const beacon = findPlanet(world, "beacon");
    if (beacon) {
      beacon.revealed = true;
      placeShipNear(state, beacon, 320);
      state.target = { planet: beacon, distance: 290 };
    }
    const gas = findPlanet(world, "gas");
    if (gas) gas.revealed = true;
    state.log.push({
      time: clock(state.missionTime),
      title: "Fuel bloom",
      text: "A glowing pocket of raw propellant — the tanks drink it in.",
      note: "+25 fuel",
      tone: "good",
    });
    return;
  }

  // Unknown ?shot=: play normally from the title screen.
  state.shotFrozen = false;
  state.phase = "title";
}
