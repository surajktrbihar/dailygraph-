import React, { useState, useRef, useEffect } from 'react';
import { PlayIcon, PauseIcon, DownloadIcon } from './icons';

interface AudioPlayerProps {
  audioUrl: string;
}

const PLAYBACK_SPEEDS = [1, 1.25, 1.5, 2];

const AudioPlayer: React.FC<AudioPlayerProps> = ({ audioUrl }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    // Reset state for new URL
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setError(null);
    setIsLoading(true);
    audio.pause();

    const handleLoadStart = () => setIsLoading(true);
    
    const onCanPlay = () => {
      setIsLoading(false);
      setError(null);
      if (audio.duration && isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
    };
    
    const setAudioTime = () => setCurrentTime(audio.currentTime);
    
    const handleAudioError = () => {
      setIsLoading(false);
      let message = "Failed to load audio. Link may be invalid or format not supported.";
      if (audio.error) {
          switch (audio.error.code) {
              case audio.error.MEDIA_ERR_ABORTED:
                  message = 'Audio playback was aborted.';
                  break;
              case audio.error.MEDIA_ERR_NETWORK:
                  message = 'A network error caused the audio to fail.';
                  break;
              case audio.error.MEDIA_ERR_DECODE:
                  message = 'The audio is corrupted or could not be decoded.';
                  break;
              case audio.error.MEDIA_ERR_SRC_NOT_SUPPORTED:
                  message = 'Audio format not supported or link is blocked (CORS).';
                  break;
              default:
                  message = 'An unknown error occurred while loading audio.';
                  break;
          }
      }
      setError(message);
    };

    const handleEnd = () => setIsPlaying(false);

    audio.addEventListener('loadstart', handleLoadStart);
    audio.addEventListener('canplaythrough', onCanPlay);
    audio.addEventListener('loadedmetadata', onCanPlay);
    audio.addEventListener('timeupdate', setAudioTime);
    audio.addEventListener('error', handleAudioError);
    audio.addEventListener('ended', handleEnd);
    
    // Programmatically set src and trigger load
    audio.src = audioUrl;
    audio.load();

    return () => {
      audio.removeEventListener('loadstart', handleLoadStart);
      audio.removeEventListener('canplaythrough', onCanPlay);
      audio.removeEventListener('loadedmetadata', onCanPlay);
      audio.removeEventListener('timeupdate', setAudioTime);
      audio.removeEventListener('error', handleAudioError);
      audio.removeEventListener('ended', handleEnd);
      
      // Cleanup: stop playback and unload the source
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    };
  }, [audioUrl]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackSpeed;
    }
  }, [playbackSpeed]);

  const togglePlayPause = () => {
    const audio = audioRef.current;
    if (!audio || isLoading || error) return;
    if (isPlaying) {
      audio.pause();
    } else {
      audio.play().catch((e) => {
          console.error("Playback error:", e);
          setError("Playback failed.");
      });
    }
    setIsPlaying(!isPlaying);
  };
  
  const cyclePlaybackSpeed = () => {
    const currentIndex = PLAYBACK_SPEEDS.indexOf(playbackSpeed);
    const nextIndex = (currentIndex + 1) % PLAYBACK_SPEEDS.length;
    setPlaybackSpeed(PLAYBACK_SPEEDS[nextIndex]);
  };

  const formatTime = (time: number) => {
    if (isNaN(time) || time === 0) return '0:00';
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const audio = audioRef.current;
    if (!audio || !isFinite(audio.duration)) return;
    const progressBar = e.currentTarget;
    const rect = progressBar.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const width = rect.width;
    const percent = x / width;
    audio.currentTime = percent * audio.duration;
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="audio-player-container flex items-center gap-2 p-2 rounded-lg bg-slate-100 dark:bg-slate-700 w-full max-w-md no-print">
      <audio ref={audioRef} preload="metadata" className="hidden" />

      {/* Loading Indicator */}
      <div className={`audio-loading w-full items-center justify-center gap-2 ${isLoading ? 'flex' : 'hidden'}`}>
          <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 text-xs">Loading audio...</p>
      </div>
      
      {/* Error Message */}
      <p className={`audio-error text-red-500 text-xs ml-2 p-2 w-full ${error ? 'block' : 'hidden'}`}>{error}</p>

      {/* Player Controls */}
      <div className={`audio-controls-wrapper w-full items-center gap-2 ${!isLoading && !error ? 'flex' : 'hidden'}`}>
        <button 
            onClick={togglePlayPause} 
            className="audio-toggle-play p-2 rounded-full text-white bg-blue-600 hover:bg-blue-700 transition-colors"
            aria-label={isPlaying ? "Pause audio" : "Play audio"}
        >
            <PauseIcon className={`pause-icon w-4 h-4 ${isPlaying ? '' : 'hidden'}`} />
            <PlayIcon className={`play-icon w-4 h-4 ${!isPlaying ? '' : 'hidden'}`} />
        </button>
        <div className="flex-grow flex items-center gap-2">
            <span className="audio-current-time text-xs font-mono text-slate-600 dark:text-slate-300 w-10 text-center">{formatTime(currentTime)}</span>
            <div 
                onClick={handleProgressClick}
                className="audio-progress-bar w-full bg-slate-200 dark:bg-slate-600 rounded-full h-1.5 cursor-pointer" 
                title="Audio progress"
            >
                <div className="audio-progress-fill bg-blue-600 h-1.5 rounded-full pointer-events-none" style={{ width: `${progress}%` }}></div>
            </div>
            <span className="audio-duration text-xs font-mono text-slate-600 dark:text-slate-300 w-10 text-center">{formatTime(duration)}</span>
        </div>
        <button 
            onClick={cyclePlaybackSpeed} 
            className="audio-speed-btn px-2 py-1 text-xs font-semibold rounded-md bg-slate-200 dark:bg-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-500 transition-colors w-14 text-center"
            aria-label={`Change playback speed. Current speed: ${playbackSpeed}x`}
        >
            {playbackSpeed}x
        </button>
        <a 
            href={audioUrl} 
            download
            target="_blank" 
            rel="noopener noreferrer" 
            className="no-print-export p-2 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
            aria-label="Download audio file"
        >
            <DownloadIcon className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
};

export default AudioPlayer;
