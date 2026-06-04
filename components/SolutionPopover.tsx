import React from 'react';
import { BookOpenIcon } from './icons';

interface SolutionPopoverProps {
  solution: string;
  onClose: () => void;
}

const SolutionPopover: React.FC<SolutionPopoverProps> = ({ solution, onClose }) => {
  return (
    <>
      <div className="fixed inset-0 z-[1050] bg-black bg-opacity-20 no-print" onClick={onClose}></div>
      <div 
        className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[1100] bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg shadow-2xl w-96 max-w-sm text-slate-800 dark:text-slate-200 animate-fade-in-scale relative no-print"
        role="dialog"
        aria-modal="true"
      >
        <button onClick={onClose} className="absolute top-1 right-2 text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 text-2xl font-bold z-10">&times;</button>
        <div className="p-5">
            <h4 className="flex items-center gap-2 font-bold text-lg mb-2 text-slate-900 dark:text-slate-100">
              <BookOpenIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <span>Explanation</span>
            </h4>
            <div className="max-h-60 overflow-y-auto pr-2">
              <p className="text-base leading-relaxed">{solution}</p>
            </div>
        </div>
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

export default SolutionPopover;