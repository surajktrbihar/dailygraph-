
import React from 'react';
import { VocabularyItem } from '../types';
import { SparklesIcon, RefreshIcon, ClipboardCheckIcon } from './icons';

interface VocabularyBoxProps {
  words: VocabularyItem[];
  onGenerate: () => void;
  loading: boolean;
  onGenerateQuiz?: () => void;
  onTakeQuiz?: () => void;
  isQuizReady?: boolean;
  isGeneratingQuiz?: boolean;
  articleId?: string; // Passed for data-attribute purposes in HTML export
}

const VocabularyBox: React.FC<VocabularyBoxProps> = ({ 
    words, 
    onGenerate, 
    loading,
    onGenerateQuiz,
    onTakeQuiz,
    isQuizReady,
    isGeneratingQuiz,
    articleId
}) => {
  const hasWords = words.length > 0;
  const midPoint = Math.ceil(words.length / 2);
  const leftColumnWords = words.slice(0, midPoint);
  const rightColumnWords = words.slice(midPoint);

  return (
    <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg relative">
      {loading ? (
        <div className="flex flex-col items-center justify-center text-slate-600 dark:text-slate-300 h-48">
          <div className="w-8 h-8 border-4 border-red-400 border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-lg font-semibold">Analyzing text...</p>
        </div>
      ) : hasWords ? (
        <>
          <div className="absolute top-3 right-3 flex gap-2 no-print">
             {onGenerateQuiz && (
                <>
                  <button 
                    onClick={onGenerateQuiz} 
                    disabled={isGeneratingQuiz}
                    className="p-1.5 rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 disabled:cursor-wait no-print-export"
                    aria-label={isGeneratingQuiz ? "Generating quiz..." : "Generate vocabulary quiz"}
                    title="Generate Vocabulary Quiz"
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
                    className="p-1.5 rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed take-quiz-btn vocabulary-quiz-btn"
                    aria-label="Take vocabulary quiz"
                    title="Take Vocabulary Quiz"
                    data-article-id={articleId}
                  >
                    <ClipboardCheckIcon className="w-5 h-5" />
                  </button>
                </>
             )}
              <button
                onClick={onGenerate}
                className="p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors no-print-export"
                aria-label="Regenerate vocabulary"
                title="Regenerate Vocabulary List"
                disabled={loading}
              >
                <RefreshIcon className="w-5 h-5" />
              </button>
          </div>
          
          <h4 className="text-xl font-serif font-bold text-slate-800 dark:text-slate-100 mb-4 text-center uppercase tracking-wider">Difficult Words</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
            <div className="space-y-2 text-base text-slate-900 dark:text-slate-200">
              {leftColumnWords.map((item, index) => (
                <div key={index}>
                  <span className="font-semibold text-red-700 dark:text-red-400">{index + 1}. {item.word} ({item.hindi}):</span>
                  <span className="ml-2 text-slate-900 dark:text-slate-200 font-medium">{item.definition}</span>
                </div>
              ))}
            </div>
            <div className="space-y-2 text-base text-slate-900 dark:text-slate-200">
              {rightColumnWords.map((item, index) => (
                <div key={index}>
                  <span className="font-semibold text-red-700 dark:text-red-400">{midPoint + index + 1}. {item.word} ({item.hindi}):</span>
                  <span className="ml-2 text-slate-900 dark:text-slate-200 font-medium">{item.definition}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="text-center py-8">
          <button
            onClick={onGenerate}
            disabled={loading}
            className="bg-red-600 text-white font-semibold px-6 py-3 rounded-lg shadow-md hover:bg-red-700 transition-colors flex items-center gap-2 disabled:bg-gray-400 mx-auto text-lg"
          >
            <SparklesIcon className="w-6 h-6" />
            Analyze for Difficult Words
          </button>
        </div>
      )}
    </div>
  );
};

export default VocabularyBox;
