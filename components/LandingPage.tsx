
import React, { useEffect, useState } from 'react';
import { Terminal, Cpu, Zap, ShieldAlert, ArrowRight } from 'lucide-react';

interface LandingPageProps {
  onEnter: () => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onEnter }) => {
  const [text, setText] = useState('');
  const fullText = "INITIALIZING GAP_CRUSHER 1.0...";

  useEffect(() => {
    let i = 0;
    const interval = setInterval(() => {
      setText(fullText.slice(0, i + 1));
      i++;
      if (i > fullText.length) clearInterval(interval);
    }, 50);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden bg-zinc-950 p-4">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
      <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-transparent via-transparent to-zinc-950/90 pointer-events-none"></div>

      <div className="z-10 text-center space-y-8 max-w-4xl">
        <div className="inline-block mb-4 p-3 rounded-2xl bg-zinc-900/50 border border-zinc-800 backdrop-blur-sm shadow-xl animate-in fade-in zoom-in duration-700">
          <ShieldAlert className="w-12 h-12 text-red-600 animate-pulse" />
        </div>

        <h1 className="text-6xl md:text-8xl font-black tracking-tighter text-white drop-shadow-2xl">
          GAP<span className="text-transparent bg-clip-text bg-gradient-to-br from-red-500 to-red-800">CRUSHER</span>
        </h1>

        <div className="h-8 font-mono text-zinc-500 text-sm md:text-base tracking-widest">
          {text}<span className="animate-pulse">_</span>
        </div>

        <p className="text-xl md:text-2xl text-zinc-400 max-w-2xl mx-auto leading-relaxed">
          The ruthless knowledge auditor. We expose your <span className="text-zinc-200 font-bold decoration-red-600 underline decoration-2 underline-offset-4">fake expertise</span> and build a blueprint to fix it.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-8 text-left">
          <div className="bg-zinc-900/40 p-6 rounded-xl border border-zinc-800 backdrop-blur hover:bg-zinc-900/60 transition-colors">
            <Cpu className="w-6 h-6 text-red-500 mb-3" />
            <h3 className="font-bold text-zinc-200">Adaptive AI</h3>
            <p className="text-sm text-zinc-500 mt-2">Questions scale with your confidence until you break.</p>
          </div>
          <div className="bg-zinc-900/40 p-6 rounded-xl border border-zinc-800 backdrop-blur hover:bg-zinc-900/60 transition-colors">
            <Terminal className="w-6 h-6 text-red-500 mb-3" />
            <h3 className="font-bold text-zinc-200">Tech & Skills</h3>
            <p className="text-sm text-zinc-500 mt-2">Perfect for Java, Python, System Design, or Sales concepts.</p>
          </div>
          <div className="bg-zinc-900/40 p-6 rounded-xl border border-zinc-800 backdrop-blur hover:bg-zinc-900/60 transition-colors">
            <Zap className="w-6 h-6 text-red-500 mb-3" />
            <h3 className="font-bold text-zinc-200">12-Hour Fix</h3>
            <p className="text-sm text-zinc-500 mt-2">Get a precise, actionable recovery plan. No fluff.</p>
          </div>
        </div>

        <div className="pt-12">
          <button
            onClick={onEnter}
            className="group relative inline-flex items-center gap-3 bg-white text-black font-black text-lg py-4 px-10 rounded-full hover:scale-105 transition-all duration-300 shadow-[0_0_40px_-10px_rgba(255,255,255,0.3)]"
          >
            START ASSESSMENT
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default LandingPage;