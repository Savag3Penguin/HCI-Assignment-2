export type SafetySound =
  | "review"
  | "urgent"
  | "disconnection"
  | "lowBattery"
  | "confirmation"
  | "test";

export class SafetyAudio {
  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private volume = 0.5;
  private muted = false;
  private urgentTimer: number | null = null;
  private activeNodes = new Set<{ oscillator: OscillatorNode; gain: GainNode; urgent: boolean }>();

  async enable() {
    if (typeof AudioContext === "undefined")
      throw new Error("Web Audio is not supported in this browser.");
    if (!this.context || this.context.state === "closed") {
      this.context = new AudioContext();
      this.masterGain = this.context.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.context.destination);
    }
    await this.context.resume();
    if (this.context.state !== "running") throw new Error("The audio system could not be started.");
  }

  get enabled() {
    return this.context?.state === "running";
  }

  setVolume(volume: number) {
    this.volume = Math.min(1, Math.max(0, volume));
    if (this.context && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.context.currentTime, 0.03);
    }
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) this.stopAll();
  }

  play(sound: SafetySound) {
    if (!this.enabled || this.muted) return;
    switch (sound) {
      case "review":
        this.sequence(
          [
            [740, 0.14],
            [590, 0.14],
          ],
          0.16,
        );
        break;
      case "urgent":
        this.stopUrgent();
        this.playUrgentSequence();
        this.urgentTimer = window.setInterval(() => this.playUrgentSequence(), 1250);
        break;
      case "disconnection":
        this.sequence([[260, 0.34]], 0);
        break;
      case "lowBattery":
        this.sequence(
          [
            [460, 0.12],
            [390, 0.12],
          ],
          0.13,
        );
        break;
      case "confirmation":
      case "test":
        this.sequence(
          [
            [520, 0.1],
            [680, 0.12],
          ],
          0.12,
        );
        break;
    }
  }

  stopUrgent() {
    if (this.urgentTimer !== null) {
      window.clearInterval(this.urgentTimer);
      this.urgentTimer = null;
    }
    this.stopNodes(true);
  }

  stopAll() {
    this.stopUrgent();
    this.stopNodes(false);
  }

  dispose() {
    this.stopAll();
    const context = this.context;
    this.context = null;
    this.masterGain = null;
    if (context && context.state !== "closed") void context.close();
  }

  private playUrgentSequence() {
    this.sequence(
      [
        [880, 0.2],
        [660, 0.2],
      ],
      0.14,
      true,
    );
  }

  private sequence(tones: Array<[number, number]>, gap: number, urgent = false) {
    let offset = 0;
    for (const [frequency, duration] of tones) {
      this.playTone(frequency, duration, offset, urgent);
      offset += duration + gap;
    }
  }

  private playTone(frequency: number, duration: number, delay: number, urgent: boolean) {
    if (!this.context || !this.masterGain || this.muted) return;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const start = this.context.currentTime + delay;
    const end = start + duration;
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.18, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    oscillator.connect(gain);
    gain.connect(this.masterGain);
    const node = { oscillator, gain, urgent };
    this.activeNodes.add(node);
    oscillator.onended = () => this.activeNodes.delete(node);
    oscillator.start(start);
    oscillator.stop(end + 0.01);
  }

  private stopNodes(urgentOnly: boolean) {
    if (!this.context) return;
    const now = this.context.currentTime;
    for (const node of this.activeNodes) {
      if (urgentOnly && !node.urgent) continue;
      node.gain.gain.cancelScheduledValues(now);
      node.gain.gain.setTargetAtTime(0.0001, now, 0.015);
      try {
        node.oscillator.stop(now + 0.08);
      } catch {
        // The oscillator may already have stopped naturally.
      }
      this.activeNodes.delete(node);
    }
  }
}
