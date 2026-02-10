import React, { useState } from 'react';
import { ShapeType } from '../types';
import { Mic, MicOff, Camera, Video, VideoOff, Wand2, Palette, Eye, EyeOff, Activity, Move } from 'lucide-react';

interface InterfaceProps {
  shape: ShapeType;
  setShape: (s: ShapeType) => void;
  color: string;
  setColor: (c: string) => void;
  expansion: number;
  setExpansion: (e: number) => void;
  isConnected: boolean;
  isStreaming: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
  videoRef: React.RefObject<HTMLVideoElement>;
  status: string;
    onStartDemo?: () => void;
}

export const Interface: React.FC<InterfaceProps> = ({
  shape,
  setShape,
  color,
  setColor,
  expansion,
  setExpansion,
  isConnected,
  isStreaming,
  onConnect,
    onStartDemo,
  onDisconnect,
  videoRef,
  status
}) => {
  // State for UI Visibility
  const [showControls, setShowControls] = useState(true);

  return (
    <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 md:p-6">
      
      {/* Top Bar */}
      <div className="flex justify-between items-start pointer-events-auto">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-purple-500 tracking-tighter shadow-sm">
            KINETIC<span className="font-light text-white">GEN</span>
          </h1>
          {showControls && (
             <div className="flex items-center gap-2 mt-1">
                 <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-gray-500'}`}></div>
                 <p className="text-[10px] md:text-xs text-cyan-200 uppercase tracking-widest font-mono">
                    {status}
                 </p>
             </div>
          )}
        </div>

        <div className="flex gap-3 items-center">
            
            <button 
                onClick={() => setShowControls(!showControls)}
                className="p-2 bg-white/10 backdrop-blur-md border border-white/20 rounded-full text-white hover:bg-white/20 transition-all shadow-lg"
                aria-label="Toggle UI"
            >
                {showControls ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5 text-gray-400" />}
            </button>

            {/* Video Monitor */}
            <div className={`relative w-24 h-16 md:w-32 md:h-24 bg-black/50 rounded-lg overflow-hidden border border-gray-800 shadow-lg transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0 hidden md:block md:opacity-100'}`}>
                 <video 
                    ref={videoRef} 
                    className={`w-full h-full object-cover grayscale opacity-80 ${isStreaming ? 'opacity-100' : 'opacity-20'}`}
                    autoPlay 
                    muted 
                    playsInline 
                 />
                 <div className="absolute inset-0 flex items-center justify-center">
                    {!isStreaming && <VideoOff className="w-5 h-5 md:w-6 md:h-6 text-gray-600" />}
                 </div>
            </div>

            <button
                onClick={isConnected ? onDisconnect : onConnect}
                className={`flex items-center gap-2 px-4 py-2 rounded-full font-medium transition-all shadow-lg backdrop-blur-md border ${
                isConnected 
                    ? 'bg-red-500/20 border-red-500 text-red-200 hover:bg-red-500/30' 
                    : 'bg-emerald-500/20 border-emerald-500 text-emerald-200 hover:bg-emerald-500/30'
                } ${!showControls ? 'opacity-0 pointer-events-none md:opacity-100 md:pointer-events-auto' : 'opacity-100'}`}
            >
                {isConnected ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                <span className="hidden md:inline">{isConnected ? 'DISCONNECT' : 'CONNECT'}</span>
            </button>
                        {/* Demo button for when Gemini isn't available */}
                        {!isConnected && (
                            <button
                                onClick={onStartDemo}
                                className="ml-2 px-3 py-2 rounded-full bg-white/5 border border-white/10 text-sm text-gray-200 hover:bg-white/10 transition-all"
                            >
                                Demo
                            </button>
                        )}
        </div>
      </div>

      {/* Middle: Instructions */}
      {!isConnected && showControls && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-auto max-w-[90%] md:max-w-md w-full">
             <div className="bg-black/60 backdrop-blur-xl p-6 md:p-8 rounded-2xl border border-white/10 shadow-2xl">
                <Move className="w-10 h-10 md:w-12 md:h-12 text-cyan-400 mx-auto mb-4" />
                <h2 className="text-xl md:text-2xl font-bold mb-2">Motion Control</h2>
                <p className="text-gray-300 mb-6 text-sm md:text-base">
                    Interact by moving or staying still.
                    <br/><br/>
                    <ul className="text-left text-xs md:text-sm text-gray-400 space-y-2 bg-black/40 p-4 rounded-lg">
                        <li className="flex items-center gap-2">
                            <span className="w-2 h-2 bg-red-400 rounded-full"></span>
                            <span><strong>WAVE / MOVE</strong> = SCATTER</span>
                        </li>
                        <li className="flex items-center gap-2">
                            <span className="w-2 h-2 bg-green-400 rounded-full"></span>
                            <span><strong>STAY STILL</strong> = FORM / HEAL</span>
                        </li>
                    </ul>
                </p>
                <button
                    onClick={onConnect}
                    className="w-full py-3 bg-gradient-to-r from-cyan-600 to-purple-600 rounded-xl font-bold hover:brightness-110 transition-all shadow-lg text-white"
                >
                    Initialize System
                </button>
             </div>
        </div>
      )}

      {/* Bottom Controls */}
      <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 items-end pointer-events-auto transition-all duration-500 transform ${showControls ? 'translate-y-0 opacity-100' : 'translate-y-20 opacity-0 pointer-events-none'}`}>
        
        {/* Templates */}
        <div className="bg-black/60 backdrop-blur-md p-4 rounded-2xl border border-white/10 shadow-xl max-h-40 md:max-h-48 overflow-y-auto custom-scrollbar">
            <h3 className="text-[10px] font-bold text-gray-500 uppercase mb-3 tracking-widest sticky top-0 bg-black/80 p-1 backdrop-blur-sm z-10">Templates</h3>
            <div className="grid grid-cols-3 gap-2">
                {Object.values(ShapeType).map((t) => (
                    <button
                        key={t}
                        onClick={() => setShape(t)}
                        className={`px-2 py-2 text-[10px] font-medium rounded-lg transition-all border ${
                            shape === t 
                            ? 'bg-white text-black border-white' 
                            : 'bg-white/5 text-gray-300 border-transparent hover:bg-white/10'
                        }`}
                    >
                        {t}
                    </button>
                ))}
            </div>
        </div>

        {/* Expansion */}
        <div className="bg-black/60 backdrop-blur-md p-4 rounded-2xl border border-white/10 shadow-xl">
             <h3 className="text-[10px] font-bold text-gray-500 uppercase mb-3 tracking-widest flex justify-between">
                <span>Expansion</span>
                <span>{(expansion * 100).toFixed(0)}%</span>
             </h3>
             <input 
                type="range" 
                min="0.1" 
                max="3" 
                step="0.01" 
                value={expansion}
                onChange={(e) => setExpansion(parseFloat(e.target.value))}
                className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-cyan-400 hover:accent-cyan-300"
             />
             <div className="flex justify-between text-[10px] text-gray-500 mt-2">
                <span>Contract</span>
                <span>Expand</span>
             </div>
        </div>

        {/* Color */}
        <div className="bg-black/60 backdrop-blur-md p-4 rounded-2xl border border-white/10 shadow-xl">
            <h3 className="text-[10px] font-bold text-gray-500 uppercase mb-3 tracking-widest flex items-center gap-2">
                <Palette className="w-3 h-3" />
                <span>Particle Color</span>
            </h3>
            <div className="flex gap-2 flex-wrap justify-start">
                {['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#8b5cf6', '#d946ef', '#ffffff'].map((c) => (
                    <button
                        key={c}
                        onClick={() => setColor(c)}
                        style={{ backgroundColor: c }}
                        className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${
                            color === c ? 'border-white scale-110' : 'border-transparent'
                        }`}
                    />
                ))}
            </div>
        </div>

      </div>
    </div>
  );
};
