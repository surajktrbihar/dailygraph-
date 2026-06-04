import React, { useState } from 'react';
import type { ClozeTest } from '../types';
import SolutionPopover from './SolutionPopover';

interface ClozeTestCardProps {
  clozeTests: ClozeTest[];
}

const ClozeTestCard: React.FC<ClozeTestCardProps> = ({ clozeTests }) => {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [solution, setSolution] = useState<string | null>(null);

  if (!clozeTests || clozeTests.length === 0) return null;
  
  const clozeTest = clozeTests[0];
  const questions = clozeTest.questions;
  const totalQuestions = questions.length;

  const handleAnswerChange = (questionId: string, answer: string) => {
    if (isSubmitted) return;
    setSelectedAnswers(prev => ({
      ...prev,
      [questionId]: answer,
    }));
  };
  
  const handleSubmit = () => {
    setIsSubmitted(true);
  };

  const handleReset = () => {
    setSelectedAnswers({});
    setIsSubmitted(false);
    setCurrentQuestionIndex(0);
  }
  
  const handlePrev = () => {
    setCurrentQuestionIndex(prev => Math.max(0, prev - 1));
  };
  
  const handleNext = () => {
    setCurrentQuestionIndex(prev => Math.min(totalQuestions - 1, prev + 1));
  };

  const getOptionLabel = (index: number) => `(${String.fromCharCode(97 + index)})`;
  
  const getCorrectOptionText = (answerString: string) => answerString.split('. ')[1];

  const getOptionClassName = (questionId: string, option: string, correctAnswer: string) => {
    if (!isSubmitted) return 'cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700';
    
    const correctOptionText = getCorrectOptionText(correctAnswer);
    const selectedOption = selectedAnswers[questionId];

    if (option === correctOptionText) {
      return 'bg-green-200 dark:bg-green-500/30 text-green-900 dark:text-green-200 font-semibold correct-answer';
    }
    if (option === selectedOption && option !== correctOptionText) {
      return 'bg-red-200 dark:bg-red-500/30 text-red-900 dark:text-red-200 font-semibold incorrect-answer';
    }
    return 'cursor-not-allowed';
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 h-full flex flex-col cloze-test-card">
      {solution && <SolutionPopover solution={solution} onClose={() => setSolution(null)} />}
      <h3 className="bg-slate-200 dark:bg-slate-700 text-black dark:text-white text-center font-bold p-4 rounded-t-lg text-2xl tracking-wider font-serif border-b-2 border-slate-300 dark:border-slate-600">
        CLOZE TESTS
      </h3>
      <div className="p-4 flex-grow flex flex-col">
        <div>
          <h4 className="font-bold text-[15px] mb-2 text-slate-900 dark:text-slate-100">{clozeTest.title}</h4>
          <p className="text-slate-900 dark:text-slate-200 mb-4 whitespace-pre-line leading-relaxed text-[15px] font-semibold">{clozeTest.passage}</p>
          
          <div className="flex items-center justify-between my-4 no-print">
            <button 
              onClick={handlePrev} 
              disabled={currentQuestionIndex === 0}
              className="px-4 py-1 font-bold text-xl bg-slate-900 dark:bg-slate-600 text-white dark:text-slate-100 rounded-md hover:bg-slate-700 dark:hover:bg-slate-500 disabled:opacity-50 disabled:cursor-not-allowed prev-btn"
              aria-label="Previous question"
            >
              &lt;
            </button>
            <span className="font-semibold text-slate-700 dark:text-slate-300 text-[15px] question-counter">
              Question {currentQuestionIndex + 1} of {totalQuestions}
            </span>
            <button 
              onClick={handleNext} 
              disabled={currentQuestionIndex === totalQuestions - 1}
              className="px-4 py-1 font-bold text-xl bg-slate-900 dark:bg-slate-600 text-white dark:text-slate-100 rounded-md hover:bg-slate-700 dark:hover:bg-slate-500 disabled:opacity-50 disabled:cursor-not-allowed next-btn"
              aria-label="Next question"
            >
              &gt;
            </button>
          </div>
        </div>
          
        <div className="flex-grow min-h-[160px]">
           {questions.map((question, index) => (
              <div 
                key={question.id} 
                data-correct-answer={question.answer} 
                className="quiz-question" 
                style={{ display: index === currentQuestionIndex ? 'block' : 'none' }}
              >
                <p className="font-semibold text-slate-900 dark:text-slate-100 text-[15px]">
                  {question.id}. Select the most appropriate option.
                  {isSubmitted && !selectedAnswers[question.id] && (
                    <span className="text-slate-500 dark:text-slate-400 font-normal ml-2 text-[15px]">(Skipped)</span>
                  )}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 mt-2 pl-4">
                  {question.options.map((option, index) => (
                    <label key={index} className={`flex items-center space-x-2 p-1 rounded-md transition-colors ${getOptionClassName(question.id, option, question.answer)}`}>
                      <input
                        type="radio"
                        name={`cloze-${question.id}`}
                        value={option}
                        checked={selectedAnswers[question.id] === option}
                        onChange={() => handleAnswerChange(question.id, option)}
                        disabled={isSubmitted}
                        className="form-radio h-4 w-4 text-blue-600 no-print"
                      />
                      <span className="text-[15px] text-slate-900 dark:text-slate-200 font-semibold">{getOptionLabel(index)} {option}</span>
                    </label>
                  ))}
                </div>
                <div className={`mt-3 pl-4 no-print solution-container ${isSubmitted ? '' : 'hidden'}`}>
                    <button 
                        onClick={() => setSolution(question.solution)}
                        className="bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 text-sm font-semibold px-3 py-1 rounded-md hover:bg-sky-200 dark:hover:bg-sky-500/30 transition-colors solution-btn"
                        data-solution={question.solution}
                    >
                        Solution
                    </button>
                </div>
              </div>
          ))}
        </div>
          
        <div>
          <div className="mt-4 text-center no-print quiz-controls">
            <button onClick={handleSubmit} className="submit-btn bg-blue-600 text-white font-semibold px-6 py-2 rounded-lg shadow-md hover:bg-blue-700 transition-colors" style={{ display: isSubmitted ? 'none' : 'inline-block' }}>
                Submit Answers
            </button>
            <button onClick={handleReset} className="try-again-btn bg-slate-600 text-white font-semibold px-6 py-2 rounded-lg shadow-md hover:bg-slate-700 transition-colors" style={{ display: isSubmitted ? 'inline-block' : 'none' }}>
                Try Again
            </button>
          </div>

          <div className="mt-4 answer-key" style={{ display: isSubmitted ? 'block' : 'none' }}>
            <div className="text-[15px]">
                <h4 className="font-bold text-base mb-1 text-slate-900 dark:text-slate-100">Answer Key:</h4>
                <ul className="list-disc list-inside text-slate-900 dark:text-slate-200">
                  {clozeTest.questions.map(q => (
                     <li key={q.id} className="break-words overflow-hidden"><span className="font-semibold">{q.id}:</span> {q.answer}</li>
                  ))}
                </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClozeTestCard;