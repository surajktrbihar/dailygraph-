import React from 'react';
import type { PanelData } from '../types';

interface RightPanelCardProps {
  panel: PanelData;
}

const RightPanelCard: React.FC<RightPanelCardProps> = ({ panel }) => {
  return (
    <div className="bg-transparent p-4 border-2 border-slate-400 h-full">
      <ol className="list-decimal list-inside space-y-1 text-slate-800 font-semibold text-sm">
        {panel.items.map((item, index) => (
          <li key={index} className="font-sans">{item}</li>
        ))}
      </ol>
    </div>
  );
};

export default RightPanelCard;