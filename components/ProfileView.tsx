import React from 'react';
import { HistoryEntry, UserProfile } from '../types';
import { User, Trophy, Activity, BookOpen } from 'lucide-react';

interface ProfileViewProps {
  history: HistoryEntry[];
  user: UserProfile | null;
}

const ProfileView: React.FC<ProfileViewProps> = ({ history, user }) => {
  const totalTests = history.length;
  const avgScore = totalTests > 0 
    ? Math.round(history.reduce((acc, curr) => acc + curr.score, 0) / totalTests) 
    : 0;
  const bestTopic = history.length > 0
    ? history.reduce((prev, current) => (prev.score > current.score) ? prev : current).topic
    : 'N/A';
  const highestScore = history.length > 0 
    ? Math.max(...history.map(h => h.score)) 
    : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center gap-4 mb-8">
        <div className="w-16 h-16 bg-white dark:bg-zinc-800 rounded-full flex items-center justify-center border border-zinc-200 dark:border-zinc-700 shadow-lg transition-colors">
          <User className="w-8 h-8 text-zinc-400" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-white transition-colors">{user?.name || 'Candidate'}</h1>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            {user?.age && (
              <span className="bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 text-xs font-mono font-bold px-2 py-0.5 rounded border border-red-200/20">
                AGE: {user.age}
              </span>
            )}
            <span className="text-zinc-500 font-mono text-sm uppercase">
              {user?.email || 'ID: ANONYMOUS_USER'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-xl hover:border-red-600/30 dark:hover:border-red-900/30 transition-colors shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <span className="text-zinc-500 text-xs font-bold uppercase tracking-widest">Total Audits</span>
            <Activity className="w-5 h-5 text-red-600" />
          </div>
          <div className="text-4xl font-black text-zinc-900 dark:text-white transition-colors">{totalTests}</div>
        </div>
        
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-xl hover:border-yellow-500/30 dark:hover:border-yellow-900/30 transition-colors shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <span className="text-zinc-500 text-xs font-bold uppercase tracking-widest">Avg Competence</span>
            <Trophy className="w-5 h-5 text-yellow-500" />
          </div>
          <div className="text-4xl font-black text-zinc-900 dark:text-white transition-colors">{avgScore}%</div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-xl hover:border-blue-500/30 dark:hover:border-blue-900/30 transition-colors shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <span className="text-zinc-500 text-xs font-bold uppercase tracking-widest">Best Subject</span>
            <BookOpen className="w-5 h-5 text-blue-500" />
          </div>
          <div className="text-lg font-bold text-zinc-900 dark:text-white truncate transition-colors" title={bestTopic}>{bestTopic}</div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-xl hover:border-emerald-500/30 dark:hover:border-emerald-900/30 transition-colors shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <span className="text-zinc-500 text-xs font-bold uppercase tracking-widest">Peak Score</span>
            <Trophy className="w-5 h-5 text-emerald-500" />
          </div>
          <div className="text-4xl font-black text-zinc-900 dark:text-white transition-colors">{highestScore}%</div>
        </div>
      </div>

      <div className="bg-white/50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 rounded-xl p-8 text-center mt-12 backdrop-blur-sm transition-colors">
        <h3 className="text-zinc-400 text-sm font-mono uppercase tracking-widest mb-2">Developer Credit</h3>
        <p className="text-xl font-bold text-zinc-900 dark:text-white transition-colors">Developed by Amarambedu Santhosh</p>
        <div className="w-16 h-1 bg-gradient-to-r from-red-600 to-red-800 mx-auto mt-4 rounded-full"></div>
      </div>
    </div>
  );
};

export default ProfileView;
