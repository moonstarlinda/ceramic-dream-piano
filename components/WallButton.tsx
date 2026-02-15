
import React from 'react';
import { WallControl } from '../types';

interface WallButtonProps {
  control: WallControl;
  onToggle: (id: string) => void;
  className?: string;
  shape?: 'circle' | 'square';
  size?: string;
}

const WallButton: React.FC<WallButtonProps> = ({ 
  control, 
  onToggle, 
  className = "", 
  shape = 'square',
  size = "w-32 h-32"
}) => {
  const isCircle = shape === 'circle';

  return (
    <button
      onClick={() => onToggle(control.id)}
      className={`
        relative overflow-hidden glow-transition group
        ${size} ${className}
        ${isCircle ? 'rounded-full' : 'rounded-[2.5rem]'}
        /* Remove browser default focus outline */
        focus:outline-none focus-visible:ring-0
        /* Base state: pure glass/ceramic look without harsh borders */
        bg-white/[0.02] backdrop-blur-[2px]
        hover:bg-white/[0.08] hover:scale-[1.05]
        active:scale-95
        /* Active state: Glowing solid Ceramic - removed harsh shadow, increased luminous lift */
        ${control.isActive 
          ? 'bg-white scale-[1.1] z-30' 
          : ''}
      `}
      style={{
        boxShadow: control.isActive 
          ? `0 0 80px -5px ${control.color}66, 0 0 40px ${control.color}44, inset 0 0 15px rgba(255,255,255,0.8)` 
          : undefined,
      }}
    >
      {/* Breathing Light Effect for Inactive State - The "Light Pulse" */}
      {!control.isActive && (
        <div 
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
        >
          <div 
            className="w-full h-full animate-soft-breathe rounded-inherit"
            style={{ 
              background: `radial-gradient(circle at center, ${control.color}88, transparent 70%)` 
            }}
          />
        </div>
      )}

      {/* Surface Gloss for Inactive state - subtly defines the edge without a border line */}
      {!control.isActive && (
        <div className="absolute inset-0 bg-gradient-to-tr from-white/[0.05] to-transparent pointer-events-none rounded-inherit" />
      )}

      {/* Dynamic Glow Layer for Active State - expanded and softened gradient to avoid dark rings */}
      <div 
        className={`absolute inset-[-50%] transition-opacity duration-700 ${control.isActive ? 'opacity-60' : 'opacity-0'}`}
        style={{ 
          background: `radial-gradient(circle at center, ${control.color}, transparent 65%)`,
          filter: 'blur(10px)'
        }}
      />

      {/* Surface Highlight for Active State - subtle white inner glow instead of dark shadow */}
      {control.isActive && (
        <div className="absolute inset-0 bg-gradient-to-br from-white to-transparent opacity-20 pointer-events-none rounded-inherit" />
      )}

      {/* Subtle hover edge highlight */}
      <div className="absolute inset-0 border border-white/0 group-hover:border-white/10 transition-colors duration-500 rounded-inherit pointer-events-none" />

      {/* Decorative markings */}
      <div className={`absolute top-6 left-6 flex flex-col gap-1.5 transition-opacity duration-500 ${control.isActive ? 'opacity-40' : 'opacity-10 group-hover:opacity-30'}`}>
        <div className="w-8 h-[1px] bg-current" />
        <div className="w-4 h-[1px] bg-current" />
      </div>

      <div className={`
        relative h-full w-full flex flex-col items-center justify-center p-6
        ${control.isActive ? 'opacity-100' : 'opacity-30 group-hover:opacity-100 transition-all duration-700'}
      `}>
        <span 
          className={`text-[12px] font-bold uppercase tracking-[0.4em] leading-tight text-center mb-4 transition-colors duration-700
          ${control.isActive ? 'text-zinc-900' : 'text-zinc-400 group-hover:text-zinc-200'}`}
        >
          {control.label}
        </span>
        
        {/* Abstract Indicator */}
        <div className="flex items-center justify-center gap-3 w-20">
            <div 
              className="h-[1px] flex-1 transition-all duration-700" 
              style={{ backgroundColor: control.isActive ? `${control.color}aa` : 'rgba(255,255,255,0.05)' }} 
            />
            {control.isActive ? (
              <div 
                className="w-2.5 h-2.5 rounded-full animate-pulse" 
                style={{ backgroundColor: control.color, boxShadow: `0 0 15px ${control.color}` }}
              />
            ) : (
              <div className="w-1.5 h-1.5 rounded-full bg-zinc-800" />
            )}
            <div 
              className="h-[1px] flex-1 transition-all duration-700" 
              style={{ backgroundColor: control.isActive ? `${control.color}aa` : 'rgba(255,255,255,0.05)' }} 
            />
        </div>
      </div>

      {/* Final Glass Shine layer */}
      <div className={`absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-white/[0.05] to-transparent pointer-events-none ${isCircle ? 'rounded-t-full' : 'rounded-t-[2.5rem]'}`} />
      
      {/* Selection Glow (Focus replacement) */}
      <div 
        className={`absolute -inset-2 border-2 border-transparent transition-all rounded-inherit pointer-events-none opacity-0 group-focus:opacity-100 blur-[4px]`}
        style={{ borderColor: `${control.color}44` }}
      />
    </button>
  );
};

export default WallButton;
