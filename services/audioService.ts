
import * as Tone from 'tone';
import { Melody } from '../types';

class AudioEngine {
  private piano!: Tone.PolySynth;
  private subPiano!: Tone.PolySynth;
  private pad!: Tone.PolySynth;
  private masterGain!: Tone.Gain;
  private reverb!: Tone.Reverb;
  private delay!: Tone.FeedbackDelay;
  private filter!: Tone.Filter;
  private initialized: boolean = false;
  private part: Tone.Part | null = null;

  // Active modifiers
  private activeHarmony: Set<string> = new Set();
  private activeChords: Set<string> = new Set();

  constructor() {
    // Defer creation to init()
  }

  async init() {
    if (this.initialized) return;
    await Tone.start();

    this.masterGain = new Tone.Gain(0.6).toDestination();
    
    this.reverb = new Tone.Reverb({ 
      decay: 3.5, 
      preDelay: 0.01,
      wet: 0.4 
    }).connect(this.masterGain);

    this.delay = new Tone.FeedbackDelay({
      delayTime: "8n.",
      feedback: 0.25,
      wet: 0.2
    }).connect(this.reverb);

    this.filter = new Tone.Filter(2800, "lowpass").connect(this.delay);
    
    this.piano = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "amtriangle", modulationType: "sine", harmonicity: 0.5 },
      envelope: { attack: 0.02, decay: 0.4, sustain: 0.2, release: 1.2 }
    }).connect(this.filter);
    this.piano.maxPolyphony = 12;

    this.subPiano = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "sine" },
      envelope: { attack: 0.1, decay: 0.2, sustain: 0.4, release: 1.0 }
    }).connect(this.filter);
    this.subPiano.volume.value = -100;
    this.subPiano.maxPolyphony = 8;

    this.pad = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "sine" },
      envelope: { attack: 1.5, decay: 1, sustain: 0.7, release: 3 }
    }).connect(this.filter);
    this.pad.volume.value = -100;
    this.pad.maxPolyphony = 8;

    await this.reverb.ready;
    this.initialized = true;
    console.log("Audio Engine Stabilized and Ready.");
  }

  private getChordNotes(root: string): string[] {
    const notes = [root];
    if (this.activeChords.has('chord-lush')) {
      notes.push(Tone.Frequency(root).transpose(4).toNote());
      notes.push(Tone.Frequency(root).transpose(7).toNote());
      notes.push(Tone.Frequency(root).transpose(11).toNote());
    }
    if (this.activeChords.has('chord-dark')) {
      notes.push(Tone.Frequency(root).transpose(3).toNote());
      notes.push(Tone.Frequency(root).transpose(6).toNote());
    }
    if (this.activeHarmony.has('harmony-sub')) {
      notes.push(Tone.Frequency(root).transpose(-12).toNote());
    }
    if (this.activeHarmony.has('harmony-fifth')) {
      notes.push(Tone.Frequency(root).transpose(7).toNote());
    }
    return [...new Set(notes)].slice(0, 5);
  }

  playNote(note: string, duration: string | number = "2n", time: number | string = Tone.now()) {
    if (!this.initialized) return;
    const notesToPlay = this.getChordNotes(note);
    this.piano.triggerAttackRelease(notesToPlay, duration, time);
    if (this.pad.volume.value > -50) this.pad.triggerAttackRelease(notesToPlay, "1n", time);
    if (this.activeHarmony.has('harmony-sub')) {
      this.subPiano.triggerAttackRelease(Tone.Frequency(note).transpose(-12).toNote(), duration, time);
    }
  }

  toggleSequence(melody: Melody, callback: (note: string) => void) {
    if (Tone.Transport.state === 'started') {
      Tone.Transport.stop();
      Tone.Transport.cancel(0);
      if (this.part) {
        this.part.dispose();
        this.part = null;
      }
    } else {
      Tone.Transport.cancel(0);

      Tone.Transport.bpm.value = melody.bpm ?? 70;
      Tone.Transport.timeSignature = melody.timeSignature ?? 4;

      this.part = new Tone.Part((time, value) => {
        this.playNote(value.note, value.duration, time);
        Tone.Draw.schedule(() => callback(value.note), time);
      }, melody.notes);
      
      this.part.loop = true;
      this.part.loopEnd = melody.loopEnd;
      this.part.start(0);
      Tone.Transport.start();
    }
  }

  updateControl(id: string, active: boolean) {
    if (!this.initialized) return;
    switch(id) {
      case 'effect-reverb': this.reverb.wet.rampTo(active ? 0.6 : 0.1, 0.5); break;
      case 'effect-delay': this.delay.wet.rampTo(active ? 0.3 : 0, 0.5); break;
      case 'style-pad': this.pad.volume.rampTo(active ? -15 : -100, 2); break;
      case 'style-glass': this.piano.set({ oscillator: { type: active ? "fmsquare" : "amtriangle" } }); break;
      case 'harmony-sub': active ? this.activeHarmony.add(id) : this.activeHarmony.delete(id); this.subPiano.volume.rampTo(active ? -12 : -100, 1); break;
      case 'harmony-fifth': active ? this.activeHarmony.add(id) : this.activeHarmony.delete(id); break;
      case 'chord-lush':
      case 'chord-dark': active ? this.activeChords.add(id) : this.activeChords.delete(id); break;
    }
  }

  get state() { return Tone.Transport.state; }
}

export const audioEngine = new AudioEngine();
