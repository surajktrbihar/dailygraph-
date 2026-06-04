
import React, { useState, useRef, useEffect } from 'react';
import ArticleCard from './components/ArticleCard';
import SynonymsCard from './components/SynonymsCard';
import OneWordSubstitutionCard from './components/OneWordSubstitutionCard';
import IdiomsCard from './components/IdiomsCard';
import ClozeTestCard from './components/ClozeTestCard';
import ParaJumbleCard from './components/ParaJumbleCard';
import { DownloadIcon, FileJsonIcon, FileHtmlIcon, TelegramIcon, SparklesIcon, ClipboardCheckIcon } from './components/icons';
import Loader from './components/Loader';
import Tooltip from './components/Tooltip';
import { generatePdf } from './services/pdfGenerator';
import { compressImageForExport } from './services/geminiService';
import VocabularyBox from './components/VocabularyBox';
import QuizModal from './components/SynonymQuiz';
import { useAppData } from './hooks/useAppData';
import HeaderControls from './components/HeaderControls';

const urlToBase64 = async (url: string): Promise<string> => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch image: ${response.status} ${response.statusText}`);
  }
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

const App: React.FC = () => {
  const {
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
  } = useAppData();

  const [pdfLoading, setPdfLoading] = useState<boolean>(false);
  const [htmlLoading, setHtmlLoading] = useState<boolean>(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  
  // State for Paste JSON Modal
  const [isJsonPasteOpen, setIsJsonPasteOpen] = useState(false);
  const [jsonPasteContent, setJsonPasteContent] = useState("");
  
  const sheetRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
  }, [isDarkMode]);

  const toggleDarkMode = () => setIsDarkMode(prev => !prev);

  const handleDownloadPdf = () => {
    const { jsPDF } = (window as any).jspdf;
    
    if (!appData) {
      setError("No data available to generate PDF.");
      return;
    }
    if (!jsPDF) {
      setError("PDF generation library is not available.");
      return;
    }

    setPdfLoading(true);

    // Use a timeout to allow the UI to update to the loading state
    setTimeout(() => {
      try {
        generatePdf(appData, jsPDF, vocabularyQuizzes, comprehensionQuizzes);
      } catch (err) {
        console.error("Failed to generate PDF", err);
        setError("Could not generate PDF. Please try again.");
      } finally {
        setPdfLoading(false);
      }
    }, 50);
  };
  
  const handlePasteSubmit = () => {
    if (!jsonPasteContent.trim()) return;
    const success = handleJsonStringUpload(jsonPasteContent);
    if (success) {
      setIsJsonPasteOpen(false);
      setJsonPasteContent("");
    }
  };

  const handleDownloadHtml = async () => {
    if (!sheetRef.current) {
        setError("Cannot find content to download.");
        return;
    }

    setHtmlLoading(true);

    try {
        const contentClone = sheetRef.current.cloneNode(true) as HTMLElement;
        
        // Remove items explicitly marked to not export (like Generate buttons)
        contentClone.querySelectorAll('.no-print-export').forEach(el => el.remove());
        
        const images = Array.from(contentClone.querySelectorAll('img'));

        const imagePromises = images.map(async (img) => {
            const src = img.src;
            if (src && (src.startsWith('http') || src.startsWith('data:image'))) {
                try {
                    const dataUrl = src.startsWith('data:image') ? src : await urlToBase64(src);
                    const compressedUrl = await compressImageForExport(dataUrl);
                    img.src = compressedUrl;
                } catch (e) {
                    console.warn(`Could not embed and compress image from ${src}. It will be linked instead. Error:`, e);
                }
            }
        });

        await Promise.all(imagePromises);

        // General Quizzes
        const quizButtons = [
            { btn: contentClone.querySelector('.synonym-quiz-btn'), data: synonymQuiz, title: 'Synonym Challenge' },
            { btn: contentClone.querySelector('.oneword-quiz-btn'), data: oneWordQuiz, title: 'One-Word Challenge' },
            { btn: contentClone.querySelector('.idiom-quiz-btn'), data: idiomQuiz, title: 'Idiom Challenge' },
        ];

        quizButtons.forEach(({ btn, data, title }) => {
            if (btn && data) {
                btn.setAttribute('data-quiz', JSON.stringify(data));
                btn.setAttribute('data-title', title);
            } else {
                btn?.remove();
            }
        });

        // Comprehension Quizzes
        const compButtons = contentClone.querySelectorAll('.comprehension-quiz-btn');
        compButtons.forEach(btn => {
             const articleId = btn.getAttribute('data-article-id');
             if (articleId && comprehensionQuizzes[articleId]) {
                  btn.setAttribute('data-quiz', JSON.stringify(comprehensionQuizzes[articleId]));
                  btn.setAttribute('data-title', 'Reading Comprehension');
             } else {
                 btn.remove();
             }
        });

        // Vocabulary Quizzes
        const vocabButtons = contentClone.querySelectorAll('.vocabulary-quiz-btn');
        vocabButtons.forEach(btn => {
            const articleId = btn.getAttribute('data-article-id');
            if (articleId && vocabularyQuizzes[articleId]) {
                btn.setAttribute('data-quiz', JSON.stringify(vocabularyQuizzes[articleId]));
                btn.setAttribute('data-title', 'Vocabulary Challenge');
            } else {
                btn.remove();
            }
        });
        
        const headerHtml = contentClone.querySelector('header')?.outerHTML || '';
        
        // Dynamic Page Extraction
        const pages = [];
        // We have pages 1 through 7 now
        for (let i = 1; i <= 7; i++) {
             const pageEl = contentClone.querySelector(`#page-${i}`);
             if (pageEl) {
                 pages.push(pageEl.innerHTML);
             }
        }

        const allPagesHtml = pages.map((html, index) => `
            <div class="page ${index > 0 ? 'page-break-before' : ''}">${html}</div>
        `).join('');

        const fullHtmlContent = `
            ${headerHtml}
            <div>
                ${allPagesHtml}
            </div>
        `;

        const htmlTemplate = `
<!DOCTYPE html>
<html lang="en" class="${isDarkMode ? 'dark' : ''}">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Ditto Learning Sheet</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Lora:wght@700&display=swap" rel="stylesheet">
    <script src="https://cdn.tailwindcss.com"></script>
    <script>
    tailwind.config = {
        darkMode: 'class',
        theme: {
            extend: {
                fontFamily: {
                    sans: ['Inter', 'sans-serif'],
                    serif: ['Lora', 'serif'],
                },
            },
        },
    };
    </script>
    <style>
        body { 
            background-color: #f1f5f9; /* bg-slate-100 */
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
        }
        .dark body { background-color: #0f172a; } /* bg-slate-900 */
        .page {
            background-color: white;
            padding: 0.5rem;
        }
        .dark .page { background-color: #1e293b; } /* bg-slate-800 */
        .page-break-before {
            break-before: page;
        }
        
        /* Popover & Modal Styles */
        .popover-backdrop, .modal-backdrop {
            position: fixed; inset: 0; z-index: 1050; background-color: rgba(0,0,0,0.5);
        }
        .popover-modal, .quiz-modal {
            position: fixed; z-index: 1100; top: 50%; left: 50%; transform: translate(-50%, -50%); background-color: white; border-radius: 0.5rem; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05);
        }
        .dark .popover-modal, .dark .quiz-modal { background-color: #1e293b; } /* bg-slate-800 */

        .popover-modal { width: 90vw; max-width: 24rem; }
        .quiz-modal { width: 90vw; max-width: 42rem; }

        .popover-modal .close-btn, .quiz-modal .close-btn {
            position: absolute; top: 4px; right: 8px; font-size: 1.5rem; font-weight: bold; color: #94a3b8; border: none; background: none; cursor: pointer; padding: 0.25rem 0.5rem; line-height: 1;
        }
        .popover-modal .close-btn:hover, .quiz-modal .close-btn:hover {
            color: #1e293b;
        }
        .dark .popover-modal .close-btn:hover, .dark .quiz-modal .close-btn:hover { color: #e2e8f0; }

        /* Quiz Specifics */
        .quiz-modal .quiz-content { padding: 1.5rem; }
        .quiz-modal .quiz-questions-container { max-height: 60vh; overflow-y: auto; padding-right: 1rem; }
        label.quiz-option-correct { background-color: #dcfce7 !important; color: #166534 !important; }
        .dark label.quiz-option-correct { background-color: #14532d !important; color: #dcfce7 !important; }
        label.quiz-option-incorrect { background-color: #fee2e2 !important; color: #991b1b !important; }
        .dark label.quiz-option-incorrect { background-color: #7f1d1d !important; color: #fee2e2 !important; }
        
        .hidden { display: none; }
        label.correct-answer { background-color: #dcfce7 !important; color: #166534 !important; }
        .dark label.correct-answer { background-color: #14532d !important; color: #dcfce7 !important; }
        label.incorrect-answer { background-color: #fee2e2 !important; color: #991b1b !important; }
        .dark label.incorrect-answer { background-color: #7f1d1d !important; color: #fee2e2 !important; }
        .answer-key { display: none; }
        .try-again-btn { display: none; }
        .cursor-not-allowed { cursor: not-allowed; }
        .hover\\:bg-slate-200:hover { --tw-bg-opacity: 1; background-color: rgb(226 232 240 / var(--tw-bg-opacity)); }
        .dark .hover\\:bg-slate-700:hover { --tw-bg-opacity: 1; background-color: rgb(51 65 85 / var(--tw-bg-opacity)); }
        .quiz-print-only { display: none; }
        
        @media print {
            .no-print { display: none !important; }
            body { padding: 0; margin: 0; background-color: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .page { padding: 0 !important; background-color: #fff !important; }
            main { margin: 0 !important; padding: 0 !important; max-width: 100% !important; width: 100% !important; box-shadow: none !important; border: none !important; border-radius: 0 !important; overflow: visible !important; }
            .sentence-analysis-btn { display: none !important; }
            .highlighted-word { 
                color: #dc2626 !important; /* Tailwind's red-600 */
                font-weight: bold !important; 
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
            }
            .form-radio { display: none !important; }
            label.correct-answer, label.incorrect-answer { background-color: transparent !important; color: inherit !important; font-weight: normal !important; }
            .answer-key { display: block !important; }
            .quiz-question { display: block !important; }
            .quiz-print-only { display: block !important; margin-top: 1.5rem; border-top: 1px solid #ccc; padding-top: 1rem; }
            .break-inside-avoid { break-inside: avoid; }
        }
    </style>
</head>
<body class="bg-slate-100">
    <main class="bg-white">
        ${fullHtmlContent}
    </main>
    
    <div id="popover-template" style="display: none;">
        <div class="popover-backdrop"></div>
        <div class="popover-modal">
            <button class="close-btn">&times;</button>
            <div class="popover-content p-5"></div>
        </div>
    </div>

    <div id="quiz-modal-template" style="display: none;">
      <div class="modal-backdrop"></div>
      <div class="quiz-modal">
        <button class="close-btn">&times;</button>
        <div class="quiz-content">
          <h2 class="quiz-title text-2xl font-bold font-serif text-slate-800 dark:text-slate-200 mb-4 text-center"></h2>
          <div class="quiz-questions-container space-y-4"></div>
          <div class="mt-6 text-center space-x-4">
            <button class="quiz-submit-btn bg-blue-600 text-white font-semibold px-8 py-2 rounded-lg shadow-md hover:bg-blue-700">Submit Answers</button>
            <button class="quiz-reset-btn bg-slate-600 text-white font-semibold px-8 py-2 rounded-lg shadow-md hover:bg-slate-700" style="display: none;">Try Again</button>
          </div>
        </div>
      </div>
    </div>
    
    <script>
      document.addEventListener('DOMContentLoaded', function() {
        // --- Theme ---
        function initializeTheme() {
          const themeToggle = document.getElementById('theme-toggle-btn');
          
          if (themeToggle) {
              themeToggle.addEventListener('click', () => {
                  document.documentElement.classList.toggle('dark');
                  const isDark = document.documentElement.classList.contains('dark');
                  const sunIcon = themeToggle.querySelector('.sun-icon');
                  const moonIcon = themeToggle.querySelector('.moon-icon');
                  if (sunIcon && moonIcon) {
                      sunIcon.style.display = isDark ? 'block' : 'none';
                      moonIcon.style.display = isDark ? 'none' : 'block';
                  }
              });
          }
        }

        // --- Audio Player Logic ---
        function initializeAudioPlayers() {
            const PLAYBACK_SPEEDS = [1, 1.25, 1.5, 2];
            document.querySelectorAll('.audio-player-container').forEach(container => {
                const audio = container.querySelector('audio');
                const playPauseBtn = container.querySelector('.audio-toggle-play');
                const playIcon = container.querySelector('.play-icon');
                const pauseIcon = container.querySelector('.pause-icon');
                const speedBtn = container.querySelector('.audio-speed-btn');
                const currentTimeEl = container.querySelector('.audio-current-time');
                const durationEl = container.querySelector('.audio-duration');
                const progressFill = container.querySelector('.audio-progress-fill');
                const progressBar = container.querySelector('.audio-progress-bar');
                
                const loadingWrapper = container.querySelector('.audio-loading');
                const errorWrapper = container.querySelector('.audio-error');
                const controlsWrapper = container.querySelector('.audio-controls-wrapper');

                if (!audio || !playPauseBtn || !playIcon || !pauseIcon || !speedBtn || !currentTimeEl || !durationEl || !progressFill || !progressBar || !loadingWrapper || !errorWrapper || !controlsWrapper) {
                    return;
                }

                let currentSpeedIndex = 0;

                const formatTime = (time) => {
                    if (isNaN(time) || !isFinite(time) || time < 0) return '0:00';
                    const minutes = Math.floor(time / 60);
                    const seconds = Math.floor(time % 60);
                    return \`\${minutes}:\${seconds.toString().padStart(2, '0')}\`;
                };

                const togglePlayPause = () => {
                    if (audio.paused) {
                        audio.play().catch(e => {
                            console.error("Playback failed", e);
                            errorWrapper.textContent = 'Playback failed.';
                            errorWrapper.style.display = 'block';
                            controlsWrapper.style.display = 'none';
                        });
                    } else {
                        audio.pause();
                    }
                };

                const updatePlayButton = () => {
                    if (audio.paused) {
                        playIcon.style.display = 'block';
                        pauseIcon.style.display = 'none';
                    } else {
                        playIcon.style.display = 'none';
                        pauseIcon.style.display = 'block';
                    }
                };
                
                const showControls = () => {
                    loadingWrapper.style.display = 'none';
                    errorWrapper.style.display = 'none';
                    controlsWrapper.style.display = 'flex';
                };

                // Audio Element Event Listeners
                audio.addEventListener('play', updatePlayButton);
                audio.addEventListener('pause', updatePlayButton);
                audio.addEventListener('ended', () => { audio.currentTime = 0; });
                audio.addEventListener('loadedmetadata', () => {
                    showControls();
                    durationEl.textContent = formatTime(audio.duration);
                });
                audio.addEventListener('timeupdate', () => {
                    currentTimeEl.textContent = formatTime(audio.currentTime);
                    const progress = audio.duration > 0 ? (audio.currentTime / audio.duration) * 100 : 0;
                    progressFill.style.width = \`\${progress}%\`;
                });
                audio.addEventListener('error', () => {
                    loadingWrapper.style.display = 'none';
                    controlsWrapper.style.display = 'none';
                    errorWrapper.style.display = 'block';
                    errorWrapper.textContent = 'Error loading audio.';
                });
                audio.addEventListener('loadstart', () => {
                    loadingWrapper.style.display = 'flex';
                    controlsWrapper.style.display = 'none';
                    errorWrapper.style.display = 'none';
                });
                audio.addEventListener('canplay', showControls);
                
                // Control Buttons Event Listeners
                playPauseBtn.addEventListener('click', togglePlayPause);
                speedBtn.addEventListener('click', () => {
                    currentSpeedIndex = (currentSpeedIndex + 1) % PLAYBACK_SPEEDS.length;
                    const newSpeed = PLAYBACK_SPEEDS[currentSpeedIndex];
                    audio.playbackRate = newSpeed;
                    speedBtn.textContent = \`\${newSpeed}x\`;
                });
                progressBar.addEventListener('click', (e) => {
                    if (!isFinite(audio.duration)) return;
                    const rect = progressBar.getBoundingClientRect();
                    const x = e.clientX - rect.left;
                    const width = rect.width;
                    const percent = x / width;
                    audio.currentTime = percent * audio.duration;
                });
                
                // Initial state check
                if (audio.readyState >= 2) { // HAVE_CURRENT_DATA or more
                    showControls();
                    durationEl.textContent = formatTime(audio.duration);
                }
                updatePlayButton();
            });
        }

        // --- Popover Logic for Vocab, Sentences & Solutions ---
        function initializePopoversAndSolutions() {
            const popoverTemplate = document.getElementById('popover-template');
            if (!popoverTemplate) return;
            let currentPopover = null;
            let indianVoice = null;

            function loadVoices() {
                try {
                    const voices = window.speechSynthesis.getVoices();
                    if (voices.length === 0) return;
                    const indianVoices = voices.filter(v => v.lang === 'en-IN');
                    if (indianVoices.length === 0) return;
                    let preferredVoice = indianVoices.find(v => v.name.toLowerCase().includes('female'));
                    if (!preferredVoice) preferredVoice = indianVoices[0];
                    indianVoice = preferredVoice;
                } catch (e) { console.error("Could not load voices:", e); }
            }
            loadVoices();
            if (window.speechSynthesis.onvoiceschanged !== undefined) {
                window.speechSynthesis.onvoiceschanged = loadVoices;
            }

            function handleSpeak(text) {
                if (!('speechSynthesis' in window)) return;
                window.speechSynthesis.cancel();
                const utterance = new SpeechSynthesisUtterance(text);
                utterance.rate = 0.85;
                if (indianVoice) {
                    utterance.voice = indianVoice;
                } else {
                    utterance.lang = 'en-US'; // Fallback
                }
                window.speechSynthesis.speak(utterance);
            }

            function showPopover(contentHtml) {
                currentPopover?.remove();
                currentPopover = popoverTemplate.cloneNode(true);
                currentPopover.id = '';
                currentPopover.style.display = 'block';
                currentPopover.querySelector('.popover-content').innerHTML = contentHtml;
                const close = () => currentPopover.remove();
                currentPopover.querySelector('.close-btn').addEventListener('click', close);
                currentPopover.querySelector('.popover-backdrop').addEventListener('click', close);
                document.body.appendChild(currentPopover);
            }

            document.addEventListener('click', function(event) {
                const target = event.target;
                const sentenceBtn = target.closest('.sentence-analysis-btn');
                if (sentenceBtn) {
                    const explanation = sentenceBtn.dataset.explanation;
                    if (explanation) {
                        showPopover('<p class="text-base leading-relaxed text-slate-800 dark:text-slate-300">' + explanation + '</p>');
                    }
                    return;
                }
                const vocabWord = target.closest('.highlighted-word');
                if (vocabWord) {
                    const word = vocabWord.dataset.word;
                    const hindi = vocabWord.dataset.hindi;
                    const definition = vocabWord.dataset.definition;
                    if (word && hindi && definition) {
                        const speakerIconSvg = '<svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /></svg>';
                        const content =
                            '<div id="word-title" class="flex items-center gap-2 mb-1">' +
                                '<p class="font-bold text-lg text-slate-800 dark:text-slate-200">' +
                                    word + ' <span class="font-normal text-slate-500 dark:text-slate-400">(' + hindi + ')</span>' +
                                '</p>' +
                                '<button class="speak-btn text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200" data-speak-text="' + word + '">' + speakerIconSvg + '</button>' +
                            '</div>' +
                            '<p class="text-sm text-slate-700 dark:text-slate-300">' + definition + '</p>';
                        showPopover(content);
                    }
                    return;
                }
                const speakBtn = target.closest('.speak-btn');
                if (speakBtn) {
                    const textToSpeak = speakBtn.dataset.speakText;
                    if (textToSpeak) handleSpeak(textToSpeak);
                    return;
                }
                const solutionBtn = target.closest('.solution-btn');
                if (solutionBtn) {
                    const solutionText = solutionBtn.dataset.solution;
                    if (solutionText) {
                        const bookIconSvg = '<svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 text-blue-600 dark:text-blue-400 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>';
                        const content =
                            '<h4 class="flex items-center gap-2 font-bold text-lg mb-2 text-slate-900 dark:text-slate-200">' + bookIconSvg + '<span>Explanation</span></h4>' +
                            '<div class="max-h-60 overflow-y-auto pr-2"><p class="text-base leading-relaxed text-slate-800 dark:text-slate-300">' + solutionText + '</p></div>';
                        showPopover(content);
                    }
                    return;
                }
            });
        }
        
        // --- Quiz Logic for Exported HTML (Modal Quizzes) ---
        function initializeExportedQuizzes() {
            let quizModalInstance = null;
            const quizTemplate = document.getElementById('quiz-modal-template');
            if (!quizTemplate) return;

            document.addEventListener('click', function(event) {
                const takeQuizBtn = event.target.closest('.take-quiz-btn');
                if (takeQuizBtn) {
                    const quizDataStr = takeQuizBtn.dataset.quiz;
                    const quizTitle = takeQuizBtn.dataset.title;
                    if (!quizDataStr) return;
                    try {
                        showQuizModal(JSON.parse(quizDataStr), quizTitle);
                    } catch (e) { console.error('Failed to parse quiz data', e); }
                }
            });

            function showQuizModal(quizData, title) {
                quizModalInstance?.remove();
                quizModalInstance = quizTemplate.cloneNode(true);
                quizModalInstance.id = '';
                quizModalInstance.style.display = 'block';

                quizModalInstance.querySelector('.quiz-title').textContent = title;
                const questionsContainer = quizModalInstance.querySelector('.quiz-questions-container');
                
                let selectedAnswers = {};
                let isSubmitted = false;

                function renderQuestions() {
                    questionsContainer.innerHTML = '';
                    quizData.forEach(q => {
                        const qBlock = document.createElement('div');
                        qBlock.className = 'border-b border-slate-200 dark:border-slate-700 pb-4';
                        let optionsHtml = '';
                        q.options.forEach((option, index) => {
                            const isChecked = selectedAnswers[q.id] === option ? 'checked' : '';
                            optionsHtml +=
                                '<label class="flex items-center space-x-3 p-3 rounded-md transition-colors text-left cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700">' +
                                    '<input type="radio" name="quiz-' + q.id + '" value="' + option + '" ' + isChecked + (isSubmitted ? ' disabled' : '') + ' class="form-radio h-4 w-4 text-blue-600 accent-blue-600 shrink-0">' +
                                    '<span class="font-medium text-slate-800 dark:text-slate-300">' + option + '</span>' +
                                '</label>';
                        });
                        
                        let questionTitleHtml = '<p class="font-semibold text-lg text-slate-900 dark:text-slate-200 mb-2">' + q.id + '. ' + q.question;
                        if (isSubmitted && !selectedAnswers[q.id]) {
                            questionTitleHtml += '<span class="text-slate-500 dark:text-slate-400 font-normal ml-2 text-sm">(Skipped)</span>';
                        }
                        questionTitleHtml += '</p>';

                        qBlock.innerHTML =
                            questionTitleHtml +
                            '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">' + optionsHtml + '</div>';
                        questionsContainer.appendChild(qBlock);
                    });

                    if (isSubmitted) {
                       questionsContainer.querySelectorAll('div.grid').forEach((grid, qIndex) => {
                            const question = quizData[qIndex];
                            grid.querySelectorAll('label').forEach((label, oIndex) => {
                                const option = question.options[oIndex];
                                label.classList.remove('hover:bg-slate-100', 'dark:hover:bg-slate-700', 'cursor-pointer');
                                label.classList.add('cursor-not-allowed');
                                if (option === question.answer) {
                                    label.classList.add('quiz-option-correct');
                                } else if (selectedAnswers[question.id] === option) {
                                    label.classList.add('quiz-option-incorrect');
                                }
                            });
                       });
                    }
                }
                
                renderQuestions();

                questionsContainer.addEventListener('change', e => {
                    if (e.target.type === 'radio') {
                        const questionId = e.target.name.split('-')[1];
                        selectedAnswers[questionId] = e.target.value;
                    }
                });

                const submitBtn = quizModalInstance.querySelector('.quiz-submit-btn');
                const resetBtn = quizModalInstance.querySelector('.quiz-reset-btn');
                submitBtn.addEventListener('click', () => {
                    isSubmitted = true;
                    submitBtn.style.display = 'none';
                    resetBtn.style.display = 'inline-block';
                    renderQuestions();
                });
                resetBtn.addEventListener('click', () => {
                    isSubmitted = false;
                    selectedAnswers = {};
                    resetBtn.style.display = 'none';
                    submitBtn.style.display = 'inline-block';
                    renderQuestions();
                });

                const close = () => quizModalInstance.remove();
                quizModalInstance.querySelector('.close-btn').addEventListener('click', close);
                quizModalInstance.querySelector('.modal-backdrop').addEventListener('click', close);

                document.body.appendChild(quizModalInstance);
            }
        }
        
        // --- Logic to Render Print-Friendly Versions of Modal Quizzes ---
        function renderPrintableQuizzes() {
            document.querySelectorAll('.take-quiz-btn').forEach(btn => {
                const quizDataStr = btn.dataset.quiz;
                const title = btn.dataset.title;
                if (!quizDataStr) return;
                
                try {
                    const quizData = JSON.parse(quizDataStr);
                    const container = document.createElement('div');
                    container.className = 'quiz-print-only';
                    
                    let html = '<h3 class="font-serif font-bold text-lg mb-3">' + title + '</h3>';
                    html += '<div class="space-y-4">';
                    
                    quizData.forEach(q => {
                        html += '<div class="break-inside-avoid"><p class="font-semibold text-sm">' + q.id + '. ' + q.question + '</p>';
                        html += '<div class="grid grid-cols-2 gap-2 mt-1 ml-2">';
                        q.options.forEach((opt, i) => {
                             html += '<span class="text-sm">(' + String.fromCharCode(97 + i) + ') ' + opt + '</span>';
                        });
                        html += '</div></div>';
                    });
                    
                    html += '</div>';
                    // Answer Key
                    html += '<div class="mt-4 pt-2 border-t border-gray-300 text-xs"><strong>Answer Key:</strong> ' + quizData.map(q => 'Q' + q.id + ': ' + q.answer).join(', ') + '</div>';

                    container.innerHTML = html;
                    
                    // Find the closest page and append
                    const page = btn.closest('.page');
                    if (page) page.appendChild(container);
                } catch(e) {}
            });
        }
        
        // --- Logic for Navigable/Submittable Quizzes (Cloze, Para Jumble, etc.) ---
        function initializeInteractiveQuizzes() {
            const processContainer = (containerSelector) => {
                const containers = document.querySelectorAll(containerSelector);
                containers.forEach(container => {
                    const prevBtn = container.querySelector('.prev-btn');
                    const nextBtn = container.querySelector('.next-btn');
                    const counter = container.querySelector('.question-counter');
                    const questions = container.querySelectorAll('.quiz-question');
                    const submitBtn = container.querySelector('.submit-btn');
                    const tryAgainBtn = container.querySelector('.try-again-btn');
                    const answerKey = container.querySelector('.answer-key');
                    const solutionContainers = container.querySelectorAll('.solution-container');
                    
                    if (questions.length === 0) return;

                    let currentIndex = 0;
                    const totalQuestions = questions.length;

                    function updateView() {
                        questions.forEach((q, index) => {
                            q.style.display = index === currentIndex ? 'block' : 'none';
                        });
                        if (counter) counter.textContent = 'Question ' + (currentIndex + 1) + ' of ' + totalQuestions;
                        if (prevBtn) prevBtn.disabled = currentIndex === 0;
                        if (nextBtn) nextBtn.disabled = currentIndex === totalQuestions - 1;
                    }

                    if (prevBtn && nextBtn) {
                        prevBtn.addEventListener('click', () => { if (currentIndex > 0) { currentIndex--; updateView(); } });
                        nextBtn.addEventListener('click', () => { if (currentIndex < totalQuestions - 1) { currentIndex++; updateView(); } });
                    }

                    if (submitBtn && tryAgainBtn && answerKey) {
                        submitBtn.addEventListener('click', () => {
                            questions.forEach(q => {
                                const correctAnswer = q.dataset.correctAnswer || '';
                                let correctOptionText = '';
                                
                                const match = correctAnswer.match(/^(?:\\d+\\.\\s*|\\([a-z]\\)\\s*)(.*)$/);
                                if (match && match[1]) {
                                    correctOptionText = match[1].trim();
                                }

                                let selectedAnswerValue = null;
                                q.querySelectorAll('input[type="radio"]').forEach(radio => {
                                    radio.disabled = true;
                                    if (radio.checked) selectedAnswerValue = radio.value;
                                });

                                if (!selectedAnswerValue) {
                                    const questionTextEl = q.querySelector('p');
                                    if (questionTextEl && !questionTextEl.querySelector('.skipped-text')) {
                                        const skippedSpan = document.createElement('span');
                                        skippedSpan.className = 'skipped-text text-slate-500 font-normal ml-2';
                                        skippedSpan.textContent = '(Skipped)';
                                        questionTextEl.appendChild(skippedSpan);
                                    }
                                }

                                q.querySelectorAll('label').forEach(label => {
                                    const radio = label.querySelector('input[type="radio"]');
                                    if (!radio) return;
                                    label.classList.remove('hover:bg-slate-200', 'dark:hover:bg-slate-700', 'cursor-pointer');
                                    label.classList.add('cursor-not-allowed');

                                    if (radio.value === correctOptionText) {
                                        label.classList.add('correct-answer');
                                    } else if (radio.value === selectedAnswerValue) {
                                        label.classList.add('incorrect-answer');
                                    }
                                });
                            });

                            submitBtn.style.display = 'none';
                            tryAgainBtn.style.display = 'inline-block';
                            answerKey.style.display = 'block';
                            solutionContainers.forEach(sc => sc.classList.remove('hidden'));
                        });

                        tryAgainBtn.addEventListener('click', () => {
                            currentIndex = 0;
                            questions.forEach(q => {
                                q.querySelectorAll('input[type="radio"]').forEach(radio => {
                                    radio.disabled = false;
                                    radio.checked = false;
                                });
                                q.querySelectorAll('label').forEach(label => {
                                    label.classList.remove('correct-answer', 'incorrect-answer', 'cursor-not-allowed');
                                    label.classList.add('hover:bg-slate-200', 'dark:hover:bg-slate-700', 'cursor-pointer');
                                });
                                const skippedSpan = q.querySelector('.skipped-text');
                                if (skippedSpan) {
                                    skippedSpan.remove();
                                }
                            });

                            submitBtn.style.display = 'inline-block';
                            tryAgainBtn.style.display = 'none';
                            answerKey.style.display = 'none';
                            solutionContainers.forEach(sc => sc.classList.add('hidden'));
                            updateView();
                        });
                    }
                    updateView();
                });
            };
            processContainer('.cloze-test-card');
            processContainer('.parajumble-card');
            processContainer('.comprehension-card');
        }
        
        initializeTheme();
        initializeAudioPlayers();
        initializePopoversAndSolutions();
        initializeExportedQuizzes();
        renderPrintableQuizzes(); // Call the new function
        initializeInteractiveQuizzes();
      });
    <\/script>
</body>
</html>
        `;

        const blob = new Blob([htmlTemplate], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'ditto-learning-sheet.html';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    } catch (err) {
        console.error("Failed to generate HTML file", err);
        setError("Could not generate HTML file. Please try again.");
    } finally {
        setHtmlLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center font-sans bg-slate-100 dark:bg-slate-900">
        <p className="text-xl text-slate-700 dark:text-slate-300 animate-pulse">Loading Learning Sheet...</p>
      </div>
    );
  }

  return (
    <div className="font-sans bg-slate-100 dark:bg-slate-900">
      {tooltipData && <Tooltip word={tooltipData.word} onClose={handleCloseTooltip} />}
      {activeQuiz && (
        <QuizModal title={activeQuiz.title} quiz={activeQuiz.questions} onClose={handleCloseQuiz} />
      )}
      {(pdfLoading || htmlLoading || isGeneratingFreshNews) && <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center no-print"><Loader message={pdfLoading ? "Creating PDF..." : (htmlLoading ? "Creating HTML..." : "Generating Fresh News...")} /></div>}

      {/* Paste JSON Modal */}
      {isJsonPasteOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-[2000] flex items-center justify-center p-4">
              <div className="bg-white dark:bg-slate-800 rounded-lg shadow-xl w-full max-w-3xl flex flex-col max-h-[90vh]">
                  <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
                      <h3 className="text-xl font-bold text-slate-900 dark:text-white">Paste JSON Data</h3>
                      <button onClick={() => setIsJsonPasteOpen(false)} className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 text-2xl font-bold">&times;</button>
                  </div>
                  <div className="p-4 flex-grow overflow-hidden">
                      <textarea
                          className="w-full h-full min-h-[300px] p-4 border border-slate-300 dark:border-slate-600 rounded-lg bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-mono text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                          placeholder='Paste your JSON content here... e.g. { "articles": [...] }'
                          value={jsonPasteContent}
                          onChange={(e) => setJsonPasteContent(e.target.value)}
                      />
                  </div>
                  <div className="p-4 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-3">
                      <button
                          onClick={() => setIsJsonPasteOpen(false)}
                          className="px-4 py-2 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                      >
                          Cancel
                      </button>
                      <button
                          onClick={handlePasteSubmit}
                          className="px-6 py-2 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors"
                      >
                          Load Data
                      </button>
                  </div>
              </div>
          </div>
      )}

      <div className="flex justify-end gap-3 no-print p-4">
         <input
          type="file"
          ref={fileInputRef}
          onChange={handleJsonUpload}
          className="hidden"
          accept="application/json"
        />
        <button
            onClick={handleGenerateFreshNews}
            disabled={isGeneratingFreshNews || pdfLoading || htmlLoading}
            className="bg-indigo-600 text-white font-semibold px-4 py-2 rounded-lg shadow-md hover:bg-indigo-700 transition-colors flex items-center gap-2 disabled:bg-gray-400"
        >
            <SparklesIcon className="w-5 h-5" />
            Fresh News
        </button>
        <button
          onClick={() => setIsJsonPasteOpen(true)}
          disabled={pdfLoading || htmlLoading || isGeneratingFreshNews}
          className="bg-purple-600 text-white font-semibold px-4 py-2 rounded-lg shadow-md hover:bg-purple-700 transition-colors flex items-center gap-2 disabled:bg-gray-400"
        >
          <FileJsonIcon className="w-5 h-5" />
          Paste JSON
        </button>
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={pdfLoading || htmlLoading || isGeneratingFreshNews}
          className="bg-slate-600 text-white font-semibold px-4 py-2 rounded-lg shadow-md hover:bg-slate-700 transition-colors flex items-center gap-2 disabled:bg-gray-400"
        >
          <FileJsonIcon className="w-5 h-5" />
          Upload JSON
        </button>
        <button
          onClick={handleDownloadHtml}
          disabled={pdfLoading || htmlLoading || isGeneratingFreshNews}
          className="bg-green-600 text-white font-semibold px-4 py-2 rounded-lg shadow-md hover:bg-green-700 transition-colors flex items-center gap-2 disabled:bg-gray-400"
        >
          <FileHtmlIcon className="w-5 h-5" />
          Download HTML
        </button>
        <button
          onClick={handleDownloadPdf}
          disabled={pdfLoading || htmlLoading || isGeneratingFreshNews}
          className="bg-blue-600 text-white font-semibold px-4 py-2 rounded-lg shadow-md hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:bg-gray-400"
        >
          <DownloadIcon className="w-5 h-5" />
          Download PDF
        </button>
      </div>

      <main ref={sheetRef} className="bg-white dark:bg-slate-800">
        <header className="bg-white dark:bg-slate-900 p-4 sm:p-5 border-b-2 border-slate-200 dark:border-slate-700">
            <div className="flex justify-between items-center">
                <div className="flex-1">
                    <HeaderControls 
                        isDarkMode={isDarkMode}
                        toggleDarkMode={toggleDarkMode}
                    />
                </div>
                <div className="flex-1 text-center">
                    <h1 className="text-3xl sm:text-4xl font-bold font-serif text-slate-900 dark:text-slate-100">
                        The Dailygraph
                    </h1>
                </div>
                <div className="flex-1 flex justify-end">
                  <a 
                    href="https://t.me/thedailygraph" 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="flex items-center gap-2 transition-opacity hover:opacity-80"
                  >
                    <TelegramIcon className="w-6 h-6 sm:w-7 sm:h-7 text-blue-600" />
                    <p className="hidden sm:block text-slate-900 dark:text-slate-100 font-semibold text-lg">
                      @thedailygraph
                    </p>
                  </a>
                </div>
            </div>
        </header>

        {error && <p className="text-center text-red-600 dark:text-red-400 p-4">{error}</p>}
        
        {appData && (
          <>
            {/* Page 1: Article 1 */}
            <div id="page-1" className="page bg-white dark:bg-slate-800">
              {appData.articles[0] && (
                <ArticleCard
                  article={appData.articles[0]}
                  onImageChange={handleImageChange}
                  onGenerateImage={handleGenerateImage}
                  onWordClick={handleWordClick}
                  onGenerateQuiz={handleGenerateComprehensionQuiz}
                  onTakeQuiz={handleTakeComprehensionQuiz}
                  isQuizReady={!!comprehensionQuizzes[appData.articles[0].id]}
                  isGeneratingQuiz={isGeneratingComprehensionQuiz === appData.articles[0].id}
                />
              )}
            </div>

            {/* Page 2: Vocab 1 */}
            <div id="page-2" className="page bg-white dark:bg-slate-800">
              {appData.articles[0] && (
                <VocabularyBox
                  words={appData.articles[0].vocabulary}
                  onGenerate={() => handleGenerateVocabulary(appData.articles[0].id, appData.articles[0].text)}
                  loading={analyzingVocabFor === appData.articles[0].id}
                  onGenerateQuiz={() => handleGenerateVocabularyQuiz(appData.articles[0].id, appData.articles[0].vocabulary)}
                  onTakeQuiz={() => handleTakeVocabularyQuiz(appData.articles[0].id)}
                  isQuizReady={!!vocabularyQuizzes[appData.articles[0].id]}
                  isGeneratingQuiz={isGeneratingVocabularyQuiz === appData.articles[0].id}
                  articleId={appData.articles[0].id}
                />
              )}
            </div>
            
            {/* Page 3: Article 2 */}
            <div id="page-3" className="page bg-white dark:bg-slate-800">
              {appData.articles[1] && (
                <ArticleCard
                  article={appData.articles[1]}
                  onImageChange={handleImageChange}
                  onGenerateImage={handleGenerateImage}
                  onWordClick={handleWordClick}
                  onGenerateQuiz={handleGenerateComprehensionQuiz}
                  onTakeQuiz={handleTakeComprehensionQuiz}
                  isQuizReady={!!comprehensionQuizzes[appData.articles[1].id]}
                  isGeneratingQuiz={isGeneratingComprehensionQuiz === appData.articles[1].id}
                />
              )}
            </div>

            {/* Page 4: Vocab 2 */}
            <div id="page-4" className="page bg-white dark:bg-slate-800">
              {appData.articles[1] && (
                <VocabularyBox
                  words={appData.articles[1].vocabulary}
                  onGenerate={() => handleGenerateVocabulary(appData.articles[1].id, appData.articles[1].text)}
                  loading={analyzingVocabFor === appData.articles[1].id}
                  onGenerateQuiz={() => handleGenerateVocabularyQuiz(appData.articles[1].id, appData.articles[1].vocabulary)}
                  onTakeQuiz={() => handleTakeVocabularyQuiz(appData.articles[1].id)}
                  isQuizReady={!!vocabularyQuizzes[appData.articles[1].id]}
                  isGeneratingQuiz={isGeneratingVocabularyQuiz === appData.articles[1].id}
                  articleId={appData.articles[1].id}
                />
              )}
            </div>

            {/* Page 5: Synonyms & OWS */}
            <div id="page-5" className="page bg-white dark:bg-slate-800">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-full">
                    <SynonymsCard 
                      synonyms={appData.synonyms} 
                      onGenerateQuiz={handleGenerateSynonymQuiz}
                      onTakeQuiz={handleTakeSynonymQuiz}
                      isQuizReady={!!synonymQuiz}
                      isGeneratingQuiz={isGeneratingSynonymQuiz}
                    />
                    <OneWordSubstitutionCard 
                      oneWordSubstitutions={appData.oneWordSubstitutions}
                      onGenerateQuiz={handleGenerateOneWordQuiz}
                      onTakeQuiz={handleTakeOneWordQuiz}
                      isQuizReady={!!oneWordQuiz}
                      isGeneratingQuiz={isGeneratingOneWordQuiz}
                    />
                </div>
            </div>

            {/* Page 6: Idioms */}
            <div id="page-6" className="page bg-white dark:bg-slate-800">
                <IdiomsCard 
                  idioms={appData.idioms}
                  onGenerateQuiz={handleGenerateIdiomQuiz}
                  onTakeQuiz={handleTakeIdiomQuiz}
                  isQuizReady={!!idiomQuiz}
                  isGeneratingQuiz={isGeneratingIdiomQuiz}
                />
            </div>

            {/* Page 7: Cloze & ParaJumble */}
            <div id="page-7" className="page bg-white dark:bg-slate-800">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-full">
                    <ClozeTestCard clozeTests={appData.clozeTests} />
                    <ParaJumbleCard paraJumbles={appData.paraJumbles} />
                </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default App;
