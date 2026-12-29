// Procedural Web Audio API synthesizer for G1682: Geyser Aperture
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone({ freq = 440, endFreq = null, duration = 0.12, type = "sine", gain = 0.12 }) {
    if (this.muted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const vol = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    vol.gain.setValueAtTime(gain, now);
    vol.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(vol);
    vol.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  }

  jump() {
    this.playTone({ freq: 220, endFreq: 480, duration: 0.14, type: "triangle", gain: 0.12 });
  }

  toggleFriction(isZero) {
    if (isZero) {
      this.playTone({ freq: 520, endFreq: 880, duration: 0.12, type: "sine", gain: 0.1 });
    } else {
      this.playTone({ freq: 420, endFreq: 190, duration: 0.12, type: "sawtooth", gain: 0.08 });
    }
  }

  irisClick(sharpness) {
    const freq = 320 + sharpness * 420;
    this.playTone({ freq, endFreq: freq * 1.15, duration: 0.045, type: "square", gain: 0.05 });
  }

  captureSuccess() {
    this.playTone({ freq: 587, endFreq: 880, duration: 0.18, type: "triangle", gain: 0.14 });
    setTimeout(() => {
      this.playTone({ freq: 880, endFreq: 1174, duration: 0.22, type: "sine", gain: 0.14 });
    }, 90);
  }

  captureFail() {
    this.playTone({ freq: 190, endFreq: 110, duration: 0.18, type: "sawtooth", gain: 0.1 });
  }

  eruption() {
    this.playTone({ freq: 95, endFreq: 45, duration: 0.35, type: "sawtooth", gain: 0.12 });
  }

  levelClear() {
    [523, 659, 784, 1046].forEach((f, idx) => {
      setTimeout(() => {
        this.playTone({ freq: f, duration: 0.2, type: "triangle", gain: 0.12 });
      }, idx * 85);
    });
  }

  gameOver() {
    [330, 262, 196].forEach((f, idx) => {
      setTimeout(() => {
        this.playTone({ freq: f, duration: 0.25, type: "sawtooth", gain: 0.1 });
      }, idx * 120);
    });
  }
}

export const sound = new SoundEngine();
