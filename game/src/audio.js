// Merapi Ridge Run: all sound is made with the browser's audio, no files.
class FlightAudio {
  constructor() {
    this.context = null;
    this.engineOscillator = null;
    this.engineGain = null;
    this.muted = false;
  }

  ensureContext() {
    if (this.context) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
    this.engineOscillator = this.context.createOscillator();
    this.engineGain = this.context.createGain();
    this.engineOscillator.type = 'sawtooth';
    this.engineOscillator.frequency.value = 70;
    this.engineGain.gain.value = 0.0;
    this.engineOscillator.connect(this.engineGain);
    this.engineGain.connect(this.context.destination);
    this.engineOscillator.start();
  }

  setEngine(speedFraction) {
    if (!this.context || !this.engineOscillator) return;
    if (this.muted) {
      this.engineGain.gain.value = 0;
      return;
    }
    this.engineOscillator.frequency.value = 55 + speedFraction * 90;
    this.engineGain.gain.value = 0.045 + speedFraction * 0.03;
  }

  stopEngine() {
    if (this.engineGain) this.engineGain.gain.value = 0;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopEngine();
    return this.muted;
  }

  playTone(frequency, duration, type, volume) {
    if (!this.context || this.muted) return;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type || 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume || 0.12, this.context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.context.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(this.context.destination);
    oscillator.start();
    oscillator.stop(this.context.currentTime + duration);
  }

  playRingChime() {
    this.playTone(880, 0.25, 'sine', 0.14);
    setTimeout(() => this.playTone(1318, 0.35, 'sine', 0.12), 90);
  }

  playCrashThud() {
    this.playTone(70, 0.5, 'triangle', 0.25);
    this.playTone(45, 0.7, 'sine', 0.2);
  }

  playLandingApplause() {
    [523, 659, 784, 1046].forEach((frequency, index) => {
      setTimeout(() => this.playTone(frequency, 0.4, 'sine', 0.12), index * 110);
    });
  }

  playWarning() {
    this.playTone(220, 0.18, 'square', 0.06);
  }
}
