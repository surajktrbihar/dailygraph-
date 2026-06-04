
import React, { useState, useRef } from 'react';
import type { ArticleData, VocabularyItem } from '../types';
import ImageHandler from './ImageHandler';
import Loader from './Loader';
import SentenceAnalysisPopover from './SentenceAnalysisPopover';
import { BookOpenIcon, ClipboardCheckIcon, SparklesIcon, LinkIcon } from './icons';
import AudioPlayer from './AudioPlayer';

interface ArticleCardProps {
  article: ArticleData;
  onImageChange: (id: string, url:string) => void;
  onGenerateImage: (id: string, prompt: string) => Promise<void>;
  onWordClick: (word: VocabularyItem) => void;
  onGenerateQuiz?: (id: string, text: string) => void;
  onTakeQuiz?: (id: string) => void;
  isQuizReady?: boolean;
  isGeneratingQuiz?: boolean;
}

const ArticleCard: React.FC<ArticleCardProps> = ({ 
    article, 
    onImageChange, 
    onGenerateImage, 
    onWordClick,
    onGenerateQuiz,
    onTakeQuiz,
    isQuizReady,
    isGeneratingQuiz
}) => {
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [analysisData, setAnalysisData] = useState<{ explanation: string; } | null>(null);

  const handleGenerateImage = async () => {
    setIsGeneratingImage(true);
    try {
      await onGenerateImage(article.id, article.title);
    } catch (error) {
      console.error("Image generation failed in card:", error);
      alert((error as Error).message || "An unknown error occurred during image generation.");
    } finally {
      setIsGeneratingImage(false);
    }
  };
  
  const handleSentenceAnalysis = (event: React.MouseEvent<HTMLButtonElement>, sentence: string) => {
    const analysis = article.sentenceAnalyses?.find(a => a.sentence.trim() === sentence.trim());
    if (analysis) {
        setAnalysisData({
            explanation: analysis.explanation,
        });
    }
  };

  const renderAnalyzedText = () => {
    const vocabMap: Map<string, VocabularyItem> = new Map(
      (article.vocabulary || [])
        .filter(v => v && v.word)
        .map(v => [v.word.toLowerCase(), v])
    );
  
    const hasSentenceAnalyses = article.sentenceAnalyses && article.sentenceAnalyses.length > 0;
  
    // Helper function to apply vocabulary highlighting to a given text string.
    const highlightVocab = (text: string, keyPrefix: string) => {
      if (vocabMap.size === 0) {
        return [text];
      }
  
      const difficultWords = Array.from(vocabMap.keys()).sort((a, b) => b.length - a.length);
      const escapeRegExp = (string: string) => string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(${difficultWords.map(escapeRegExp).join('|')})`, 'gi');
  
      const elements: React.ReactNode[] = [];
      let lastIndex = 0;
  
      for (const match of text.matchAll(regex)) {
        const matchedWord = match[0];
        const matchIndex = match.index!;
  
        if (matchIndex > lastIndex) {
          elements.push(text.substring(lastIndex, matchIndex));
        }
  
        const prevChar = text[matchIndex - 1];
        const nextChar = text[matchIndex + matchedWord.length];
        const isBoundary = (char: string | undefined) => !char || /^\W$|^\s$/.test(char);
        const vocabItem = vocabMap.get(matchedWord.toLowerCase());
  
        if (vocabItem && isBoundary(prevChar) && isBoundary(nextChar)) {
          elements.push(
            <span
              key={`${keyPrefix}-${matchIndex}`}
              className="font-bold text-red-600 dark:text-red-400 cursor-pointer highlighted-word"
              onClick={() => onWordClick(vocabItem)}
              data-word={vocabItem.word}
              data-hindi={vocabItem.hindi}
              data-definition={vocabItem.definition}
            >
              {matchedWord}
            </span>
          );
        } else {
          elements.push(matchedWord);
        }
        lastIndex = matchIndex + matchedWord.length;
      }
  
      if (lastIndex < text.length) {
        elements.push(text.substring(lastIndex));
      }
  
      return elements;
    };
  
    // If there's no sentence-by-sentence data, render the whole text with highlighting as a fallback.
    if (!hasSentenceAnalyses) {
      const highlightedElements = highlightVocab(article.text, 'fulltext');
      return highlightedElements.map((el, i) => <React.Fragment key={i}>{el}</React.Fragment>);
    }
  
    // Main logic: Render based on the sentenceAnalyses array for reliability.
    return article.sentenceAnalyses.map((analysis, sIndex) => {
      const sentence = analysis.sentence.trim();
      if (!sentence) return null;
  
      const highlightedElements = highlightVocab(sentence, `sentence-${sIndex}`);
  
      return (
        <span key={sIndex} className="inline">
          <button
            onClick={(e) => handleSentenceAnalysis(e, sentence)}
            className="sentence-analysis-btn inline-block align-middle -mt-1 mr-1 p-0.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            aria-label="Analyze sentence"
            data-explanation={analysis.explanation}
          >
            <BookOpenIcon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </button>
          {highlightedElements.map((el, i) => <React.Fragment key={i}>{el}</React.Fragment>)}
          {' '}
        </span>
      );
    });
  };


  return (
    <div className="bg-white dark:bg-slate-800 p-4 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 flex flex-col h-full">
      {analysisData && <SentenceAnalysisPopover data={analysisData} onClose={() => setAnalysisData(null)} />}
      <div id={`article-content-${article.id}`}>
        <div className="relative">
          <ImageHandler
            imageUrl={article.imageUrl}
            onImageChange={(url) => onImageChange(article.id, url)}
            onGenerateImage={handleGenerateImage}
            articleTitle={article.title}
            loading={isGeneratingImage}
          />
          {isGeneratingImage && <Loader message="Generating..." />}
        </div>
        <div>
          <div className="border-b-2 border-slate-200 dark:border-slate-600 pb-2 mb-4">
              <div className="flex justify-between items-start gap-4 flex-wrap">
                  <h2 className="text-xl md:text-2xl font-serif font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wide flex-grow">{article.title}</h2>
                  {onGenerateQuiz && (
                      <div className="flex items-center gap-2">
                        {isQuizReady ? (
                             <button
                                onClick={() => onTakeQuiz && onTakeQuiz(article.id)}
                                className="bg-green-600 text-white px-3 py-1.5 rounded-lg text-sm font-semibold hover:bg-green-700 transition-colors flex items-center gap-1 shadow-sm no-print take-quiz-btn comprehension-quiz-btn"
                                data-article-id={article.id}
                             >
                                <ClipboardCheckIcon className="w-4 h-4" />
                                Take Quiz
                             </button>
                        ) : (
                            <button
                                onClick={() => onGenerateQuiz(article.id, article.text)}
                                disabled={isGeneratingQuiz}
                                className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors flex items-center gap-1 shadow-sm disabled:opacity-60 disabled:cursor-not-allowed no-print no-print-export"
                            >
                                {isGeneratingQuiz ? (
                                    <SparklesIcon className="w-4 h-4 animate-spin" />
                                ) : (
                                    <SparklesIcon className="w-4 h-4" />
                                )}
                                {isGeneratingQuiz ? 'Generating...' : 'Generate Quiz'}
                            </button>
                        )}
                      </div>
                  )}
              </div>

              {article.audioUrl && (
                  <div className="mt-3">
                      <AudioPlayer audioUrl={article.audioUrl} />
                  </div>
              )}
          </div>
          <p className="text-slate-900 dark:text-slate-200 text-lg font-medium leading-relaxed mb-4 font-sans">
            {renderAnalyzedText()}
          </p>

          {article.sourceUrls && article.sourceUrls.length > 0 && (
             <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700 no-print">
                 <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Sources:</h4>
                 <ul className="text-sm space-y-1">
                     {article.sourceUrls.map((source, idx) => (
                         <li key={idx}>
                             <a href={source.uri} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 truncate">
                                 <LinkIcon className="w-3 h-3 flex-shrink-0" />
                                 {source.title || source.uri}
                             </a>
                         </li>
                     ))}
                 </ul>
             </div>
          )}
        </div>
      </div>
      <div className="flex-grow"></div>
    </div>
  );
};

export default ArticleCard;
