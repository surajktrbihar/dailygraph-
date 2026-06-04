
// Fix: Import React to provide the 'React' namespace for types like React.ChangeEvent.
import React, { useState, useCallback, useEffect } from 'react';
import type { AppData, TooltipData, VocabularyItem, QuizQuestion } from '../types';
import { generateImage, generateVocabulary, compressImage, generateSynonymQuiz, generateOneWordQuiz, generateIdiomQuiz, generateComprehensionQuiz, generateVocabularyQuiz, generateNewsArticle } from '../services/geminiService';

export const useAppData = () => {
  const [appData, setAppData] = useState<AppData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [tooltipData, setTooltipData] = useState<TooltipData | null>(null);
  const [analyzingVocabFor, setAnalyzingVocabFor] = useState<string | null>(null);
  
  const [synonymQuiz, setSynonymQuiz] = useState<QuizQuestion[] | null>(null);
  const [isGeneratingSynonymQuiz, setIsGeneratingSynonymQuiz] = useState<boolean>(false);
  
  const [oneWordQuiz, setOneWordQuiz] = useState<QuizQuestion[] | null>(null);
  const [isGeneratingOneWordQuiz, setIsGeneratingOneWordQuiz] = useState<boolean>(false);

  const [idiomQuiz, setIdiomQuiz] = useState<QuizQuestion[] | null>(null);
  const [isGeneratingIdiomQuiz, setIsGeneratingIdiomQuiz] = useState<boolean>(false);

  // Store comprehension quizzes keyed by article ID
  const [comprehensionQuizzes, setComprehensionQuizzes] = useState<Record<string, QuizQuestion[]>>({});
  const [isGeneratingComprehensionQuiz, setIsGeneratingComprehensionQuiz] = useState<string | null>(null);

  // Store vocabulary quizzes keyed by article ID
  const [vocabularyQuizzes, setVocabularyQuizzes] = useState<Record<string, QuizQuestion[]>>({});
  const [isGeneratingVocabularyQuiz, setIsGeneratingVocabularyQuiz] = useState<string | null>(null);

  const [activeQuiz, setActiveQuiz] = useState<{ title: string; questions: QuizQuestion[] } | null>(null);
  const [isGeneratingFreshNews, setIsGeneratingFreshNews] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch('./data.json');
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data: AppData = await response.json();
        setAppData(data);
        
        // Load pre-generated quizzes if available in JSON
        if (data.synonymQuiz) setSynonymQuiz(data.synonymQuiz);
        if (data.oneWordQuiz) setOneWordQuiz(data.oneWordQuiz);
        if (data.idiomQuiz) setIdiomQuiz(data.idiomQuiz);
        if (data.articleQuizzes) setComprehensionQuizzes(data.articleQuizzes);
        
      } catch (e) {
        console.error("Failed to fetch data.json:", e);
        setError("Failed to load learning data. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleJsonUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result;
        if (typeof content !== 'string') throw new Error("File content is not readable");
        const data = JSON.parse(content);
        setAppData(data);
        
        // Load pre-generated quizzes if available in uploaded JSON
        if (data.synonymQuiz) setSynonymQuiz(data.synonymQuiz);
        if (data.oneWordQuiz) setOneWordQuiz(data.oneWordQuiz);
        if (data.idiomQuiz) setIdiomQuiz(data.idiomQuiz);
        if (data.articleQuizzes) setComprehensionQuizzes(data.articleQuizzes);
        
        setError(null);
      } catch (err) {
        console.error("Failed to parse JSON file:", err);
        setError("Invalid JSON file. Please check the file format.");
      }
    };
    reader.readAsText(file);
  };

  const handleJsonStringUpload = useCallback((jsonString: string) => {
    try {
      const data = JSON.parse(jsonString);
      setAppData(data);
      
      // Load pre-generated quizzes if available in pasted JSON
      if (data.synonymQuiz) setSynonymQuiz(data.synonymQuiz);
      if (data.oneWordQuiz) setOneWordQuiz(data.oneWordQuiz);
      if (data.idiomQuiz) setIdiomQuiz(data.idiomQuiz);
      if (data.articleQuizzes) setComprehensionQuizzes(data.articleQuizzes);
      
      setError(null);
      return true;
    } catch (err) {
      console.error("Failed to parse JSON string:", err);
      setError("Invalid JSON format. Please check your input.");
      return false;
    }
  }, []);

  const handleImageChange = useCallback((id: string, url: string) => {
    setAppData(prev => {
      if (!prev) return null;
      return {
        ...prev,
        articles: prev.articles.map(a => a.id === id ? { ...a, imageUrl: url } : a)
      };
    });
  }, []);

  const handleGenerateImage = useCallback(async (id: string, prompt: string) => {
    const newUrl = await generateImage(prompt);
    const compressedUrl = await compressImage(newUrl);
    handleImageChange(id, compressedUrl);
  }, [handleImageChange]);

  const handleGenerateVocabulary = useCallback(async (id: string, text: string) => {
    setAnalyzingVocabFor(id);
    try {
      const newVocab = await generateVocabulary(text);
      setAppData(prev => {
        if (!prev) return null;
        return {
          ...prev,
          articles: prev.articles.map(a => a.id === id ? { ...a, vocabulary: newVocab } : a)
        };
      });
    } catch (error) {
      console.error("Failed to generate vocabulary:", error);
      setError((error as Error).message || "An unexpected error occurred while generating vocabulary.");
      throw error;
    } finally {
      setAnalyzingVocabFor(null);
    }
  }, []);

  const handleWordClick = useCallback((word: VocabularyItem) => {
    setTooltipData({ word });
  }, []);

  const handleCloseTooltip = useCallback(() => {
    setTooltipData(null);
  }, []);

  const handleGenerateSynonymQuiz = useCallback(async () => {
    if (!appData || !appData.synonyms) return;

    setIsGeneratingSynonymQuiz(true);
    setError(null);
    try {
      const quizData = await generateSynonymQuiz(appData.synonyms);
      setSynonymQuiz(quizData);
    } catch (err) {
      console.error("Failed to generate synonym quiz:", err);
      setError((err as Error).message || "Could not generate the synonym quiz.");
    } finally {
      setIsGeneratingSynonymQuiz(false);
    }
  }, [appData]);

  const handleGenerateOneWordQuiz = useCallback(async () => {
    if (!appData || !appData.oneWordSubstitutions) return;
    setIsGeneratingOneWordQuiz(true);
    setError(null);
    try {
      const quizData = await generateOneWordQuiz(appData.oneWordSubstitutions);
      setOneWordQuiz(quizData);
    } catch (err) {
      console.error("Failed to generate one-word quiz:", err);
      setError((err as Error).message || "Could not generate the one-word quiz.");
    } finally {
      setIsGeneratingOneWordQuiz(false);
    }
  }, [appData]);

  const handleGenerateIdiomQuiz = useCallback(async () => {
    if (!appData || !appData.idioms) return;
    setIsGeneratingIdiomQuiz(true);
    setError(null);
    try {
      const quizData = await generateIdiomQuiz(appData.idioms);
      setIdiomQuiz(quizData);
    } catch (err) {
      console.error("Failed to generate idiom quiz:", err);
      setError((err as Error).message || "Could not generate the idiom quiz.");
    } finally {
      setIsGeneratingIdiomQuiz(false);
    }
  }, [appData]);

  const handleGenerateComprehensionQuiz = useCallback(async (articleId: string, text: string) => {
      setIsGeneratingComprehensionQuiz(articleId);
      setError(null);
      try {
          const quizData = await generateComprehensionQuiz(text);
          setComprehensionQuizzes(prev => ({...prev, [articleId]: quizData}));
      } catch (err) {
          console.error("Failed to generate comprehension quiz", err);
          setError((err as Error).message || "Could not generate comprehension quiz.");
      } finally {
          setIsGeneratingComprehensionQuiz(null);
      }
  }, []);

  const handleGenerateVocabularyQuiz = useCallback(async (articleId: string, vocabulary: VocabularyItem[]) => {
      if (!vocabulary || vocabulary.length === 0) {
          setError("No vocabulary words available to generate a quiz.");
          return;
      }
      setIsGeneratingVocabularyQuiz(articleId);
      setError(null);
      try {
          const quizData = await generateVocabularyQuiz(vocabulary);
          setVocabularyQuizzes(prev => ({...prev, [articleId]: quizData}));
      } catch (err) {
          console.error("Failed to generate vocabulary quiz", err);
          setError((err as Error).message || "Could not generate vocabulary quiz.");
      } finally {
          setIsGeneratingVocabularyQuiz(null);
      }
  }, []);

  const handleTakeSynonymQuiz = () => {
    if (synonymQuiz) {
      setActiveQuiz({ title: 'Synonym Challenge', questions: synonymQuiz });
    } else {
      alert("Please generate the quiz first.");
    }
  };

  const handleTakeOneWordQuiz = () => {
    if (oneWordQuiz) {
      setActiveQuiz({ title: 'One-Word Challenge', questions: oneWordQuiz });
    } else {
      alert("Please generate the quiz first.");
    }
  };

  const handleTakeIdiomQuiz = () => {
    if (idiomQuiz) {
      setActiveQuiz({ title: 'Idiom Challenge', questions: idiomQuiz });
    } else {
      alert("Please generate the quiz first.");
    }
  };
  
  const handleTakeComprehensionQuiz = (articleId: string) => {
      const quiz = comprehensionQuizzes[articleId];
      if (quiz) {
          setActiveQuiz({ title: 'Reading Comprehension', questions: quiz });
      } else {
          alert("Please generate the quiz first.");
      }
  };

  const handleTakeVocabularyQuiz = (articleId: string) => {
      const quiz = vocabularyQuizzes[articleId];
      if (quiz) {
          setActiveQuiz({ title: 'Vocabulary Challenge', questions: quiz });
      } else {
          alert("Please generate the quiz first.");
      }
  }

  const handleCloseQuiz = () => {
    setActiveQuiz(null);
  };

  const handleGenerateFreshNews = async () => {
      setIsGeneratingFreshNews(true);
      setError(null);
      try {
          // Generate two distinct articles in parallel
          const [article1, article2] = await Promise.all([
              generateNewsArticle("Major International News Today", "gen-news-1"),
              generateNewsArticle("Latest Science and Technology News", "gen-news-2")
          ]);

          setAppData(prev => {
              if (!prev) return null;
              return {
                  ...prev,
                  articles: [article1, article2]
              };
          });
          
          // Clear old quizzes as content has changed
          setComprehensionQuizzes({});
          setVocabularyQuizzes({});
      } catch (err) {
          console.error("Failed to generate fresh news:", err);
          setError("Could not generate fresh news. Please try again.");
      } finally {
          setIsGeneratingFreshNews(false);
      }
  };

  return {
    appData,
    loading,
    error,
    setError,
    tooltipData,
    analyzingVocabFor,
    synonymQuiz,
    isGeneratingSynonymQuiz,
    oneWordQuiz,
    isGeneratingOneWordQuiz,
    idiomQuiz,
    isGeneratingIdiomQuiz,
    comprehensionQuizzes,
    isGeneratingComprehensionQuiz,
    vocabularyQuizzes,
    isGeneratingVocabularyQuiz,
    activeQuiz,
    isGeneratingFreshNews,
    handleJsonUpload,
    handleJsonStringUpload,
    handleImageChange,
    handleGenerateImage,
    handleGenerateVocabulary,
    handleWordClick,
    handleCloseTooltip,
    handleGenerateSynonymQuiz,
    handleGenerateOneWordQuiz,
    handleGenerateIdiomQuiz,
    handleGenerateComprehensionQuiz,
    handleGenerateVocabularyQuiz,
    handleTakeSynonymQuiz,
    handleTakeOneWordQuiz,
    handleTakeIdiomQuiz,
    handleTakeComprehensionQuiz,
    handleTakeVocabularyQuiz,
    handleCloseQuiz,
    handleGenerateFreshNews,
  };
};
