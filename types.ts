
export enum MusicStyle {
  CLASSICAL = 'Classical',
  DREAMY = 'Dreamy Pad',
  DIGITAL = 'Digital E-Piano',
  CINEMATIC = 'Cinematic Strings',
  LOFI = 'Lo-Fi Chill'
}

export type ControlType = 'harmony' | 'style' | 'effect' | 'chord';

export interface WallControl {
  id: string;
  label: string;
  description: string;
  isActive: boolean;
  type: ControlType;
  color: string;
  value?: any;
}

export interface PianoKeyState {
  note: string;
  isPressed: boolean;
}

export type MelodyNote = {
  time: string | number;
  note: string;
  duration: string | number;
};

export type Melody = {
  id: string;
  name: string;
  composer: string;
  loopEnd: string | number;
  bpm?: number;
  timeSignature?: number;
  notes: MelodyNote[];
};
