import React from 'react';
import { EqualizerBand } from '../types';

interface EqualizerProps {
  bands: EqualizerBand[];
  onChange: (index: number, value: number) => void;
  enabled: boolean;
  onToggle: () => void;
}

const Equalizer: React.FC<EqualizerProps> = ({ bands, onChange, enabled, onToggle }) => {
  return (
    <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 shadow-lg">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-orange-500 font-bold flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18"/><path d="M7 16v-6"/><path d="M11 19V9"/><path d="M15 13v-3"/><path d="M19 15v-8"/></svg>
          اکولایزر
        </h3>
        <button 
          onClick={onToggle}
          className={`w-10 h-5 rounded-full relative transition-colors duration-300 ${enabled ? 'bg-orange-500' : 'bg-slate-600'}`}
        >
          <div className={`w-3 h-3 bg-white rounded-full absolute top-1 transition-all duration-300 ${enabled ? 'left-1' : 'left-6'}`}></div>
        </button>
      </div>

      <div className="flex justify-between items-end h-32 gap-2">
        {bands.map((band, index) => (
          <div key={index} className="flex flex-col items-center group h-full justify-between w-full">
             <input
              type="range"
              min="-12"
              max="12"
              step="1"
              value={enabled ? band.gain : 0}
              onChange={(e) => onChange(index, parseFloat(e.target.value))}
              disabled={!enabled}
              className="h-24 w-2 bg-slate-600 rounded-lg appearance-none cursor-pointer vertical-slider accent-orange-500 disabled:opacity-50"
              style={{ writingMode: 'vertical-lr', direction: 'ltr' }} 
            />
            <span className="text-[10px] text-slate-400 mt-2 font-mono">{band.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Equalizer;