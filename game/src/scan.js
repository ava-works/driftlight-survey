// The scan pulse: an expanding ring that answers. Anything the ring passes
// over within the reveal band is marked revealed, so the pilot can see a
// world's type and trait before spending fuel to reach it.
import { CONFIG } from "./config.js";

export function createScan() {
  return {
    active: false,
    radius: 0,
    x: 0,
    y: 0,
    cooldown: 0,
    totalFired: 0,
  };
}

// Fire a scan from the ship's position. `boost` (Nivren Lace's trait) makes
// this one pulse reach half again as far. Returns false when on cooldown
// or when the ship cannot afford it (the caller spends the fuel on success).
export function fireScan(scan, ship, boost) {
  if (scan.cooldown > 0 || scan.active) return false;
  if (ship.fuel < CONFIG.scanCost) return false;
  ship.fuel -= CONFIG.scanCost;
  scan.active = true;
  scan.radius = 20;
  scan.maxRadius = CONFIG.scanMaxRadius * (boost ? CONFIG.scanBoostMultiplier : 1);
  scan.x = ship.x;
  scan.y = ship.y;
  scan.cooldown = CONFIG.scanCooldownSeconds;
  scan.totalFired += 1;
  return true;
}

// Advance the ring one frame; reveal planets and the derelict it passes.
// Returns the list of things revealed this frame.
export function stepScan(scan, world, dt) {
  const revealed = [];
  if (scan.cooldown > 0) scan.cooldown -= dt;
  if (!scan.active) return revealed;
  const previous = scan.radius;
  scan.radius += CONFIG.scanSpeed * dt;
  for (const planet of world.planets) {
    if (planet.revealed || planet.hidden) continue;
    const d = Math.hypot(planet.x - scan.x, planet.y - scan.y);
    if (d > previous - CONFIG.revealRadius && d < scan.radius + CONFIG.revealRadius) {
      planet.revealed = true;
      revealed.push({ kind: "planet", name: planet.name, type: planet.type });
    }
  }
  const derelict = world.derelict;
  if (!derelict.revealed) {
    const d = Math.hypot(derelict.x - scan.x, derelict.y - scan.y);
    if (d > previous - CONFIG.revealRadius && d < scan.radius + CONFIG.revealRadius) {
      derelict.revealed = true;
      revealed.push({ kind: "derelict", name: "Derelict — the Wayward Star", type: "derelict" });
    }
  }
  if (scan.radius >= (scan.maxRadius || CONFIG.scanMaxRadius)) scan.active = false;
  return revealed;
}
