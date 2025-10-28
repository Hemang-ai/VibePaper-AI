
import React from 'react';

const LoadingSpinner: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center text-center p-8">
      <div className="w-12 h-12 border-4 border-t-transparent border-violet-400 rounded-full animate-spin"></div>
      <h3 className="mt-4 text-lg font-semibold text-gray-200">Generating your vibe...</h3>
      <p className="text-sm text-gray-400">This can take a moment. The AI is hard at work!</p>
    </div>
  );
};

export default LoadingSpinner;
