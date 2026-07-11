import React, { useState } from 'react';
import { User, ShieldAlert, KeyRound, Sparkles, UserCheck } from 'lucide-react';
import { UserProfile } from '../types';
import { authenticateByNameAndAge } from '../firebase';

interface AuthViewProps {
  onLogin: (user: UserProfile) => void;
  onAdminClick: () => void;
}

const AuthView: React.FC<AuthViewProps> = ({ onLogin, onAdminClick }) => {
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Please enter your name.");
      return;
    }

    const ageNum = parseInt(age, 10);
    if (isNaN(ageNum) || ageNum <= 0 || ageNum > 120) {
      setError("Please enter a valid age between 1 and 120.");
      return;
    }

    setIsLoading(true);

    try {
      const authenticatedUser = await authenticateByNameAndAge(trimmedName, ageNum);
      onLogin({
        uid: authenticatedUser.uid,
        name: authenticatedUser.name,
        email: authenticatedUser.email,
        age: authenticatedUser.age,
        isPro: authenticatedUser.isPro,
        role: authenticatedUser.role
      });
    } catch (err: any) {
      setError(err.message || "Failed to authenticate. Please check your network and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4 animate-in fade-in zoom-in duration-500">
      <div className="w-full max-w-md bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden relative transition-all duration-300 hover:border-red-500/30">
        {/* Decorative top accent */}
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-600 via-red-500 to-red-900"></div>
        
        <div className="p-8">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-red-100 dark:bg-red-950/40 border border-red-200 dark:border-red-900 mb-4 shadow-[0_0_20px_-3px_rgba(220,38,38,0.2)]">
              <KeyRound className="w-7 h-7 text-red-600" />
            </div>
            <h2 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight uppercase">
              Access Terminal
            </h2>
            <p className="text-zinc-500 text-xs font-mono mt-2 uppercase tracking-widest">
              Identify by Name & Age
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-xs font-black text-zinc-500 dark:text-zinc-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-zinc-400" />
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white px-4 py-3.5 rounded-xl focus:border-red-600 dark:focus:border-red-600 outline-none transition-all placeholder:text-zinc-400 text-sm font-semibold tracking-wide"
                placeholder="Enter your name"
                required
                disabled={isLoading}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-black text-zinc-500 dark:text-zinc-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-zinc-400" />
                Age
              </label>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white px-4 py-3.5 rounded-xl focus:border-red-600 dark:focus:border-red-600 outline-none transition-all placeholder:text-zinc-400 text-sm font-mono font-bold"
                placeholder="e.g. 25"
                min="1"
                max="120"
                required
                disabled={isLoading}
              />
            </div>

            {error && (
              <div className="p-3.5 bg-red-100 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 rounded-xl text-red-600 dark:text-red-400 text-xs font-mono text-center font-semibold animate-shake">
                ⚠️ {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-red-600 hover:bg-red-700 disabled:bg-zinc-850 disabled:text-zinc-500 text-white font-black py-4 px-4 rounded-xl transition-all uppercase tracking-widest text-xs shadow-lg shadow-red-600/20 hover:shadow-red-600/35 flex items-center justify-center gap-2 mt-2 cursor-pointer select-none active:scale-[0.98]"
            >
              {isLoading ? (
                <span className="animate-pulse tracking-widest">AUTHENTICATING SECURELY...</span>
              ) : (
                <>
                  <UserCheck className="w-4 h-4" />
                  <span>Enter Audit Terminal</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-8 flex flex-col items-center gap-4">
            <div className="w-full border-t border-zinc-200 dark:border-zinc-800"></div>

            <button 
              onClick={onAdminClick}
              className="text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300 flex items-center gap-1.5 transition-colors uppercase font-mono tracking-wider"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              Restricted: Admin Console
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthView;
