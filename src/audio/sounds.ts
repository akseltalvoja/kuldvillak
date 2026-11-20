export const SOUND_KINDS = ['correct', 'wrong'] as const
export type SoundKind = (typeof SOUND_KINDS)[number]

export type SoundPlayer = {
  /** Must be called from a user gesture: browsers keep audio suspended until then. */
  enable: () => Promise<void>
  play: (kind: SoundKind) => void
}

type Note = { freq: number; start: number; length: number; type: OscillatorType; peak: number; slideTo?: number }

const NOTES: Record<SoundKind, Note[]> = {
  // Rising major arpeggio: C5, E5, G5, C6.
  correct: [523.25, 659.25, 783.99, 1046.5].map((freq, i) => ({ freq, start: i * 0.09, length: i === 3 ? 0.4 : 0.16, type: 'triangle', peak: 0.28 })),
  // Low falling buzz.
  wrong: [{ freq: 180, slideTo: 90, start: 0, length: 0.5, type: 'sawtooth', peak: 0.22 }],
}

/** Synthesized effects (no asset files). Silent until enable() succeeds. */
export function createSoundPlayer(): SoundPlayer {
  let context: AudioContext | null = null

  function schedule(ctx: AudioContext, note: Note) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const t0 = ctx.currentTime + note.start
    osc.type = note.type
    osc.frequency.setValueAtTime(note.freq, t0)
    if (note.slideTo) osc.frequency.exponentialRampToValueAtTime(note.slideTo, t0 + note.length)
    // Short attack and exponential release avoid clicks.
    gain.gain.setValueAtTime(0.0001, t0)
    gain.gain.exponentialRampToValueAtTime(note.peak, t0 + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + note.length)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t0)
    osc.stop(t0 + note.length + 0.05)
  }

  return {
    async enable() {
      context ??= new AudioContext()
      if (context.state === 'suspended') await context.resume()
    },
    play(kind) {
      const ctx = context
      if (!ctx || ctx.state !== 'running') return
      NOTES[kind].forEach((note) => schedule(ctx, note))
    },
  }
}
