import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Track, EqualizerBand, AIAnalysis } from './types';
import Playlist from './components/Playlist';
import Visualizer from './components/Visualizer';
import Equalizer from './components/Equalizer';
import { analyzeTrackInfo } from './services/geminiService';
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Repeat, Info, Sparkles } from 'lucide-react';

// Initial Bands for Equalizer
const INITIAL_BANDS: EqualizerBand[] = [
  { frequency: 60, gain: 0, label: '60Hz' },
  { frequency: 170, gain: 0, label: '170Hz' },
  { frequency: 310, gain: 0, label: '310Hz' },
  { frequency: 600, gain: 0, label: '600Hz' },
  { frequency: 1000, gain: 0, label: '1kHz' },
  { frequency: 3000, gain: 0, label: '3kHz' },
  { frequency: 6000, gain: 0, label: '6kHz' },
  { frequency: 12000, gain: 0, label: '12kHz' },
  { frequency: 14000, gain: 0, label: '14kHz' },
  { frequency: 16000, gain: 0, label: '16kHz' },
];

const App: React.FC = () => {
  // State
  const [tracks, setTracks] = useState<Track[]>([]);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [loop, setLoop] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [eqEnabled, setEqEnabled] = useState(false);
  const [eqBands, setEqBands] = useState<EqualizerBand[]>(INITIAL_BANDS);
  const [showPlaylist, setShowPlaylist] = useState(true);
  
  // AI State
  const [aiInfo, setAiInfo] = useState<AIAnalysis>({ text: '', loading: false, error: null });

  // Refs
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const filtersRef = useRef<BiquadFilterNode[]>([]);

  // Initialize Audio Context (Lazy load on user interaction)
  const initAudioContext = useCallback(() => {
    if (audioContextRef.current) return;

    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioContext();
    audioContextRef.current = ctx;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyserRef.current = analyser;

    // Create Equalizer Filters
    const filters = INITIAL_BANDS.map((band) => {
      const filter = ctx.createBiquadFilter();
      filter.type = 'peaking';
      filter.frequency.value = band.frequency;
      filter.gain.value = band.gain;
      filter.Q.value = 1;
      return filter;
    });
    filtersRef.current = filters;

    // Connect source -> filters -> analyser -> destination
    if (audioRef.current) {
      const source = ctx.createMediaElementSource(audioRef.current);
      sourceNodeRef.current = source;
      
      // Chain filters
      let node: AudioNode = source;
      filters.forEach((filter) => {
        node.connect(filter);
        node = filter;
      });

      node.connect(analyser);
      analyser.connect(ctx.destination);
    }
  }, []);

  // Handle File Upload
  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newTracks: Track[] = Array.from(e.target.files).map((file) => ({
        id: crypto.randomUUID(),
        file,
        name: file.name.replace(/\.[^/.]+$/, ""),
        url: URL.createObjectURL(file),
        type: file.type
      }));
      setTracks((prev) => [...prev, ...newTracks]);
    }
  };

  // Play Track
  const playTrack = (track: Track) => {
    if (!audioContextRef.current) initAudioContext();
    if (audioContextRef.current?.state === 'suspended') {
        audioContextRef.current.resume();
    }

    if (currentTrack?.id === track.id) {
      // Toggle play/pause if same track
      if (isPlaying) {
        audioRef.current?.pause();
      } else {
        audioRef.current?.play();
      }
    } else {
      // New track
      setCurrentTrack(track);
      setIsPlaying(true);
      // Reset AI info
      setAiInfo({ text: '', loading: false, error: null });
      
      // Trigger AI (Optional auto-trigger or manual)
      handleAIAnalysis(track.name);
    }
  };

  const handleAIAnalysis = async (trackName: string) => {
      setAiInfo({ text: '', loading: true, error: null });
      const result = await analyzeTrackInfo(trackName);
      setAiInfo({ text: result, loading: false, error: null });
  };

  // Audio Event Handlers
  const onTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const onLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
      if (isPlaying) audioRef.current.play();
    }
  };

  const onEnded = () => {
    if (loop) {
        if(audioRef.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play();
        }
    } else {
        playNext();
    }
  };

  const playNext = () => {
    if (!currentTrack) return;
    const currentIndex = tracks.findIndex(t => t.id === currentTrack.id);
    if (currentIndex < tracks.length - 1) {
      playTrack(tracks[currentIndex + 1]);
    } else {
      setIsPlaying(false); // Stop at end of playlist
    }
  };

  const playPrev = () => {
    if (!currentTrack) return;
    const currentIndex = tracks.findIndex(t => t.id === currentTrack.id);
    if (currentIndex > 0) {
      playTrack(tracks[currentIndex - 1]);
    }
  };

  // Equalizer Change
  const handleEqChange = (index: number, val: number) => {
    const newBands = [...eqBands];
    newBands[index].gain = val;
    setEqBands(newBands);

    if (filtersRef.current[index]) {
      filtersRef.current[index].gain.value = eqEnabled ? val : 0;
    }
  };

  // Toggle Equalizer
  useEffect(() => {
    filtersRef.current.forEach((filter, index) => {
      filter.gain.value = eqEnabled ? eqBands[index].gain : 0;
    });
  }, [eqEnabled, eqBands]);

  // Handle Audio Element props
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
      audioRef.current.playbackRate = playbackRate;
    }
  }, [volume, isMuted, playbackRate]);

  // Format time
  const formatTime = (time: number) => {
    const min = Math.floor(time / 60);
    const sec = Math.floor(time % 60);
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
  };

  return (
    <div className="flex flex-col h-screen bg-slate-900 text-slate-100 font-sans selection:bg-orange-500 selection:text-white">
      {/* Audio Element */}
      <audio
        ref={audioRef}
        src={currentTrack?.url}
        onTimeUpdate={onTimeUpdate}
        onLoadedMetadata={onLoadedMetadata}
        onEnded={onEnded}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Main Center: Visualizer & Info */}
        <div className="flex-1 flex flex-col relative p-4 gap-4 overflow-y-auto">
          
          {/* Top Bar */}
          <div className="flex justify-between items-center bg-slate-800/50 p-3 rounded-xl backdrop-blur-sm">
             <div className="flex items-center gap-3">
                 <div className="w-10 h-10 bg-orange-500 rounded-full flex items-center justify-center shadow-lg shadow-orange-500/20">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                 </div>
                 <h1 className="text-xl font-black tracking-tight text-white">
                    Navayer <span className="text-orange-500">Pro</span>
                 </h1>
             </div>
             <div className="flex gap-2">
                 <button 
                   onClick={() => setShowPlaylist(!showPlaylist)}
                   className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${showPlaylist ? 'bg-orange-500 text-white' : 'bg-slate-700 text-slate-300'}`}
                 >
                   لیست پخش
                 </button>
             </div>
          </div>

          {/* Visualizer Area */}
          <div className="flex-1 min-h-[200px] relative rounded-2xl overflow-hidden border-2 border-slate-800 bg-black shadow-2xl">
             <Visualizer analyser={analyserRef.current} isPlaying={isPlaying} />
             
             {/* Track Info Overlay */}
             <div className="absolute top-4 left-4 right-4 flex justify-between pointer-events-none">
                 {currentTrack ? (
                   <div className="bg-black/60 backdrop-blur-md px-4 py-2 rounded-lg border border-white/10">
                     <h2 className="text-lg font-bold text-white">{currentTrack.name}</h2>
                     <p className="text-xs text-orange-400 font-mono">
                         {formatTime(currentTime)} / {formatTime(duration)}
                     </p>
                   </div>
                 ) : (
                    <div className="bg-black/60 backdrop-blur-md px-4 py-2 rounded-lg border border-white/10">
                        <span className="text-slate-400">آهنگی پخش نمی‌شود</span>
                    </div>
                 )}
             </div>
          </div>

          {/* Lower Section: EQ and AI */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 h-auto lg:h-64">
            
            {/* Equalizer Panel */}
            <Equalizer 
                bands={eqBands} 
                onChange={handleEqChange} 
                enabled={eqEnabled} 
                onToggle={() => setEqEnabled(!eqEnabled)} 
            />

            {/* AI Insight Panel */}
            <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 shadow-lg flex flex-col">
               <div className="flex justify-between items-center mb-3">
                   <h3 className="text-purple-400 font-bold flex items-center gap-2">
                     <Sparkles size={18} />
                     هوش مصنوعی جمنای
                   </h3>
                   {currentTrack && !aiInfo.loading && (
                       <button 
                        onClick={() => handleAIAnalysis(currentTrack.name)}
                        className="text-xs bg-slate-700 hover:bg-slate-600 px-2 py-1 rounded text-slate-300 transition-colors"
                       >
                           تحلیل مجدد
                       </button>
                   )}
               </div>
               
               <div className="flex-1 bg-slate-900/50 rounded-lg p-3 text-sm text-slate-300 leading-relaxed overflow-y-auto border border-slate-700/50">
                  {!currentTrack ? (
                      <div className="flex flex-col items-center justify-center h-full text-slate-500 opacity-60">
                          <Info size={32} className="mb-2" />
                          <p>آهنگی را پخش کنید تا هوش مصنوعی آن را بررسی کند.</p>
                      </div>
                  ) : aiInfo.loading ? (
                      <div className="flex items-center justify-center h-full gap-2 text-purple-400 animate-pulse">
                          <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce"></div>
                          <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce delay-75"></div>
                          <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce delay-150"></div>
                          در حال تفکر...
                      </div>
                  ) : (
                      <p>{aiInfo.text}</p>
                  )}
               </div>
            </div>
          </div>
        </div>

        {/* Right Sidebar: Playlist */}
        {showPlaylist && (
           <Playlist 
             tracks={tracks} 
             currentTrackId={currentTrack?.id || null} 
             onPlay={playTrack}
             onRemove={(id) => setTracks(prev => prev.filter(t => t.id !== id))}
             onUpload={handleUpload}
           />
        )}
      </div>

      {/* Bottom Control Bar */}
      <div className="h-24 bg-slate-800 border-t border-slate-700 px-4 md:px-8 py-2 flex flex-col justify-center shadow-[0_-5px_20px_rgba(0,0,0,0.3)] z-10">
        
        {/* Progress Bar */}
        <div className="w-full flex items-center gap-3 mb-2 group">
           <span className="text-xs font-mono text-slate-400 w-10 text-right">{formatTime(currentTime)}</span>
           <input
            type="range"
            min="0"
            max={duration || 0}
            value={currentTime}
            onChange={(e) => {
                const time = parseFloat(e.target.value);
                setCurrentTime(time);
                if (audioRef.current) audioRef.current.currentTime = time;
            }}
            className="flex-1 h-1.5 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-orange-500 group-hover:h-2 transition-all"
           />
           <span className="text-xs font-mono text-slate-400 w-10">{formatTime(duration)}</span>
        </div>

        {/* Controls */}
        <div className="flex justify-between items-center">
            
            {/* Volume */}
            <div className="flex items-center gap-2 w-1/4">
               <button onClick={() => setIsMuted(!isMuted)} className="text-slate-400 hover:text-white transition">
                  {isMuted || volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
               </button>
               <input 
                 type="range"
                 min="0"
                 max="1"
                 step="0.01"
                 value={isMuted ? 0 : volume}
                 onChange={(e) => setVolume(parseFloat(e.target.value))}
                 className="w-24 h-1 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-slate-300"
               />
            </div>

            {/* Main Buttons */}
            <div className="flex items-center gap-4 md:gap-6">
                <button onClick={playPrev} className="text-slate-400 hover:text-orange-500 transition active:scale-95">
                    <SkipBack size={24} fill="currentColor" />
                </button>
                <button 
                  onClick={() => {
                      if(currentTrack) {
                          if(isPlaying) audioRef.current?.pause();
                          else audioRef.current?.play();
                          setIsPlaying(!isPlaying);
                      }
                  }}
                  className="w-12 h-12 rounded-full bg-orange-500 text-white flex items-center justify-center hover:bg-orange-400 hover:scale-105 transition shadow-lg shadow-orange-500/40"
                >
                    {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
                </button>
                <button onClick={playNext} className="text-slate-400 hover:text-orange-500 transition active:scale-95">
                    <SkipForward size={24} fill="currentColor" />
                </button>
            </div>

            {/* Extra Controls */}
            <div className="flex items-center gap-4 w-1/4 justify-end">
                <div className="flex items-center gap-2 bg-slate-900 rounded px-2 py-1">
                    <span className="text-[10px] text-slate-500 font-bold uppercase">سرعت</span>
                    <select 
                      value={playbackRate} 
                      onChange={(e) => setPlaybackRate(parseFloat(e.target.value))}
                      className="bg-transparent text-xs font-mono text-orange-400 outline-none cursor-pointer"
                    >
                        <option value="0.5">0.5x</option>
                        <option value="1">1.0x</option>
                        <option value="1.25">1.25x</option>
                        <option value="1.5">1.5x</option>
                        <option value="2">2.0x</option>
                    </select>
                </div>
                <button 
                  onClick={() => setLoop(!loop)}
                  className={`transition-colors ${loop ? 'text-orange-500' : 'text-slate-500 hover:text-white'}`}
                  title="تکرار"
                >
                   <Repeat size={18} />
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};

export default App;