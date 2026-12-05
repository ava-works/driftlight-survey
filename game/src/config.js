// Driftlight Survey — tuning constants. One place for every number that
// decides how a sector feels: fuel, speed, scan and survey costs, rewards.
// The shape of these numbers (cheap scans, two survey modes, storm
// surcharges, a scoop at the gas giant) comes from the design pass; the
// exact values are tuned to this game's map scale.
export const CONFIG = {
  // Canvas the game draws at (CSS scales it to the window).
  viewWidth: 1280,
  viewHeight: 800,
  // Size of one sector of space, in world pixels.
  worldWidth: 3400,
  worldHeight: 2400,
  // The ship.
  shipRadius: 13,
  thrustAccel: 165, // px per second squared while thrusting
  turnRate: 3.4, // radians per second
  drag: 0.22, // velocity lost per second while coasting
  maxSpeed: 300,
  thrustFuelPerSecond: 2.2,
  // Starting state.
  startFuel: 90,
  maxFuel: 100,
  startHull: 100,
  maxHull: 100,
  // The scan pulse.
  scanCost: 2,
  scanSpeed: 620, // px per second the ring expands
  scanMaxRadius: 900,
  scanBoostMultiplier: 1.5, // Nivren Lace's trait: the next scan reaches farther
  scanCooldownSeconds: 1.2,
  revealRadius: 150, // a planet within this of the ring is revealed
  // Surveying a world, two ways.
  flybyCost: 2,
  flybyShare: 0.4, // a fast pass charts 40% of a world's data
  flybyMinSpeed: 90, // px per second — slower than this is not a flyby
  surveyCost: 4,
  surveyRange: 110, // must be this close to a revealed planet
  surveySeconds: 3, // hold position to finish the slow survey
  surveyDriftTolerance: 46, // px of drift allowed while surveying
  // Hazards and events.
  asteroidDamage: 8,
  planetBumpDamage: 12,
  stormSurveyFuel: 6, // extra fuel if surveyed during a storm
  stormHullDamage: 10,
  derelictFuelCost: 3,
  derelictData: 30,
  derelictPatchHull: 15,
  // Rewards.
  gasRefuel: 30, // fuel scooped at Ulnara Bell's first survey
  bloomFuel: 24, // fuel regained from a fuel bloom
  gardenHull: 24, // hull restored by Istral Loom's resin canopy
  timeBonusCap: 40, // completion bonus: +1 data per 3s left, up to this
  // Mission clock: a sector is meant to last about five minutes.
  missionSeconds: 360,
  // Camera.
  cameraZoom: 0.62,
  minimapWidth: 208,
  minimapHeight: 146,
};
