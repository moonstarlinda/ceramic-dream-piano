
import React from 'react';

interface PianoKeyProps {
  note: string;
  isBlack: boolean;
  isPressed: boolean;
  onPress: (note: string) => void;
  keyboardHint?: string;
}

const PianoKey: React.FC<PianoKeyProps> = ({ note, isBlack, isPressed, onPress, keyboardHint }) => {
  return (
    <div
      onClick={() => onPress(note)}
      className={`
        relative cursor-pointer transition-all duration-100 flex-shrink-0 group
        ${isBlack ? 'bg-zinc-900 w-5 h-20 -mx-2.5 z-20 rounded-b-sm shadow-xl' : 'bg-white w-8 h-32 border-x border-zinc-100 z-10 rounded-b-md'}
        ${isPressed ? (isBlack ? 'brightness-125 scale-95 translate-y-1' : 'bg-zinc-100 scale-y-95 translate-y-2 shadow-inner') : ''}
        ${!isBlack ? 'ceramic-surface' : ''}
        hover:brightness-105 active:brightness-95
      `}
    >
      {/* Keyboard Hint Label */}
      {keyboardHint && (
        <div className={`
          absolute left-1/2 -translate-x-1/2 pointer-events-none select-none
          text-[8px] font-bold uppercase tracking-widest transition-opacity
          ${isBlack ? 'top-4 text-zinc-600 group-hover:text-zinc-400' : 'bottom-6 text-zinc-200 group-hover:text-zinc-400'}
          ${isPressed ? 'opacity-100' : 'opacity-40'}
        `}>
          {keyboardHint}
        </div>
      )}

      {/* Note Label */}
      <div className={`absolute bottom-2 left-1/2 -translate-x-1/2 text-[7px] font-medium tracking-tighter select-none ${isBlack ? 'text-zinc-500' : 'text-zinc-300'}`}>
        {note}
      </div>
    </div>
  );
};

export default PianoKey;
