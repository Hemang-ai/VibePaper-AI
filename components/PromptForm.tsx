import React, { useRef } from 'react';
import { AspectRatio, aspectRatios } from '../types';
import { SparklesIcon, ImageIcon, CloseIcon } from './icons';

interface PromptFormProps {
  onSubmit: (prompt: string, aspectRatio: AspectRatio, numberOfImages: number) => void;
  isLoading: boolean;
  aspectRatio: AspectRatio;
  setAspectRatio: (ratio: AspectRatio) => void;
  numberOfImages: number;
  setNumberOfImages: (num: number) => void;
  onImageUpload: (file: File) => void;
  onImageRemove: () => void;
  imagePreview: string | null;
  prompt: string;
  setPrompt: (prompt: string) => void;
}

const PromptForm: React.FC<PromptFormProps> = ({ 
  onSubmit, 
  isLoading, 
  aspectRatio, 
  setAspectRatio,
  numberOfImages,
  setNumberOfImages,
  onImageUpload,
  onImageRemove,
  imagePreview,
  prompt,
  setPrompt
}) => {
  const imageCounts = [1, 2, 3, 4];
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const isImageSelected = !!imagePreview;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (prompt.trim() && !isLoading) {
      onSubmit(prompt, aspectRatio, isImageSelected ? 1 : numberOfImages);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImageUpload(file);
    }
     // Reset file input value to allow re-uploading the same file
    e.target.value = '';
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-10 bg-gray-900/80 backdrop-blur-sm border-t border-gray-700/50 p-4 md:static md:bg-transparent md:border-0 md:p-0 md:mb-8">
      <div className="max-w-3xl mx-auto">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center gap-2 bg-gray-800 rounded-full p-2 border border-gray-700 shadow-lg focus-within:ring-2 focus-within:ring-violet-500 transition-shadow">
            
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept="image/png, image/jpeg, image/webp"
            />

            {imagePreview && (
              <div className="relative ml-2">
                <img src={imagePreview} className="w-10 h-10 rounded-full object-cover"/>
                <button 
                  type="button" 
                  onClick={onImageRemove}
                  className="absolute -top-1 -right-1 bg-gray-600 rounded-full text-white hover:bg-red-500 transition-colors p-0.5"
                  aria-label="Remove image"
                >
                  <CloseIcon className="w-3 h-3"/>
                </button>
              </div>
            )}
            
            <button 
              type="button" 
              onClick={() => fileInputRef.current?.click()}
              className="p-2 text-gray-400 hover:text-white transition-colors rounded-full"
              aria-label="Upload an image"
            >
              <ImageIcon className="w-6 h-6"/>
            </button>

            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., make this a fantasy forest..."
              className="w-full h-10 sm:h-auto bg-transparent focus:outline-none p-2 resize-none text-gray-200 placeholder-gray-500 flex-grow"
              rows={1}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e as unknown as React.FormEvent<HTMLFormElement>);
                }
              }}
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !prompt.trim()}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-violet-600 text-white font-semibold rounded-full hover:bg-violet-700 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-violet-500"
            >
              <SparklesIcon className="w-5 h-5" />
              <span>Generate</span>
            </button>
          </div>
          <div className={`flex justify-center items-center gap-4 flex-wrap transition-opacity ${isImageSelected ? 'opacity-50' : 'opacity-100'}`}>
            <div className="flex items-center gap-2">
                <span className="text-xs text-gray-400">Ratio:</span>
                {aspectRatios.map((ratio) => (
                <button
                    key={ratio}
                    type="button"
                    onClick={() => setAspectRatio(ratio)}
                    disabled={isImageSelected}
                    className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                    aspectRatio === ratio && !isImageSelected
                        ? 'bg-violet-500 text-white'
                        : 'bg-gray-700 text-gray-300'
                    } ${isImageSelected ? 'cursor-not-allowed' : 'hover:bg-gray-600'}`}
                >
                    {ratio}
                </button>
                ))}
            </div>
             <div className="flex items-center gap-2">
                <span className="text-xs text-gray-400">Images:</span>
                {imageCounts.map((num) => (
                <button
                    key={num}
                    type="button"
                    onClick={() => setNumberOfImages(num)}
                    disabled={isImageSelected}
                    className={`w-8 h-8 flex items-center justify-center text-xs font-medium rounded-full transition-colors ${
                    (isImageSelected ? 1 : numberOfImages) === num
                        ? 'bg-violet-500 text-white'
                        : 'bg-gray-700 text-gray-300'
                    } ${isImageSelected ? 'cursor-not-allowed' : 'hover:bg-gray-600'}`}
                >
                    {isImageSelected ? (num === 1 ? 1 : '—') : num}
                </button>
                ))}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PromptForm;