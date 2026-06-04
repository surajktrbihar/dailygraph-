
import { GoogleGenAI, Modality, Type } from "@google/genai";
import type { VocabularyItem, Synonym, QuizQuestion, OneWordSubstitution, Idiom, ArticleData } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  // This is a placeholder check. In a real environment, the key would be set.
  console.warn("API_KEY environment variable not set. Gemini API calls will fail.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY! });

// Helper to shuffle options so the correct answer isn't always first
function shuffleArray<T>(array: T[]): T[] {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
}

export const compressImage = (base64Str: string): Promise<string> => {
  const MAX_WIDTH = 1200; // Max width for the image
  const JPEG_QUALITY = 0.85; // JPEG quality from 0 to 1

  return new Promise((resolve) => {
      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
          try {
              let { width, height } = img;

              if (width > MAX_WIDTH) {
                  height = (MAX_WIDTH / width) * height;
                  width = MAX_WIDTH;
              }

              const canvas = document.createElement('canvas');
              canvas.width = width;
              canvas.height = height;
              const ctx = canvas.getContext('2d');

              if (!ctx) {
                  console.warn('Failed to get canvas context, returning original image.');
                  return resolve(base64Str);
              }
              
              ctx.drawImage(img, 0, 0, width, height);
              
              const compressedDataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
              resolve(compressedDataUrl);
          } catch(e) {
              console.error("Error during image compression:", e);
              resolve(base64Str); // Fallback on any error
          }
      };
      img.onerror = () => {
          console.error("Image failed to load for compression, returning original image.");
          resolve(base64Str); // Fallback if image can't be loaded
      };
  });
};

export const compressImageForExport = (base64Str: string): Promise<string> => {
  const MAX_WIDTH = 800; // Smaller max width for export
  const JPEG_QUALITY = 0.7; // Lower quality for smaller file size

  return new Promise((resolve) => {
      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
          try {
              let { width, height } = img;

              if (width > MAX_WIDTH) {
                  height = (MAX_WIDTH / width) * height;
                  width = MAX_WIDTH;
              }

              const canvas = document.createElement('canvas');
              canvas.width = width;
              canvas.height = height;
              const ctx = canvas.getContext('2d');

              if (!ctx) {
                  console.warn('Failed to get canvas context for export, returning original image.');
                  return resolve(base64Str);
              }
              
              ctx.drawImage(img, 0, 0, width, height);
              
              const compressedDataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
              resolve(compressedDataUrl);
          } catch(e) {
              console.error("Error during export image compression:", e);
              resolve(base64Str); // Fallback
          }
      };
      img.onerror = () => {
          console.error("Image failed to load for export compression, returning original image.");
          resolve(base64Str); // Fallback
      };
  });
};


export const generateImage = async (prompt: string): Promise<string> => {
  const enhancedPrompt = `A photorealistic, banner-style image representing the concept of: "${prompt}"`;
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: enhancedPrompt }],
      },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        const base64ImageBytes: string = part.inlineData.data;
        return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
      }
    }
    throw new Error("No image data found in response");
  } catch (error) {
    console.error("Error generating image:", error);
    // Check for specific safety-related blocks
    if (error instanceof Error && error.message.includes('SAFETY')) {
       throw new Error("Image generation was blocked due to safety policies. Please try a different prompt.");
    }
    throw error;
  }
};

export const generateVocabulary = async (text: string): Promise<VocabularyItem[]> => {
  const model = 'gemini-2.5-flash'; 
  
  const prompt = `Analyze the following text and identify at least 30 challenging vocabulary items suitable for a 6th-grade student.
  
  Focus on:
  - Difficult words (e.g., "ubiquitous", "stewardship")
  - Phrasal verbs (e.g., "give up", "carry on", "draw up")
  - Idioms (e.g., "booster shot", "real deal")
  
  For each item:
  1. Identify the exact word or phrase as it appears in the text.
  2. Provide the Hindi translation.
  3. Provide a simple English definition suitable for a 6th-grade learner.

  The text is: "${text}"`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              word: { type: Type.STRING, description: "The difficult word, phrasal verb, or phrase exactly as it appears in the text." },
              hindi: { type: Type.STRING, description: "The Hindi translation." },
              definition: { type: Type.STRING, description: "A simple English definition suitable for a 6th-grade learner." },
            },
            required: ["word", "hindi", "definition"],
          },
        },
      },
    });

    const jsonString = response.text.trim();
    const vocabularyList: VocabularyItem[] = JSON.parse(jsonString);
    return vocabularyList;
  } catch (error) {
    console.error("Error generating vocabulary:", error);
    if (error instanceof Error && error.message.includes('SAFETY')) {
      throw new Error("Vocabulary generation was blocked due to safety policies.");
    }
    throw new Error("Failed to generate vocabulary. The model may be unavailable or the response was invalid.");
  }
};

const quizResponseSchema = {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        id: { type: Type.NUMBER, description: "A unique identifier for the question, starting from 1." },
        question: { type: Type.STRING, description: "The quiz question." },
        options: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "An array of four string options, one of which is the correct answer.",
        },
        answer: { type: Type.STRING, description: "The correct answer from the options." },
      },
      required: ["id", "question", "options", "answer"],
    },
  };

export const generateSynonymQuiz = async (synonyms: Synonym[]): Promise<QuizQuestion[]> => {
    const model = 'gemini-2.5-flash';
    // Select 10 random items
    const sampleSynonyms = shuffleArray([...synonyms]).slice(0, 10);
    const wordsForQuiz = sampleSynonyms.map(s => ({ word: s.english, synonym: s.englishSynonyms[0] }));
  
    // Updated prompt to request CAPITALIZED word but consistent option casing
    const prompt = `Create a multiple-choice quiz with exactly 10 questions based on the following list of words and their primary synonyms. 
    For each word, generate a question asking for its synonym, ensuring the target word is written in ALL CAPS (e.g., "What is a synonym for 'HAPPY'?"). 
    Provide four options: the correct synonym, and three plausible but incorrect distractor options. The distractors should be related in meaning or sound but clearly wrong. Do not repeat options within a single question.
  
    IMPORTANT: Ensure all options are written in Title Case (e.g., "Happy", "Sad"). Do NOT use ALL CAPS for any option, even if the input synonym is in all caps. The correct answer must NOT stand out visually from the distractors.

    Word list: ${JSON.stringify(wordsForQuiz)}
    
    Return the quiz as a JSON array.`;
  
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: quizResponseSchema,
        },
      });
  
      const jsonString = response.text.trim();
      const quiz: QuizQuestion[] = JSON.parse(jsonString);
      
      // Shuffle options for each question
      return quiz.map(q => ({
          ...q,
          options: shuffleArray(q.options)
      }));
    } catch (error) {
      console.error("Error generating synonym quiz:", error);
      if (error instanceof Error && error.message.includes('SAFETY')) {
        throw new Error("Quiz generation was blocked due to safety policies.");
      }
      throw new Error("Failed to generate synonym quiz. The model may be unavailable or the response was invalid.");
    }
  };
  
  export const generateOneWordQuiz = async (items: OneWordSubstitution[]): Promise<QuizQuestion[]> => {
    const model = 'gemini-2.5-flash';
    // Select 10 random items
    const sampleItems = shuffleArray([...items]).slice(0, 10);
    const wordsForQuiz = sampleItems.map(i => ({ word: i.word, meaning: i.meaning }));
  
    const prompt = `Create a multiple-choice quiz with exactly 10 questions based on the following one-word substitutions. 
    For each item, the question should ask "Which word means: '{meaning}'?". 
    Provide four options: the correct word, and three plausible but incorrect distractor words.
    
    IMPORTANT: Ensure all options are formatted consistently in Title Case. The correct answer must NOT stand out visually from the distractors.

    Item list: ${JSON.stringify(wordsForQuiz)}
    
    Return the quiz as a JSON array.`;
  
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: quizResponseSchema,
        },
      });
  
      const jsonString = response.text.trim();
      const quiz: QuizQuestion[] = JSON.parse(jsonString);
      
      // Shuffle options
      return quiz.map(q => ({
        ...q,
        options: shuffleArray(q.options)
      }));
    } catch (error) {
      console.error("Error generating one-word quiz:", error);
      if (error instanceof Error && error.message.includes('SAFETY')) {
        throw new Error("Quiz generation was blocked due to safety policies.");
      }
      throw new Error("Failed to generate one-word substitution quiz. The model may be unavailable or the response was invalid.");
    }
  };
  
  export const generateIdiomQuiz = async (items: Idiom[]): Promise<QuizQuestion[]> => {
    const model = 'gemini-2.5-flash';
    // Select 10 random items
    const sampleItems = shuffleArray([...items]).slice(0, 10);
    const itemsForQuiz = sampleItems.map(i => ({ phrase: i.phrase, meaning: i.meaning }));
  
    const prompt = `Create a multiple-choice quiz with exactly 10 questions based on the following idioms. 
    For each item, the question should ask "Which idiom means: '{meaning}'?". Ensure the target meaning is clear. 
    Provide four options: the correct idiom, and three plausible but incorrect distractor idioms.
    
    IMPORTANT: Ensure all options are formatted consistently in Title Case (e.g., "Piece Of Cake"). Do NOT use ALL CAPS for options. The correct answer must NOT stand out visually.

    Item list: ${JSON.stringify(itemsForQuiz)}
    
    Return the quiz as a JSON array.`;
  
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: quizResponseSchema,
        },
      });
  
      const jsonString = response.text.trim();
      const quiz: QuizQuestion[] = JSON.parse(jsonString);

      // Shuffle options
      return quiz.map(q => ({
        ...q,
        options: shuffleArray(q.options)
      }));
    } catch (error) {
      console.error("Error generating idiom quiz:", error);
      if (error instanceof Error && error.message.includes('SAFETY')) {
        throw new Error("Quiz generation was blocked due to safety policies.");
      }
      throw new Error("Failed to generate idiom quiz. The model may be unavailable or the response was invalid.");
    }
  };

  export const generateComprehensionQuiz = async (text: string): Promise<QuizQuestion[]> => {
    const model = 'gemini-2.5-flash';
  
    const prompt = `Read the following text and create a reading comprehension quiz with exactly 10 multiple-choice questions suitable for a 6th-grade student.
    
    The questions should test understanding of the main ideas, specific details, and inference.
    
    Text: "${text}"
    
    For each question, provide 4 options and identify the correct answer.
    IMPORTANT: Ensure all options for a question are formatted consistently.
    
    Return the quiz as a JSON array.`;
  
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: quizResponseSchema,
        },
      });
  
      const jsonString = response.text.trim();
      const quiz: QuizQuestion[] = JSON.parse(jsonString);

      // Shuffle options
      return quiz.map(q => ({
        ...q,
        options: shuffleArray(q.options)
      }));
    } catch (error) {
      console.error("Error generating comprehension quiz:", error);
      if (error instanceof Error && error.message.includes('SAFETY')) {
        throw new Error("Quiz generation was blocked due to safety policies.");
      }
      throw new Error("Failed to generate comprehension quiz. The model may be unavailable or the response was invalid.");
    }
  };

  export const generateVocabularyQuiz = async (items: VocabularyItem[]): Promise<QuizQuestion[]> => {
    const model = 'gemini-2.5-flash';
    // Take a random sample of words
    // Use up to 10 items for the quiz
    const sampleItems = shuffleArray([...items]).slice(0, 10);
    const wordsForQuiz = sampleItems.map(i => ({ word: i.word, definition: i.definition }));

    const prompt = `Create a multiple-choice quiz with exactly 10 questions based on the following vocabulary words. 
    For each word, create a question asking for its meaning, ensuring the target word is in ALL CAPS. 
    Example: "What is the meaning of 'UBIQUITOUS'?".
    Provide four options: the correct definition, and three plausible but incorrect distractor definitions.
    
    IMPORTANT: Ensure all options are formatted consistently (e.g. Sentence case). Ensure the correct answer option does not stand out (e.g., do NOT use ALL CAPS for it).
    
    Word list: ${JSON.stringify(wordsForQuiz)}
    
    Return the quiz as a JSON array.`;

    try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: quizResponseSchema,
          },
        });
    
        const jsonString = response.text.trim();
        const quiz: QuizQuestion[] = JSON.parse(jsonString);
  
        // Shuffle options
        return quiz.map(q => ({
          ...q,
          options: shuffleArray(q.options)
        }));
      } catch (error) {
        console.error("Error generating vocabulary quiz:", error);
        if (error instanceof Error && error.message.includes('SAFETY')) {
          throw new Error("Quiz generation was blocked due to safety policies.");
        }
        throw new Error("Failed to generate vocabulary quiz. The model may be unavailable or the response was invalid.");
      }
  };

  export const generateNewsArticle = async (topic: string, articleId: string): Promise<ArticleData> => {
      // Step 1: Search for the news
      const searchModel = 'gemini-2.5-flash';
      let summaryText = '';
      let sourceUrls: { title: string; uri: string }[] = [];

      try {
          const searchResponse = await ai.models.generateContent({
              model: searchModel,
              contents: `Find the most important and latest news story right now regarding "${topic}". 
              Write a high-quality, engaging 200-word news summary suitable for a 6th-grade student. 
              The summary should be factual, neutral, and clear.`,
              config: {
                  tools: [{ googleSearch: {} }]
              }
          });

          summaryText = searchResponse.text;
          
          if (searchResponse.candidates?.[0]?.groundingMetadata?.groundingChunks) {
              sourceUrls = searchResponse.candidates[0].groundingMetadata.groundingChunks
                  .map((chunk: any) => chunk.web ? { title: chunk.web.title, uri: chunk.web.uri } : null)
                  .filter((item: any) => item !== null);
          }
      } catch (e) {
          console.error("Search failed, falling back to generation without grounding", e);
          const fallbackResponse = await ai.models.generateContent({
              model: 'gemini-2.5-flash',
              contents: `Write a news article about "${topic}" suitable for a 6th grade student. Keep it around 200 words.`
          });
          summaryText = fallbackResponse.text;
      }

      // Step 2: Format into Learning Sheet Structure (Analysis)
      const formatModel = 'gemini-2.5-flash';
      const analysisPrompt = `Using the following news text, generate a structured learning sheet entry.
      
      Text: "${summaryText}"
      
      Requirements:
      1. Title: A catchy headline for this news.
      2. Vocabulary: Extract 10-15 difficult words with Hindi translation and English definition.
      3. Sentence Analysis: Break down the text into 8-10 key sentences. For each, provide a Hindi explanation.
      
      Return as JSON matching the schema.`;

      const analysisResponse = await ai.models.generateContent({
          model: formatModel,
          contents: analysisPrompt,
          config: {
              responseMimeType: "application/json",
              responseSchema: {
                  type: Type.OBJECT,
                  properties: {
                      title: { type: Type.STRING },
                      text: { type: Type.STRING, description: "The original summary text provided." },
                      vocabulary: {
                          type: Type.ARRAY,
                          items: {
                              type: Type.OBJECT,
                              properties: {
                                  word: { type: Type.STRING },
                                  hindi: { type: Type.STRING },
                                  definition: { type: Type.STRING },
                              },
                              required: ["word", "hindi", "definition"]
                          }
                      },
                      sentenceAnalyses: {
                          type: Type.ARRAY,
                          items: {
                              type: Type.OBJECT,
                              properties: {
                                  sentence: { type: Type.STRING },
                                  explanation: { type: Type.STRING }
                              },
                              required: ["sentence", "explanation"]
                          }
                      }
                  },
                  required: ["title", "text", "vocabulary", "sentenceAnalyses"]
              }
          }
      });
      
      const structuredData = JSON.parse(analysisResponse.text);

      // Step 3: Generate Image
      let imageUrl = null;
      try {
          const imagePrompt = `A high-quality, photorealistic news banner image for a story titled: "${structuredData.title}"`;
          const rawImageUrl = await generateImage(imagePrompt);
          imageUrl = await compressImage(rawImageUrl);
      } catch (e) {
          console.error("Image generation failed for news", e);
      }

      return {
          id: articleId,
          title: structuredData.title,
          text: structuredData.text,
          imageUrl: imageUrl,
          vocabulary: structuredData.vocabulary,
          sentenceAnalyses: structuredData.sentenceAnalyses,
          sourceUrls: sourceUrls
      };
  };
