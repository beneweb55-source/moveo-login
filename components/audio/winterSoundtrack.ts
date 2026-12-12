/**
 * MOVEO WINTER RADIO — moteur sonorier original (aucun fichier externe).
 *
 * La bande-son est **composée en direct** par Web Audio : une progression de
 *16 mesures en Fa majeur (Fmaj7 · Dm7 · B♭maj7 · Cadd9 · F · Am7 · Gm7 · C7sus
 * puis phrase B) jouée par cinq voix — piano feutré, celesta, cordes, contrebasse,
 * glockenspiel — plus un souffle de cinéma aux frontières de phrase. Réverbération
 * à convolution (impulsion générée), compression de sécurité, variation déterministe
 * à chaque cycle : la boucle n'a pas de couture perceptible et n'est jamais
 * identique deux fois.
 *
 * Licences : composition et synthèse intégralement originales, générées dans
 * le navigateur — aucune ressource tierce, aucun droit à vérifier.
 *
 * Politique d'autoplay : tentative de lecture au chargement ; si le navigateur
 * refuse, on attend le premier geste naturel (clic / touche). La préférence
 * (activé par défaut, volume) est mémorisée. `suppress()` coupe la musique
 * pendant la lecture d'un film sans toucher à la préférence.
 */

const K_ENABLED = "moveo.audio.enabled";
const K_VOL = "moveo.audio.vol";

export type TrackState = "idle" | "playing" | "paused" | "blocked";
export type SfxName = "chime" | "bell" | "paper" | "tick";

const BPM = 66;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;
const LOOP_BARS = 16;
const SCHEDULE_AHEAD = 0.16;

/** Progression : phrase A (mesures 0-7) puis phrase B (8-15), retour au début. */
const CHORDS: number[][] = [
  [53, 57, 60, 64], // Fmaj7
  [50, 53, 57, 60], // Dm7
  [46, 50, 53, 57], // B♭maj7
  [48, 52, 55, 62], // Cadd9
  [53, 57, 60, 64], // Fmaj7
  [45, 48, 52, 55], // Am7
  [43, 46, 50, 53], // Gm7
  [48, 53, 55, 58], // C7sus
  [53, 57, 60, 64], // Fmaj7
  [50, 53, 57, 60], // Dm7
  [46, 50, 53, 57], // B♭maj7
  [48, 52, 55, 62], // Cadd9
  [45, 48, 52, 55], // Am7
  [50, 53, 57, 60], // Dm7
  [43, 46, 50, 53], // Gm7
  [48, 52, 55, 58], // C7sus → boucle
];

/** Pentatonique de Fa (F4 → A5) pour la mélodie. */
const PENT = [65, 67, 69, 72, 74, 77, 79, 81, 84, 86, 89];

const midiToFreq = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const readPref = (key: string, fallback: string) => {
  try {
    return window.localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
};
const writePref = (key: string, value: string) => {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* stockage indisponible : on continue sans mémorisation */
  }
};

class WinterSoundtrack {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private reverb: ConvolverNode | null = null;
  private wet: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;

  private timer: number | null = null;
  private nextBarTime = 0;
  private barCursor = 0;

  state: TrackState = "idle";
  suppressed = false;
  enabled = readPref(K_ENABLED, "1") !== "0";
  vol = Math.min(1, Math.max(0, Number(readPref(K_VOL, "0.5")) || 0.5));

  private gestureCleanup: (() => void) | null = null;
  private blockedWatch: number | null = null;
  private signatureDone = false;
  /** Compteurs de diagnostic (QA). */
  attempts = 0;
  lastAttempt = "";

  /* ------------------------------------------------------------------ */
  /* Contexte & graphe                                                   */
  /* ------------------------------------------------------------------ */

  private ensure(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (this.ctx) return this.ctx;
    const Ctor: typeof AudioContext | undefined =
      window.AudioContext || (window as any).webkitAudioContext;
    if (!Ctor) return null;
    const ctx = new Ctor();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 22;
    comp.ratio.value = 5;
    comp.attack.value = 0.012;
    comp.release.value = 0.32;
    master.connect(comp).connect(ctx.destination);

    const musicBus = ctx.createGain();
    musicBus.gain.value = 0.92;
    musicBus.connect(master);

    const sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.9;
    sfxBus.connect(master);

    const reverb = ctx.createConvolver();
    reverb.buffer = this.makeImpulse(ctx, 2.7);
    const wet = ctx.createGain();
    wet.gain.value = 0.5;
    reverb.connect(wet).connect(musicBus);

    // bruit blanc réutilisable (souffles, papier)
    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuf = noise;

    this.master = master;
    this.musicBus = musicBus;
    this.sfxBus = sfxBus;
    this.reverb = reverb;
    this.wet = wet;
    return ctx;
  }

  private makeImpulse(ctx: AudioContext, seconds: number) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.9);
      }
    }
    return buf;
  }

  /* ------------------------------------------------------------------ */
  /* Voix                                                                */
  /* ------------------------------------------------------------------ */

  private send(node: AudioNode, amount: number) {
    if (!this.reverb) return;
    const g = this.ctx!.createGain();
    g.gain.value = amount;
    node.connect(g).connect(this.reverb!);
  }

  private pan(node: AudioNode, p: number) {
    if (!this.ctx!.createStereoPanner) {
      node.connect(this.musicBus!);
      return;
    }
    const pn = this.ctx!.createStereoPanner();
    pn.pan.value = p;
    node.connect(pn).connect(this.musicBus!);
  }

  /** Piano feutré : triangle + octave, filtre doux, décroissance exponentielle. */
  private piano(f: number, t: number, vel: number, dur: number) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(2400, t);
    lp.frequency.exponentialRampToValueAtTime(700, t + dur);
    lp.Q.value = 0.4;
    const o1 = ctx.createOscillator();
    o1.type = "triangle";
    o1.frequency.value = f;
    o1.detune.value = -3;
    const o2 = ctx.createOscillator();
    o2.type = "sine";
    o2.frequency.value = f * 2;
    const g2 = ctx.createGain();
    g2.gain.value = 0.22;
    o1.connect(lp);
    o2.connect(g2).connect(lp);
    lp.connect(g);
    const peak = 0.16 * vel;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    this.pan(g, -0.08);
    this.send(g, 0.34);
    o1.start(t);
    o2.start(t);
    o1.stop(t + dur + 0.12);
    o2.stop(t + dur + 0.12);
  }

  /** Celesta : sinusoïde + partie inharmonique, attaque cristalline. */
  private celesta(f: number, t: number, gain: number, dur = 1.1) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const o1 = ctx.createOscillator();
    o1.type = "sine";
    o1.frequency.value = f;
    const o2 = ctx.createOscillator();
    o2.type = "sine";
    o2.frequency.value = f * 4.02;
    const g2 = ctx.createGain();
    g2.gain.value = 0.16;
    o1.connect(g);
    o2.connect(g2).connect(g);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    this.pan(g, -0.32);
    this.send(g, 0.5);
    o1.start(t);
    o2.start(t);
    o1.stop(t + dur + 0.1);
    o2.stop(t + dur + 0.1);
  }

  /** Glockenspiel : partie4e partielle (2,76) — clochette haute, rare. */
  private glock(f: number, t: number, gain = 0.075, dur = 1.7) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const parts: [number, number][] = [
      [1, 1],
      [2.76, 0.34],
      [5.4, 0.12],
    ];
    const oscs = parts.map(([mult, amp]) => {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = f * mult;
      const og = ctx.createGain();
      og.gain.value = amp;
      o.connect(og).connect(g);
      return o;
    });
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    this.pan(g, 0.34);
    this.send(g, 0.55);
    oscs.forEach((o) => {
      o.start(t);
      o.stop(t + dur + 0.1);
    });
  }

  /** Cordes : trois scies désaccordées, filtre passe-bas, entrée lente. */
  private strings(f: number, t: number, dur: number, gain: number) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(620, t);
    lp.frequency.linearRampToValueAtTime(1050, t + dur * 0.5);
    lp.Q.value = 0.7;
    [-7, 0, 7].forEach((cents) => {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = f;
      o.detune.value = cents;
      const og = ctx.createGain();
      og.gain.value = 0.3;
      o.connect(og).connect(lp);
      o.start(t);
      o.stop(t + dur + 0.3);
    });
    lp.connect(g);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 1.05);
    g.gain.setValueAtTime(gain, t + dur * 0.72);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.25);
    this.pan(g, 0.05);
    this.send(g, 0.3);
  }

  /** Contrebasse : sinusoïde ronde, attaque courte, tenue de mesure. */
  private bass(f: number, t: number, dur: number, gain = 0.17) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const o1 = ctx.createOscillator();
    o1.type = "sine";
    o1.frequency.value = f;
    const o2 = ctx.createOscillator();
    o2.type = "triangle";
    o2.frequency.value = f;
    const g2 = ctx.createGain();
    g2.gain.value = 0.18;
    o1.connect(g);
    o2.connect(g2).connect(g);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.07);
    g.gain.setValueAtTime(gain, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(this.musicBus!);
    this.send(g, 0.08);
    o1.start(t);
    o2.start(t);
    o1.stop(t + dur + 0.15);
    o2.stop(t + dur + 0.15);
  }

  /** Souffle de cinéma : bruit filtré en montée, aux frontières de phrase. */
  private swell(t: number, dur = 1.5) {
    const ctx = this.ctx!;
    if (!this.noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 1.1;
    bp.frequency.setValueAtTime(360, t);
    bp.frequency.exponentialRampToValueAtTime(3600, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.05, t + dur * 0.82);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    src.connect(bp).connect(g);
    this.pan(g, 0);
    this.send(g, 0.45);
    src.start(t, Math.random());
    src.stop(t + dur + 0.05);
  }

  /* ------------------------------------------------------------------ */
  /* Composition — une mesure planifiée à la fois                        */
  /* ------------------------------------------------------------------ */

  private scheduleBar(barIdx: number, t: number, cycle: number) {
    const ctx = this.ctx;
    if (!ctx || !this.musicBus) return;
    const chord = CHORDS[barIdx % LOOP_BARS];
    const phraseB = barIdx % LOOP_BARS >= 8;
    const rnd = mulberry32(9173 + cycle * 131 + barIdx * 17);

    // Cordes : nappe continue, plus dense en phrase B.
    const padNotes = phraseB ? chord : chord.slice(0, 3);
    padNotes.forEach((m, i) => {
      this.strings(midiToFreq(m), t + i * 0.045, BAR * 0.96, phraseB ? 0.05 : 0.042);
    });

    // Contrebasse : fondation.
    this.bass(midiToFreq(chord[0] - 12), t, BAR * 0.62);
    if (phraseB && rnd() < 0.55) {
      this.bass(midiToFreq(chord[0] - 5), t + BEAT * 3.5, BEAT * 0.9, 0.12);
    }

    // Piano feutré : ancre sur l'accord + marche pentatonique, beaucoup de silences.
    if (rnd() < (phraseB ? 0.9 : 0.72)) {
      const anchor = chord[rnd() < 0.5 ? 1 : 2] + 12;
      this.piano(midiToFreq(anchor), t, 0.55 + rnd() * 0.4, 2.1 + rnd() * 0.7);
      const beats = [0.5, 1, 1.5, 2, 2.5, 3, 3.5].sort(() => rnd() - 0.5);
      const count = phraseB ? 2 + Math.floor(rnd() * 2) : 1 + Math.floor(rnd() * 2);
      let prev = anchor;
      for (let i = 0; i < count; i++) {
        if (rnd() < 0.28) continue; // respirations
        const step = PENT[Math.floor(rnd() * PENT.length)];
        const note = Math.max(65, Math.min(89, step + (rnd() < 0.3 ? 12 : 0)));
        prev = Math.abs(note - prev) > 14 ? prev : note;
        this.piano(midiToFreq(prev), t + beats[i] * BEAT, 0.35 + rnd() * 0.4, 1.3 + rnd() * 0.9);
      }
    }

    // Celesta : arpège ténu sur les tierces de l'accord.
    if (rnd() < 0.88) {
      const pattern = [1, 2, 3, 2];
      for (let i = 0; i < 8; i++) {
        if (rnd() < 0.32) continue;
        const m = chord[pattern[i % pattern.length]] + 12;
        this.celesta(midiToFreq(m), t + i * (BEAT / 2), phraseB ? 0.05 : 0.036, 0.9);
      }
    }

    // Glockenspiel : accents rares, aigu.
    if (barIdx % 4 === 0) {
      this.glock(midiToFreq(chord[3] + 12), t, 0.07);
      if (rnd() < 0.2) this.glock(midiToFreq(chord[2] + 24), t + BEAT * 2.5, 0.045, 1.2);
    }

    // Souffle de cinéma avant les retours de phrase.
    if (barIdx % 8 === 7) this.swell(t + BEAT * 2.4, 1.5);
  }

  private tick = () => {
    const ctx = this.ctx;
    if (!ctx || this.state !== "playing") return;
    while (this.nextBarTime < ctx.currentTime + SCHEDULE_AHEAD) {
      if (!this.suppressed) {
        this.scheduleBar(this.barCursor % LOOP_BARS, this.nextBarTime, Math.floor(this.barCursor / LOOP_BARS));
      }
      this.nextBarTime += BAR;
      this.barCursor++;
    }
    // Reprise après suspension prolongée : on recale l'horloge sur le présent.
    if (this.nextBarTime < ctx.currentTime - 1) this.nextBarTime = ctx.currentTime + 0.08;
  };

  /* ------------------------------------------------------------------ */
  /* Transport                                                           */
  /* ------------------------------------------------------------------ */

  private fadeTo(target: number, duration: number) {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(target, now + duration);
  }

  private armGesture() {
    if (this.gestureCleanup) return;
    const handler = () => {
      if (!this.enabled || (this.state !== "blocked" && this.state !== "idle")) {
        this.disarmGesture();
        return;
      }
      this.attemptAutoStart();
    };
    window.addEventListener("pointerdown", handler, { passive: true });
    window.addEventListener("keydown", handler);
    this.gestureCleanup = () => {
      window.removeEventListener("pointerdown", handler);
      window.removeEventListener("keydown", handler);
    };
  }

  private disarmGesture() {
    this.gestureCleanup?.();
    this.gestureCleanup = null;
  }

  /** Tentative de lecture au chargement ; srefuse → premier geste naturel. */
  attemptAutoStart() {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    this.attempts += 1;
    const run = () => {
      if (!this.enabled || this.suppressed) {
        this.lastAttempt = "abort:enabled-or-suppressed";
        return;
      }
      if (ctx.state !== "running") {
        this.lastAttempt = `not-running:${ctx.state}`;
        this.state = "blocked";
        this.armGesture();
        this.emit();
        return;
      }
      this.lastAttempt = "ok";
      if (this.state === "playing") return;
      this.state = "playing";
      this.disarmGesture();
      if (this.blockedWatch) {
        window.clearTimeout(this.blockedWatch);
        this.blockedWatch = null;
      }
      this.nextBarTime = Math.max(this.nextBarTime, ctx.currentTime + 0.14);
      if (this.timer == null) this.timer = window.setInterval(this.tick, 25);
      this.fadeTo(this.vol, 2.6);
      this.playSignature();
      this.emit();
    };
    ctx.resume().then(run).catch((err: any) => {
      this.lastAttempt = `reject:${err?.name || err?.message || "?"}`;
      this.state = "blocked";
      this.armGesture();
      this.emit();
    });
    // Certains navigateurs laissent resume() sans jamais résoudre : garde-fou.
    if (this.blockedWatch == null) {
      this.blockedWatch = window.setTimeout(() => {
        this.blockedWatch = null;
        if (this.state !== "playing" && this.enabled && ctx.state !== "running") {
          this.state = "blocked";
          this.armGesture();
          this.emit();
        }
      }, 1400);
    }
  }

  pause(byUser = true) {
    if (this.state !== "playing") return;
    this.fadeTo(0, byUser ? 0.9 : 0.5);
    const done = () => {
      if (this.state === "playing") return;
      if (this.timer != null) {
        window.clearInterval(this.timer);
        this.timer = null;
      }
    };
    this.state = byUser ? "paused" : this.state;
    this.emit();
    window.setTimeout(done, byUser ? 950 : 550);
  }

  /** Pause douce imposée (film en cours) — la préférence n'est pas touchée. */
  suppress() {
    if (this.suppressed) return;
    this.suppressed = true;
    if (this.state === "playing") this.fadeTo(0, 0.6);
    this.emit();
  }

  unsuppress() {
    if (!this.suppressed) return;
    this.suppressed = false;
    if (this.state === "playing" && this.ctx?.state === "running") {
      this.fadeTo(this.vol, 1.4);
    }
    this.emit();
  }

  /** Pause du widget = désactivation mémorisée (respect du choix au retour). */
  toggle() {
    if (this.state === "playing") {
      this.setEnabled(false);
    } else {
      this.setEnabled(true);
    }
  }

  setVolume(v: number) {
    this.vol = Math.min(1, Math.max(0, v));
    writePref(K_VOL, String(Math.round(this.vol * 100) / 100));
    if (this.state === "playing" && !this.suppressed) this.fadeTo(this.vol, 0.18);
    this.applySfxLevel();
    this.emit();
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    writePref(K_ENABLED, on ? "1" : "0");
    if (!on) {
      this.pause(true);
      this.disarmGesture();
    } else {
      this.attemptAutoStart();
    }
    this.emit();
  }

  private applySfxLevel() {
    if (this.sfxBus) this.sfxBus.gain.value = 0.9 * Math.max(0.25, this.vol);
  }

  /* ------------------------------------------------------------------ */
  /* Signette + sons                                                     */
  /* ------------------------------------------------------------------ */

  /** Signature : trois notes cristallines une fois par session. */
  private playSignature() {
    if (this.signatureDone) return;
    try {
      if (sessionStorage.getItem("moveo.audio.sig") === "1") return;
      sessionStorage.setItem("moveo.audio.sig", "1");
    } catch {
      /* sans sessionStorage : une seule fois par vie du module */
    }
    this.signatureDone = true;
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + 0.5;
    [84, 89, 93].forEach((m, i) =>
      this.celesta(midiToFreq(m), t + i * 0.16, 0.075, 2.4),
    );
  }

  /** Sons d'intention — très discrets, seulement si la piste tourne. */
  playSfx(name: SfxName) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running" || !this.sfxBus || this.suppressed) return;
    const t = ctx.currentTime + 0.01;
    this.applySfxLevel();
    if (name === "chime") {
      [84, 88, 91].forEach((m, i) => {
        const g = ctx.createGain();
        const o = ctx.createOscillator();
        o.type = "sine";
        o.frequency.value = midiToFreq(m);
        o.connect(g).connect(this.sfxBus!);
        g.gain.setValueAtTime(0.0001, t + i * 0.12);
        g.gain.linearRampToValueAtTime(0.1, t + i * 0.12 + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.12 + 1.6);
        o.start(t + i * 0.12);
        o.stop(t + i * 0.12 + 1.7);
        this.send(g, 0.5);
      });
    } else if (name === "bell") {
      const g = ctx.createGain();
      const parts: [number, number][] = [
        [1, 1],
        [2.01, 0.4],
        [3.02, 0.18],
      ];
      parts.forEach(([mult, amp]) => {
        const o = ctx.createOscillator();
        o.type = "sine";
        o.frequency.value = midiToFreq(77) * mult;
        const og = ctx.createGain();
        og.gain.value = amp;
        o.connect(og).connect(g);
        o.start(t);
        o.stop(t + 1.9);
      });
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
      g.connect(this.sfxBus);
      this.send(g, 0.55);
    } else if (name === "paper") {
      // Froissement de papier cadeau : trois grains filtrés.
      for (let i = 0; i < 3; i++) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 1600 + Math.random() * 2600;
        bp.Q.value = 0.9;
        const g = ctx.createGain();
        const st = t + i * 0.07 + Math.random() * 0.03;
        g.gain.setValueAtTime(0.0001, st);
        g.gain.linearRampToValueAtTime(0.16 - i * 0.03, st + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, st + 0.11);
        src.connect(bp).connect(g).connect(this.sfxBus!);
        src.start(st, Math.random() * 1.2, 0.16);
        src.stop(st + 0.2);
      }
    } else if (name === "tick") {
      const g = ctx.createGain();
      const o = ctx.createOscillator();
      o.type = "triangle";
      o.frequency.setValueAtTime(1180, t);
      o.frequency.exponentialRampToValueAtTime(740, t + 0.07);
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 3200;
      o.connect(lp).connect(g).connect(this.sfxBus!);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.07, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      o.start(t);
      o.stop(t + 0.12);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Cycle de vie                                                        */
  /* ------------------------------------------------------------------ */

  private listeners = new Set<() => void>();
  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }
  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  handleVisibility() {
    const ctx = this.ctx;
    if (!ctx) return;
    if (document.hidden) {
      if (this.state === "playing") {
        this.fadeTo(0, 0.4);
        window.setTimeout(() => {
          if (document.hidden && this.state === "playing") ctx.suspend().catch(() => {});
        }, 420);
      }
    } else if (this.state === "playing" && !this.suppressed) {
      ctx.resume().then(() => this.fadeTo(this.vol, 1.2)).catch(() => {});
    }
  }

  /** Pastille de debug pour la QA (drapeaux seulement). */
  installDebugHandle() {
    const w = window as any;
    w.__mvAudio = {
      get state() {
        return soundtrack.state;
      },
      get suppressed() {
        return soundtrack.suppressed;
      },
      get volume() {
        return soundtrack.vol;
      },
      get enabled() {
        return soundtrack.enabled;
      },
      get ctxState() {
        return soundtrack.ctx?.state ?? "none";
      },
      get attempts() {
        return soundtrack.attempts;
      },
      get lastAttempt() {
        return soundtrack.lastAttempt;
      },
      get gestureArmed() {
        return soundtrack.gestureCleanup != null;
      },
    };
  }

  dispose() {
    this.disarmGesture();
    if (this.timer != null) window.clearInterval(this.timer);
    this.timer = null;
    this.ctx?.close().catch(() => {});
    this.ctx = null;
  }
}

export const soundtrack = new WinterSoundtrack();
