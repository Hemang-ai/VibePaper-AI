
import React from 'react';
import { GeneratedImage } from '../types';
import { DownloadIcon, RemixIcon, CloseIcon } from './icons';

interface FullScreenModalProps {
  image: GeneratedImage;
  onClose: () => void;
  onRemix: (prompt: string) => void;
  onDownload: (url: string) => void;
}

const FullScreenModal: React.FC<FullScreenModalProps> = ({ image, onClose, onRemix, onDownload }) => {
  if (!image) return null;
  
  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      onClick={handleBackdropClick}
      className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
    >
      <div className="relative max-w-lg w-full max-h-[90vh] flex flex-col gap-4">
        <img
          src={image.url}
          alt={image.prompt}
          className="w-full h-full object-contain rounded-lg shadow-2xl"
        />
        <div className="flex justify-center items-center gap-4">
          <button
            onClick={() => onDownload(image.url)}
            className="flex items-center gap-2 px-5 py-3 bg-white/10 text-white rounded-full hover:bg-white/20 transition-colors"
          >
            <DownloadIcon className="w-5 h-5"/>
            Download
          </button>
          <button
            onClick={() => onRemix(image.prompt)}
            className="flex items-center gap-2 px-5 py-3 bg-violet-600 text-white rounded-full hover:bg-violet-700 transition-colors"
          >
            <RemixIcon className="w-5 h-5"/>
            Remix
          </button>
        </div>
      </div>
      <button
        onClick={onClose}
        className="absolute top-4 right-4 text-white bg-black/30 rounded-full p-2 hover:bg-black/50 transition-colors"
        aria-label="Close"
      >
        <CloseIcon className="w-6 h-6"/>
      </button>
    </div>
  );
};

export default FullScreenModal;
