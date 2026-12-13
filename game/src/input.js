// Keyboard and mouse: hold to charge/reel, press to hook, keys for panels.

export class Input {
  constructor(canvas, onKey, onClick) {
    this.held = false;
    this.pressedEdge = false;
    this.onKey = onKey;
    this.onClick = onClick;
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (!this.held) this.pressedEdge = true;
        this.held = true;
      }
      this.onKey(e.code);
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') this.held = false;
    });
    canvas.addEventListener('pointerdown', (e) => {
      const pos = this.toGame(e);
      if (this.onClick(pos.x, pos.y)) return; // UI consumed it
      if (!this.held) this.pressedEdge = true;
      this.held = true;
    });
    window.addEventListener('pointerup', () => { this.held = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  toGame(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (this.canvas.width / rect.width),
      y: (e.clientY - rect.top) * (this.canvas.height / rect.height),
    };
  }

  // Called once per frame; pressed is true only on the frame of the press.
  frame() {
    const pressed = this.pressedEdge;
    this.pressedEdge = false;
    return { held: this.held, pressed };
  }
}
