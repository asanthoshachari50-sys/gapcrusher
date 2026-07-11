import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, Users, Database, Trash2, Lock, Unlock, Key, Ban, CheckCircle, 
  ChevronDown, ChevronUp, Calendar, Award, BookOpen, FileText, RefreshCw, 
  Search, AlertTriangle, UserCheck
} from 'lucide-react';
import { 
  fetchAllUsersFromFirestore, 
  banUserInFirestore, 
  deleteUserInFirestore, 
  fetchAuditSessions 
} from '../firebase';

interface AdminViewProps {
  onBack: () => void;
}

const AdminView: React.FC<AdminViewProps> = ({ onBack }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Expanded user details state
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);
  const [userAudits, setUserAudits] = useState<Record<string, any[]>>({});
  const [loadingAudits, setLoadingAudits] = useState<Record<string, boolean>>({});

  const ADMIN_PASSWORD = "Santhosh@321";

  // Load registered users directory
  const loadUsersData = async () => {
    setLoading(true);
    try {
      const data = await fetchAllUsersFromFirestore();
      setUsers(data);
    } catch (err) {
      console.error("Error loading admin users:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadUsersData();
    }
  }, [isAuthenticated]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === ADMIN_PASSWORD) {
      setIsAuthenticated(true);
      setError('');
    } else {
      setError('ACCESS DENIED: Invalid Administrative Credentials');
    }
  };

  const deleteUser = async (user: any) => {
    if (window.confirm(`Permanently delete user ${user.name} (${user.email})? This will wipe their profile.`)) {
      setUsers(prev => prev.filter(u => u.uid !== user.uid));
      await deleteUserInFirestore(user.uid);
      
      // Also update local storage
      try {
        const savedUsers = JSON.parse(localStorage.getItem('gapcrusher_users') || '{}');
        delete savedUsers[user.email];
        localStorage.setItem('gapcrusher_users', JSON.stringify(savedUsers));
      } catch (lsErr) {}
    }
  };

  const toggleBan = async (user: any) => {
    const nextBanStatus = !user.isBanned;
    setUsers(prev => prev.map(u => u.uid === user.uid ? { ...u, isBanned: nextBanStatus } : u));
    await banUserInFirestore(user.uid, nextBanStatus);
    
    // Also update local storage
    try {
      const savedUsers = JSON.parse(localStorage.getItem('gapcrusher_users') || '{}');
      if (savedUsers[user.email]) {
        savedUsers[user.email].isBanned = nextBanStatus;
        localStorage.setItem('gapcrusher_users', JSON.stringify(savedUsers));
      }
    } catch (lsErr) {}
  };

  // On-demand loading of individual user audit histories (concurrency-safe / zero lag)
  const toggleExpandUser = async (userId: string) => {
    if (expandedUserId === userId) {
      setExpandedUserId(null);
      return;
    }
    setExpandedUserId(userId);
    
    if (!userAudits[userId]) {
      setLoadingAudits(prev => ({ ...prev, [userId]: true }));
      try {
        const audits = await fetchAuditSessions(userId);
        setUserAudits(prev => ({ ...prev, [userId]: audits }));
      } catch (err) {
        console.error("Failed to load user audits:", err);
      } finally {
        setLoadingAudits(prev => ({ ...prev, [userId]: false }));
      }
    }
  };

  // Filter users lists based on search query
  const filteredUsers = users.filter(user => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;
    return (
      (user.name && user.name.toLowerCase().includes(query)) ||
      (user.email && user.email.toLowerCase().includes(query)) ||
      (user.role && user.role.toLowerCase().includes(query))
    );
  });

  const bannedCount = users.filter(u => u.isBanned).length;

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto mt-20 animate-in fade-in zoom-in duration-500">
        <div className="bg-white dark:bg-zinc-900 border border-red-200 dark:border-red-900/50 rounded-xl p-8 shadow-2xl relative overflow-hidden transition-colors">
          <div className="absolute top-0 left-0 w-full h-1 bg-red-600"></div>
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 mb-4 text-red-600 dark:text-red-500 transition-colors">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-black text-zinc-900 dark:text-white uppercase tracking-widest transition-colors">Restricted Area</h2>
            <p className="text-zinc-500 text-xs font-mono mt-2">ADMINISTRATOR CLEARANCE REQUIRED</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 text-zinc-900 dark:text-white p-3 rounded text-center font-mono tracking-widest focus:border-red-600 outline-none transition-colors placeholder:text-zinc-400 placeholder:text-xs"
                placeholder="ENTER ADMINISTRATIVE PASSCODE"
                autoFocus
              />
            </div>
            
            {error && (
              <p className="text-red-500 text-xs font-bold font-mono text-center animate-pulse">{error}</p>
            )}

            <button
              type="submit"
              className="w-full bg-zinc-900 dark:bg-zinc-100 hover:bg-black dark:hover:bg-white text-white dark:text-black font-bold py-3 rounded uppercase tracking-widest flex items-center justify-center gap-2 transition-transform hover:scale-[1.02] cursor-pointer"
            >
              <Unlock className="w-4 h-4" />
              Authenticate
            </button>
          </form>

          <button onClick={onBack} className="w-full mt-6 text-zinc-500 hover:text-zinc-800 dark:text-zinc-650 dark:hover:text-zinc-400 text-xs uppercase tracking-wider font-mono transition-colors">
            Cancel Access
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
        <div>
           <h1 className="text-2xl font-black text-zinc-900 dark:text-white uppercase tracking-tighter flex items-center gap-3 transition-colors">
            <Lock className="w-6 h-6 text-red-600" />
            Admin Console
          </h1>
          <p className="text-zinc-500 font-mono text-xs">SYSTEM ROOT ACCESS GRANTED</p>
        </div>
        <button 
          onClick={onBack} 
          className="text-xs font-mono font-bold uppercase text-zinc-500 hover:text-black dark:text-zinc-400 dark:hover:text-white border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 rounded transition-colors bg-white dark:bg-zinc-900 cursor-pointer"
        >
          Exit Console
        </button>
      </div>

      {/* System Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 rounded-xl transition-colors shadow-sm">
          <div className="flex items-center gap-2 mb-3 text-zinc-400 uppercase text-[10px] font-black tracking-widest">
            <Users className="w-3.5 h-3.5 text-zinc-400" />
            Roster Base
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-zinc-900 dark:text-white">{users.length}</span>
            <span className="text-zinc-500 text-xs font-mono">registered users</span>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 rounded-xl transition-colors shadow-sm">
          <div className="flex items-center gap-2 mb-3 text-zinc-400 uppercase text-[10px] font-black tracking-widest">
            <ShieldAlert className="w-3.5 h-3.5 text-red-500" />
            Enforcement
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-red-600 dark:text-red-500">{bannedCount}</span>
            <span className="text-zinc-500 text-xs font-mono">banned accounts</span>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 rounded-xl transition-colors shadow-sm">
          <div className="flex items-center gap-2 mb-3 text-zinc-400 uppercase text-[10px] font-black tracking-widest">
            <Database className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
            Infrastructure Status
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-bold text-emerald-500">ACTIVE</span>
            <span className="text-zinc-400 dark:text-zinc-600 text-xs font-mono ml-1">| Load-Balanced</span>
          </div>
        </div>
      </div>

      {/* Directory Controls & Search */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden transition-colors shadow-sm">
        <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-red-600" />
            <h3 className="font-black text-zinc-900 dark:text-white text-xs uppercase tracking-widest">Registered Directory</h3>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-white pl-9 pr-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs outline-none focus:border-red-600 transition-all font-mono"
              placeholder="Search by Name/Email/Role..."
            />
          </div>
        </div>
        
        <div className="divide-y divide-zinc-200 dark:divide-zinc-800 transition-colors">
          {loading ? (
            <div className="p-12 text-center text-zinc-500 flex flex-col items-center justify-center gap-3">
              <RefreshCw className="w-6 h-6 animate-spin text-red-600" />
              <span className="font-mono text-xs">Accessing regional Firestore replicas...</span>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="p-8 text-center text-zinc-500 italic font-mono text-xs">No registered candidates matching search query.</div>
          ) : (
            filteredUsers.map((user: any, idx) => {
              const isExpanded = expandedUserId === user.uid;
              const audits = userAudits[user.uid] || [];
              const isLoadingUserAudits = loadingAudits[user.uid];

              return (
                <div 
                  key={user.uid || idx} 
                  className={`transition-colors border-l-4 ${
                    user.isBanned 
                      ? 'bg-red-50/50 dark:bg-red-950/10 border-red-600' 
                      : 'border-transparent hover:bg-zinc-50/55 dark:hover:bg-zinc-900/40'
                  }`}
                >
                  {/* User Entry Header Row */}
                  <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div 
                      onClick={() => toggleExpandUser(user.uid)}
                      className="cursor-pointer flex-1 min-w-0"
                    >
                      <div className="flex items-center gap-2 flex-wrap">
                         <span className={`font-black text-sm uppercase tracking-tight transition-colors ${user.isBanned ? 'text-red-600 dark:text-red-500 line-through' : 'text-zinc-800 dark:text-zinc-100'}`}>
                           {user.name}
                         </span>
                         <span className="text-[9px] font-mono font-bold uppercase bg-zinc-100 dark:bg-zinc-800 text-zinc-500 px-1.5 py-0.5 rounded-md border border-zinc-200 dark:border-zinc-700">
                           {user.role}
                         </span>
                         {user.age && (
                           <span className="text-[9px] font-mono font-bold uppercase bg-zinc-100 dark:bg-zinc-800 text-zinc-500 px-1.5 py-0.5 rounded-md border border-zinc-200 dark:border-zinc-700">
                             Age: {user.age}
                           </span>
                         )}
                         {user.isBanned && (
                           <span className="text-[9px] font-black bg-red-600 text-white px-1.5 py-0.5 rounded-md uppercase tracking-wider">BANNED</span>
                         )}
                      </div>
                      <div className="text-xs font-mono text-zinc-400 dark:text-zinc-500 mt-1 flex items-center gap-1">
                        <span>{user.email}</span>
                        <span>•</span>
                        <span className="text-[10px] text-red-500 hover:underline flex items-center gap-0.5">
                          {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                          {isExpanded ? 'Collapse Reports' : 'View Audit History'}
                        </span>
                      </div>
                    </div>
                    
                    {/* Entry Action Controls */}
                    <div className="flex items-center gap-2 self-start sm:self-auto">
                      <button
                        type="button"
                        onClick={() => toggleBan(user)}
                        className={`p-2 rounded-lg border transition-all cursor-pointer ${
                          user.isBanned 
                            ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-950/60 border-emerald-200 dark:border-emerald-900/50' 
                            : 'bg-yellow-50 dark:bg-yellow-950/20 text-yellow-600 hover:bg-yellow-100 dark:hover:bg-yellow-950/40 dark:hover:text-yellow-400 border-yellow-200 dark:border-yellow-900/50'
                        }`}
                        title={user.isBanned ? "Pardon/Revoke Ban" : "Ban User Account"}
                      >
                        {user.isBanned ? <CheckCircle className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                      </button>
                      
                      <button 
                        type="button"
                        onClick={() => deleteUser(user)}
                        className="p-2 text-zinc-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 border border-zinc-200 dark:border-zinc-800 hover:border-red-200 dark:hover:border-red-900/50 rounded-lg transition-all cursor-pointer"
                        title="Delete User profile and database entries"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Expanded Audit Histories Section (On-Demand Loading) */}
                  {isExpanded && (
                    <div className="px-6 pb-5 pt-1 bg-zinc-50/50 dark:bg-zinc-950/40 border-t border-zinc-100 dark:border-zinc-850 animate-in fade-in slide-in-from-top-1 duration-300">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] font-black tracking-wider uppercase font-mono text-zinc-400 flex items-center gap-1">
                          <BookOpen className="w-3.5 h-3.5 text-zinc-500" />
                          Knowledge Gap Assessment History
                        </span>
                        {isLoadingUserAudits && <RefreshCw className="w-3 h-3 animate-spin text-red-500" />}
                      </div>

                      {isLoadingUserAudits ? (
                        <div className="py-6 text-center text-xs font-mono text-zinc-400 flex items-center justify-center gap-2">
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          Fetching historical gap assessments...
                        </div>
                      ) : audits.length === 0 ? (
                        <div className="py-4 text-center text-xs font-mono text-zinc-500 italic bg-white dark:bg-zinc-900 rounded-lg border border-zinc-100 dark:border-zinc-800">
                          No assessment reports recorded for this user.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {audits.map((audit: any, aIdx: number) => (
                            <div 
                              key={audit.id || aIdx} 
                              className="bg-white dark:bg-zinc-900 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
                            >
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-2 mb-2.5">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-black text-zinc-800 dark:text-zinc-200 uppercase tracking-tight">
                                    {audit.topic}
                                  </span>
                                  <span className="text-[9px] font-mono bg-zinc-50 dark:bg-zinc-950 text-zinc-400 dark:text-zinc-500 px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-800 uppercase">
                                    Level {audit.level}
                                  </span>
                                </div>
                                <div className="text-[10px] font-mono text-zinc-400 flex items-center gap-1">
                                  <Calendar className="w-3 h-3" />
                                  {audit.date ? new Date(audit.date).toLocaleDateString() : 'N/A'}
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                                <div className="sm:col-span-4 flex items-center gap-3">
                                  <div className="relative flex items-center justify-center w-12 h-12 rounded-full bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900">
                                    <span className="text-sm font-black text-red-600 dark:text-red-500">{audit.score}%</span>
                                  </div>
                                  <div>
                                    <p className="text-[9px] font-mono text-zinc-400 uppercase tracking-widest leading-none">Competence</p>
                                    <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200 mt-1 uppercase">
                                      {audit.score >= 80 ? 'Master' : audit.score >= 50 ? 'Intermediate' : 'Critical Risk'}
                                    </p>
                                  </div>
                                </div>

                                <div className="sm:col-span-8">
                                  {audit.result && audit.result.bluntFeedback && (
                                    <div className="bg-zinc-50 dark:bg-zinc-950 p-2.5 rounded-lg border border-zinc-200/60 dark:border-zinc-800/60 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400 italic font-mono">
                                      "{audit.result.bluntFeedback.slice(0, 160)}..."
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminView;
