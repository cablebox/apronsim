// W3C Standard Gamepad layout. Never guess axes on unmapped hardware.
function axis(value, dead = 0.16) {
  if (!Number.isFinite(value) || Math.abs(value) <= dead) return 0;
  return Math.sign(value) * Math.min(1, (Math.abs(value) - dead) / (1 - dead));
}

export class Controller {
  id = null;
  armed = false;
  held = [];
  input = {};
  release() {
    this.armed = false;
    this.input = {};
  }
  poll(pads) {
    const compatible = Array.from(pads || []).filter(
      (p) => p?.connected && p.mapping === "standard",
    );
    const key = (p) => p.index + ":" + p.id;
    const pad = compatible.find((p) => key(p) === this.id) || compatible[0];
    const id = pad ? key(pad) : null;
    const lost = this.id !== null && this.id !== id;
    if (this.id !== id) {
      this.release();
      this.held = [];
      this.id = id;
    }
    if (!pad) return { lost };
    const [x, y, lookX, lookY] = Array.from({ length: 4 }, (_, i) =>
      axis(pad.axes[i]),
    );
    const buttons = Array.from(pad.buttons, (b) => !!b?.pressed);
    const pressed = buttons.map((down, i) => down && !this.held[i]);
    this.held = buttons;
    const lower = axis(pad.buttons[6]?.value, 0.06);
    const raise = axis(pad.buttons[7]?.value, 0.06);
    const neutral = !(x || y || lower || raise || buttons[4] || buttons[5]);
    if (pressed[1]) {
      this.release();
      return { lost, stop: true };
    }
    if (!this.armed) {
      this.armed = neutral && !lookX && !lookY && !buttons.some(Boolean);
      return { lost };
    }
    const input = {};
    if (x) input[x > 0 ? "d" : "a"] = Math.abs(x);
    if (y) input[y > 0 ? "s" : "w"] = Math.abs(y);
    if (lower) input.f = lower;
    if (raise) input.r = raise;
    if (buttons[4]) input.q = true;
    if (buttons[5]) input.e = true;
    this.input = input;
    return { pressed, neutral, lookX, lookY };
  }
}
