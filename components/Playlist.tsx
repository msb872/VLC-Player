import React from 'react';
import { Track } from '../types';
import { Trash2, Play, FileAudio } from 'lucide-react';

interface PlaylistProps {
  tracks: Track[];
  currentTrackId: string | null;
  onPlay: (track: Track) => void;
  onRemove: (id: string) => void;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

const Playlist: React.FC<PlaylistProps> = ({ tracks, currentTrackId, onPlay, onRemove, onUpload }) => {
  return (
    <div className="flex flex-col h-full bg-slate-800 border-l border-slate-700 w-full md:w-80">
      <div className="p-4 border-b border-slate-700 bg-slate-900/50">
        <h2 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-orange-500"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>
          لیست پخش
        </h2>
        <label className="flex items-center justify-center w-full px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg cursor-pointer transition-colors text-sm font-medium">
          <span className="ml-2">افزودن فایل</span>
          <input type="file" className="hidden" accept="audio/*" multiple onChange={onUpload} />
          <FileAudio size={16} />
        </label>
      </div>
      
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {tracks.length === 0 && (
          <div className="text-center text-slate-500 py-10 text-sm">
            لیست خالی است.<br/>فایلی اضافه کنید.
          </div>
        )}
        {tracks.map((track) => (
          <div 
            key={track.id}
            className={`group flex items-center justify-between p-3 rounded-lg cursor-pointer transition-all ${
              currentTrackId === track.id 
                ? 'bg-orange-500/20 border border-orange-500/50' 
                : 'hover:bg-slate-700 border border-transparent'
            }`}
            onClick={() => onPlay(track)}
          >
            <div className="flex items-center gap-3 overflow-hidden">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentTrackId === track.id ? 'bg-orange-500 text-white' : 'bg-slate-700 text-slate-400'}`}>
                 {currentTrackId === track.id ? <Play size={12} fill="currentColor" /> : <span className="text-xs font-mono">{track.name.substring(0, 1).toUpperCase()}</span>}
              </div>
              <div className="flex flex-col overflow-hidden">
                <span className={`truncate text-sm font-medium ${currentTrackId === track.id ? 'text-orange-400' : 'text-slate-200'}`}>
                  {track.name}
                </span>
                <span className="text-[10px] text-slate-500 truncate">{track.type}</span>
              </div>
            </div>
            
            <button 
              onClick={(e) => { e.stopPropagation(); onRemove(track.id); }}
              className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-red-500/20 text-slate-400 hover:text-red-500 rounded transition-all"
              title="حذف"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Playlist;