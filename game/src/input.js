// Mouse and keyboard input. Pointer positions are converted from client pixels
// to the 1280x800 logical table by the renderer's toLogical(). One-shot keys
// and clicks are queued so nothing is lost between frames.

const GAME_KEYS = new Set([
  'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7',
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
  'Enter', 'Space', 'Escape', 'KeyE', 'KeyP', 'KeyR', 'KeyM', 'KeyH', 'Tab',
]);

const REPEATABLE = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);

export function createInput(canvas, toLogical) {
  const pointer = { x: -1, y: -1, inside: false };
  const clicks = [];
  const keys = [];

  function updatePointer(event) {
    const point = toLogical(event.clientX, event.clientY);
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.inside = true;
  }

  window.addEventListener('keydown', (event) => {
    if (!GAME_KEYS.has(event.code)) return;
    if (event.code.startsWith('Arrow') || event.code === 'Space' || event.code === 'Tab') {
      event.preventDefault();
    }
    if (event.repeat && !REPEATABLE.has(event.code)) return;
    keys.push(event.code);
  });

  canvas.addEventListener('pointermove', updatePointer);
  canvas.addEventListener('pointerdown', (event) => {
    updatePointer(event);
    if (event.button !== 0 && event.button !== undefined) return;
    clicks.push({ x: pointer.x, y: pointer.y });
    if (event.pointerId !== undefined && canvas.setPointerCapture) {
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        // Synthetic events have no active pointer to capture.
      }
    }
  });
  canvas.addEventListener('pointerleave', () => {
    pointer.inside = false;
    pointer.x = -1;
    pointer.y = -1;
  });
  window.addEventListener('blur', () => {
    pointer.x = -1;
    pointer.y = -1;
    pointer.inside = false;
  });

  return {
    pointer() {
      return { x: pointer.x, y: pointer.y, inside: pointer.inside };
    },
    takeClicks() {
      const taken = clicks.splice(0, clicks.length);
      return taken;
    },
    takeKeys() {
      const taken = keys.splice(0, keys.length);
      return taken;
    },
    clear() {
      clicks.length = 0;
      keys.length = 0;
    },
  };
}
