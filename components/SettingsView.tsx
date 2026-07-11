
import React from 'react';
import { Settings, Trash2, ShieldAlert } from 'lucide-react';
import { ViewState } from '../types';

interface SettingsViewProps {
  onClearHistory: () => void;
  onNavigate: (view: ViewState) => void;
}

const SettingsView: React.FC<SettingsViewProps> = ({ onClearHistory, onNavigate }) => {
  const handleClear = () => {
    if (window.confirm("This will permanently delete all session logs. Are you sure?")) {
      onClearHistory();
      alert("Session history cleared.");
    }
  };

  return (
    <div className="max-w-2xl mx-auto animate-in">
      <h1 className="text-2xl font-bold text-zinc-900 dark:text-white mb-6 flex items-center gap-3 transition-colors">
        <Settings className="w-6 h-6 text-red-600" />
        System Settings
      </h1>
      <div className="space-y-4">
        <div className="p-4 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 rounded-lg flex justify-between items-center transition-colors">
          <div>
            <p className="font-bold flex items-center gap-2"><Trash2 className="w-4 h-4"/>Clear Session Logs</p>
            <p className="text-sm text-zinc-500 mt-1">Permanently delete all past assessment data.</p>
          </div>
          <button 
            onClick={handleClear}
            className="bg-red-600 hover:bg-red-700 text-white text-sm font-bold py-2 px-4 rounded transition-colors"
          >
            Execute
          </button>
        </div>
        <div className="p-4 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 rounded-lg flex justify-between items-center transition-colors">
          <div>
            <p className="font-bold flex items-center gap-2"><ShieldAlert className="w-4 h-4" />Admin Panel</p>
            <p className="text-sm text-zinc-500 mt-1">Access system-wide administrative controls.</p>
          </div>
          <button 
            onClick={() => onNavigate(ViewState.ADMIN)}
            className="bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-sm font-bold py-2 px-4 rounded transition-colors"
          >
            Access
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsView;
