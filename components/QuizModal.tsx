
import React, { useState, useMemo } from 'react';
import type { QuizQuestion } from '../types';

interface QuizModalProps {
  title: string;
  quiz: QuizQuestion[];
  onClose: () => void;
}

const QuizModal: React.FC<QuizModalProps> = ({ title, quiz, onClose }) => {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  const totalQuestions = quiz.length;
  const currentQuestion = quiz[currentIndex];

  const handleAnswerSelect = (option: string) => {
    if (isSubmitted) return;
    setSelectedAnswers(prev => ({
      ...prev,
      [currentQuestion.id]: option
    }));
  };

  const handleNext = () => {
    if (currentIndex < totalQuestions - 1) {
      setCurrentIndex(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  };

  const handleClear = () => {
    if (isSubmitted) return;
    const newAnswers = { ...selectedAnswers };
    delete newAnswers[currentQuestion.id];
    setSelectedAnswers(newAnswers);
  };

  const handleSubmit = () => {
    setIsSubmitted(true);
    // Go back to the first question to review results
    setCurrentIndex(0);
  };

  // Calculate stats
  const stats = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    let skipped = 0;

    quiz.forEach(q => {
      const selected = selectedAnswers[q.id];
      if (!selected) {
        skipped++;
      } else if (selected === q.answer) {
        correct++;
      } else {
        wrong++;
      }
    });

    return { correct, wrong, skipped };
  }, [selectedAnswers, isSubmitted, quiz]);

  const getOptionStyles = (option: string) => {
    const isSelected = selectedAnswers[currentQuestion.id] === option;
    const isCorrect = option === currentQuestion.answer;
    
    let baseClasses = "flex items-center p-3 rounded-lg border-2 transition-all cursor-pointer mb-3 ";
    let circleClasses = "w-8 h-8 rounded-full border flex items-center justify-center mr-4 text-sm font-semibold shrink-0 ";
    
    if (isSubmitted) {
      if (isCorrect) {
        return {
          container: baseClasses + "border-green-500 bg-green-50",
          circle: circleClasses + "border-green-500 bg-green-500 text-white",
          text: "text-green-900 font-medium"
        };
      }
      if (isSelected && !isCorrect) {
        return {
          container: baseClasses + "border-red-500 bg-red-50",
          circle: circleClasses + "border-red-500 bg-red-500 text-white",
          text: "text-red-900 font-medium"
        };
      }
      // Unselected options in submitted state
      return {
        container: baseClasses + "border-slate-200 opacity-60",
        circle: circleClasses + "border-slate-300 text-slate-500",
        text: "text-slate-500"
      };
    }

    // Active state (Not submitted)
    if (isSelected) {
      return {
        container: baseClasses + "border-blue-500 bg-blue-50",
        circle: circleClasses + "border-blue-500 bg-blue-500 text-white",
        text: "text-blue-900 font-medium"
      };
    }

    return {
      container: baseClasses + "border-slate-200 hover:bg-slate-50 hover:border-slate-300",
      circle: circleClasses + "border-slate-300 bg-slate-100 text-slate-500",
      text: "text-slate-700"
    };
  };

  return (
    <>
      <div 
        className="fixed inset-0 z-[1000] bg-black bg-opacity-60 animate-fade-in no-print" 
        onClick={onClose}
      ></div>
      
      <div 
        className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[1001] bg-slate-50 dark:bg-slate-900 w-[95vw] max-w-3xl h-[85vh] rounded-xl shadow-2xl flex flex-col overflow-hidden animate-fade-in-scale no-print"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 p-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
             <div className="bg-slate-900 text-white w-8 h-8 rounded flex items-center justify-center font-bold text-sm">
                {currentIndex + 1}
             </div>
             <div>
                <h2 className="font-bold text-slate-800 dark:text-slate-200 text-sm md:text-base uppercase tracking-wide">
                  {title}
                </h2>
             </div>
          </div>
          
          <div className="flex items-center gap-4">
            {isSubmitted && (
                <div className="flex gap-2 text-xs md:text-sm font-bold">
                    <span className="bg-green-100 text-green-700 px-2 py-1 rounded">Correct: {stats.correct}</span>
                    <span className="bg-red-100 text-red-700 px-2 py-1 rounded">Wrong: {stats.wrong}</span>
                    <span className="bg-slate-100 text-slate-700 px-2 py-1 rounded">Skipped: {stats.skipped}</span>
                </div>
            )}
            <button 
              onClick={onClose} 
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-2xl font-bold leading-none"
            >
              &times;
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-grow overflow-y-auto p-4 md:p-6">
            {/* Question Card */}
            <div className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 p-6 mb-6 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-500"></div>
                <p className="text-lg md:text-xl font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                    {currentQuestion.question}
                </p>
            </div>

            {/* Options */}
            <div className="flex flex-col">
                {currentQuestion.options.map((option, idx) => {
                    const styles = getOptionStyles(option);
                    const letter = String.fromCharCode(65 + idx); // A, B, C, D
                    
                    return (
                        <div 
                            key={idx} 
                            onClick={() => handleAnswerSelect(option)}
                            className={styles.container}
                        >
                            <div className={styles.circle}>{letter}</div>
                            <span className={`text-base md:text-lg ${styles.text}`}>{option}</span>
                        </div>
                    );
                })}
            </div>

            {/* Solution (Visible after submit) */}
            {isSubmitted && (
                <div className="mt-6 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 animate-fade-in">
                    <h4 className="text-blue-800 dark:text-blue-300 font-bold mb-2 flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                        </svg>
                        Solution
                    </h4>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                        {currentQuestion.solution || "No detailed solution available."}
                    </p>
                </div>
            )}
        </div>

        {/* Footer Controls */}
        <div className="bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 p-4 shrink-0 flex justify-between items-center">
            <button
                onClick={handlePrev}
                disabled={currentIndex === 0}
                className="flex items-center px-4 py-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                Prev
            </button>

            <div className="flex gap-3">
                 {!isSubmitted && selectedAnswers[currentQuestion.id] && (
                    <button
                        onClick={handleClear}
                        className="px-4 py-2 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 font-medium transition-colors"
                    >
                        Clear
                    </button>
                 )}

                 {currentIndex === totalQuestions - 1 ? (
                     !isSubmitted && (
                         <button
                             onClick={handleSubmit}
                             className="flex items-center px-6 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700 font-bold shadow-lg transition-transform active:scale-95"
                         >
                             Submit Quiz
                         </button>
                     )
                 ) : (
                     <button
                         onClick={handleNext}
                         className="flex items-center px-6 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 font-bold shadow-lg transition-transform active:scale-95"
                     >
                         Save & Next
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                         </svg>
                     </button>
                 )}
            </div>
        </div>
      </div>

      <style>{`
        @keyframes fade-in {
            from { opacity: 0; }
            to { opacity: 1; }
        }
        @keyframes fade-in-scale {
            from { opacity: 0; transform: translate(-50%, -50%) scale(0.95); }
            to { opacity: 1; transform: translate(-50%, -50%) scale(1); }
        }
        .animate-fade-in {
            animation: fade-in 0.2s ease-out forwards;
        }
        .animate-fade-in-scale {
            animation: fade-in-scale 0.2s ease-out forwards;
        }
    `}</style>
    </>
  );
};

export default QuizModal;
