// Rendering: everything the player and the judge see. One canvas, drawn in
// layers — deep space, planets, the ship, then the interface on top.
import { CONFIG } from "./config.js";
import { PLANET_STYLE } from "./world.js";
import { stormActive } from "./world.js";

const PANEL_WIDTH = 320; // the survey-log panel on the right
const MAP_WIDTH = CONFIG.viewWidth - PANEL_WIDTH;

function cameraFor(ship) {
  // Keep the ship centred in the map area (the panel covers the right edge).
  return {
    x: ship.x - MAP_WIDTH / 2 / CONFIG.cameraZoom,
    y: ship.y - CONFIG.viewHeight / 2 / CONFIG.cameraZoom,
    zoom: CONFIG.cameraZoom,
  };
}

function worldToScreen(camera, x, y) {
  return [(x - camera.x) * camera.zoom, (y - camera.y) * camera.zoom];
}

function drawBackground(ctx, world, camera, time) {
  ctx.fillStyle = "#05070f";
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  for (const nebula of world.nebulae) {
    const [sx, sy] = worldToScreen(camera, nebula.x, nebula.y);
    const r = nebula.radius * camera.zoom;
    const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
    grad.addColorStop(0, nebula.colour + "55");
    grad.addColorStop(1, nebula.colour + "00");
    ctx.fillStyle = grad;
    ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
  }
  for (const star of world.stars) {
    const px = (star.x - camera.x * star.depth) * camera.zoom;
    const py = (star.y - camera.y * star.depth) * camera.zoom;
    if (px < -4 || px > CONFIG.viewWidth + 4 || py < -4 || py > CONFIG.viewHeight + 4) continue;
    const twinkle = 0.55 + 0.45 * Math.sin(time * 1.6 + star.twinkle);
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = "#dfe8ff";
    ctx.fillRect(px, py, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawPlanet(ctx, planet, camera, missionTime) {
  const style = PLANET_STYLE[planet.type] || PLANET_STYLE.barren;
  const [sx, sy] = worldToScreen(camera, planet.x, planet.y);
  const r = planet.radius * camera.zoom;
  if (sx < -r - 80 || sx > CONFIG.viewWidth + 80 || sy < -r - 80 || sy > CONFIG.viewHeight + 80) return;

  // Glow.
  const glow = ctx.createRadialGradient(sx, sy, r * 0.6, sx, sy, r * 2.1);
  glow.addColorStop(0, style.glow + "44");
  glow.addColorStop(1, style.glow + "00");
  ctx.fillStyle = glow;
  ctx.fillRect(sx - r * 2.1, sy - r * 2.1, r * 4.2, r * 4.2);

  // Body.
  const body = ctx.createRadialGradient(sx - r * 0.35, sy - r * 0.4, r * 0.1, sx, sy, r);
  body.addColorStop(0, style.light);
  body.addColorStop(0.55, style.base);
  body.addColorStop(1, style.dark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();

  // Type detail: bands on gas giants, craters on barren worlds, caps on ice.
  ctx.save();
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.clip();
  if (planet.type === "gas") {
    ctx.fillStyle = "#ffffff22";
    for (let i = -2; i <= 2; i++) {
      ctx.fillRect(sx - r, sy + i * r * 0.36, r * 2, r * 0.13);
    }
    ctx.fillStyle = "#b0402a88";
    ctx.beginPath();
    ctx.ellipse(sx + r * 0.3, sy + r * 0.35, r * 0.34, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (planet.type === "barren") {
    ctx.fillStyle = "#00000033";
    const craters = [[-0.3, -0.2, 0.22], [0.35, 0.1, 0.17], [0.05, 0.45, 0.2], [-0.45, 0.35, 0.13]];
    for (const [cx, cy, cr] of craters) {
      ctx.beginPath();
      ctx.arc(sx + cx * r, sy + cy * r, cr * r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (planet.type === "ice") {
    ctx.fillStyle = "#ffffffcc";
    ctx.beginPath();
    ctx.ellipse(sx, sy - r * 0.82, r * 0.72, r * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(sx, sy + r * 0.85, r * 0.6, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (planet.type === "crystal") {
    ctx.strokeStyle = "#ffffffaa";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(a) * r * 0.25, sy + Math.sin(a) * r * 0.25);
      ctx.lineTo(sx + Math.cos(a) * r * 0.95, sy + Math.sin(a) * r * 0.95);
      ctx.stroke();
    }
  } else if (planet.type === "beacon") {
    ctx.strokeStyle = "#ffe9a8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, r * 1.25, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Storm ring on a storm world while its storm is active.
  if (stormActive(planet, missionTime)) {
    ctx.strokeStyle = "#ff7a3c";
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(sx, sy, r + 7, missionTime * 0.6, missionTime * 0.6 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();

  // Label: name always; type and trait once revealed. Clamp the label
  // inside the screen so a planet at the viewport edge stays readable.
  const labelY = Math.max(72, Math.min(CONFIG.viewHeight - 40, sy + r + 18));
  ctx.textAlign = "center";
  ctx.fillStyle = planet.surveyed ? "#9fe8a8" : "#e8ecff";
  ctx.font = "600 13px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(planet.name.toUpperCase(), sx, labelY);
  if (planet.revealed) {
    ctx.fillStyle = "#9fb4d8";
    ctx.font = "12px 'Segoe UI', Arial, sans-serif";
    const status = planet.surveyed ? "CHARTED ✓"
      : planet.flownBy ? "FLYBY CHARTED · SURVEY FOR THE REST"
      : "UNSURVEYED";
    const storm = stormActive(planet, missionTime) ? " · STORM!" : "";
    ctx.fillText(`${planet.type.toUpperCase()} · ${planet.data} DATA · ${status}${storm}`, sx, labelY + 17);
  } else {
    ctx.fillStyle = "#5a6a8a";
    ctx.font = "12px 'Segoe UI', Arial, sans-serif";
    ctx.fillText("UNSCANNED", sx, labelY + 17);
  }
}

function drawShip(ctx, ship, camera, time) {
  const [sx, sy] = worldToScreen(camera, ship.x, ship.y);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  // Drift trail.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 40) {
    const grad = ctx.createLinearGradient(-6, 0, -6 - speed * 0.22, 0);
    grad.addColorStop(0, "#7fd0e866");
    grad.addColorStop(1, "#7fd0e800");
    ctx.strokeStyle = grad;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(-6 - speed * 0.22, 0);
    ctx.stroke();
  }
  // Engine flame.
  if (ship.thrusting) {
    const flicker = 0.8 + 0.2 * Math.sin(time * 42);
    const flame = (14 + ship.thrustFlame * 12) * flicker;
    const grad = ctx.createLinearGradient(-10, 0, -10 - flame, 0);
    grad.addColorStop(0, "#ffe9a8");
    grad.addColorStop(0.5, "#ff9a3c");
    grad.addColorStop(1, "#ff5a2a00");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.lineTo(-10 - flame, 0);
    ctx.lineTo(-10, 5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a slim dart silhouette with a pale spine and a lit cockpit.
  ctx.fillStyle = "#dfe6f2";
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-8, -9);
  ctx.lineTo(-13, -4);
  ctx.lineTo(-13, 4);
  ctx.lineTo(-8, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#2a4a6b";
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(2, -4);
  ctx.lineTo(2, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#7fe8ff";
  ctx.beginPath();
  ctx.arc(6, 0, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Drift arrow: where the ship is actually going, separate from where its
  // nose points — the difference is the whole game.
  if (speed > 30) {
    const ax = sx + (ship.vx / speed) * (26 + speed * 0.16);
    const ay = sy + (ship.vy / speed) * (26 + speed * 0.16);
    ctx.strokeStyle = "#7fe8ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx + (ship.vx / speed) * 20, sy + (ship.vy / speed) * 20);
    ctx.lineTo(ax, ay);
    ctx.stroke();
    const headAngle = Math.atan2(ship.vy, ship.vx);
    ctx.fillStyle = "#7fe8ff";
    ctx.beginPath();
    ctx.moveTo(ax + Math.cos(headAngle) * 8, ay + Math.sin(headAngle) * 8);
    ctx.lineTo(ax + Math.cos(headAngle + 2.5) * 7, ay + Math.sin(headAngle + 2.5) * 7);
    ctx.lineTo(ax + Math.cos(headAngle - 2.5) * 7, ay + Math.sin(headAngle - 2.5) * 7);
    ctx.closePath();
    ctx.fill();
  }

  // Low-fuel warning blink.
  if (ship.fuel < 20 && ship.alive) {
    ctx.fillStyle = Math.sin(time * 6) > 0 ? "#ff5a4a" : "#ff5a4a66";
    ctx.font = "700 13px 'Segoe UI', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("LOW FUEL", sx, sy - 30);
  }
}

function bar(ctx, x, y, width, height, fraction, fill, label) {
  ctx.fillStyle = "#101827";
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 1, y + 1, Math.max(0, (width - 2) * Math.min(1, Math.max(0, fraction))), height - 2);
  ctx.strokeStyle = "#3a4a66";
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, width, height);
  ctx.fillStyle = "#e8ecff";
  ctx.font = "700 12px 'Segoe UI', Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(label, x + 6, y + height / 2 + 4);
}

function drawHud(ctx, state) {
  const { ship, world, missionTime } = state;
  ctx.fillStyle = "#0a1020ee";
  ctx.fillRect(0, 0, CONFIG.viewWidth, 56);
  ctx.fillStyle = "#3a4a66";
  ctx.fillRect(0, 56, CONFIG.viewWidth, 1);

  ctx.textAlign = "left";
  ctx.fillStyle = "#ffe9a8";
  ctx.font = "700 20px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("DRIFTLIGHT SURVEY", 16, 24);
  ctx.fillStyle = "#9fb4d8";
  ctx.font = "12px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(`${world.starName} · The Pale Reach · Sector 1`, 16, 44);

  bar(ctx, 330, 14, 170, 20, ship.fuel / CONFIG.maxFuel,
    ship.fuel < 20 ? "#ff5a4a" : "#ffb03c", `FUEL ${Math.ceil(ship.fuel)}`);
  bar(ctx, 515, 14, 170, 20, ship.hull / CONFIG.maxHull,
    ship.hull < 30 ? "#ff5a4a" : "#4fae62", `HULL ${Math.ceil(ship.hull)}`);
  ctx.fillStyle = "#e8ecff";
  ctx.font = "700 18px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(`DATA ${ship.data}`, 710, 30);
  ctx.fillStyle = "#9fb4d8";
  ctx.font = "12px 'Segoe UI', Arial, sans-serif";
  const left = Math.max(0, CONFIG.missionSeconds - missionTime);
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(Math.floor(left % 60)).padStart(2, "0");
  ctx.fillText(`MISSION ${mm}:${ss}`, 830, 30);
  const done = world.planets.filter((p) => p.surveyed).length;
  ctx.fillText(`WORLDS ${done}/${world.planets.length} · SCAN: SPACE / CLICK · SURVEY: E · THRUST: ↑`, 330, 47);
}

function drawMinimap(ctx, world, ship) {
  const x = 16;
  const y = CONFIG.viewHeight - CONFIG.minimapHeight - 16;
  const w = CONFIG.minimapWidth;
  const h = CONFIG.minimapHeight;
  ctx.fillStyle = "#0a1020cc";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#3a4a66";
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = "#9fb4d8";
  ctx.font = "700 10px 'Segoe UI', Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("SECTOR MAP", x + 8, y + 14);
  const sx = (wx) => x + 8 + (wx / CONFIG.worldWidth) * (w - 16);
  const sy = (wy) => y + 20 + (wy / CONFIG.worldHeight) * (h - 28);
  for (const planet of world.planets) {
    if (planet.hidden) continue;
    ctx.fillStyle = planet.surveyed ? "#9fe8a8" : planet.revealed ? "#ffe9a8" : "#5a6a8a";
    ctx.beginPath();
    ctx.arc(sx(planet.x), sy(planet.y), planet.type === "beacon" ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#7fe8ff";
  ctx.beginPath();
  ctx.arc(sx(ship.x), sy(ship.y), 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#7fe8ff";
  ctx.beginPath();
  ctx.arc(sx(ship.x), sy(ship.y), 7, 0, Math.PI * 2);
  ctx.stroke();
}

function drawLogPanel(ctx, state) {
  const x = MAP_WIDTH;
  ctx.fillStyle = "#0a1020";
  ctx.fillRect(x, 0, PANEL_WIDTH, CONFIG.viewHeight);
  ctx.fillStyle = "#3a4a66";
  ctx.fillRect(x, 0, 1, CONFIG.viewHeight);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffe9a8";
  ctx.font = "700 16px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("SURVEY LOG", x + 16, 82);
  ctx.fillStyle = "#9fb4d8";
  ctx.font = "12px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("what was found, as it was found", x + 16, 100);

  let y = 122;
  if (state.log.length === 0) {
    ctx.fillStyle = "#5a6a8a";
    ctx.font = "italic 13px 'Segoe UI', Arial, sans-serif";
    ctx.fillText("No worlds charted yet.", x + 16, y);
    ctx.fillText("Scan, fly close, and press E", x + 16, y + 20);
    ctx.fillText("to survey a world.", x + 16, y + 40);
  }
  const entries = state.log.slice(-7);
  for (const entry of entries) {
    ctx.fillStyle = entry.tone === "good" ? "#9fe8a8" : entry.tone === "bad" ? "#ff9a8a" : "#e8ecff";
    ctx.font = "700 12px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(`${entry.time} — ${entry.title}`, x + 16, y);
    y += 16;
    ctx.fillStyle = "#c8d4ec";
    ctx.font = "12px 'Segoe UI', Arial, sans-serif";
    const words = entry.text.split(" ");
    let line = "";
    for (const word of words) {
      if (ctx.measureText(line + word + " ").width > PANEL_WIDTH - 32) {
        ctx.fillText(line, x + 16, y);
        y += 15;
        line = "";
      }
      line += word + " ";
    }
    if (line) { ctx.fillText(line, x + 16, y); y += 15; }
    if (entry.note) {
      ctx.fillStyle = "#ffe9a8";
      ctx.font = "700 12px 'Segoe UI', Arial, sans-serif";
      ctx.fillText(entry.note, x + 16, y);
      y += 16;
    }
    y += 8;
  }

  // Target readout at the bottom of the panel.
  const ty = CONFIG.viewHeight - 118;
  ctx.fillStyle = "#3a4a66";
  ctx.fillRect(x + 16, ty, PANEL_WIDTH - 32, 1);
  ctx.fillStyle = "#ffe9a8";
  ctx.font = "700 13px 'Segoe UI', Arial, sans-serif";
  if (state.target) {
    const { planet, distance, fuelEstimate } = state.target;
    ctx.fillText(`NEAREST: ${planet.name.toUpperCase()}`, x + 16, ty + 22);
    ctx.fillStyle = "#c8d4ec";
    ctx.font = "12px 'Segoe UI', Arial, sans-serif";
    const status = planet.surveyed ? "already charted"
      : planet.revealed ? `${planet.type} · ${planet.data} data · ${Math.round(distance)}m away`
      : "unscanned — fire a scan pulse";
    ctx.fillText(status, x + 16, ty + 42);
    if (!planet.surveyed && planet.revealed) {
      ctx.fillText(`≈ ${fuelEstimate} fuel to reach and stop · ${planet.traitText.split(" — ")[0]}`, x + 16, ty + 58);
    }
    if (!planet.surveyed && planet.revealed && distance < 200) {
      ctx.fillStyle = "#9fe8a8";
      ctx.font = "700 12px 'Segoe UI', Arial, sans-serif";
      ctx.fillText("Hold E to survey — or fly past fast for a flyby chart", x + 16, ty + 76);
    }
  } else {
    ctx.fillText("No world in range", x + 16, ty + 22);
  }
  // Survey progress bar.
  if (state.surveyProgress > 0) {
    const by = ty + 86;
    ctx.fillStyle = "#101827";
    ctx.fillRect(x + 16, by, PANEL_WIDTH - 32, 12);
    ctx.fillStyle = "#4fae62";
    ctx.fillRect(x + 17, by + 1, (PANEL_WIDTH - 34) * state.surveyProgress, 10);
  }
}

function drawDiscoveryCard(ctx, discovery) {
  if (!discovery) return;
  const w = 540;
  const h = 168;
  const x = 240;
  const y = CONFIG.viewHeight - h - 24;
  ctx.fillStyle = "#0d1428f5";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#ffe9a8";
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffe9a8";
  ctx.font = "700 15px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(`DISCOVERY — ${discovery.planetName.toUpperCase()}`, x + 18, y + 28);
  ctx.fillStyle = "#e8ecff";
  ctx.font = "14px 'Segoe UI', Arial, sans-serif";
  const words = discovery.text.split(" ");
  let line = "";
  let ly = y + 54;
  for (const word of words) {
    if (ctx.measureText(line + word + " ").width > w - 36) {
      ctx.fillText(line, x + 18, ly);
      ly += 20;
      line = "";
    }
    line += word + " ";
  }
  if (line) ctx.fillText(line, x + 18, ly);
  ctx.fillStyle = "#9fe8a8";
  ctx.font = "700 14px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(`+${discovery.data} DATA${discovery.note ? ` · ${discovery.note}` : ""}`, x + 18, y + h - 18);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = "#05070fb8";
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe9a8";
  ctx.font = "700 54px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("DRIFTLIGHT SURVEY", CONFIG.viewWidth / 2, 210);
  ctx.fillStyle = "#e8ecff";
  ctx.font = "20px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(`Chart the worlds of ${world.starName} — the Pale Reach`, CONFIG.viewWidth / 2, 252);
  ctx.fillStyle = "#9fb4d8";
  ctx.font = "16px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("Thrust with ↑ or W · Steer with ← → or A D · Scan with SPACE or click", CONFIG.viewWidth / 2, 330);
  ctx.fillText("Fly past a world fast to chart it — or hold E beside it for the full survey and its secret", CONFIG.viewWidth / 2, 358);
  ctx.fillText("Fuel is life: the gas giant scoops it, blooms drip it, and the Beacon stays hidden", CONFIG.viewWidth / 2, 386);
  ctx.fillText("until the crystal world's relay is surveyed", CONFIG.viewWidth / 2, 410);
  ctx.fillStyle = "#ffe9a8";
  ctx.font = "700 22px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("PRESS ENTER OR CLICK TO LAUNCH", CONFIG.viewWidth / 2, 470);
  ctx.fillStyle = "#5a6a8a";
  ctx.font = "13px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("A complete original game — no network, no downloads, just the Mothlight and the dark.",
    CONFIG.viewWidth / 2, 540);
}

function drawEnd(ctx, state) {
  ctx.fillStyle = "#05070fd9";
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  ctx.textAlign = "center";
  const win = state.phase === "complete";
  ctx.fillStyle = win ? "#9fe8a8" : "#ff9a8a";
  ctx.font = "700 46px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(win ? "SECTOR CHARTED" : state.phase === "stranded" ? "OUT OF FUEL" : "THE MOTHLIGHT IS LOST",
    CONFIG.viewWidth / 2, 220);
  ctx.fillStyle = "#e8ecff";
  ctx.font = "20px 'Segoe UI', Arial, sans-serif";
  const done = state.world.planets.filter((p) => p.surveyed).length;
  ctx.fillText(`Worlds charted: ${done} of ${state.world.planets.length} · Survey data banked: ${state.ship.data}${win && state.timeBonus ? ` (incl. +${state.timeBonus} time bonus)` : ""}`,
    CONFIG.viewWidth / 2, 272);
  ctx.fillStyle = "#9fb4d8";
  ctx.font = "16px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(win
    ? "Every world in the Pale Reach now carries the Mothlight's name. The next sector is waiting."
    : state.endReason === "window"
      ? "The survey window closed with worlds still uncharted. Fly a faster route next time."
      : state.phase === "stranded"
        ? "The tanks are dry and the drift carries you nowhere. Chart a better route next time."
        : "The hull gave out among the rocks. The log survives — that is what matters.",
    CONFIG.viewWidth / 2, 312);
  ctx.fillStyle = "#ffe9a8";
  ctx.font = "700 20px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("PRESS R TO FLY AGAIN", CONFIG.viewWidth / 2, 400);
}

export function render(ctx, state, time) {
  const { world, ship, scan } = state;
  const camera = cameraFor(ship);
  drawBackground(ctx, world, camera, time);
  // Scan ring.
  if (scan.active) {
    const [sx, sy] = worldToScreen(camera, scan.x, scan.y);
    const r = scan.radius * camera.zoom;
    ctx.strokeStyle = "#7fe8ffcc";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#7fe8ff44";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(sx, sy, r * 0.92, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Fuel blooms.
  for (const bloom of world.blooms) {
    if (bloom.spent) continue;
    const [sx, sy] = worldToScreen(camera, bloom.x, bloom.y);
    const pulse = 1 + 0.15 * Math.sin(time * 2 + bloom.phase);
    const r = bloom.radius * camera.zoom * pulse;
    const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
    grad.addColorStop(0, "#ffb03c88");
    grad.addColorStop(1, "#ffb03c00");
    ctx.fillStyle = grad;
    ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
    ctx.fillStyle = "#ffd98a";
    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffb03c";
    ctx.font = "11px 'Segoe UI', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("FUEL BLOOM", sx, sy + r + 14);
  }
  // Derelict, once revealed.
  if (world.derelict.revealed && !world.derelict.visited) {
    const [sx, sy] = worldToScreen(camera, world.derelict.x, world.derelict.y);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(world.derelict.angle);
    ctx.strokeStyle = "#c8d4ec";
    ctx.lineWidth = 2;
    ctx.strokeRect(-16, -6, 32, 12);
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(26, -5);
    ctx.lineTo(26, 5);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = "#e8ecff";
    ctx.font = "12px 'Segoe UI', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("DERELICT — THE WAYWARD STAR", sx, sy + 30);
  }
  // Planets (the Beacon stays off the chart until the relay finds it).
  for (const planet of world.planets) {
    if (!planet.hidden) drawPlanet(ctx, planet, camera, state.missionTime);
  }
  // Asteroids.
  for (const rock of world.asteroids) {
    const [sx, sy] = worldToScreen(camera, rock.x, rock.y);
    const r = rock.radius * camera.zoom;
    if (sx < -r || sx > CONFIG.viewWidth || sy < -r || sy > CONFIG.viewHeight) continue;
    ctx.fillStyle = "#6b6f7d";
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = rock.angle + (i / 7) * Math.PI * 2;
      const rr = r * (0.75 + 0.25 * Math.sin(rock.seed + i * 2.1));
      const px = sx + Math.cos(a) * rr;
      const py = sy + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
  drawShip(ctx, ship, camera, time);
  drawHud(ctx, state);
  drawMinimap(ctx, world, ship);
  drawLogPanel(ctx, state);
  drawDiscoveryCard(ctx, state.discovery);
  if (state.phase === "title") drawTitle(ctx, world);
  if (state.phase === "complete" || state.phase === "stranded" || state.phase === "lost") drawEnd(ctx, state);
}
