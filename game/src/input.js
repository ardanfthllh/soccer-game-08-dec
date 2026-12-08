// Stadion Senja — keyboard and mouse, read fresh every frame. WASD or the
// arrow keys move the controlled player, Shift sprints, Space shoots toward
// the far goal (or toward the mouse when it is over the pitch), X passes to
// the best team-mate, and a mouse click shoots at the clicked spot. Enter and
// Space also confirm on the title and full-time screens, P pauses.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const MOVE_KEYS = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let actions = 0;
  let mouseX = 640;
  let mouseY = 400;
  let mouseInside = false;
  let clickPoint = null;
  let clickConsumed = true;

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) {
      held.add(event.code);
      pressed.add(event.code);
      if (event.code === 'Space' || event.code === 'Enter') actions |= ACTION_CONFIRM;
      if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    }
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  window.addEventListener('blur', () => {
    held.clear();
  });
  canvas.addEventListener('mousemove', (event) => {
    const point = canvasPoint(event);
    mouseX = point.x;
    mouseY = point.y;
    mouseInside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    mouseInside = false;
  });
  canvas.addEventListener('mousedown', (event) => {
    const point = canvasPoint(event);
    mouseX = point.x;
    mouseY = point.y;
    mouseInside = true;
    clickPoint = point;
    clickConsumed = false;
    actions |= ACTION_CONFIRM;
  });

  function moveVector() {
    let x = 0;
    let y = 0;
    for (const code of held) {
      const dir = MOVE_KEYS[code];
      if (dir) {
        x += dir[0];
        y += dir[1];
      }
    }
    const length = Math.hypot(x, y);
    if (length === 0) return { x: 0, y: 0 };
    return { x: x / length, y: y / length };
  }

  function take(key) {
    if (!pressed.has(key)) return false;
    pressed.delete(key);
    return true;
  }

  return {
    // The frame's control: movement, sprint, shoot, pass and where to aim.
    control() {
      const move = moveVector();
      const shoot = take('Space');
      const pass = take('KeyX');
      const sprint = held.has('ShiftLeft') || held.has('ShiftRight');
      let shootAt = null;
      if (!clickConsumed && clickPoint) {
        shootAt = clickPoint;
        clickConsumed = true;
      }
      return { mx: move.x, my: move.y, sprint, shoot, pass, shootAt, mouseX, mouseY, mouseInside };
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    clearPressed() {
      pressed.clear();
    },
  };
}
