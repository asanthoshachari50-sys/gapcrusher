
import React from 'react';
import { HistoryEntry } from '../types';
import { Calendar, BarChart } from 'lucide-react';

interface HistoryViewProps {
  history: HistoryEntry[];
  onSelect: (entry: HistoryEntry) => void;
}

const HistoryView: React.FC<HistoryViewProps> = ({ history, onSelect }) => {
  if (history.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] text-zinc-500 animate-in">
        <BarChart className="w-16 h-16 mb-4 opacity-20" />
        <p className="text-lg">No audit history found.</p>
        <p className="text-sm">Complete a test to see your records here.</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in">
      <h2 className="text-2xl font-bold text-zinc-900 dark:text-white mb-6 flex items-center gap-3 transition-colors">
        <Calendar className="w-6 h-6 text-red-600" />
        Audit Log
      </h2>
      
      <div className="space-y-3">
        {history.map((entry) => (
          <button 
            key={entry.id} 
            onClick={() => onSelect(entry)}
            className="w-full text-left bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 hover:border-red-500/50 dark:hover:border-red-500/50 transition-all group focus:outline-none focus:ring-2 focus:ring-red-500"
          >
            <div className="flex justify-between items-center">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="text-lg font-bold text-zinc-800 dark:text-zinc-200 transition-colors">{entry.topic}</h3>
                  <span className="text-xs font-mono text-zinc-500 px-2 py-0.5 border border-zinc-300 dark:border-zinc-700 rounded bg-zinc-100 dark:bg-zinc-950 transition-colors">
                    Lvl {entry.level}
                  </span>
                </div>
                <p className="text-xs text-zinc-500 font-mono">
                  {new Date(entry.date).toLocaleString()}
                </p>
              </div>
              
              <div className="flex items-center gap-6">
                <div className="text-right">
                  <span className={`text-2xl font-black transition-colors ${
                    entry.score >= 80 ? 'text-emerald-500' : 
                    entry.score >= 50 ? 'text-yellow-500' : 'text-red-500'
                  }`}>
                    {entry.score}%
                  </span>
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export default HistoryView;
