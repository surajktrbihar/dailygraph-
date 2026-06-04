
import type {
  AppData,
  ArticleData,
  ClozeTest,
  Comprehension,
  Idiom,
  OneWordSubstitution,
  ParaJumbleQuestion,
  Synonym,
  VocabularyItem,
  QuizQuestion
} from '../types';

// Using 'any' for jsPDF types because we are loading it from a script tag.
type JsPDFDocument = any;
type JsPDFConstructor = any;

// --- PDF Layout Constants ---
const MARGIN = 15;
const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const CONTENT_WIDTH = PAGE_WIDTH - 2 * MARGIN;
const GUTTER = 10;
const COLUMN_WIDTH = (CONTENT_WIDTH - GUTTER) / 2;
const LINE_HEIGHT = 5;
const TITLE_HEIGHT = 10;
const TITLE_MARGIN_BOTTOM = 4;

/**
 * A stateful class to manage the complexities of PDF generation,
 * including cursor tracking, column layout, and automatic page breaks.
 */
class PdfBuilder {
  doc: JsPDFDocument;
  y: number;
  x: number;
  colWidth: number;
  currentPage: number;

  constructor(doc: JsPDFDocument) {
    this.doc = doc;
    this.y = MARGIN;
    this.x = MARGIN;
    this.colWidth = CONTENT_WIDTH;
    this.currentPage = 1;
  }

  setColumn(col: 'left' | 'right' | 'full') {
    this.x = (col === 'right') ? (MARGIN + COLUMN_WIDTH + GUTTER) : MARGIN;
    this.colWidth = (col === 'full') ? CONTENT_WIDTH : COLUMN_WIDTH;
  }

  setCursor(page: number, y: number) {
    if (this.currentPage !== page) {
      this.doc.setPage(page);
      this.currentPage = page;
    }
    this.y = y;
  }

  getCursor() {
    return { page: this.currentPage, y: this.y };
  }

  checkPageBreak(neededHeight: number) {
    if (this.y + neededHeight > PAGE_HEIGHT - MARGIN) {
      this.addPage();
    }
  }

  addPage() {
    this.doc.addPage();
    this.y = MARGIN;
    this.currentPage++;
  }

  renderTitle(title: string, color: string) {
    this.checkPageBreak(TITLE_HEIGHT + TITLE_MARGIN_BOTTOM);
    this.doc.setFont("Helvetica", "bold");
    this.doc.setFontSize(12);
    this.doc.setTextColor("#FFFFFF");
    this.doc.setFillColor(color);
    this.doc.rect(this.x, this.y, this.colWidth, TITLE_HEIGHT, 'F');
    this.doc.text(title, this.x + this.colWidth / 2, this.y + TITLE_HEIGHT / 2, { align: "center", baseline: 'middle' });
    this.y += TITLE_HEIGHT + TITLE_MARGIN_BOTTOM;
  }
  
  renderSectionHeader(title: string) {
      this.checkPageBreak(12);
      this.doc.setFont("Helvetica", "bold");
      this.doc.setFontSize(16);
      this.doc.setTextColor("#000000");
      this.doc.text(title, PAGE_WIDTH / 2, this.y, { align: 'center'});
      this.y += 6;
      this.doc.setDrawColor("#CCCCCC"); // Light gray line
      this.doc.setLineWidth(0.3);
      this.doc.line(this.x, this.y, this.x + this.colWidth, this.y);
      this.y += 5;
  }

  renderText(text: string | string[], fontSize = 10, fontStyle = 'normal', font = 'Helvetica') {
    this.doc.setFont(font, fontStyle);
    this.doc.setFontSize(fontSize);
    this.doc.setTextColor("#000000");
    const lines = this.doc.splitTextToSize(text, this.colWidth);
    const textHeight = lines.length * (LINE_HEIGHT * (fontSize / 10));
    this.checkPageBreak(textHeight);
    
    if (this.doc.internal.getCurrentPageInfo().pageNumber !== this.currentPage) {
        this.currentPage = this.doc.internal.getCurrentPageInfo().pageNumber;
        this.y = MARGIN;
    }
    this.doc.text(lines, this.x, this.y);
    this.y += textHeight;
  }
}

// --- Component Rendering Functions ---

function renderArticle(builder: PdfBuilder, article: ArticleData) {
  builder.renderSectionHeader(article.title.toUpperCase());

  const FONT_SIZE = 11;
  const FONT = 'times';
  const LINE_SPACING = LINE_HEIGHT * (FONT_SIZE / 10);

  // Defensively get vocab words and create a lowercase lookup set
  // Sort by length to ensure phrases (e.g., "give up") are matched before single words (e.g., "give")
  const vocabWords = (article.vocabulary || [])
    .filter(v => v && v.word)
    .map(v => v.word)
    .sort((a, b) => b.length - a.length);
  
  const vocabLookup = new Set(vocabWords.map(w => w.toLowerCase()));
  
  if (vocabWords.length === 0) {
    // If no vocab, just render plain text
    builder.renderText(article.text, FONT_SIZE, 'normal', FONT);
    builder.y += 5;
    return;
  }
  
  const escapeRegExp = (string: string) => {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  };
  
  const vocabRegex = new RegExp(`\\b(${vocabWords.map(escapeRegExp).join('|')})\\b`, 'gi');

  builder.doc.setFontSize(FONT_SIZE);
  const lines = builder.doc.splitTextToSize(article.text, builder.colWidth);
  builder.checkPageBreak(lines.length * LINE_SPACING);

  lines.forEach((line: string) => {
    builder.checkPageBreak(LINE_SPACING);
    let currentX = builder.x;
    
    // Split includes the captured delimiters
    const parts = line.split(vocabRegex);

    parts.forEach(part => {
      // Defensive check
      if (part === undefined || part === null) return;

      const isHighlight = vocabLookup.has(part.toLowerCase());
      
      if (isHighlight) {
        builder.doc.setFont(FONT, 'bold');
        builder.doc.setTextColor("#D90429"); // Red color
      } else {
        builder.doc.setFont(FONT, 'normal');
        builder.doc.setTextColor("#000000");
      }
      builder.doc.text(part, currentX, builder.y);
      currentX += builder.doc.getStringUnitWidth(part) * FONT_SIZE / builder.doc.internal.scaleFactor;
    });
    builder.y += LINE_SPACING;
  });
  
  builder.doc.setFont(FONT, 'normal');
  builder.doc.setTextColor("#000000");
  builder.y += 5;
}

function renderVocabulary(builder: PdfBuilder, vocab: VocabularyItem[], articleTitle: string) {
  if (vocab.length === 0) return;
  builder.renderSectionHeader(`DIFFICULT WORDS: ${articleTitle}`);
  
  const midPoint = Math.ceil(vocab.length / 2);
  const leftColumnWords = vocab.slice(0, midPoint);
  const rightColumnWords = vocab.slice(midPoint);

  const startCursor = builder.getCursor();
  
  const renderColumn = (words: VocabularyItem[], startIndex: number) => {
      words.forEach((item, index) => {
        builder.checkPageBreak(LINE_HEIGHT * 2);
        const fullText = `${startIndex + index + 1}. ${item.word} (${item.hindi}): ${item.definition}`;
        builder.renderText(fullText, 10);
        builder.y += 2;
    });
  }
  
  // Left column
  builder.setColumn('left');
  renderColumn(leftColumnWords, 0);
  const leftEndCursor = builder.getCursor();

  // Right column
  builder.setCursor(startCursor.page, startCursor.y);
  builder.setColumn('right');
  renderColumn(rightColumnWords, midPoint);
  const rightEndCursor = builder.getCursor();
  
  const endY = (leftEndCursor.page > rightEndCursor.page || (leftEndCursor.page === rightEndCursor.page && leftEndCursor.y > rightEndCursor.y))
      ? leftEndCursor.y
      : rightEndCursor.y;
    
  const endPage = Math.max(leftEndCursor.page, rightEndCursor.page);

  builder.setCursor(endPage, endY);
}


function renderSynonyms(builder: PdfBuilder, synonyms: Synonym[]) {
  if (synonyms.length === 0) return;
  builder.renderTitle("SYNONYMS", "#3B82F6");
  synonyms.forEach(s => {
    builder.renderText([`${s.id}. ${s.english} (${s.hindi}) - ${s.englishSynonyms.join(', ')}`], 9);
    builder.y += 2;
  });
}

function renderOneWordSubstitutions(builder: PdfBuilder, subs: OneWordSubstitution[]) {
  if (subs.length === 0) return;
  builder.renderTitle("ONE-WORD SUBSTITUTION", "#3B82F6");
  subs.forEach(s => {
    builder.renderText([`${s.id}. ${s.word} (${s.hindi}) - ${s.meaning}`], 9);
    builder.y += 2;
  });
}

function renderIdioms(builder: PdfBuilder, idioms: Idiom[]) {
  if (idioms.length === 0) return;
  builder.renderTitle("IDIOMS & PHRASES", "#3B82F6");
  idioms.forEach(i => {
    builder.renderText([`${i.id}. ${i.phrase} (${i.hindi}) - ${i.meaning}`], 9);
    builder.y += 2;
  });
}

function renderAnswerKey(builder: PdfBuilder, answers: { key: string, value: string }[]) {
    builder.y += 4;
    builder.checkPageBreak(LINE_HEIGHT * 2);
    builder.doc.setFont('Helvetica', 'bold');
    builder.doc.setFontSize(10);
    builder.doc.text("Answer Key", builder.x, builder.y);
    builder.y += LINE_HEIGHT;

    builder.doc.setFont('Helvetica', 'normal');
    builder.doc.setFontSize(9);
    
    const answerText = answers.map(answer => `${answer.key}: ${answer.value}`).join('   ');
    const lines = builder.doc.splitTextToSize(answerText, builder.colWidth);
    builder.checkPageBreak(lines.length * LINE_HEIGHT);
    builder.doc.text(lines, builder.x, builder.y);
    builder.y += lines.length * LINE_HEIGHT;
}

function renderClozeTest(builder: PdfBuilder, clozeTest: ClozeTest) {
  builder.renderSectionHeader(clozeTest.title.toUpperCase());
  builder.renderText(clozeTest.passage, 10, 'normal', 'times');
  builder.y += 4;
  clozeTest.questions.forEach(q => {
    builder.renderText(`${q.id}. Select the most appropriate option.`, 9, 'bold');
    const optionsText = q.options.map((opt, i) => `(${String.fromCharCode(97 + i)}) ${opt}`).join('  ');
    builder.renderText(optionsText, 9, 'normal');
    builder.y += 3;
  });
  renderAnswerKey(builder, clozeTest.questions.map(q => ({ key: q.id, value: q.answer })));
}

function renderParaJumbles(builder: PdfBuilder, jumbles: ParaJumbleQuestion[]) {
  if (jumbles.length === 0) return;
  builder.renderSectionHeader("PARA JUMBLES");
  jumbles.forEach(jumble => {
    builder.renderText(`Question ${jumble.id}`, 9, 'bold');
    builder.renderText(jumble.sentences, 9);
    const optionsText = jumble.options.map((opt, i) => `(${String.fromCharCode(97 + i)}) ${opt}`).join('  ');
    builder.renderText(optionsText, 9);
    builder.y += 4;
  });
  renderAnswerKey(builder, jumbles.map(q => ({ key: `Q${q.id}`, value: q.answer })));
}

function renderComprehension(builder: PdfBuilder, comp: Comprehension) {
  if (!comp) return;
  builder.renderSectionHeader(comp.title.toUpperCase());
  builder.renderText(comp.passage, 10, 'normal', 'times');
  builder.y += 4;
  comp.questions.forEach(q => {
    builder.renderText(`${q.id}. ${q.question}`, 9, 'bold');
    const optionsText = q.options.map((opt, i) => `(${String.fromCharCode(97 + i)}) ${opt}`).join('  ');
    builder.renderText(optionsText, 9);
    builder.y += 3;
  });
  renderAnswerKey(builder, comp.questions.map(q => ({ key: `Q${q.id}`, value: q.answer })));
}

function renderGenericQuiz(builder: PdfBuilder, title: string, questions: QuizQuestion[]) {
  if (!questions || questions.length === 0) return;
  
  builder.renderSectionHeader(title.toUpperCase());
  
  questions.forEach(q => {
    builder.renderText(`${q.id}. ${q.question}`, 9, 'bold');
    const optionsText = q.options.map((opt, i) => `(${String.fromCharCode(97 + i)}) ${opt}`).join('  ');
    builder.renderText(optionsText, 9, 'normal');
    builder.y += 3;
  });
  
  renderAnswerKey(builder, questions.map(q => ({ key: `Q${q.id}`, value: q.answer })));
}

/**
 * Main function to generate the PDF from application data.
 */
export const generatePdf = (
    data: AppData, 
    jsPDF: JsPDFConstructor, 
    vocabularyQuizzes: Record<string, QuizQuestion[]> = {}, 
    comprehensionQuizzes: Record<string, QuizQuestion[]> = {}
) => {
  const doc = new jsPDF("p", "mm", "a4");
  const builder = new PdfBuilder(doc);

  const renderColumnPair = (
    leftRenderer: (b: PdfBuilder) => void,
    rightRenderer: (b: PdfBuilder) => void
  ) => {
    const startCursor = builder.getCursor();
    builder.setColumn('left');
    leftRenderer(builder);
    const leftEndCursor = builder.getCursor();

    builder.setCursor(startCursor.page, startCursor.y);
    builder.setColumn('right');
    rightRenderer(builder);
    const rightEndCursor = builder.getCursor();

    const endY = (leftEndCursor.page > rightEndCursor.page || (leftEndCursor.page === rightEndCursor.page && leftEndCursor.y > rightEndCursor.y))
      ? leftEndCursor.y
      : rightEndCursor.y;
    
    const endPage = Math.max(leftEndCursor.page, rightEndCursor.page);

    builder.setCursor(endPage, endY);
  };

  // Page 1: Article 1
  if (data.articles[0]) {
    builder.setColumn('full');
    renderArticle(builder, data.articles[0]);
    
    // Render Comprehension Quiz for Article 1 if it exists
    if (comprehensionQuizzes[data.articles[0].id]) {
        builder.y += 5;
        renderGenericQuiz(builder, "COMPREHENSION CHECK", comprehensionQuizzes[data.articles[0].id]);
    }
  }
  
  // Page 2: Vocab 1
  if (data.articles[0]?.vocabulary.length) {
    builder.addPage();
    renderVocabulary(builder, data.articles[0].vocabulary, data.articles[0].title);

    // Render Vocabulary Quiz for Article 1 if it exists
    if (vocabularyQuizzes[data.articles[0].id]) {
        builder.y += 5;
        builder.setColumn('full');
        renderGenericQuiz(builder, "VOCABULARY QUIZ", vocabularyQuizzes[data.articles[0].id]);
    }
  }

  // Page 3: Article 2
  if (data.articles[1]) {
    builder.addPage();
    builder.setColumn('full');
    renderArticle(builder, data.articles[1]);

    // Render Comprehension Quiz for Article 2 if it exists
    if (comprehensionQuizzes[data.articles[1].id]) {
        builder.y += 5;
        renderGenericQuiz(builder, "COMPREHENSION CHECK", comprehensionQuizzes[data.articles[1].id]);
    }
  }

  // Page 4: Vocab 2
  if (data.articles[1]?.vocabulary.length) {
    builder.addPage();
    renderVocabulary(builder, data.articles[1].vocabulary, data.articles[1].title);

    // Render Vocabulary Quiz for Article 2 if it exists
    if (vocabularyQuizzes[data.articles[1].id]) {
        builder.y += 5;
        builder.setColumn('full');
        renderGenericQuiz(builder, "VOCABULARY QUIZ", vocabularyQuizzes[data.articles[1].id]);
    }
  }

  // Page 5: Synonyms & OWS
  builder.addPage();
  renderColumnPair(
    (b) => renderSynonyms(b, data.synonyms),
    (b) => renderOneWordSubstitutions(b, data.oneWordSubstitutions)
  );

  // Page 6: Idioms
  builder.addPage();
  builder.setColumn('full');
  renderIdioms(builder, data.idioms);
  
  // Page 7: Cloze Test & Para Jumbles
  builder.addPage();
  renderColumnPair(
    (b) => data.clozeTests.forEach(ct => { renderClozeTest(b, ct); b.y += 5; }),
    (b) => renderParaJumbles(b, data.paraJumbles)
  );
  
  // Page 8: Pre-defined Comprehension (from data.json)
  if (data.comprehension && data.comprehension.length > 0) {
      builder.addPage();
      builder.setColumn('full');
      data.comprehension.forEach(comp => { renderComprehension(builder, comp); builder.y += 5; });
  }

  doc.save('ditto-learning-sheet.pdf');
};
