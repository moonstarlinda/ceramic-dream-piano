
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Sparkles, Play, Pause, RefreshCw, Music, Zap, Loader2, ChevronRight, ChevronLeft } from 'lucide-react';
import PianoKey from './components/PianoKey';
import WallButton from './components/WallButton';
import { WallControl, Melody } from './types';
import { INITIAL_WALL_CONTROLS, MELODIES } from './constants';
import { audioEngine } from './services/audioService';
import { getDreamInterpretation } from './services/geminiService';

// Optimized range: C3 to B5 (36 notes total).
const ALL_NOTES = [
  'C3', 'C#3', 'D3', 'D#3', 'E3', 'F3', 'F#3', 'G3', 'G#3', 'A3', 'A#3', 'B3',
  'C4', 'C#4', 'D4', 'D#4', 'E4', 'F4', 'F#4', 'G4', 'G#4', 'A4', 'A#4', 'B4',
  'C5', 'C#5', 'D5', 'D#5', 'E5', 'F5', 'F#5', 'G5', 'G#5', 'A5', 'A#5', 'B5'
];

// Physical keyboard mapping
const KEY_MAP: Record<string, string> = {
  // Lower Octave (C3)
  'z': 'C3', 's': 'C#3', 'x': 'D3', 'd': 'D#3', 'c': 'E3', 'v': 'F3', 'g': 'F#3', 'b': 'G3', 'h': 'G#3', 'n': 'A3', 'j': 'A#3', 'm': 'B3',
  // Middle Octave (C4)
  'q': 'C4', '2': 'C#4', 'w': 'D4', '3': 'D#4', 'e': 'E4', 'r': 'F4', '5': 'F#4', 't': 'G4', '6': 'G#4', 'y': 'A4', '7': 'A#4', 'u': 'B4',
  // Upper Octave (C5)
  'i': 'C5', '9': 'C#5', 'o': 'D5', '0': 'D#5', 'p': 'E5', '[': 'F5', '=': 'F#5', ']': 'G5'
};

// Create a reverse mapping for the hints: Note -> Key
const NOTE_TO_KEY = Object.entries(KEY_MAP).reduce((acc, [key, note]) => {
  acc[note] = key;
  return acc;
}, {} as Record<string, string>);

const App: React.FC = () => {
  const [controls, setControls] = useState<WallControl[]>(INITIAL_WALL_CONTROLS);
  const [activeNotes, setActiveNotes] = useState<Set<string>>(new Set());
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [currentMelodyIndex, setCurrentMelodyIndex] = useState(0);
  const [interpretation, setInterpretation] = useState("The ivory keys hold the weight of a billion stars...");
  const [isLoadingInterpretation, setIsLoadingInterpretation] = useState(false);
  const [isEngineReady, setIsEngineReady] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);

  const currentMelody = MELODIES[currentMelodyIndex];
  const activeNotesRef = useRef<Set<string>>(new Set());
  const heldKeysRef = useRef<Set<string>>(new Set());

  const buttonConfigs = [
    { top: '8%', left: '2%', shape: 'square' as const, size: 'w-40 h-40' },
    { top: '8%', left: '27%', shape: 'circle' as const, size: 'w-40 h-40' },
    { top: '8%', left: '52%', shape: 'square' as const, size: 'w-40 h-40' },
    { top: '8%', left: '77%', shape: 'circle' as const, size: 'w-40 h-40' },
    { top: '54%', left: '2%', shape: 'circle' as const, size: 'w-40 h-40' },
    { top: '54%', left: '27%', shape: 'square' as const, size: 'w-40 h-40' },
    { top: '54%', left: '52%', shape: 'circle' as const, size: 'w-40 h-40' },
    { top: '54%', left: '77%', shape: 'square' as const, size: 'w-40 h-40' },
  ];

  const handleInitEngine = async (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (isEngineReady || isInitializing) return;
    setIsInitializing(true);
    try {
      await audioEngine.init();
      setIsEngineReady(true);
    } catch (err) {
      console.error("Initialization failed", err);
    } finally {
      setIsInitializing(false);
    }
  };

  const updateActiveNote = useCallback((note: string, isOn: boolean) => {
    if (isOn) activeNotesRef.current.add(note);
    else activeNotesRef.current.delete(note);
    setActiveNotes(new Set(activeNotesRef.current));
  }, []);

  const handleKeyPress = useCallback(async (note: string) => {
    if (!isEngineReady) return;
    audioEngine.playNote(note);
    updateActiveNote(note, true);
    setTimeout(() => updateActiveNote(note, false), 600);
  }, [isEngineReady, updateActiveNote]);

  // Handle computer keyboard events
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent triggering repeatedly when key is held down
      if (heldKeysRef.current.has(e.key.toLowerCase())) return;
      
      const note = KEY_MAP[e.key.toLowerCase()];
      if (note) {
        heldKeysRef.current.add(e.key.toLowerCase());
        handleKeyPress(note);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      heldKeysRef.current.delete(e.key.toLowerCase());
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [handleKeyPress]);

  const toggleWallControl = useCallback((id: string) => {
    setControls(prev => prev.map(c => {
      if (c.id === id) {
        const newState = !c.isActive;
        audioEngine.updateControl(id, newState);
        return { ...c, isActive: newState };
      }
      return c;
    }));
  }, []);

  const handleToggleAutoPlay = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isEngineReady) return;
    audioEngine.toggleSequence(currentMelody, (note) => {
      updateActiveNote(note, true);
      setTimeout(() => updateActiveNote(note, false), 400);
    });
    setTimeout(() => setIsAutoPlaying(audioEngine.state === 'started'), 50);
  };

  const switchMelody = (direction: number) => {
    const wasPlaying = isAutoPlaying;
    if (wasPlaying) {
      audioEngine.toggleSequence(currentMelody, () => {}); // stop current
    }
    const nextIndex = (currentMelodyIndex + direction + MELODIES.length) % MELODIES.length;
    setCurrentMelodyIndex(nextIndex);
    setIsAutoPlaying(false);
  };

  const refreshInterpretation = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isLoadingInterpretation) return;
    setIsLoadingInterpretation(true);
    const activeLabels = controls.filter(c => c.isActive).map(c => c.label);
    const result = await getDreamInterpretation([...activeLabels, currentMelody.name]);
    setInterpretation(result);
    setIsLoadingInterpretation(false);
  };

  const [pulse, setPulse] = useState(0);
  useEffect(() => {
    let interval: number | undefined;
    if (isAutoPlaying) interval = window.setInterval(() => setPulse(p => (p + 1) % 100), 1000);
    else setPulse(0);
    return () => { if (interval) clearInterval(interval); };
  }, [isAutoPlaying]);

  return (
    <div className="scene overflow-hidden relative">
      <div className="light-leak top-[-10%] left-[-10%] opacity-40 animate-pulse pointer-events-none" />
      <div className="light-leak bottom-[-10%] right-[-10%] opacity-20 pointer-events-none" />
      
      <div className="absolute inset-0 pointer-events-none opacity-20 z-0">
        {[...Array(15)].map((_, i) => (
          <div key={i} className="absolute rounded-full bg-white blur-[1px]" style={{ width: Math.random() * 3 + 1 + 'px', height: Math.random() * 3 + 1 + 'px', top: Math.random() * 100 + '%', left: Math.random() * 100 + '%', animation: `float ${Math.random() * 15 + 15}s infinite ease-in-out` }} />
        ))}
      </div>

      <div className="piano-container animate-float flex flex-col items-center z-10 relative will-change-transform">
        <div className="relative w-[1100px] h-[550px] ceramic-surface flex shadow-[0_50px_100px_-20px_rgba(0,0,0,0.6)] rounded-t-[60px] border-b border-white/50 z-20 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-tr from-black/5 via-transparent to-white/30 pointer-events-none z-0" />
          
          <div className="w-[30%] p-14 flex flex-col justify-between z-30 bg-white/20 backdrop-blur-xl border-r border-white/30 relative">
            <div className="space-y-8">
              <div className="space-y-2">
                <h2 className="text-6xl font-['Playfair_Display'] italic text-zinc-900 font-light tracking-tight drop-shadow-sm leading-none">{currentMelody.composer}</h2>
                <h3 className="text-[11px] tracking-[1em] text-zinc-500 font-bold uppercase ml-1">Ceramic Dream</h3>
              </div>
              
              <div className="w-20 h-[1.5px] bg-gradient-to-r from-zinc-800 to-transparent" />
              
              <div className="relative flex items-center justify-between group py-2 border-y border-zinc-200/50">
                <button onClick={() => switchMelody(-1)} className="p-1 text-zinc-400 hover:text-zinc-900 transition-colors"><ChevronLeft size={20}/></button>
                <div className="text-center flex-1">
                  <div className="text-[10px] uppercase tracking-[0.4em] text-zinc-400 mb-1">
                    <span className="block">Current</span>
                    <span className="block">Fragment</span>
                  </div>
                  <span className="text-sm font-medium text-zinc-800 tracking-wider truncate px-2">{currentMelody.name}</span>
                </div>
                <button onClick={() => switchMelody(1)} className="p-1 text-zinc-400 hover:text-zinc-900 transition-colors"><ChevronRight size={20}/></button>
              </div>

              <div className="relative">
                <p className="text-zinc-700 text-sm italic leading-relaxed font-light font-['Playfair_Display'] pr-4 min-h-[60px]">
                  "{interpretation}"
                </p>
                <div className="absolute -left-6 top-0 text-zinc-300"><Sparkles size={16} /></div>
              </div>
            </div>
            
            <div className="flex gap-8 items-center mt-6">
              {!isEngineReady ? (
                <button onClick={() => handleInitEngine()} disabled={isInitializing} className={`px-8 py-5 bg-zinc-900 text-white rounded-full flex items-center justify-center gap-3 hover:bg-black transition-all shadow-xl font-bold tracking-widest text-xs uppercase relative overflow-hidden group min-w-[200px] ${isInitializing ? 'opacity-70 cursor-wait' : 'hover:scale-105 active:scale-95'}`}>
                  <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 -translate-x-full group-hover:animate-[shimmer_2s_infinite]" />
                  {isInitializing ? <Loader2 size={18} className="animate-spin" /> : <Zap size={18} fill="currentColor" className="text-amber-400" />}
                  {isInitializing ? 'Awakening...' : 'Awaken Piano'}
                </button>
              ) : (
                <div className="flex gap-6 items-center">
                  <button onClick={handleToggleAutoPlay} className={`group relative w-16 h-16 rounded-full border border-zinc-200 flex items-center justify-center transition-all shadow-2xl overflow-hidden active:scale-90 ${isAutoPlaying ? 'bg-zinc-900 text-white border-zinc-900 shadow-zinc-900/40' : 'bg-white text-zinc-800 hover:border-zinc-400 hover:shadow-zinc-200'}`}>
                    <div className={`absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent transition-opacity ${isAutoPlaying ? 'opacity-100' : 'opacity-0'}`} />
                    {isAutoPlaying ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" className="ml-1" />}
                  </button>
                  <button onClick={refreshInterpretation} title="Refresh Dream Interpretation" className={`p-4 rounded-full border border-zinc-100 bg-white/50 text-zinc-400 hover:text-sky-600 hover:border-sky-200 hover:bg-white transition-all shadow-md active:scale-90 ${isLoadingInterpretation ? 'cursor-wait' : 'hover:rotate-180 duration-500'}`}><RefreshCw size={20} className={isLoadingInterpretation ? 'animate-spin' : ''} /></button>
                </div>
              )}
            </div>
          </div>

          <div className="w-[70%] h-full relative overflow-visible z-20 flex items-center justify-center px-8">
             {/* Enlarged Area for buttons to fill the space */}
             <div className="relative w-full h-[90%] max-w-[760px]">
               {controls.map((control, idx) => {
                 const config = buttonConfigs[idx % buttonConfigs.length];
                 return (
                   <div 
                     key={control.id} 
                     className="absolute transition-all duration-1000 ease-out will-change-transform" 
                     style={{ 
                       top: config.top, 
                       left: config.left, 
                       transform: isAutoPlaying ? `scale(${1 + Math.sin(pulse / 10) * 0.012})` : 'none' 
                     }}
                   >
                     <WallButton control={control} onToggle={toggleWallControl} shape={config.shape} size={config.size} />
                   </div>
                 );
               })}
             </div>
             <div className="absolute inset-0 opacity-[0.05] pointer-events-none z-0" style={{ backgroundImage: 'radial-gradient(#000 1.5px, transparent 1.5px)', backgroundSize: '60px 60px' }} />
          </div>
        </div>

        {/* PIANO BODY with optimized key count to fit the 1160px container */}
        <div className="relative w-[1160px] h-48 ceramic-surface rounded-b-[70px] shadow-[0_40px_80px_-10px_rgba(0,0,0,0.5)] mt-[-2px] flex flex-col justify-center px-6 border-t border-white/60 z-30 will-change-transform">
            <div className="absolute top-0 left-0 right-0 h-10 bg-gradient-to-b from-zinc-300/40 to-transparent" />
            <div className="flex gap-1 overflow-visible relative items-start justify-center px-4">
                {ALL_NOTES.map((note) => (
                    <PianoKey 
                      key={note} 
                      note={note} 
                      isBlack={note.includes('#')} 
                      isPressed={activeNotes.has(note)} 
                      onPress={() => handleKeyPress(note)}
                      keyboardHint={NOTE_TO_KEY[note]}
                    />
                ))}
            </div>
            <div className="absolute right-20 bottom-8 flex flex-col items-end opacity-40">
              <div className="flex items-center gap-2 mb-1">
                <Music size={12} className="text-zinc-600" />
                <span className="text-[11px] font-['Playfair_Display'] tracking-[0.5em] text-zinc-600 uppercase font-bold">Dreamscape 3.1</span>
              </div>
              <div className="w-12 h-[1px] bg-zinc-400" />
            </div>
        </div>
        <div className={`mt-20 w-[1200px] h-24 bg-black/40 blur-[80px] rounded-[100%] transition-opacity duration-1000 ${isAutoPlaying ? 'opacity-80' : 'opacity-40'} scale-x-110 z-0 pointer-events-none`} />
      </div>

      <div className="fixed bottom-12 left-12 flex flex-col gap-5 z-50 pointer-events-none">
        <div className="flex items-center gap-4 text-zinc-500 text-[10px] tracking-[0.6em] uppercase font-bold">
          <div className="w-4 h-4 rounded-full border border-zinc-500 flex items-center justify-center"><div className="w-1 h-1 bg-zinc-500 rounded-full" /></div>
          Neural Engine Stable
        </div>
        <div className={`flex items-center gap-4 text-[10px] tracking-[0.6em] uppercase font-bold transition-colors duration-1000 ${isAutoPlaying ? 'text-amber-500' : 'text-zinc-700'}`}>
          <div className={`w-4 h-4 rounded-full flex items-center justify-center transition-all ${isAutoPlaying ? 'bg-amber-400 animate-pulse shadow-[0_0_15px_rgba(251,191,36,0.8)]' : 'bg-zinc-800 opacity-30'}`} />
          Active Dream State
        </div>
      </div>
    </div>
  );
};

export default App;
