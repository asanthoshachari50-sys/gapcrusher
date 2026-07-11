

import React from 'react';
import { RefreshCw } from 'lucide-react';

interface LoadingScreenProps {
  message: string;
  subMessage?: string;
}

const LoadingScreen: React.FC<LoadingScreenProps> = ({ message, subMessage }) => {
  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[50vh] space-y-6 text-center animate-in fade-in duration-500">
      <div className="relative">
        <RefreshCw className="w-16 h-16 text-red-600 animate-spin" />
        <div className="absolute inset-0 bg-red-600 blur-xl opacity-20 rounded-full"></div>
      </div>
      <div>
        <h2 className="text-2xl font-bold font-mono tracking-tighter text-zinc-900 dark:text-zinc-100 uppercase transition-colors">{message}</h2>
        {subMessage && <p className="text-zinc-500 mt-2 font-mono text-sm transition-colors">{subMessage}</p>}
      </div>
    </div>
  );
};

// FIX: Added missing default export to resolve module import error in App.tsx.
export default LoadingScreen;
