import React, { useState } from 'react';
import { Target, AlertTriangle, Code, Server, Database, Layout, Globe, Cpu, Layers, Calculator, BookOpen, PenTool, Landmark, Users } from 'lucide-react';

interface OnboardingProps {
  onStart: (topic: string, level: number, role: string) => void;
  isGenerating: boolean;
}

const Onboarding: React.FC<OnboardingProps> = ({ onStart, isGenerating }) => {
  const [topic, setTopic] = useState('');
  const [level, setLevel] = useState(5);
  const [role, setRole] = useState('everyone');
  const [activeTab, setActiveTab] = useState<'frontend' | 'backend' | 'academics' | 'other'>('frontend');

  const suggestions = {
    frontend: [
      { name: 'React', icon: <Code className="w-3 h-3" /> },
      { name: 'Vue.js', icon: <Layout className="w-3 h-3" /> },
      { name: 'CSS/Tailwind', icon: <Globe className="w-3 h-3" /> },
      { name: 'JavaScript', icon: <Code className="w-3 h-3" /> },
    ],
    backend: [
      { name: 'Java', icon: <Cpu className="w-3 h-3" /> },
      { name: 'Python', icon: <Code className="w-3 h-3" /> },
      { name: 'System Design', icon: <Server className="w-3 h-3" /> },
      { name: 'SQL', icon: <Database className="w-3 h-3" /> },
      { name: 'Node.js', icon: <Layers className="w-3 h-3" /> },
    ],
    academics: [
      { name: 'Vedic Maths', icon: <Calculator className="w-3 h-3" /> },
      { name: 'IIT JEE Math', icon: <PenTool className="w-3 h-3" /> },
      { name: 'CBSE Class 10', icon: <BookOpen className="w-3 h-3" /> },
      { name: 'Indian History', icon: <Landmark className="w-3 h-3" /> },
    ],
    other: [
      { name: 'B2B Sales', icon: <Target className="w-3 h-3" /> },
      { name: 'Project Mgmt', icon: <Layers className="w-3 h-3" /> },
    ]
  };

  const roles = [
    { id: 'student', label: 'Student', icon: <BookOpen className="w-4 h-4" />, desc: 'Academic focus' },
    { id: 'fresher', label: 'Fresher', icon: <Layers className="w-4 h-4" />, desc: 'Interview ready' },
    { id: 'developer', label: 'Developer', icon: <Code className="w-4 h-4" />, desc: 'System architecture' },
    { id: 'hr', label: 'HR / Recruiter', icon: <Users className="w-4 h-4" />, desc: 'Talent evaluation' },
    { id: 'everyone', label: 'Everyone', icon: <Globe className="w-4 h-4" />, desc: 'General knowledge' }
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (topic.trim()) {
      onStart(topic, level, role);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-in slide-in-from-bottom-4 duration-500">
      <div className="space-y-4 text-center">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 mb-4 shadow-[0_0_30px_-5px_rgba(220,38,38,0.3)] transition-colors">
          <Target className="w-10 h-10 text-red-600" />
        </div>
        <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-zinc-900 dark:text-white transition-colors">
          GAP<span className="text-red-600">CRUSHER</span>
        </h1>
        <p className="text-zinc-600 dark:text-zinc-400 text-lg max-w-lg mx-auto transition-colors">
          Adaptive knowledge gap detector. We locate your misconceptions and deliver a ruthless fix plan.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white/50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 p-8 rounded-xl shadow-2xl backdrop-blur-sm transition-colors">
        <div className="space-y-6">
          <div className="space-y-2">
            <label htmlFor="topic" className="block text-sm font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wide transition-colors">
              Subject / Topic
            </label>
            <input
              id="topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Vedic Maths, Java, B2B Sales..."
              className="w-full bg-white dark:bg-zinc-950 border-2 border-zinc-200 dark:border-zinc-800 focus:border-red-600 dark:focus:border-red-600 text-zinc-900 dark:text-white p-4 rounded-lg outline-none transition-colors font-mono text-lg placeholder:text-zinc-400 dark:placeholder:text-zinc-700"
              disabled={isGenerating}
              autoFocus
            />
            
            {/* Tech suggestions with tabs */}
            <div className="pt-4">
              <div className="flex gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-2 mb-3 transition-colors overflow-x-auto">
                <button
                   type="button"
                   onClick={() => setActiveTab('frontend')}
                   className={`text-xs uppercase font-bold tracking-wider transition-colors whitespace-nowrap ${activeTab === 'frontend' ? 'text-red-600' : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300'}`}
                >
                  Frontend
                </button>
                <button
                   type="button"
                   onClick={() => setActiveTab('backend')}
                   className={`text-xs uppercase font-bold tracking-wider transition-colors whitespace-nowrap ${activeTab === 'backend' ? 'text-red-600' : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300'}`}
                >
                  Backend
                </button>
                 <button
                   type="button"
                   onClick={() => setActiveTab('academics')}
                   className={`text-xs uppercase font-bold tracking-wider transition-colors whitespace-nowrap ${activeTab === 'academics' ? 'text-red-600' : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300'}`}
                >
                  Academics (IN)
                </button>
                 <button
                   type="button"
                   onClick={() => setActiveTab('other')}
                   className={`text-xs uppercase font-bold tracking-wider transition-colors whitespace-nowrap ${activeTab === 'other' ? 'text-red-600' : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300'}`}
                >
                  Other
                </button>
              </div>
              
              <div className="flex flex-wrap gap-2 min-h-[40px]">
                {suggestions[activeTab].map((s) => (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => setTopic(s.name)}
                    className="text-xs bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-300 px-3 py-2 rounded-full border border-zinc-200 dark:border-zinc-700 transition-colors flex items-center gap-2 group"
                  >
                    <span className="text-zinc-500 group-hover:text-red-500 transition-colors">{s.icon}</span>
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-zinc-200 dark:border-zinc-800/50 transition-colors">
            <div className="flex justify-between items-end">
              <label htmlFor="level" className="block text-sm font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wide transition-colors">
                Self-Rated Skill Level
              </label>
              <span className="font-black text-4xl text-red-600">{level}<span className="text-zinc-500 dark:text-zinc-600 text-lg">/10</span></span>
            </div>
            <input
              id="level"
              type="range"
              min="1"
              max="10"
              value={level}
              onChange={(e) => setLevel(parseInt(e.target.value))}
              className="w-full h-2 bg-zinc-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-red-600 transition-colors"
              disabled={isGenerating}
            />
            <div className="flex justify-between text-xs font-mono text-zinc-500 uppercase">
              <span>Novice</span>
              <span>Competent</span>
              <span>Expert</span>
            </div>
            
            {level > 8 && (
              <div className="flex items-center gap-2 text-yellow-600 dark:text-yellow-500 bg-yellow-100 dark:bg-yellow-500/10 p-3 rounded border border-yellow-200 dark:border-yellow-500/20 text-sm transition-colors">
                <AlertTriangle className="w-4 h-4" />
                <span>Caution: High confidence attracts brutal questions.</span>
              </div>
            )}
          </div>

          {/* New Profile / Role selector */}
          <div className="space-y-4 pt-4 border-t border-zinc-200 dark:border-zinc-800/50 transition-colors">
            <label className="block text-sm font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wide transition-colors">
              I am auditing as a / to target:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {roles.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRole(r.id)}
                  disabled={isGenerating}
                  className={`flex flex-col items-center justify-center p-3 rounded-lg border-2 transition-all text-center ${
                    role === r.id
                      ? 'border-red-600 bg-red-50/50 dark:bg-red-950/10 text-red-600'
                      : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  <div className={`p-1.5 rounded-full mb-1 ${role === r.id ? 'bg-red-100 dark:bg-red-900/30 text-red-600' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500'}`}>
                    {r.icon}
                  </div>
                  <span className="text-xs font-bold leading-none">{r.label}</span>
                  <span className="text-[9px] text-zinc-400 mt-1">{r.desc}</span>
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={!topic.trim() || isGenerating}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-4 px-6 rounded-lg transition-all transform hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed uppercase tracking-widest text-lg shadow-[0_0_20px_rgba(220,38,38,0.3)]"
          >
            {isGenerating ? 'Initializing...' : 'Start Audit'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default Onboarding;
