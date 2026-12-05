// The ship: position, heading, velocity, fuel and hull, plus the thrust
// physics (inertia — the ship keeps drifting after you let go).
import { CONFIG } from "./config.js";

export function createShip(x, y) {
  return {
    x,
    y,
    angle: -Math.PI / 2, // nose pointing up
    vx: 0,
    vy: 0,
    fuel: CONFIG.startFuel,
    hull: CONFIG.startHull,
    data: 0,
    thrusting: false,
    turning: 0, // -1 left, 0 none, +1 right
    thrustFlame: 0, // 0..1, animated size of the engine flame
    alive: true,
  };
}

// Advance the ship one frame. `input` is {left, right, thrust} booleans.
// Returns the fuel burned this frame (0 when coasting).
export function stepShip(ship, input, dt) {
  if (!ship.alive) return 0;
  let burned = 0;
  if (input.left) ship.angle -= CONFIG.turnRate * dt;
  if (input.right) ship.angle += CONFIG.turnRate * dt;
  ship.turning = input.left ? -1 : input.right ? 1 : 0;

  ship.thrusting = Boolean(input.thrust) && ship.fuel > 0;
  if (ship.thrusting) {
    ship.vx += Math.cos(ship.angle) * CONFIG.thrustAccel * dt;
    ship.vy += Math.sin(ship.angle) * CONFIG.thrustAccel * dt;
    burned = CONFIG.thrustFuelPerSecond * dt;
    ship.fuel = Math.max(0, ship.fuel - burned);
    ship.thrustFlame = Math.min(1, ship.thrustFlame + dt * 8);
  } else {
    ship.thrustFlame = Math.max(0, ship.thrustFlame - dt * 6);
  }

  // Gentle drag, then cap the speed.
  const dragFactor = Math.max(0, 1 - CONFIG.drag * dt);
  ship.vx *= dragFactor;
  ship.vy *= dragFactor;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > CONFIG.maxSpeed) {
    ship.vx = (ship.vx / speed) * CONFIG.maxSpeed;
    ship.vy = (ship.vy / speed) * CONFIG.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The sector has soft walls: bounce the ship back in with a small penalty.
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > CONFIG.worldWidth - 40) { ship.x = CONFIG.worldWidth - 40; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > CONFIG.worldHeight - 40) { ship.y = CONFIG.worldHeight - 40; ship.vy = -Math.abs(ship.vy) * 0.5; }
  return burned;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

export function damageHull(ship, amount) {
  ship.hull = Math.max(0, ship.hull - amount);
  if (ship.hull <= 0) ship.alive = false;
}

export function spendFuel(ship, amount) {
  ship.fuel = Math.max(0, ship.fuel - amount);
}

export function addFuel(ship, amount) {
  ship.fuel = Math.min(CONFIG.maxFuel, ship.fuel + amount);
}

export function repairHull(ship, amount) {
  ship.hull = Math.min(CONFIG.maxHull, ship.hull + amount);
}

export function addData(ship, amount) {
  ship.data += amount;
}
