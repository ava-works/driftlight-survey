// Input: keyboard plus mouse. Arrow keys / WASD steer and thrust, Space or
// a click fires the scan pulse, E surveys a world, R restarts, Enter starts.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    left: false,
    right: false,
    thrust: false,
    scanPressed: false, // set for one frame when scan is triggered
    surveyHeld: false,
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    startPressed: false,
    restartPressed: false,
  };

  function updateFromKeys() {
    input.left = keys.has("ArrowLeft") || keys.has("a") || keys.has("A");
    input.right = keys.has("ArrowRight") || keys.has("d") || keys.has("D");
    input.thrust = keys.has("ArrowUp") || keys.has("w") || keys.has("W");
    input.surveyHeld = keys.has("e") || keys.has("E");
  }

  window.addEventListener("keydown", (event) => {
    if (event.key === " " || event.key === "Spacebar") {
      if (!event.repeat) input.scanPressed = true;
      event.preventDefault();
    }
    if (event.key === "Enter") input.startPressed = true;
    if (event.key === "r" || event.key === "R") input.restartPressed = true;
    keys.add(event.key);
    updateFromKeys();
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) {
      event.preventDefault();
    }
  });
  window.addEventListener("keyup", (event) => {
    keys.delete(event.key);
    updateFromKeys();
  });
  window.addEventListener("blur", () => {
    keys.clear();
    updateFromKeys();
  });

  canvas.addEventListener("pointerdown", (event) => {
    input.mouseDown = true;
    input.mouseX = event.offsetX;
    input.mouseY = event.offsetY;
    input.scanPressed = true;
  });
  canvas.addEventListener("pointermove", (event) => {
    input.mouseX = event.offsetX;
    input.mouseY = event.offsetY;
  });
  window.addEventListener("pointerup", () => {
    input.mouseDown = false;
  });
  return input;
}

// Call once per frame after the game has read scanPressed.
export function clearEdgeTriggers(input) {
  input.scanPressed = false;
  input.startPressed = false;
  input.restartPressed = false;
}
