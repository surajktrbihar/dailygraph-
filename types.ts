
export interface VocabularyItem {
  word: string;
  hindi: string;
  definition: string;
}

export interface SentenceAnalysis {
  sentence: string;
  translation: string;
  explanation: string;
}

export interface SourceUrl {
  title: string;
  uri: string;
}

export interface ArticleData {
  id: string;
  title: string;
  text: string;
  imageUrl: string | null;
  audioUrl?: string | null;
  vocabulary: VocabularyItem[];
  sentenceAnalyses?: SentenceAnalysis[];
  sourceUrls?: SourceUrl[];
}

export interface Synonym {
  id: number;
  english: string;
  hindi: string;
  englishSynonyms: string[];
}

export interface OneWordSubstitution {
  id: number;
  word: string;
  hindi: string;
  meaning: string;
}

export interface Idiom {
  id: number;
  phrase: string;
  hindi: string;
  meaning: string;
}

export interface ClozeTestQuestion {
  id: string;
  options: string[];
  answer: string;
  solution: string;
}

export interface ClozeTest {
  title: string;
  passage: string;
  questions: ClozeTestQuestion[];
}

export interface ParaJumbleQuestion {
  id: number;
  sentences: string[];
  options: string[];
  answer: string;
  solution: string;
}

export interface ComprehensionQuestion {
  id: number;
  question: string;
  options: string[];
  answer: string;
  solution: string;
}

export interface Comprehension {
  title: string;
  passage: string;
  questions: ComprehensionQuestion[];
}

export interface PanelData {
  items: string[];
}

export interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  answer: string;
  solution: string;
}

export interface AppData {
  articles: ArticleData[];
  synonyms: Synonym[];
  oneWordSubstitutions: OneWordSubstitution[];
  idioms: Idiom[];
  clozeTests: ClozeTest[];
  paraJumbles: ParaJumbleQuestion[];
  comprehension: Comprehension[];
  synonymQuiz?: QuizQuestion[];
  oneWordQuiz?: QuizQuestion[];
  idiomQuiz?: QuizQuestion[];
  articleQuizzes?: Record<string, QuizQuestion[]>;
}

export interface TooltipData {
  word: VocabularyItem;
}
