// Driftlight Survey — the game loop and the rules that hold it together:
// phases, scanning, the two ways to chart a world (a fast flyby or a slow
// survey), collisions, fuel blooms, the derelict, traits and endings.
import { CONFIG } from "./config.js";
import { createWorld, nearestPlanet, stormActive, allSurveyed } from "./world.js";
import { createShip, stepShip, damageHull, addFuel } from "./ship.js";
import { applySurvey, applyFlyby, derelictSalvage } from "./discoveries.js";
import { createScan, fireScan, stepScan } from "./scan.js";
import { createInput, clearEdgeTriggers } from "./input.js";
import { createAudio, playScan, playReveal, playDiscovery, playThud, playLowFuel } from "./audio.js";
import { render } from "./render.js";
import { applyShot } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");

function formatClock(missionTime) {
  const total = Math.floor(missionTime);
  const mm = String(Math.floor(total / 60)).padStart(2, "0");
  const ss = String(total % 60).padStart(2, "0");
  return `SOL 1 · ${mm}:${ss}`;
}

// Rough fuel to fly `distance` and stop there: accelerate half the way,
// brake half the way, at the ship's thrust and burn rate.
export function estimateFuel(distance) {
  const burnSeconds = 2 * Math.sqrt(Math.max(0, distance) / CONFIG.thrustAccel);
  return Math.round(burnSeconds * CONFIG.thrustFuelPerSecond);
}

function newGame(seed) {
  const world = createWorld(seed);
  return {
    seed,
    world,
    ship: createShip(world.startX, world.startY),
    scan: createScan(),
    audio: createAudio(),
    log: [],
    discovery: null,
    discoveryTimer: 0,
    missionTime: 0,
    phase: "title",
    endReason: null,
    timeBonus: 0,
    surveyProgress: 0,
    surveyAnchor: null,
    surveyPlanet: null,
    target: null,
    asteroidCooldown: 0,
    planetCooldown: 0,
    lowFuelWarned: false,
    shotFrozen: false,
    message: "",
  };
}

let state = newGame(7);

function addLog(title, text, note, tone) {
  state.log.push({ time: formatClock(state.missionTime), title, text, note: note || "", tone: tone || "info" });
  if (state.log.length > 40) state.log.shift();
}

function completeSector() {
  const left = Math.max(0, CONFIG.missionSeconds - state.missionTime);
  state.timeBonus = Math.min(CONFIG.timeBonusCap, Math.floor(left / 3));
  state.ship.data += state.timeBonus;
  state.phase = "complete";
  state.endReason = "complete";
}

function surveyPlanet(planet) {
  const storm = stormActive(planet, state.missionTime);
  const result = applySurvey(state.ship, state.world, planet);
  if (storm) {
    state.ship.fuel = Math.max(0, state.ship.fuel - CONFIG.stormSurveyFuel);
    damageHull(state.ship, CONFIG.stormHullDamage);
    result.note = (result.note ? result.note + " · " : "") + `storm −${CONFIG.stormSurveyFuel} fuel −${CONFIG.stormHullDamage} hull`;
  }
  planet.surveyed = true;
  state.discovery = { planetName: planet.name, text: planet.finding, data: result.data, note: result.note };
  state.discoveryTimer = 6;
  addLog(planet.name, planet.finding, `+${result.data} data${result.note ? ` · ${result.note}` : ""}`, storm ? "bad" : "good");
  if (planet.trait === "relay") {
    addLog("Relay", "The buried relay wakes and fixes the Mothlight Beacon's position. It is on the chart now.", "", "info");
  }
  playDiscovery(state.audio);
  statusEl.textContent = `Surveyed ${planet.name}. ${planet.finding}`;
  if (planet.type === "beacon" || allSurveyed(state.world)) completeSector();
}

function flybyPlanet(planet) {
  state.ship.fuel = Math.max(0, state.ship.fuel - CONFIG.flybyCost);
  const data = applyFlyby(state.ship, planet);
  planet.flownBy = true;
  state.discovery = {
    planetName: planet.name,
    text: `Flyby chart — a fast pass banks part of the survey. Come back slow for the rest, and for what ${planet.name} is hiding.`,
    data,
    note: "flyby · partial chart",
  };
  state.discoveryTimer = 4;
  addLog(planet.name, "A fast pass over the world — charts skimmed, trait still unknown.", `+${data} data · flyby`, "info");
  playReveal(state.audio);
}

function visitDerelict() {
  const derelict = state.world.derelict;
  derelict.visited = true;
  state.ship.fuel = Math.max(0, state.ship.fuel - CONFIG.derelictFuelCost);
  const salvage = derelictSalvage(state.ship);
  state.discovery = { planetName: "Derelict — The Wayward Star", text: salvage.text, data: CONFIG.derelictData, note: salvage.note };
  state.discoveryTimer = 6;
  addLog("Derelict", salvage.text, salvage.note, "good");
  playDiscovery(state.audio);
}

function step(dt) {
  const input = state.input;
  if (state.phase === "title") {
    if (input.startPressed || input.scanPressed) {
      state.phase = "playing";
      addLog("Launch", "The Mothlight clears the dock and turns toward the Pale Reach.", "", "info");
    }
    return;
  }
  if (state.phase === "complete" || state.phase === "stranded" || state.phase === "lost") {
    if (input.restartPressed) state = newGame(state.seed + 1);
    return;
  }
  if (state.shotFrozen) return;

  state.missionTime += dt;
  if (state.discoveryTimer > 0) {
    state.discoveryTimer -= dt;
    if (state.discoveryTimer <= 0) state.discovery = null;
  }
  if (state.asteroidCooldown > 0) state.asteroidCooldown -= dt;
  if (state.planetCooldown > 0) state.planetCooldown -= dt;

  // Scan. Nivren Lace's echo trait boosts exactly one pulse.
  if (input.scanPressed) {
    const boost = Boolean(state.world.scanBoost);
    if (fireScan(state.scan, state.ship, boost)) {
      if (boost) state.world.scanBoost = false;
      playScan(state.audio);
    }
  }
  const revealed = stepScan(state.scan, state.world, dt);
  for (const item of revealed) {
    if (item.kind === "planet") {
      const planet = state.world.planets.find((p) => p.name === item.name);
      addLog("Scan", `Found ${item.name} — a ${item.type} world worth ${planet ? planet.data : "?"} data. ${planet ? planet.traitText : ""}.`, "", "info");
    } else {
      addLog("Scan", "Found a derelict ship adrift — the Wayward Star. Fly close to board it.", "", "info");
    }
    playReveal(state.audio);
  }

  // Ship.
  stepShip(state.ship, input, dt);
  const speed = Math.hypot(state.ship.vx, state.ship.vy);

  // Fuel blooms.
  for (const bloom of state.world.blooms) {
    if (bloom.spent) continue;
    if (Math.hypot(bloom.x - state.ship.x, bloom.y - state.ship.y) < bloom.radius + 14) {
      bloom.spent = true;
      addFuel(state.ship, CONFIG.bloomFuel);
      addLog("Fuel bloom", "A glowing pocket of raw propellant — the tanks drink it in.", `+${CONFIG.bloomFuel} fuel`, "good");
      playReveal(state.audio);
    }
  }

  // Derelict boarding.
  const derelict = state.world.derelict;
  if (derelict.revealed && !derelict.visited && state.ship.fuel >= CONFIG.derelictFuelCost) {
    if (Math.hypot(derelict.x - state.ship.x, derelict.y - state.ship.y) < 70) visitDerelict();
  }

  // Asteroid collisions.
  for (const rock of state.world.asteroids) {
    const d = Math.hypot(rock.x - state.ship.x, rock.y - state.ship.y);
    if (d < rock.radius + 13 && state.asteroidCooldown <= 0) {
      state.asteroidCooldown = 0.9;
      damageHull(state.ship, CONFIG.asteroidDamage);
      playThud(state.audio);
      const nx = (state.ship.x - rock.x) / (d || 1);
      const ny = (state.ship.y - rock.y) / (d || 1);
      state.ship.vx = nx * 120;
      state.ship.vy = ny * 120;
      addLog("Impact", "An asteroid clips the hull — the Mothlight shudders.", `−${CONFIG.asteroidDamage} hull`, "bad");
      break;
    }
  }

  // Planet bumps: the ship cannot land, only survey from orbit. While a
  // survey is running on a planet, that planet does not shove the ship.
  for (const planet of state.world.planets) {
    if (planet.hidden) continue;
    if (planet === state.surveyPlanet && state.surveyProgress > 0) continue;
    const d = Math.hypot(planet.x - state.ship.x, planet.y - state.ship.y);
    if (d < planet.radius + 12 && state.planetCooldown <= 0) {
      state.planetCooldown = 1.2;
      damageHull(state.ship, CONFIG.planetBumpDamage);
      playThud(state.audio);
      const nx = (state.ship.x - planet.x) / (d || 1);
      const ny = (state.ship.y - planet.y) / (d || 1);
      state.ship.x = planet.x + nx * (planet.radius + 20);
      state.ship.y = planet.y + ny * (planet.radius + 20);
      state.ship.vx = nx * 60;
      state.ship.vy = ny * 60;
      addLog("Impact", `Too close to ${planet.name} — the hull scrapes the upper air.`, `−${CONFIG.planetBumpDamage} hull`, "bad");
    }
  }

  // Flybys: a fast pass inside the chart band banks partial data, once.
  for (const planet of state.world.planets) {
    if (planet.hidden || !planet.revealed || planet.surveyed || planet.flownBy) continue;
    const band = CONFIG.surveyRange * (planet.trait === "broad" ? 1.5 : 1);
    const surface = Math.hypot(planet.x - state.ship.x, planet.y - state.ship.y) - planet.radius;
    if (surface < band && speed >= CONFIG.flybyMinSpeed && state.ship.fuel >= CONFIG.flybyCost) {
      flybyPlanet(planet);
      break;
    }
  }

  // Slow survey: hold E near a revealed world, keep the drift small.
  const near = nearestPlanet(state.world, state.ship.x, state.ship.y);
  state.target = near && near.distance < 600
    ? { ...near, fuelEstimate: estimateFuel(near.distance + near.planet.radius) }
    : null;
  const candidate = near && near.distance < CONFIG.surveyRange && near.planet.revealed && !near.planet.surveyed
    ? near.planet : null;
  if (candidate && input.surveyHeld && state.ship.fuel >= CONFIG.surveyCost) {
    if (state.surveyPlanet !== candidate) {
      state.surveyPlanet = candidate;
      state.surveyAnchor = { x: state.ship.x, y: state.ship.y };
      state.surveyProgress = 0;
    }
    const drifted = Math.hypot(state.ship.x - state.surveyAnchor.x, state.ship.y - state.surveyAnchor.y);
    if (drifted > CONFIG.surveyDriftTolerance) {
      state.surveyProgress = 0;
      state.surveyAnchor = { x: state.ship.x, y: state.ship.y };
    } else {
      state.surveyProgress += dt / CONFIG.surveySeconds;
      if (state.surveyProgress >= 1) {
        state.ship.fuel = Math.max(0, state.ship.fuel - CONFIG.surveyCost);
        state.surveyProgress = 0;
        state.surveyPlanet = null;
        surveyPlanet(candidate);
      }
    }
  } else {
    state.surveyProgress = 0;
    state.surveyPlanet = null;
  }

  // Endings.
  if (!state.ship.alive) {
    state.phase = "lost";
    state.endReason = "hull";
  } else if (state.ship.fuel <= 0 && speed < 6) {
    state.phase = "stranded";
    state.endReason = "fuel";
  } else if (state.missionTime >= CONFIG.missionSeconds) {
    state.phase = "stranded";
    state.endReason = "window";
  }
  if (state.ship.fuel < 20 && !state.lowFuelWarned) {
    state.lowFuelWarned = true;
    playLowFuel(state.audio);
  }
  if (state.ship.fuel >= 25) state.lowFuelWarned = false;
}

function frame(time) {
  const dt = Math.min(0.05, (time - frame.last) / 1000 || 0.016);
  frame.last = time;
  step(dt);
  render(ctx, state, time / 1000);
  clearEdgeTriggers(state.input);
  requestAnimationFrame(frame);
}
frame.last = 0;

function boot() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get("shot");
  const seedParam = Number.parseInt(params.get("seed") || "", 10);
  if (Number.isFinite(seedParam)) state = newGame(seedParam);
  state.input = createInput(canvas);
  // Debug handle for play-testing: lets an automated test read the live state.
  window.__driftlight = { state: () => state };
  if (shot) applyShot(state, shot, addLog);
  if (params.get("autostart") === "1" && state.phase === "title") {
    state.phase = "playing";
  }
  requestAnimationFrame(frame);
}

boot();
