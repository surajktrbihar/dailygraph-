
import React from 'react';
import type { OneWordSubstitution } from '../types';
import { SparklesIcon, ClipboardCheckIcon } from './icons';

interface OneWordSubstitutionCardProps {
  oneWordSubstitutions: OneWordSubstitution[];
  onGenerateQuiz: () => void;
  onTakeQuiz: () => void;
  isQuizReady: boolean;
  isGeneratingQuiz: boolean;
}

const OneWordSubstitutionCard: React.FC<OneWordSubstitutionCardProps> = ({ oneWordSubstitutions, onGenerateQuiz, onTakeQuiz, isQuizReady, isGeneratingQuiz }) => {
  return (
    <div className="bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 h-full flex flex-col">
      <div className="bg-blue-700 dark:bg-blue-800 text-white flex justify-between items-center p-3 rounded-t-lg">
        <h3 className="text-xl tracking-wider font-serif font-bold">
          ONE-WORD SUBSTITUTION
        </h3>
        <div className="flex items-center gap-2">
          <button 
            onClick={onGenerateQuiz} 
            disabled={isGeneratingQuiz}
            className="p-1.5 rounded-full text-white hover:bg-blue-600 dark:hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-wait no-print no-print-export"
            aria-label={isGeneratingQuiz ? "Generating quiz..." : "Generate one-word quiz"}
          >
            {isGeneratingQuiz ? (
              <SparklesIcon className="w-5 h-5 animate-spin" />
            ) : (
              <SparklesIcon className="w-5 h-5" />
            )}
          </button>
          <button 
            onClick={onTakeQuiz}
            disabled={!isQuizReady || isGeneratingQuiz}
            className="p-1.5 rounded-full text-white hover:bg-blue-600 dark:hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed no-print take-quiz-btn oneword-quiz-btn"
            aria-label="Take one-word quiz"
          >
            <ClipboardCheckIcon className="w-5 h-5" />
          </button>
        </div>
      </div>
      <div className="p-4 flex-grow overflow-y-auto">
        <ul className="space-y-1.5">
          {oneWordSubstitutions.map((item) => (
            <li 
              key={item.id} 
              className="flex items-start bg-slate-100 dark:bg-slate-700 p-2.5 rounded-md text-base"
            >
              <span className="text-slate-900 dark:text-slate-200 font-semibold w-8">{item.id}.</span>
              <div className="flex-grow">
                <p className="text-slate-900 dark:text-slate-100 font-bold uppercase">
                  {item.word}
                  <span className="font-semibold ml-2 text-slate-900 dark:text-slate-200">({item.hindi})</span>
                </p>
                <p className="text-sm text-slate-900 dark:text-slate-300 font-medium">{item.meaning}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default OneWordSubstitutionCard;