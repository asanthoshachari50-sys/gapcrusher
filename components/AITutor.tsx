

import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Mic, Volume2, StopCircle, Loader2 } from 'lucide-react';
import { chatWithTutor, generateSpeech } from '../services/gemini';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  isAudioPlaying?: boolean;
}

interface AITutorProps {
  topic?: string;
}

// FIX: Added custom audio decoder for raw PCM data as per Gemini API guidelines.
// The browser's native decodeAudioData cannot handle raw audio streams.
async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}


const AITutor: React.FC<AITutorProps> = ({ topic }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    { id: '0', role: 'assistant', text: "I'm the GapCrusher Guide! Ask me about: how to use this app, the benefits of auditing, or how the systems work." }
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const [audioCtx, setAudioCtx] = useState<AudioContext | null>(null);
  const [currentSource, setCurrentSource] = useState<AudioBufferSourceNode | null>(null);
  const [playingMsgId, setPlayingMsgId] = useState<string | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim()) return;

    const userMsg: Message = { id: Date.now().toString(), role: 'user', text: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    const responseText = await chatWithTutor(input, topic);
    
    const botMsg: Message = { 
      id: (Date.now() + 1).toString(), 
      role: 'assistant', 
      text: responseText 
    };
    
    setMessages(prev => [...prev, botMsg]);
    setIsTyping(false);
  };

  const playAudio = async (text: string, msgId: string) => {
    // Stop current audio if playing
    if (currentSource) {
      currentSource.stop();
      setCurrentSource(null);
      setPlayingMsgId(null);
      if (playingMsgId === msgId) return; // Toggle off
    }

    try {
      setPlayingMsgId(msgId);
      
      let ctx = audioCtx;
      if (!ctx) {
        // FIX: The TTS model outputs at a 24000 sample rate.
        ctx = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
        setAudioCtx(ctx);
      }
      
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      
      // FIX: Use the custom decoder for raw PCM audio data.
      const rawAudioBytes = await generateSpeech(text);
      const decodedBuffer = await decodeAudioData(rawAudioBytes, ctx, 24000, 1);
      
      const source = ctx.createBufferSource();
      source.buffer = decodedBuffer;
      source.connect(ctx.destination);
      
      source.onended = () => {
        setPlayingMsgId(null);
        setCurrentSource(null);
      };

      source.start(0);
      setCurrentSource(source);

    } catch (error) {
      console.error("Audio playback error", error);
      setPlayingMsgId(null);
    }
  };

  return (
    <>
      {/* Floating Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-20 md:bottom-8 right-4 md:right-8 bg-zinc-900 dark:bg-white text-white dark:text-black p-4 rounded-full shadow-[0_0_20px_rgba(0,0,0,0.2)] dark:shadow-[0_0_20px_rgba(255,255,255,0.3)] hover:scale-110 transition-transform z-40 group flex items-center gap-2"
        >
          <MessageCircle className="w-6 h-6" />
          <span className="max-w-0 overflow-hidden group-hover:max-w-xs transition-all duration-300 whitespace-nowrap font-bold text-sm">AI Tutor</span>
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-20 md:bottom-8 right-4 md:right-8 w-[90vw] md:w-96 h-[500px] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl flex flex-col z-50 animate-in slide-in-from-bottom-10 fade-in duration-300 transition-colors">
          {/* Header */}
          <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex justify-between items-center bg-zinc-50 dark:bg-zinc-950 rounded-t-2xl transition-colors">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
              <h3 className="font-bold text-zinc-900 dark:text-white">AI Tutor</h3>
            </div>
            <button 
              onClick={() => {
                setIsOpen(false);
                if (currentSource) {
                   currentSource.stop();
                   setPlayingMsgId(null);
                }
              }}
              className="text-zinc-500 hover:text-black dark:hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-zinc-50/50 dark:bg-zinc-900/90 transition-colors">
            {messages.map((msg) => (
              <div 
                key={msg.id} 
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div 
                  className={`max-w-[85%] p-3 rounded-xl text-sm leading-relaxed relative group shadow-sm transition-colors ${
                    msg.role === 'user' 
                      ? 'bg-red-600 text-white rounded-tr-none' 
                      : 'bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 rounded-tl-none border border-zinc-200 dark:border-zinc-700'
                  }`}
                >
                  {msg.text}
                  
                  {msg.role === 'assistant' && (
                    <button 
                      onClick={() => playAudio(msg.text, msg.id)}
                      className="absolute -right-8 bottom-0 p-1.5 rounded-full bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-400 hover:text-red-500 hover:border-red-500/50 transition-colors opacity-0 group-hover:opacity-100 md:opacity-100"
                      title="Read aloud"
                    >
                      {playingMsgId === msg.id ? (
                        <StopCircle className="w-4 h-4 animate-pulse text-red-500" />
                      ) : (
                        <Volume2 className="w-4 h-4" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex items-start">
                <div className="bg-white dark:bg-zinc-800 p-3 rounded-xl rounded-tl-none border border-zinc-200 dark:border-zinc-700 shadow-sm transition-colors">
                  <Loader2 className="w-4 h-4 animate-spin text-zinc-500" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form onSubmit={handleSend} className="p-3 bg-zinc-50 dark:bg-zinc-950 border-t border-zinc-200 dark:border-zinc-800 rounded-b-2xl transition-colors">
            <div className="relative flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask me to explain..."
                className="flex-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white rounded-full pl-4 pr-10 py-3 text-sm focus:border-red-600 dark:focus:border-red-600 outline-none transition-colors font-mono"
              />
              <button 
                type="submit"
                disabled={!input.trim() || isTyping}
                className="absolute right-2 p-2 bg-red-600 hover:bg-red-700 text-white rounded-full transition-all disabled:opacity-50 disabled:bg-zinc-300 dark:disabled:bg-zinc-800"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};

export default AITutor;
