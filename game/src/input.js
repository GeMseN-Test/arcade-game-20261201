// Keyboard + mouse input — one job: turn device events into game intent.
// Keys are edge-triggered through consume(); axes and the pointer are level state.
// Coordinates are always in game-field pixels, whatever the canvas scale on screen.
export class Input {
  constructor() {
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: 640, y: 330, down: false, lastMove: -10 };
    this.time = 0;
  }

  attach(canvas) {
    this.canvas = canvas;
    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouse.down = false;
    });
    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      const sx = 1280 / Math.max(1, rect.width);
      const sy = 720 / Math.max(1, rect.height);
      this.mouse.x = (e.clientX - rect.left) * sx;
      this.mouse.y = (e.clientY - rect.top) * sy;
      this.mouse.lastMove = this.time;
    });
    canvas.addEventListener('mousedown', (e) => {
      this.mouse.down = true;
      if (e.button === 0) this.pressed.add('MouseLeft');
    });
    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
    });
  }

  // The pointer steers only while it was moved recently; otherwise keys drive.
  get mouseActive() {
    return this.time - this.mouse.lastMove < 2;
  }

  axisX() {
    const left = this.keys.has('ArrowLeft') || this.keys.has('KeyA');
    const right = this.keys.has('ArrowRight') || this.keys.has('KeyD');
    return (right ? 1 : 0) - (left ? 1 : 0);
  }

  axisY() {
    const up = this.keys.has('ArrowUp') || this.keys.has('KeyW');
    const down = this.keys.has('ArrowDown') || this.keys.has('KeyS');
    return (down ? 1 : 0) - (up ? 1 : 0);
  }

  // True once per physical press; the press is eaten by the call.
  consume(code) {
    if (!this.pressed.has(code)) return false;
    this.pressed.delete(code);
    return true;
  }

  get dashPressed() {
    return this.consume('Space') || this.consume('ShiftLeft') || this.consume('ShiftRight');
  }

  get confirmPressed() {
    return this.consume('Enter') || this.consume('MouseLeft') || this.consume('NumpadEnter');
  }

  get restartPressed() {
    return this.consume('KeyR') || this.consume('Enter') || this.consume('MouseLeft');
  }

  get pausePressed() {
    return this.consume('KeyP') || this.consume('Escape');
  }

  get mutePressed() {
    return this.consume('KeyM');
  }

  endFrame() {
    this.pressed.clear();
  }
}
