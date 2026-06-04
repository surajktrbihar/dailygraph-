import React, { useState, useEffect } from 'react';
import type { VocabularyItem } from '../types';
import { SpeakerIcon } from './icons';

interface TooltipProps {
  word: VocabularyItem;
  onClose: () => void;
}

const Tooltip: React.FC<TooltipProps> = ({ word, onClose }) => {
  const [indianVoice, setIndianVoice] = useState<SpeechSynthesisVoice | null>(null);

  useEffect(() => {
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length === 0) return;

      const indianVoices = voices.filter(voice => voice.lang === 'en-IN');
      if (indianVoices.length === 0) return;

      // Prefer a female voice
      let preferredVoice = indianVoices.find(voice => voice.name.toLowerCase().includes('female'));
      
      // Fallback to the first available Indian voice if no female is found
      if (!preferredVoice) {
        preferredVoice = indianVoices[0];
      }

      setIndianVoice(preferredVoice);
    };

    // Voices might be loaded already, or they might load asynchronously.
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  const handleSpeak = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel(); // Stop any currently speaking utterance
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.85; // Set speech rate to 85% of default
      if (indianVoice) {
        utterance.voice = indianVoice;
      } else {
        utterance.lang = 'en-US'; // Fallback to a default English voice
      }
      window.speechSynthesis.speak(utterance);
    } else {
      alert("Sorry, your browser doesn't support text-to-speech.");
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-[1000] bg-black bg-opacity-50 no-print" onClick={onClose}></div>
      
      {/* Modal */}
      <div 
        className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[1001] bg-white dark:bg-slate-800 p-5 rounded-lg shadow-xl w-96 max-w-[90vw] animate-fade-in-scale no-print"
        role="dialog"
        aria-modal="true"
        aria-labelledby="word-title"
      >
        <button 
          onClick={onClose} 
          className="absolute top-2 right-3 text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 text-2xl font-bold z-10"
          aria-label="Close"
        >&times;</button>
        
        <div id="word-title" className="flex items-center gap-2 mb-1">
            <p className="font-bold text-lg text-slate-800 dark:text-slate-100">
                {word.word} <span className="font-normal text-slate-500 dark:text-slate-400">({word.hindi})</span>
            </p>
            <button
                onClick={(e) => {
                    e.stopPropagation();
                    handleSpeak(word.word);
                }}
                className="text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                aria-label={`Listen to the pronunciation of ${word.word}`}
            >
                <SpeakerIcon className="w-5 h-5" />
            </button>
        </div>

        <p className="text-sm text-slate-700 dark:text-slate-300">{word.definition}</p>
      </div>

       <style>{`
        @keyframes fade-in-scale {
            from { opacity: 0; transform: translate(-50%, -50%) scale(0.95); }
            to { opacity: 1; transform: translate(-50%, -50%) scale(1); }
        }
        .animate-fade-in-scale {
            animation: fade-in-scale 0.2s ease-out forwards;
        }
    `}</style>
    </>
  );
};

export default Tooltip;