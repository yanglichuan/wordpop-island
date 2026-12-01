/**
 * Synthesizes playful toy-box sound effects via Web Audio API with zero external assets.
 */
export class SoundService {
  constructor() {
    this.isMuted = false;
    this.audioContext = null;
  }

  /** @param {boolean} shouldMute */
  setMuted(shouldMute) {
    this.isMuted = Boolean(shouldMute);
  }

  ensureContext() {
    if (this.isMuted || typeof window === 'undefined') {
      return null;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) {
      return null;
    }
    if (!this.audioContext) {
      this.audioContext = new AudioCtor();
    }
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume().catch((err) => console.warn('[SoundService] Resume blocked:', err));
    }
    return this.audioContext;
  }

  playPop() {
    this.playToneSequence([{ freq: 520, endFreq: 780, duration: 0.08, type: 'sine', gain: 0.14 }]);
  }

  playFlip() {
    this.playToneSequence([{ freq: 340, endFreq: 540, duration: 0.09, type: 'triangle', gain: 0.12 }]);
  }

  playSuccess() {
    this.playToneSequence([
      { freq: 523.25, duration: 0.09, offset: 0, type: 'triangle', gain: 0.16 },
      { freq: 659.25, duration: 0.09, offset: 0.08, type: 'triangle', gain: 0.16 },
      { freq: 783.99, duration: 0.16, offset: 0.16, type: 'triangle', gain: 0.18 },
    ]);
  }

  playWrong() {
    this.playToneSequence([
      { freq: 260, endFreq: 190, duration: 0.18, type: 'sawtooth', gain: 0.08 },
    ]);
  }

  playFanfare() {
    this.playToneSequence([
      { freq: 523.25, duration: 0.1, offset: 0, type: 'triangle', gain: 0.16 },
      { freq: 659.25, duration: 0.1, offset: 0.09, type: 'triangle', gain: 0.16 },
      { freq: 783.99, duration: 0.1, offset: 0.18, type: 'triangle', gain: 0.16 },
      { freq: 1046.5, duration: 0.28, offset: 0.27, type: 'sine', gain: 0.18 },
    ]);
  }

  /**
   * @param {Array<{freq: number, endFreq?: number, duration: number, offset?: number, type: OscillatorType, gain: number}>} notes
   */
  playToneSequence(notes) {
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }
    const baseTime = ctx.currentTime;
    for (const note of notes) {
      const start = baseTime + (note.offset || 0);
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.type = note.type;
      osc.frequency.setValueAtTime(note.freq, start);
      if (note.endFreq) {
        osc.frequency.exponentialRampToValueAtTime(note.endFreq, start + note.duration);
      }
      gainNode.gain.setValueAtTime(note.gain, start);
      gainNode.gain.exponentialRampToValueAtTime(0.001, start + note.duration);
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + note.duration + 0.02);
    }
  }
}
