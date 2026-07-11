
import React, { useState, useEffect, useRef } from 'react';
import type { QaPair } from '../types';
import { ArrowRightIcon, CheckIcon } from './Icons';

interface QaViewProps {
  qaPairs: QaPair[];
  onSubmit: (finalQaPairs: QaPair[]) => void;
}

const QaView: React.FC<QaViewProps> = ({ qaPairs: initialQaPairs, onSubmit }) => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [localQaPairs, setLocalQaPairs] = useState<QaPair[]>(initialQaPairs);
  const isLastQuestion = currentQuestionIndex === localQaPairs.length - 1;

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
        textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [currentAnswer]);

  const handleNext = () => {
    if (currentAnswer.trim() === '') return;
    
    const updatedQaPairs = [...localQaPairs];
    updatedQaPairs[currentQuestionIndex].answer = currentAnswer.trim();
    setLocalQaPairs(updatedQaPairs);

    if (!isLastQuestion) {
      setCurrentQuestionIndex(prev => prev + 1);
      setCurrentAnswer('');
    } else {
      onSubmit(updatedQaPairs);
    }
  };
  
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        handleNext();
    }
  };

  const currentQuestion = localQaPairs[currentQuestionIndex].question;

  return (
    <div className="bg-gray-800 border border-cyan-500/30 p-6 sm:p-8 rounded-lg shadow-2xl shadow-cyan-900/20 w-full">
      <div className="mb-6">
        <p className="text-sm text-cyan-400">Question {currentQuestionIndex + 1} of {localQaPairs.length}</p>
        <p className="text-lg sm:text-xl text-gray-100 mt-2">{currentQuestion}</p>
      </div>
      <div className="relative">
        <textarea
            ref={textareaRef}
            value={currentAnswer}
            onChange={(e) => setCurrentAnswer(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Your analysis..."
            rows={4}
            className="w-full bg-gray-900 border border-gray-600 rounded-md py-3 px-4 text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:border-cyan-400 resize-none overflow-hidden"
        />
        <p className="text-xs text-gray-500 mt-2 text-right">
            {isLastQuestion ? 'Press' : 'Press'} <kbd className="px-2 py-1 text-xs font-semibold text-gray-200 bg-gray-700 border border-gray-600 rounded-md">Cmd/Ctrl</kbd> + <kbd className="px-2 py-1 text-xs font-semibold text-gray-200 bg-gray-700 border border-gray-600 rounded-md">Enter</kbd> to {isLastQuestion ? 'submit' : 'continue'}.
        </p>
      </div>
      <div className="mt-6">
        <button
          onClick={handleNext}
          disabled={currentAnswer.trim() === ''}
          className="w-full flex items-center justify-center bg-cyan-600 text-white font-bold py-3 px-4 rounded-md hover:bg-cyan-500 transition-colors disabled:bg-gray-600 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-opacity-75"
        >
          {isLastQuestion ? 'Submit for Analysis' : 'Next Question'}
          {isLastQuestion ? <CheckIcon className="ml-2 h-5 w-5" /> : <ArrowRightIcon className="ml-2 h-5 w-5" />}
        </button>
      </div>
    </div>
  );
};

export default QaView;
