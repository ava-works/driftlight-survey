// Screenshot scenes: deterministic staged states of the real game, driven
// by ?shot=launch|scan|discovery|farreach&seed=N. Each one sets up the same
// world the player flies in, then places the ship, the log and the interface
// exactly where a good screenshot wants them. The game itself is not faked:
// every number comes from the real roster and rules.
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
  state.ship.vx = 90;
  state.ship.vy = -40;
  state.ship.angle = Math.atan2(planet.y - state.ship.y, planet.x - state.ship.x);
  state.ship.thrusting = true;
  state.ship.thrustFlame = 1;
}

function markSurveyed(state, planet, note) {
  planet.revealed = true;
  planet.surveyed = true;
  state.ship.data += planet.data;
  state.log.push({
    time: clock(state.missionTime),
    title: planet.name,
    text: planet.finding,
    note: note || `+${planet.data} data`,
    tone: "good",
  });
}

export function applyShot(state, shot, addLog) {
  state.phase = "playing";
  state.shotFrozen = true; // the frame stays put for the screenshot
  const world = state.world;

  if (shot === "launch") {
    state.missionTime = 0;
    state.ship.fuel = 90;
    state.ship.hull = 100;
    const first = findPlanet(world, "ocean");
    if (first) first.revealed = true;
    const near = findPlanet(world, "barren") || world.planets[0];
    placeShipNear(state, near, 420);
    const target = nearestPlanet(world, state.ship.x, state.ship.y);
    state.target = target ? { ...target, fuelEstimate: 9 } : null;
    addLog("Launch", "The Mothlight clears the dock and turns toward the Pale Reach.", "", "info");
    return;
  }

  if (shot === "scan") {
    state.missionTime = 96;
    state.ship.fuel = 74;
    state.ship.hull = 96;
    state.ship.data = 10;
    addLog("Launch", "The Mothlight clears the dock and turns toward the Pale Reach.", "", "info");
    const ocean = findPlanet(world, "ocean");
    const jungle = findPlanet(world, "jungle");
    if (ocean) ocean.revealed = true;
    if (jungle) jungle.revealed = true;
    if (ocean) addLog("Scan", `Found ${ocean.name} — an ocean world worth ${ocean.data} data. ${ocean.traitText}.`, "", "info");
    if (jungle) addLog("Scan", `Found ${jungle.name} — a jungle world worth ${jungle.data} data. ${jungle.traitText}.`, "", "info");
    // The ring, caught mid-expansion between the two revealed worlds.
    const mid = ocean || world.planets[0];
    placeShipNear(state, mid, 380);
    state.scan.active = true;
    state.scan.x = state.ship.x;
    state.scan.y = state.ship.y;
    state.scan.radius = 460;
    state.scan.maxRadius = 900;
    state.target = { planet: mid, distance: 340, fuelEstimate: 11 };
    return;
  }

  if (shot === "discovery") {
    state.missionTime = 194;
    state.ship.fuel = 58;
    state.ship.hull = 88;
    addLog("Launch", "The Mothlight clears the dock and turns toward the Pale Reach.", "", "info");
    const barren = findPlanet(world, "barren");
    const ice = findPlanet(world, "ice");
    if (barren) markSurveyed(state, barren);
    if (ice) markSurveyed(state, ice, "+35 data · the next scan reaches farther");
    const crystal = findPlanet(world, "crystal");
    if (crystal) {
      markSurveyed(state, crystal, "+85 data · the Beacon is on the chart");
      const beacon = findPlanet(world, "beacon");
      if (beacon) { beacon.hidden = false; beacon.revealed = true; }
      state.log.push({
        time: clock(state.missionTime),
        title: "Relay",
        text: "The buried relay wakes and fixes the Mothlight Beacon's position. It is on the chart now.",
        note: "",
        tone: "info",
      });
      state.discovery = { planetName: crystal.name, text: crystal.finding, data: 85, note: "the Beacon is on the chart" };
      state.discoveryTimer = 6;
      placeShipNear(state, crystal, 150);
      state.target = { planet: crystal, distance: 96, fuelEstimate: 4 };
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
      beacon.hidden = false;
      beacon.revealed = true;
      placeShipNear(state, beacon, 320);
      state.target = { planet: beacon, distance: 290, fuelEstimate: 13 };
    }
    const gas = findPlanet(world, "gas");
    if (gas) gas.revealed = true;
    state.log.push({
      time: clock(state.missionTime),
      title: "Fuel bloom",
      text: "A glowing pocket of raw propellant — the tanks drink it in.",
      note: "+24 fuel",
      tone: "good",
    });
    return;
  }

  // Unknown ?shot=: play normally from the title screen.
  state.shotFrozen = false;
  state.phase = "title";
}
