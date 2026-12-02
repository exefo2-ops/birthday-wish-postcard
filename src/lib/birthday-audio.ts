export type BirthdayCue = 'unwrap' | 'wish';

// Sixteen measures of an original waltz in F major, followed by a bar of silence.
// Each melody pair is [beat within the measure, MIDI note].
type Measure = [bass: number, harmony: number, melody: [number, number][]];
const measures: Measure[] = [
  [41, 60, [[0, 69], [1.5, 72], [2, 74]]],
  [40, 55, [[0, 76], [1.75, 72], [2.5, 67]]],
  [38, 57, [[0, 69], [1.25, 77], [2.25, 76]]],
  [46, 65, [[0, 74], [2, 72]]],
  [43, 62, [[0, 70], [1, 74], [2.5, 77]]],
  [48, 64, [[0, 76], [1.5, 79], [2.5, 76]]],
  [45, 60, [[0, 72], [1.5, 69], [2.25, 67]]],
  [41, 57, [[0.25, 65]]],
  [46, 62, [[0, 74], [1.5, 77], [2.25, 79]]],
  [45, 60, [[0, 81], [1.5, 79], [2.25, 77]]],
  [43, 62, [[0, 74], [1.5, 70], [2.25, 74]]],
  [48, 67, [[0, 77], [1.75, 76]]],
  [38, 57, [[0, 77], [1.5, 81], [2.25, 79]]],
  [46, 65, [[0, 77], [1.25, 74], [2.5, 70]]],
  [48, 64, [[0, 72], [1.5, 70], [2.25, 67]]],
  [41, 60, [[0, 69], [1.5, 65]]],
];

type Instrument = 'bell' | 'bass' | 'accompaniment';
type Note = { beat: number; pitch: number; instrument: Instrument };
const score: Note[] = measures.flatMap(([bass, harmony, melody], measure) => {
  const start = measure * 3;
  const notes: Note[] = [
    { beat: start, pitch: bass, instrument: 'bass' },
    { beat: start + 1.035, pitch: harmony, instrument: 'accompaniment' },
  ];
  for (const [offset, pitch] of melody) {
    notes.push({ beat: start + offset + .018, pitch, instrument: 'bell' });
  }
  return notes;
}).sort((a, b) => a.beat - b.beat);

const beatSeconds = 60 / 108;
const loopSeconds = (measures.length + 1) * 3 * beatSeconds;
const timbre = {
  bell: { level: .31, decay: 1.45 },
  bass: { level: .21, decay: 1.25 },
  accompaniment: { level: .13, decay: .86 },
} as const;
const cues: Record<BirthdayCue, [number, number][]> = {
  unwrap: [[0, 72], [.105, 77], [.235, 81]],
  wish: [[0, 79], [.17, 77], [.375, 72], [.57, 77]],
};
type Bus = { gain: GainNode; voices: Map<OscillatorNode, GainNode> };

export class BirthdayAudio {
  private context?: AudioContext;
  private bus?: Bus;
  private draining?: { bus: Bus; timer: number };
  private timer?: number;
  private loopStart = 0;
  private cursor = 0;
  private lastCue = -Infinity;
  private wanted = false;
  private disposed = false;
  private revision = 0;

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisibility);
    }
  }

  get enabled(): boolean {
    return this.wanted;
  }

  // Call directly from the visitor's sound-on gesture, before awaiting other work.
  async enable(): Promise<boolean> {
    if (this.disposed || typeof window === 'undefined') return false;
    const revision = ++this.revision;
    this.wanted = true;
    try {
      if (!this.context) {
        const safari = window as Window & { webkitAudioContext?: typeof AudioContext };
        const Audio = window.AudioContext ?? safari.webkitAudioContext;
        if (!Audio) throw new Error('Web Audio unavailable');
        this.context = new Audio();
        this.context.addEventListener('statechange', this.onContextState);
      }
      if (!document.hidden) {
        // Also queues resume after a suspend that may still be completing.
        await this.context.resume();
      }
      if (this.revision !== revision) return false;
      this.startIfAudible();
      return this.wanted;
    } catch {
      if (this.revision === revision) this.disable();
      return false;
    }
  }

  disable(): void {
    this.wanted = false;
    this.revision++;
    this.stopTransport();
  }

  cue(cue: BirthdayCue): void {
    const context = this.context;
    const bus = this.bus;
    if (!this.wanted || !context || !bus || document.hidden || context.state !== 'running') return;
    const now = context.currentTime;
    if (now - this.lastCue < .4) return;
    this.lastCue = now;
    for (const [delay, pitch] of cues[cue]) {
      this.chime(bus, now + .015 + delay, pitch, 'bell', .72);
    }
  }

  dispose(): void {
    this.disposed = true;
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.onVisibility);
    this.context?.removeEventListener('statechange', this.onContextState);
    this.disable();
    this.finishDrain();
    if (this.context && this.context.state !== 'closed') void this.context.close().catch(() => {});
  }

  private readonly onVisibility = (): void => {
    if (document.hidden) {
      this.stopTransport();
    } else if (this.wanted && this.context) {
      void this.context.resume().then(() => this.startIfAudible()).catch(() => {});
    }
  };

  private readonly onContextState = (): void => {
    if (this.context?.state !== 'running') {
      this.stopTransport();
    } else if (this.wanted && !document.hidden) {
      this.startIfAudible();
    } else if (!this.draining) {
      this.suspendIfIdle();
    }
  };

  private startIfAudible(): void {
    const context = this.context;
    if (!this.wanted || !context || document.hidden || context.state !== 'running' || this.bus) return;
    this.finishDrain();
    const gain = context.createGain();
    gain.gain.value = .26;
    gain.connect(context.destination);
    this.bus = { gain, voices: new Map() };
    this.cursor = 0;
    this.lastCue = -Infinity;
    this.loopStart = context.currentTime + .055;
    this.schedule();
    this.timer = window.setInterval(() => this.schedule(), 85);
  }

  private schedule(): void {
    const context = this.context;
    const bus = this.bus;
    if (!context || !bus || context.state !== 'running' || document.hidden) return;
    const now = context.currentTime;
    if (now - this.loopStart >= loopSeconds) {
      this.loopStart += Math.floor((now - this.loopStart) / loopSeconds) * loopSeconds;
      this.cursor = 0;
    }
    while (this.cursor < score.length) {
      const note = score[this.cursor];
      const onset = this.loopStart + note.beat * beatSeconds;
      if (onset > now + .25) break;
      if (onset >= now - .035) this.chime(bus, Math.max(now, onset), note.pitch, note.instrument);
      this.cursor++;
    }
    if (this.cursor === score.length) {
      this.cursor = 0;
      this.loopStart += loopSeconds;
    }
  }

  private chime(bus: Bus, onset: number, midi: number, instrument: Instrument, expression = 1): void {
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    const { level, decay } = timbre[instrument];
    this.partial(bus, onset, frequency, level * expression, decay);
    // A quiet upper partial falls away first, leaving the warmer fundamental.
    const treble = instrument === 'bell';
    this.partial(bus, onset, frequency * (treble ? 3.004 : 2), level * expression * (treble ? .19 : .23), treble ? .45 : .52);
  }

  private partial(bus: Bus, onset: number, frequency: number, level: number, decay: number): void {
    const context = this.context!;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    envelope.gain.setValueAtTime(.0001, onset);
    envelope.gain.exponentialRampToValueAtTime(level, onset + .012);
    envelope.gain.exponentialRampToValueAtTime(level * .43, onset + decay * .22);
    envelope.gain.exponentialRampToValueAtTime(.0001, onset + decay);
    oscillator.connect(envelope);
    envelope.connect(bus.gain);
    bus.voices.set(oscillator, envelope);
    oscillator.onended = () => {
      bus.voices.delete(oscillator);
      oscillator.disconnect();
      envelope.disconnect();
    };
    oscillator.start(onset);
    oscillator.stop(onset + decay + .01);
  }

  private stopTransport(): void {
    if (this.timer !== undefined) window.clearInterval(this.timer);
    this.timer = undefined;
    const context = this.context;
    const bus = this.bus;
    this.bus = undefined;
    if (!context) return;
    if (context.state !== 'running') this.finishDrain();
    if (!bus) {
      if (!this.draining) this.suspendIfIdle();
      return;
    }
    const now = context.currentTime;
    const fade = context.state === 'running' ? .028 : 0;
    bus.gain.gain.setTargetAtTime(0, now, .006);
    for (const voice of bus.voices.keys()) voice.stop(now + fade);
    if (!fade) {
      this.disconnect(bus);
      return;
    }
    this.draining = { bus, timer: window.setTimeout(() => {
      this.finishDrain();
      this.suspendIfIdle();
    }, 38) };
  }

  private finishDrain(): void {
    if (!this.draining) return;
    window.clearTimeout(this.draining.timer);
    this.disconnect(this.draining.bus);
    this.draining = undefined;
  }

  private disconnect(bus: Bus): void {
    bus.gain.disconnect();
    for (const [voice, envelope] of bus.voices) {
      voice.onended = null;
      voice.disconnect();
      envelope.disconnect();
    }
    bus.voices.clear();
  }

  private suspendIfIdle(): void {
    if (this.context?.state === 'running' && (!this.wanted || document.hidden)) {
      void this.context.suspend().catch(() => {});
    }
  }
}
