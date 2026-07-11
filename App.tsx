

import React, { useState, useEffect } from 'react';
import { AppState, AnalysisResult, ViewState, HistoryEntry, UserProfile } from './types';
import { generateQuestions, analyzePerformance } from './services/gemini';
import Onboarding from './components/Onboarding';
import QuizView from './components/QuizView';
import ResultsView from './components/ResultsView';
import LoadingScreen from './components/LoadingScreen';
import LandingPage from './components/LandingPage';
import HistoryView from './components/HistoryView';
import ProfileView from './components/ProfileView';
import SettingsView from './components/SettingsView';
import AuthView from './components/AuthView';
import AdminView from './components/AdminView';
import AITutor from './components/AITutor';
import { LayoutDashboard, History, Settings, User, LogOut, ChevronLeft, Moon, Sun } from 'lucide-react';
import { 
  auth, 
  initAuth, 
  logout as firebaseLogout, 
  fetchUserProfile, 
  saveUserProfile, 
  fetchAuditSessions, 
  saveAuditSession 
} from './firebase';

const App: React.FC = () => {
  const [viewState, setViewState] = useState<ViewState>(ViewState.LANDING);
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [topic, setTopic] = useState('');
  const [level, setLevel] = useState(5);
  const [role, setRole] = useState('everyone');
  const [questions, setQuestions] = useState<string[]>([]);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    // 1. Initialize Firebase Auth Listener for real-time profile and audit recovery
    const unsubscribe = initAuth(
      async (firebaseUser, token) => {
        try {
          let profile = await fetchUserProfile(firebaseUser.uid);
          if (!profile) {
            profile = {
              name: firebaseUser.displayName || 'Auditor User',
              email: firebaseUser.email || '',
              age: 25,
              role: 'everyone',
              isPro: false
            };
            await saveUserProfile(firebaseUser.uid, profile);
          }
          setCurrentUser({
            name: profile.name,
            email: profile.email,
            age: profile.age,
            role: profile.role,
            isPro: profile.isPro
          });
          
          // Hydrate historic assessments from cloud
          const audits = await fetchAuditSessions(firebaseUser.uid);
          if (audits && audits.length > 0) {
            setHistory(audits.map(a => ({
              id: a.id,
              date: a.date,
              topic: a.topic,
              level: a.level,
              score: a.score,
              result: a.result
            })));
          }
          setViewState(ViewState.APP);
        } catch (err) {
          console.error("Firestore user hydration failed:", err);
        }
      },
      async () => {
        // Fallback or not Google authenticated, check offline local storage user
        const lastUserEmail = localStorage.getItem('gapcrusher_last_user');
        if (lastUserEmail) {
          // If they were a guest user, recover their guest profile and audits directly from Firestore!
          if (lastUserEmail.startsWith('gap_') && lastUserEmail.endsWith('@gapcrusher.local')) {
            const parts = lastUserEmail.replace('gap_', '').replace('@gapcrusher.local', '').split('_');
            const name = parts[0];
            const age = parseInt(parts[1] || '25', 10);
            const activeUid = `guest_${name}_${age}`;
            
            try {
              const profile = await fetchUserProfile(activeUid);
              if (profile) {
                setCurrentUser({
                  uid: activeUid,
                  name: profile.name,
                  email: profile.email,
                  age: profile.age,
                  role: profile.role,
                  isPro: profile.isPro
                });
                
                const audits = await fetchAuditSessions(activeUid);
                if (audits && audits.length > 0) {
                  setHistory(audits.map(a => ({
                    id: a.id,
                    date: a.date,
                    topic: a.topic,
                    level: a.level,
                    score: a.score,
                    result: a.result
                  })));
                }
                setViewState(ViewState.APP);
                return;
              }
            } catch (err) {
              console.error("Failed to restore guest session from cloud:", err);
            }
          }

          const savedUsers = JSON.parse(localStorage.getItem('gapcrusher_users') || '{}');
          const user = savedUsers[lastUserEmail];
          if (user) {
            setCurrentUser({ name: user.name, email: user.email, isPro: user.isPro || false, role: user.role || 'everyone' });
            setViewState(ViewState.APP);
          }
        }
      }
    );

    // 2. Load Local History fallback
    const savedHistory = localStorage.getItem('gapcrusher_history');
    if (savedHistory) setHistory(JSON.parse(savedHistory));
    
    const savedTheme = localStorage.getItem('gapcrusher_theme') as 'dark' | 'light';
    if (savedTheme) {
      setTheme(savedTheme);
      document.documentElement.classList.toggle('dark', savedTheme === 'dark');
    } else {
      document.documentElement.classList.add('dark');
    }

    return () => {
      unsubscribe();
    };
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    localStorage.setItem('gapcrusher_theme', newTheme);
    document.documentElement.classList.toggle('dark', newTheme === 'dark');
  };
  
  const saveHistory = async (newEntry: HistoryEntry) => {
    const updatedHistory = [newEntry, ...history];
    setHistory(updatedHistory);
    localStorage.setItem('gapcrusher_history', JSON.stringify(updatedHistory));

    const activeUid = currentUser?.uid || auth.currentUser?.uid;
    if (activeUid) {
      try {
        await saveAuditSession(activeUid, {
          id: newEntry.id,
          date: newEntry.date,
          topic: newEntry.topic,
          level: newEntry.level,
          score: newEntry.score,
          targetAudience: role,
          result: newEntry.result
        });
      } catch (err) {
        console.error("Failed to save audit session to cloud:", err);
      }
    }
  };
  
  const handleLogin = async (user: UserProfile) => {
    setCurrentUser(user);
    localStorage.setItem('gapcrusher_last_user', user.email);

    const activeUid = user.uid || auth.currentUser?.uid;
    if (activeUid) {
      try {
        let profile = await fetchUserProfile(activeUid);
        if (!profile) {
          profile = {
            name: user.name,
            email: user.email,
            age: user.age,
            role: user.role || 'everyone',
            isPro: user.isPro || false
          };
          await saveUserProfile(activeUid, profile);
        }
        setCurrentUser({
          uid: activeUid,
          name: profile.name,
          email: profile.email,
          age: profile.age,
          role: profile.role,
          isPro: profile.isPro
        });

        const audits = await fetchAuditSessions(activeUid);
        if (audits && audits.length > 0) {
          setHistory(audits.map(a => ({
            id: a.id,
            date: a.date,
            topic: a.topic,
            level: a.level,
            score: a.score,
            result: a.result
          })));
        }
      } catch (err) {
        console.error("Failed to update user profile on database login:", err);
      }
    }
    setViewState(ViewState.APP);
  };

  const handleLogout = async () => {
    try {
      await firebaseLogout();
    } catch (err) {
      console.error("Firebase Auth logout failed:", err);
    }
    setCurrentUser(null);
    localStorage.removeItem('gapcrusher_last_user');
    setViewState(ViewState.LANDING);
    handleReset();
  };

  const handleStart = async (selectedTopic: string, selectedLevel: number, selectedRole: string) => {
    setTopic(selectedTopic);
    setLevel(selectedLevel);
    setRole(selectedRole);
    setAppState(AppState.GENERATING_QUESTIONS);
    setErrorMsg('');
    try {
      const generatedQuestions = await generateQuestions(selectedTopic, selectedLevel, selectedRole);
      setQuestions(generatedQuestions);
      setAppState(AppState.QUIZ);
    } catch (error: any) {
      setErrorMsg(error.message || "Failed to generate questions.");
      setAppState(AppState.IDLE);
    }
  };

  const handleQuizComplete = async (answers: string[]) => {
    setAppState(AppState.ANALYZING);
    try {
      const result = await analyzePerformance(topic, level, questions, answers, role);
      setAnalysisResult(result);
      setAppState(AppState.RESULTS);
      saveHistory({ id: Date.now().toString(), date: new Date().toISOString(), topic, level, score: result.competenceScore, result });
    } catch (error: any) {
      setErrorMsg(error.message || "Analysis failed.");
      setAppState(AppState.IDLE);
    }
  };

  const handleReset = () => {
    setAppState(AppState.IDLE);
    setTopic('');
    setLevel(5);
    setQuestions([]);
    setAnalysisResult(null);
    setErrorMsg('');
  };

  const handleEnterApp = () => {
    currentUser ? setViewState(ViewState.APP) : setViewState(ViewState.AUTH);
  };
  
  const handleBack = () => {
    if (appState === AppState.RESULTS || appState === AppState.QUIZ) {
      if (window.confirm("Abort current session? Progress will be lost.")) handleReset();
    } else {
      setViewState(ViewState.APP);
      handleReset();
    }
  };
  
  const renderContent = () => {
    switch(viewState) {
      case ViewState.AUTH: return <AuthView onLogin={handleLogin} onAdminClick={() => setViewState(ViewState.ADMIN)} />;
      case ViewState.HISTORY: return <HistoryView history={history} onSelect={(entry) => { setAnalysisResult(entry.result); setTopic(entry.topic); setAppState(AppState.RESULTS); setViewState(ViewState.APP); }} />;
      case ViewState.PROFILE: return <ProfileView history={history} user={currentUser} />;
      case ViewState.SETTINGS: return <SettingsView onClearHistory={() => { setHistory([]); localStorage.removeItem('gapcrusher_history'); }} onNavigate={setViewState} />;
      case ViewState.ADMIN: return <AdminView onBack={() => setViewState(ViewState.SETTINGS)} />;
      case ViewState.APP:
      default:
        switch(appState) {
          case AppState.GENERATING_QUESTIONS: return <LoadingScreen message="Constructing Assessment" subMessage={`Calibrating for ${topic} at Level ${level}...`} />;
          case AppState.QUIZ: return <QuizView questions={questions} onComplete={handleQuizComplete} topic={topic} />;
          case AppState.ANALYZING: return <LoadingScreen message="Analyzing Responses" subMessage="Identifying gaps, contradictions, and fluff..." />;
          case AppState.RESULTS: return analysisResult && (
            <ResultsView 
              result={analysisResult} 
              onReset={handleReset} 
              topic={topic} 
              role={role} 
              user={currentUser} 
              onUpgradeSuccess={() => currentUser && setCurrentUser({ ...currentUser, isPro: true })} 
            />
          );
          case AppState.IDLE: 
          default:
            // FIX: This comparison is always false because of TypeScript's type narrowing within the switch case.
            // The `isGenerating` prop is effectively unused because the app transitions to a `LoadingScreen` component
            // when `appState` is `GENERATING_QUESTIONS`. Setting this to `false` resolves the error and maintains behavior.
            return <Onboarding onStart={handleStart} isGenerating={false} />;
        }
    }
  };

  if (viewState === ViewState.LANDING) return <LandingPage onEnter={handleEnterApp} />;

  return (
    <div className="min-h-screen flex flex-col font-sans">
      <header className="w-full border-b border-zinc-200 dark:border-zinc-800 p-4 flex justify-between items-center bg-zinc-50/80 dark:bg-zinc-950/80 backdrop-blur sticky top-0 z-50 transition-colors">
        <div className="flex items-center gap-2">
          {(viewState !== ViewState.APP || appState !== AppState.IDLE) && (
            <button onClick={handleBack} className="p-2 rounded-full hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500"><ChevronLeft className="w-5 h-5" /></button>
          )}
          <div className="font-black tracking-tighter text-lg flex items-center gap-2 cursor-pointer" onClick={() => { setViewState(ViewState.APP); handleReset(); }}>
             <div className="w-3 h-3 bg-red-600 rounded-sm shadow-[0_0_10px_rgba(220,38,38,0.5)]"></div>GAPCRUSHER
          </div>
        </div>
        
        {currentUser && (
          <nav className="hidden md:flex items-center gap-6 text-sm font-bold text-zinc-500 font-mono">
             <button onClick={() => setViewState(ViewState.APP)} className={`hover:text-red-500 transition-colors ${viewState === ViewState.APP ? 'text-zinc-900 dark:text-white' : ''}`}>ASSESS</button>
             <button onClick={() => setViewState(ViewState.HISTORY)} className={`hover:text-red-500 transition-colors ${viewState === ViewState.HISTORY ? 'text-zinc-900 dark:text-white' : ''}`}>LOGS</button>
             <button onClick={() => setViewState(ViewState.PROFILE)} className={`hover:text-red-500 transition-colors ${viewState === ViewState.PROFILE ? 'text-zinc-900 dark:text-white' : ''}`}>PROFILE</button>
             <button onClick={() => setViewState(ViewState.SETTINGS)} className={`hover:text-red-500 transition-colors ${viewState === ViewState.SETTINGS ? 'text-zinc-900 dark:text-white' : ''}`}>SYSTEM</button>
             <button onClick={handleLogout} className="hover:text-red-500 transition-colors">EXIT</button>
          </nav>
        )}

        <div className="flex items-center gap-2">
          <button onClick={toggleTheme} className="p-2 rounded-full hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500">
            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
        </div>
      </header>

      <main className="flex-grow container mx-auto px-4 py-8 md:py-12 flex flex-col relative">{renderContent()}</main>
      
      {currentUser && (
        <footer className="md:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-zinc-950 border-t border-zinc-200 dark:border-zinc-800 grid grid-cols-5 p-1 z-50">
          <button onClick={() => setViewState(ViewState.APP)} className={`flex flex-col items-center p-2 rounded ${viewState === ViewState.APP ? 'text-red-600' : 'text-zinc-500'}`}><LayoutDashboard className="w-5 h-5 mb-1" /><span className="text-[10px] font-bold uppercase">Test</span></button>
          <button onClick={() => setViewState(ViewState.HISTORY)} className={`flex flex-col items-center p-2 rounded ${viewState === ViewState.HISTORY ? 'text-red-600' : 'text-zinc-500'}`}><History className="w-5 h-5 mb-1" /><span className="text-[10px] font-bold uppercase">Logs</span></button>
          <button onClick={() => setViewState(ViewState.PROFILE)} className={`flex flex-col items-center p-2 rounded ${viewState === ViewState.PROFILE ? 'text-red-600' : 'text-zinc-500'}`}><User className="w-5 h-5 mb-1" /><span className="text-[10px] font-bold uppercase">Profile</span></button>
          <button onClick={() => setViewState(ViewState.SETTINGS)} className={`flex flex-col items-center p-2 rounded ${viewState === ViewState.SETTINGS ? 'text-red-600' : 'text-zinc-500'}`}><Settings className="w-5 h-5 mb-1" /><span className="text-[10px] font-bold uppercase">Cfg</span></button>
          <button onClick={handleLogout} className={`flex flex-col items-center p-2 rounded text-zinc-500`}><LogOut className="w-5 h-5 mb-1" /><span className="text-[10px] font-bold uppercase">Exit</span></button>
        </footer>
      )}
      
      <footer className="w-full py-6 text-center text-xs text-zinc-500 font-mono mt-auto pb-20 md:pb-6">
        <p className="font-bold">Powered by MAARA STUDIO</p>
      </footer>
      
      {currentUser && viewState === ViewState.APP && appState !== AppState.QUIZ && <AITutor topic={topic || undefined} />}
    </div>
  );
};

export default App;