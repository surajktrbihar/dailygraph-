

import React from 'react';
// Fix: Replaced non-existent 'SynonymItem' and 'IdiomItem' with correct types.
import { Synonym, Idiom } from '../types';

interface SynonymsAndIdiomsProps {
  // Fix: Used correct types for props.
  synonyms: Synonym[];
  idioms: Idiom[];
}

const SynonymsAndIdioms: React.FC<SynonymsAndIdiomsProps> = ({ synonyms, idioms }) => {
  const hasSynonyms = synonyms.length > 0;
  const hasIdioms = idioms.length > 0;

  if (!hasSynonyms && !hasIdioms) return null;

  return (
    <div className="mt-6 space-y-6">
      {hasSynonyms && (
        <div className="p-4 border border-green-200 dark:border-green-800 rounded-lg bg-green-50 dark:bg-gray-800">
          <h3 className="text-lg font-semibold text-green-800 dark:text-green-300 mb-3">
            Top Synonyms
          </h3>
          <ul className="space-y-2">
            {/* Fix: Used correct properties from 'Synonym' type and 'id' for key. */}
            {synonyms.map((item) => (
              <li key={item.id} className="text-gray-700 dark:text-gray-300">
                <span className="font-semibold capitalize">{item.english}:</span>{' '}
                <span className="text-green-700 dark:text-green-400">{item.englishSynonyms.join(', ')}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {hasIdioms && (
        <div className="p-4 border border-purple-200 dark:border-purple-800 rounded-lg bg-purple-50 dark:bg-gray-800">
          <h3 className="text-lg font-semibold text-purple-800 dark:text-purple-300 mb-3">
            Related Idioms & Phrases
          </h3>
          <ul className="space-y-3">
            {/* Fix: Used correct properties from 'Idiom' type and 'id' for key. */}
            {idioms.map((item) => (
              <li key={item.id} className="text-gray-700 dark:text-gray-300">
                <p className="font-semibold">{item.phrase}</p>
                <p className="text-sm text-purple-700 dark:text-purple-400 pl-2 border-l-2 border-purple-200 dark:border-purple-700">{item.meaning}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default SynonymsAndIdioms;