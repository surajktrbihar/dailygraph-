
import React from 'react';
import { MoonIcon, SunIcon } from './icons';

interface HeaderControlsProps {
  isDarkMode: boolean;
  toggleDarkMode: () => void;
}

const HeaderControls: React.FC<HeaderControlsProps> = ({ isDarkMode, toggleDarkMode }) => {
  return (
    <div className="flex items-center gap-2 no-print">
      <button
        id="theme-toggle-btn"
        onClick={toggleDarkMode}
        className="p-2 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
        aria-label="Toggle dark mode"
      >
        <SunIcon className={`w-5 h-5 sun-icon ${!isDarkMode ? 'hidden' : ''}`} />
        <MoonIcon className={`w-5 h-5 moon-icon ${isDarkMode ? 'hidden' : ''}`} />
      </button>
    </div>
  );
};

export default HeaderControls;
