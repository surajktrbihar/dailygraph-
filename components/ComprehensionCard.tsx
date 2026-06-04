
import React, { useState, useMemo } from 'react';
import type { Comprehension } from '../types';

interface ComprehensionCardProps {
  comprehension: Comprehension[];
}

const ComprehensionCard: React.FC<ComprehensionCardProps> = ({ comprehension: comprehensions }) => {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

  if (!comprehensions || comprehensions.length === 0) return null;

  const comp = comprehensions[0];
  const questions = comp.questions;
  const totalQuestions = questions.length;
  const currentQuestion = questions[currentQuestionIndex];

  const handleAnswerSelect = (option: string) => {
    if (isSubmitted) return;
    setSelectedAnswers(prev => ({ ...prev, [currentQuestion.id]: option }));
  };
  
  const handleSubmit = () => {
      setIsSubmitted(true);
      setCurrentQuestionIndex(0); // Return to start
  };
  
  const handleNext = () => {
    setCurrentQuestionIndex(prev => Math.min(totalQuestions - 1, prev + 1));
  };

  const handlePrev = () => {
    setCurrentQuestionIndex(prev => Math.max(0, prev - 1));
  };
  
  const handleClear = () => {
      if(isSubmitted) return;
      const newAnswers = { ...selectedAnswers };
      delete newAnswers[currentQuestion.id];
      setSelectedAnswers(newAnswers);
  }

  const stats = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    let skipped = 0;

    questions.forEach(q => {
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
  }, [selectedAnswers, isSubmitted, questions]);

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
      return {
        container: baseClasses + "border-slate-200 opacity-60",
        circle: circleClasses + "border-slate-300 text-slate-500",
        text: "text-slate-500"
      };
    }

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
    <div className="bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 h-full flex flex-col comprehension-card">
        {/* Header Section */}
        <div className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 p-4 flex flex-col md:flex-row items-center justify-between rounded-t-lg">
            <h3 className="text-xl tracking-wider font-serif font-bold text-slate-800 dark:text-slate-200 mb-2 md:mb-0">
               {comp.title}
            </h3>
            {isSubmitted && (
                <div className="flex gap-2 text-xs md:text-sm font-bold">
                    <span className="bg-green-100 text-green-700 px-2 py-1 rounded">Correct: {stats.correct}</span>
                    <span className="bg-red-100 text-red-700 px-2 py-1 rounded">Wrong: {stats.wrong}</span>
                    <span className="bg-slate-100 text-slate-700 px-2 py-1 rounded">Skipped: {stats.skipped}</span>
                </div>
            )}
        </div>

        <div className="p-4 flex-grow flex flex-col">
          {/* Passage Section - Always visible but scrollable if needed */}
          <div className="mb-6 p-4 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 max-h-48 overflow-y-auto">
            <p className="text-slate-900 dark:text-slate-200 whitespace-pre-line leading-relaxed text-[15px] font-medium">
                {comp.passage}
            </p>
          </div>
          
          <div className="flex-grow">
              {/* Question Card */}
              <div className="bg-white dark:bg-slate-800 rounded-lg border-l-4 border-blue-500 pl-4 py-2 mb-6">
                <div className="flex items-center gap-2 mb-2">
                     <span className="bg-slate-900 text-white text-xs px-2 py-0.5 rounded font-bold">Q{currentQuestion.id}</span>
                </div>
                <p className="font-semibold text-slate-900 dark:text-slate-100 text-lg">
                  {currentQuestion.question}
                </p>
              </div>

              {/* Options */}
              <div className="flex flex-col">
                 {currentQuestion.options.map((option, index) => {
                    const styles = getOptionStyles(option);
                    const letter = String.fromCharCode(65 + index);
                    return (
                        <div 
                            key={index} 
                            onClick={() => handleAnswerSelect(option)}
                            className={styles.container}
                        >
                            <div className={styles.circle}>{letter}</div>
                            <span className={`text-base ${styles.text}`}>{option}</span>
                        </div>
                    );
                 })}
              </div>

              {/* Solution */}
              {isSubmitted && (
                 <div className="mt-6 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 animate-fade-in no-print">
                    <h4 className="text-blue-800 dark:text-blue-300 font-bold mb-2 text-sm uppercase tracking-wide">
                        Solution
                    </h4>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed text-sm">
                        {currentQuestion.solution || "No detailed solution provided."}
                    </p>
                </div>
              )}
          </div>

          {/* Navigation Footer */}
          <div className="mt-8 flex justify-between items-center no-print pt-4 border-t border-slate-100 dark:border-slate-700">
             <button 
                onClick={handlePrev} 
                disabled={currentQuestionIndex === 0}
                className="flex items-center px-4 py-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium border border-slate-300 dark:border-slate-600"
              >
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
                 {currentQuestionIndex === totalQuestions - 1 ? (
                    !isSubmitted && (
                        <button 
                            onClick={handleSubmit} 
                            className="bg-green-600 text-white font-bold px-6 py-2 rounded-lg shadow-md hover:bg-green-700 transition-colors"
                        >
                            Submit
                        </button>
                    )
                 ) : (
                    <button 
                        onClick={handleNext} 
                        className="bg-blue-600 text-white font-bold px-6 py-2 rounded-lg shadow-md hover:bg-blue-700 transition-colors flex items-center gap-2"
                    >
                        Save & Next
                    </button>
                 )}
              </div>
          </div>
        </div>
    </div>
  );
};

export default ComprehensionCard;
