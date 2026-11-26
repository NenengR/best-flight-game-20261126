// Merapi Ridge Run: keyboard and mouse input, one place.
class FlightInput {
  constructor() {
    this.keys = new Set();
    this.clicked = false;
    this.onKeyDown = null;
    this.onClick = null;
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
        event.preventDefault();
      }
      if (!event.repeat) {
        this.keys.add(event.key.toLowerCase());
        if (this.onKeyDown) this.onKeyDown(event.key.toLowerCase());
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
    window.addEventListener('mousedown', () => {
      this.clicked = true;
      if (this.onClick) this.onClick();
    });
    window.addEventListener('blur', () => this.keys.clear());
  }

  isDown(key) {
    return this.keys.has(key.toLowerCase());
  }

  steerLeft() {
    return this.isDown('arrowleft') || this.isDown('a');
  }

  steerRight() {
    return this.isDown('arrowright') || this.isDown('d');
  }

  pitchUp() {
    return this.isDown('arrowdown') || this.isDown('s');
  }

  pitchDown() {
    return this.isDown('arrowup') || this.isDown('w');
  }

  throttleUp() {
    return this.isDown('shift');
  }

  throttleDown() {
    return this.isDown('control');
  }
}
