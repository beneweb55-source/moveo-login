/**
 * Web Audio chain: volume boost, sound presets and the analyser used by
 * subtitle auto-sync. Preset values are Movix's (src/components/HLSPlayer.tsx,
 * CC BY-NC 4.0 — see lib/movix/NOTICE.md).
 */
export type AudioPreset = 'off' | 'cinema' | 'music' | 'dialogue';

interface PresetValues {
  bass: [gain: number, freq: number];
  mid: [gain: number, freq: number, q: number];
  treble: [gain: number, freq: number];
  comp: [threshold: number, knee: number, ratio: number, attack: number, release: number];
}

export const AUDIO_PRESETS: Record<AudioPreset, PresetValues> = {
  off: { bass: [0, 200], mid: [0, 2000, 1], treble: [0, 6000], comp: [0, 40, 1, 0, 0.25] },
  cinema: { bass: [8, 150], mid: [3, 2500, 0.8], treble: [4, 8000], comp: [-24, 30, 4, 0.003, 0.25] },
  music: { bass: [6, 200], mid: [-1, 1500, 1.2], treble: [5, 6000], comp: [-18, 20, 3, 0.005, 0.15] },
  dialogue: { bass: [-2, 200], mid: [7, 3000, 1.5], treble: [3, 5000], comp: [-30, 20, 6, 0.001, 0.1] },
};

export interface AudioGraph {
  analyser: AnalyserNode;
  setBoost: (gain: number) => void;
  setPreset: (preset: AudioPreset) => void;
  resume: () => void;
  close: () => void;
}

/** A media element can only ever be connected once: keep the graph per element. */
const graphs = new WeakMap<HTMLMediaElement, AudioGraph>();

export const audioGraphFor = (video: HTMLMediaElement): AudioGraph | null => {
  const existing = graphs.get(video);
  if (existing) return existing;
  const Context =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Context) return null;
  try {
    const context = new Context();
    const source = context.createMediaElementSource(video);
    const bass = context.createBiquadFilter();
    bass.type = 'lowshelf';
    const mid = context.createBiquadFilter();
    mid.type = 'peaking';
    const treble = context.createBiquadFilter();
    treble.type = 'highshelf';
    const comp = context.createDynamicsCompressor();
    const gain = context.createGain();
    const analyser = context.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.2;
    source.connect(analyser);
    source.connect(bass).connect(mid).connect(treble).connect(comp).connect(gain).connect(context.destination);

    const graph: AudioGraph = {
      analyser,
      setBoost: (value) => {
        gain.gain.value = value;
      },
      setPreset: (preset) => {
        const v = AUDIO_PRESETS[preset];
        [bass.gain.value, bass.frequency.value] = v.bass;
        [mid.gain.value, mid.frequency.value, mid.Q.value] = v.mid;
        [treble.gain.value, treble.frequency.value] = v.treble;
        [comp.threshold.value, comp.knee.value, comp.ratio.value, comp.attack.value, comp.release.value] = v.comp;
      },
      resume: () => {
        if (context.state === 'suspended') void context.resume().catch(() => {});
      },
      close: () => {
        void context.close().catch(() => {});
      },
    };
    graph.setPreset('off');
    graph.resume();
    graphs.set(video, graph);
    return graph;
  } catch {
    return null;
  }
};
