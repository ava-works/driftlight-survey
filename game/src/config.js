// Driftlight Survey — tuning constants. One place for every number that
// decides how a sector feels: fuel, speed, scan and survey costs, rewards.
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
  thrustFuelPerSecond: 3.2,
  // Starting state.
  startFuel: 100,
  maxFuel: 100,
  startHull: 100,
  maxHull: 100,
  // The scan pulse.
  scanCost: 4,
  scanSpeed: 620, // px per second the ring expands
  scanMaxRadius: 900,
  scanCooldownSeconds: 1.2,
  revealRadius: 150, // a planet within this of the ring is revealed
  // Surveying a world.
  surveyCost: 6,
  surveyRange: 110, // must be this close to a revealed planet
  surveySeconds: 2.5, // hold position to finish the survey
  surveyDriftTolerance: 46, // px of drift allowed while surveying
  // Hazards and events.
  asteroidDamage: 8,
  stormSurveyFuel: 5, // extra fuel if surveyed during a storm
  stormHullDamage: 4,
  derelictHullRisk: 10, // hull lost if the derelict's gamble goes wrong
  // Rewards, by planet type (data is the score).
  dataByType: {
    barren: 8,
    ice: 10,
    gas: 12,
    ocean: 14,
    jungle: 16,
    ember: 18,
    crystal: 22,
    beacon: 30,
  },
  gasRefuel: 45, // fuel regained at a gas giant
  bloomFuel: 25, // fuel regained from a fuel bloom
  gardenHull: 20, // hull restored by a garden world
  // Mission clock: a sector is meant to last about five minutes.
  missionSeconds: 360,
  // Camera.
  cameraZoom: 0.62,
  minimapWidth: 208,
  minimapHeight: 146,
};
