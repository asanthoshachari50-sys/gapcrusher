import React, { useState, useEffect, useRef } from 'react';
import ProgressBar from './ProgressBar';
import { ArrowRight, Terminal, Check, Volume2, VolumeX, Mic, MicOff, Globe, RefreshCw, Square } from 'lucide-react';
import { explainQuestion } from '../services/gemini';

interface QuizViewProps {
  questions: string[];
  onComplete: (answers: string[]) => void;
  topic: string;
}

// Support native Speech Recognition in multiple browsers
const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

const QuizView: React.FC<QuizViewProps> = ({ questions, onComplete, topic }) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Voice Agent State
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isExplaining, setIsExplaining] = useState(false);
  const [explanationText, setExplanationText] = useState('');

  // Voice Recording (Speech-to-Text) State
  const [isListening, setIsListening] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);

  const isLastQuestion = currentIdx === questions.length - 1;

  // Initialize Speech Recognition once for English
  useEffect(() => {
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onstart = () => {
        setIsListening(true);
      };

      rec.onresult = (event: any) => {
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript + ' ';
          }
        }
        if (finalTranscript) {
          setCurrentAnswer(prev => {
            const trimmed = prev.trim();
            return trimmed + (trimmed.length > 0 ? ' ' : '') + finalTranscript.trim();
          });
        }
      };

      rec.onerror = (event: any) => {
        console.error("Speech recognition error:", event.error);
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      setRecognition(rec);
    }
  }, []);

  // Handle cleanup on question change or unmount
  useEffect(() => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setExplanationText('');
    
    if (isListening && recognition) {
      recognition.stop();
    }
  }, [currentIdx]);

  const handleNext = () => {
    if (isSubmitting) return;
    
    // Stop any speech and audio recording
    window.speechSynthesis.cancel();
    if (isListening && recognition) {
      recognition.stop();
    }

    setIsSubmitting(true);
    
    // Brief visual confirmation delay
    setTimeout(() => {
      const updatedAnswers = [...answers, currentAnswer];
      
      if (isLastQuestion) {
        onComplete(updatedAnswers);
      } else {
        setAnswers(updatedAnswers);
        setCurrentIdx(prev => prev + 1);
        setCurrentAnswer('');
        setIsSubmitting(false);
      }
    }, 400);
  };

  // Speak explaining question in English
  const speakQuestionExplanation = async () => {
    window.speechSynthesis.cancel();
    
    // Toggle off if already speaking
    if (isSpeaking) {
      setIsSpeaking(false);
      setExplanationText('');
      return;
    }

    setIsExplaining(true);
    setIsSpeaking(false);
    setExplanationText('');

    try {
      const explanation = await explainQuestion(questions[currentIdx], 'english');
      setExplanationText(explanation);

      const utterance = new SpeechSynthesisUtterance(explanation);
      utterance.lang = 'en-US';

      utterance.onend = () => {
        setIsSpeaking(false);
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
      };

      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.error("Voice explainer speech error:", err);
    } finally {
      setIsExplaining(false);
    }
  };

  const stopSpeaking = () => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  };

  const toggleListening = () => {
    if (!recognition) {
      alert("Speech recognition is not natively supported or enabled in this browser. Please use Chrome, Edge, or Safari.");
      return;
    }

    if (isListening) {
      recognition.stop();
    } else {
      // Ensure any current voice coach speech stops first
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      recognition.start();
    }
  };

  return (
    <div className="max-w-3xl mx-auto w-full animate-in fade-in duration-500 pb-16">
      <div className="mb-6 space-y-2">
        <div className="flex justify-between items-center text-xs font-mono text-zinc-500 uppercase tracking-widest">
          <span className="font-bold">{topic} Audit</span>
          <span>Question {currentIdx + 1} of {questions.length}</span>
        </div>
        <ProgressBar current={currentIdx + 1} total={questions.length} />
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 md:p-8 shadow-2xl relative overflow-hidden transition-colors">
        {/* Decorative corner accent */}
        <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-bl from-red-600/15 to-transparent pointer-events-none" />
        
        <div className="space-y-6">
          {/* Question Display */}
          <div className="flex gap-3 md:gap-4 items-start">
            <Terminal className="w-6 h-6 text-red-600 shrink-0 mt-1" />
            <h2 className="text-lg md:text-2xl font-black text-zinc-900 dark:text-white leading-snug tracking-tight transition-colors">
              {questions[currentIdx]}
            </h2>
          </div>

          {/* AI VOICE AGENT QUESTION EXPLAINER BAR */}
          <div className="bg-zinc-50 dark:bg-zinc-950 rounded-xl p-4 border border-zinc-150 dark:border-zinc-850 space-y-3">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
              <span className="text-[10px] font-black tracking-widest font-mono uppercase text-zinc-400 flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-red-500 animate-pulse" />
                AI Voice Agent (Explain details in English)
              </span>
              {isSpeaking && (
                <button 
                  onClick={stopSpeaking}
                  className="text-[10px] font-mono font-bold uppercase bg-red-100 dark:bg-red-950/40 text-red-600 px-2.5 py-1 rounded flex items-center gap-1"
                >
                  <Square className="w-3 h-3 fill-current" /> Stop Audio
                </button>
              )}
            </div>

            {/* Listen button */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={speakQuestionExplanation}
                disabled={isExplaining}
                className={`px-4 py-3 rounded-lg text-xs font-bold font-mono uppercase flex items-center justify-center gap-2 transition-all outline-none border cursor-pointer select-none ${
                  isSpeaking 
                    ? 'bg-red-600 text-white border-red-600 shadow-md scale-102 font-black' 
                    : 'bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-850 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800'
                } disabled:opacity-40`}
              >
                <Globe className="w-3.5 h-3.5 shrink-0" />
                <span>{isSpeaking ? 'Listening Active...' : 'Listen to AI Explanation (English)'}</span>
              </button>
            </div>

            {/* Explainer Loading & Subtitles Display */}
            {isExplaining && (
              <div className="flex items-center gap-2 text-xs font-mono text-zinc-500 animate-pulse py-1">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-red-500" />
                <span>AI Agent is explaining details in English...</span>
              </div>
            )}
            
            {explanationText && (
              <div className="p-3 bg-white dark:bg-zinc-900 border border-zinc-150 dark:border-zinc-850 rounded-lg text-zinc-700 dark:text-zinc-300 text-xs leading-relaxed italic animate-in fade-in duration-300 max-h-24 overflow-y-auto">
                "{explanationText}"
              </div>
            )}
          </div>

          {/* ANSWER INPUT SECTION WITH USER VOICE NOTE RECORDER */}
          <div className="space-y-3">
            <div className="flex justify-between items-center px-1">
              <label className="text-[10px] font-black tracking-widest font-mono uppercase text-zinc-400">
                Your Response (Speak in English / Type)
              </label>

              {/* Dictation record info */}
              <div className="flex items-center gap-1.5 bg-zinc-100 dark:bg-zinc-950 px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-850">
                <span className="text-[9px] font-mono text-zinc-500 font-bold uppercase">Lang: English Only (en-US)</span>
              </div>
            </div>

            <div className="relative">
              <textarea
                value={currentAnswer}
                onChange={(e) => setCurrentAnswer(e.target.value)}
                placeholder={isListening ? "Listening to your voice... Speak clearly in English." : "Type your answer or click the Mic button on the right to answer by voice note..."}
                className={`w-full h-44 bg-zinc-50 dark:bg-zinc-950 border rounded-2xl p-4 pr-16 text-zinc-900 dark:text-zinc-200 placeholder:text-zinc-400 dark:placeholder:text-zinc-750 focus:border-red-600 dark:focus:border-red-600 outline-none resize-none font-mono text-base transition-all focus:ring-1 focus:ring-red-600 disabled:opacity-70 ${
                  isListening ? 'border-red-500 ring-1 ring-red-500/50 bg-red-500/5 dark:bg-red-950/10' : 'border-zinc-300 dark:border-zinc-800'
                }`}
                spellCheck={false}
                autoFocus
                disabled={isSubmitting}
              />

              {/* FLOATING MICROPHONE BUTTON FOR VOICE ANSWER */}
              <div className="absolute right-3.5 top-3.5 flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={toggleListening}
                  disabled={isSubmitting}
                  className={`relative w-11 h-11 rounded-full flex items-center justify-center transition-all cursor-pointer select-none outline-none ${
                    isListening 
                      ? 'bg-red-600 text-white shadow-[0_0_20px_rgba(239,68,68,0.5)] scale-110' 
                      : 'bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-750 text-zinc-500 dark:text-zinc-400'
                  }`}
                  title="Answer by Voice Note"
                >
                  {isListening ? (
                    <>
                      <span className="absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75 animate-ping pointer-events-none"></span>
                      <MicOff className="w-5 h-5 relative z-10" />
                    </>
                  ) : (
                    <Mic className="w-5 h-5" />
                  )}
                </button>
                {isListening && (
                  <span className="text-[8px] font-mono text-red-500 uppercase font-black tracking-widest animate-pulse">
                    Live
                  </span>
                )}
              </div>
            </div>

            <div className="flex justify-between items-center text-[10px] font-mono text-zinc-500 px-1">
              <span>
                {isListening ? (
                  <span className="text-red-500 font-bold animate-pulse">🔴 Voice note recorder active... Speak now</span>
                ) : (
                  <span>Microphone available for dictation</span>
                )}
              </span>
              <span>{currentAnswer.length} characters</span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={handleNext}
              disabled={currentAnswer.trim().length === 0 || isSubmitting}
              className={`
                font-black py-4 px-10 rounded-xl flex items-center gap-2.5 transition-all transform duration-300 uppercase tracking-wider text-xs cursor-pointer select-none
                ${isSubmitting 
                  ? 'bg-emerald-600 text-white scale-100 cursor-default' 
                  : 'bg-zinc-900 dark:bg-zinc-100 hover:bg-black dark:hover:bg-white text-white dark:text-black hover:translate-x-1 hover:scale-[1.02] shadow-lg'}
                disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-x-0
              `}
            >
              {isSubmitting ? (
                <>
                  <Check className="w-4 h-4 animate-in zoom-in duration-300" />
                  <span>Responses Locked</span>
                </>
              ) : (
                <>
                  <span>{isLastQuestion ? 'Lock & Analyze Report' : 'Next Question'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuizView;
