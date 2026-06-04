
import React, { useRef } from 'react';
import { UploadIcon, SparklesIcon } from './icons';
import { compressImage } from '../services/geminiService';

interface ImageHandlerProps {
  imageUrl: string | null;
  onImageChange: (url: string) => void;
  onGenerateImage: () => Promise<void>;
  articleTitle: string;
  loading: boolean;
}

const ImageHandler: React.FC<ImageHandlerProps> = ({ imageUrl, onImageChange, onGenerateImage, articleTitle, loading }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const originalBase64 = reader.result as string;
        compressImage(originalBase64).then(compressedUrl => {
            onImageChange(compressedUrl);
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleGenerateClick = async () => {
    if (loading) return;
    await onGenerateImage();
  };

  return (
    <div className="relative w-full h-48 bg-slate-200 dark:bg-slate-700 overflow-hidden flex items-center justify-center rounded-lg mb-4">
      {imageUrl ? (
        <img src={imageUrl} alt={articleTitle} className="w-full h-full object-cover" />
      ) : (
        <div className="text-slate-500 dark:text-slate-400 text-center p-2">
           <p className="text-sm">Generate an image with AI or upload your own.</p>
        </div>
      )}
      <div className="absolute top-2 right-2 flex gap-2 no-print no-print-export">
        <button
          onClick={handleGenerateClick}
          className="bg-blue-600 text-white p-2 rounded-full hover:bg-blue-700 transition-colors shadow-lg disabled:bg-gray-400"
          aria-label="Generate Image"
          disabled={loading}
        >
          <SparklesIcon className="w-5 h-5" />
        </button>
        <button
          onClick={handleUploadClick}
          className="bg-slate-700 text-white p-2 rounded-full hover:bg-slate-800 transition-colors shadow-lg disabled:bg-gray-400"
          aria-label="Upload Image"
          disabled={loading}
        >
          <UploadIcon className="w-5 h-5" />
        </button>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          accept="image/*"
        />
      </div>
    </div>
  );
};

export default ImageHandler;