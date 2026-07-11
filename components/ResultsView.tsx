import React, { useState, useEffect } from 'react';
import type { AnalysisResult, QuestionAnalysis, UserProfile } from '../types';
import { 
  ChevronDown, Check, X, Target, Zap, BookOpen, AlertTriangle, Award, Mail, 
  Lock, CreditCard, QrCode, CheckCircle2, RefreshCw, Send, ShieldAlert, FileText,
  Volume2, VolumeX, Play, Pause, Square, Globe
} from 'lucide-react';
import { getAccessToken, auth, saveUserProfile } from '../firebase';
import { generateAuditScripts } from '../services/gemini';

const QuestionDetail: React.FC<{ detail: QuestionAnalysis, index: number }> = ({ detail, index }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="border-b border-zinc-200 dark:border-zinc-800 last:border-b-0 transition-colors">
      <button 
        className="w-full flex justify-between items-center p-4 text-left"
        onClick={() => setIsOpen(!isOpen)}
        id={`q-btn-${index}`}
      >
        <span className="font-bold text-zinc-800 dark:text-zinc-200 text-sm md:text-base">
          Question {index + 1}: <span className="font-normal text-zinc-600 dark:text-zinc-400">{detail.question}</span>
        </span>
        <ChevronDown className={`w-5 h-5 text-zinc-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      {isOpen && (
        <div className="px-4 pb-4 space-y-4 animate-in fade-in duration-300">
          <div>
            <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Your Answer</h4>
            <p className="bg-zinc-100 dark:bg-zinc-800/50 p-3 rounded text-sm font-mono italic text-zinc-800 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800">
              "{detail.userAnswer || 'No answer provided'}"
            </p>
          </div>
          <div>
            <h4 className="text-xs font-bold text-red-500 uppercase tracking-wider mb-1">Critique</h4>
            <p className="text-sm text-zinc-700 dark:text-zinc-300 bg-red-50/20 dark:bg-red-950/10 p-3 rounded border border-red-200/20">{detail.critique}</p>
          </div>
          <div>
            <h4 className="text-xs font-bold text-emerald-500 uppercase tracking-wider mb-1">Model Answer</h4>
            <p className="text-sm text-zinc-700 dark:text-zinc-300 bg-emerald-50/20 dark:bg-emerald-950/10 p-3 rounded border border-emerald-200/20">{detail.modelAnswer}</p>
          </div>
        </div>
      )}
    </div>
  );
};

interface ResultsViewProps {
  result: AnalysisResult;
  onReset: () => void;
  topic: string;
  role: string;
  user: UserProfile | null;
  onUpgradeSuccess: () => void;
}

const ResultsView: React.FC<ResultsViewProps> = ({ result, onReset, topic, role, user, onUpgradeSuccess }) => {
  const { competenceScore, bluntFeedback, criticalMissingKnowledge, misconceptions, fixPlan, questionDetails } = result;

  // Gmail sharing states
  const [isMailModalOpen, setIsMailModalOpen] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState(user?.email || '');
  const [isSendingMail, setIsSendingMail] = useState(false);
  const [mailStatus, setMailStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [mailError, setMailError] = useState('');

  // Voice note state managers
  const [voiceScript, setVoiceScript] = useState<string | null>(null);
  const [isGeneratingSpeech, setIsGeneratingSpeech] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speechSpeed, setSpeechSpeed] = useState(1);

  useEffect(() => {
    const fetchScripts = async () => {
      setIsGeneratingSpeech(true);
      try {
        const scripts = await generateAuditScripts(
          topic,
          competenceScore,
          bluntFeedback,
          criticalMissingKnowledge,
          misconceptions
        );
        setVoiceScript(scripts.english);
      } catch (err) {
        console.error("Speech script generation error:", err);
      } finally {
        setIsGeneratingSpeech(false);
      }
    };
    fetchScripts();
    
    return () => {
      window.speechSynthesis.cancel();
    };
  }, [topic, competenceScore, bluntFeedback]);

  const handlePlayVoice = () => {
    if (!voiceScript) return;
    
    if (isPlaying) {
      window.speechSynthesis.pause();
      setIsPlaying(false);
      return;
    }
    
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      setIsPlaying(true);
      return;
    }
    
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(voiceScript);
    utterance.lang = 'en-US';
    utterance.rate = speechSpeed;
    
    utterance.onend = () => {
      setIsPlaying(false);
    };
    utterance.onerror = () => {
      setIsPlaying(false);
    };
    
    setIsPlaying(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleStopVoice = () => {
    window.speechSynthesis.cancel();
    setIsPlaying(false);
  };

  // Payment states
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card'>('upi');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [cardNo, setCardNo] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  // Certificate state
  const [showCertificate, setShowCertificate] = useState(false);

  const getScoreColor = (score: number) => {
    if (score < 40) return 'text-red-500 border-red-500/30 bg-red-500/5';
    if (score < 75) return 'text-yellow-500 border-yellow-500/30 bg-yellow-500/5';
    return 'text-emerald-500 border-emerald-500/30 bg-emerald-500/5';
  };

  const handleSendGmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setMailError('');
    setMailStatus('idle');

    // Workspace guidelines mandate explicit confirmation.
    const confirmed = window.confirm(
      `CONFIRM GMAIL OPERATION:\nAre you sure you want to send this highly formatted GapCrusher audit report to "${recipientEmail}" using your logged-in Google Account?`
    );
    if (!confirmed) return;

    setIsSendingMail(true);
    try {
      const token = await getAccessToken();
      if (!token) {
        throw new Error("Authentication token unavailable. Please re-authenticate via Google sign-in.");
      }

      const subject = `GapCrusher Audit Report: ${topic} (${competenceScore}% Competence)`;
      
      const emailHtml = `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e4e4e7; border-radius: 12px; background-color: #fafafa;">
          <div style="text-align: center; border-bottom: 2px solid #dc2626; padding-bottom: 15px; margin-bottom: 20px;">
            <h1 style="color: #18181b; margin: 0; font-size: 28px; letter-spacing: -0.05em;">GAP<span style="color: #dc2626;">CRUSHER</span></h1>
            <p style="color: #71717a; font-size: 12px; margin: 5px 0 0 0; font-family: monospace;">KNOWLEDGE GAP AUDIT REPORT</p>
          </div>
          
          <div style="margin-bottom: 20px;">
            <h2 style="color: #18181b; margin: 0 0 5px 0; font-size: 20px;">Topic: ${topic}</h2>
            <p style="color: #71717a; margin: 0; font-size: 14px;">Target Audience Role: <strong style="color: #dc2626; text-transform: uppercase;">${role}</strong></p>
          </div>

          <div style="background-color: #f4f4f5; padding: 20px; border-radius: 8px; text-align: center; margin-bottom: 25px; border: 1px solid #e4e4e7;">
            <p style="color: #71717a; font-size: 12px; text-transform: uppercase; font-weight: bold; margin: 0 0 5px 0; letter-spacing: 0.1em;">Competence Score</p>
            <h1 style="color: #dc2626; font-size: 54px; margin: 0; font-weight: 900;">${competenceScore}%</h1>
          </div>

          <div style="margin-bottom: 25px;">
            <h3 style="color: #dc2626; font-size: 14px; text-transform: uppercase; margin: 0 0 8px 0; letter-spacing: 0.05em;">Blunt Feedback</h3>
            <p style="color: #27272a; font-size: 15px; line-height: 1.6; font-style: italic; background-color: #fff; padding: 12px; border-left: 4px solid #dc2626; border-radius: 4px; margin: 0;">"${bluntFeedback}"</p>
          </div>

          <div style="margin-bottom: 25px;">
            <h3 style="color: #dc2626; font-size: 14px; text-transform: uppercase; margin: 0 0 8px 0; letter-spacing: 0.05em;">Critical Missing Knowledge</h3>
            <ul style="color: #27272a; font-size: 14px; line-height: 1.6; padding-left: 20px; margin: 0;">
              ${criticalMissingKnowledge.map(gap => `<li style="margin-bottom: 6px;">${gap}</li>`).join('')}
            </ul>
          </div>

          <div style="margin-bottom: 25px;">
            <h3 style="color: #d97706; font-size: 14px; text-transform: uppercase; margin: 0 0 8px 0; letter-spacing: 0.05em;">Misconceptions Detected</h3>
            <ul style="color: #27272a; font-size: 14px; line-height: 1.6; padding-left: 20px; margin: 0;">
              ${misconceptions.map(item => `<li style="margin-bottom: 6px; color: #b45309;">${item}</li>`).join('')}
            </ul>
          </div>

          <div style="margin-bottom: 25px; background-color: #f0fdf4; border: 1px solid #bbf7d0; padding: 15px; border-radius: 8px;">
            <h3 style="color: #15803d; font-size: 14px; text-transform: uppercase; margin: 0 0 8px 0; letter-spacing: 0.05em;">12-Hour Fix Plan</h3>
            <ol style="color: #14532d; font-size: 14px; line-height: 1.6; padding-left: 20px; margin: 0;">
              ${fixPlan.map(step => `<li style="margin-bottom: 6px;">${step}</li>`).join('')}
            </ol>
          </div>

          <div style="text-align: center; border-top: 1px solid #e4e4e7; padding-top: 15px; margin-top: 30px; color: #a1a1aa; font-size: 11px;">
            <p style="margin: 0; font-weight: bold; color: #71717a;">Powered by MAARA STUDIO</p>
            <p style="margin: 5px 0 0 0;">Sent via Gmail OAuth integration securely.</p>
          </div>
        </div>
      `;

      const mimeMessage = [
        `To: ${recipientEmail}`,
        `Subject: ${subject}`,
        'MIME-Version: 1.0',
        'Content-Type: text/html; charset=utf-8',
        '',
        emailHtml
      ].join('\r\n');

      const encodedMime = btoa(unescape(encodeURIComponent(mimeMessage)))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');

      const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ raw: encodedMime })
      });

      if (!response.ok) {
        const errDetails = await response.text();
        throw new Error(`Gmail API failure: ${errDetails}`);
      }

      setMailStatus('success');
    } catch (err: any) {
      console.error(err);
      setMailError(err.message || 'Failed to dispatch Gmail message.');
      setMailStatus('error');
    } finally {
      setIsSendingMail(false);
    }
  };

  const handleUpgradePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessingPayment(true);
    
    // Simulate secure transaction network hop
    setTimeout(async () => {
      try {
        if (auth.currentUser) {
          await saveUserProfile(auth.currentUser.uid, {
            name: user?.name || auth.currentUser.displayName || 'User',
            email: user?.email || auth.currentUser.email || '',
            role: role,
            isPro: true
          });
        }
        onUpgradeSuccess();
        setPaymentSuccess(true);
        setIsProcessingPayment(false);
      } catch (err) {
        console.error("Failed to persist premium tier state:", err);
        setIsProcessingPayment(false);
      }
    }, 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in relative pb-16">
      
      {/* Header with Title & Gmail Sharing button */}
      <header className="flex flex-col md:flex-row justify-between items-center border-b border-zinc-200 dark:border-zinc-800 pb-6 gap-4">
        <div className="text-center md:text-left">
          <p className="text-xs font-mono uppercase text-red-600 tracking-widest font-black">Audit Assessment Complete</p>
          <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-zinc-900 dark:text-white transition-colors">{topic}</h1>
          <p className="text-zinc-500 text-xs font-mono mt-1 uppercase">AUDITED FOR PROFILE: <span className="text-zinc-800 dark:text-zinc-200 font-bold">{role}</span></p>
        </div>
        
        {/* Workspace Gmail action trigger */}
        <button 
          onClick={() => setIsMailModalOpen(true)}
          className="flex items-center gap-2 bg-zinc-900 hover:bg-black dark:bg-zinc-800 dark:hover:bg-zinc-700 text-white text-xs font-mono font-bold py-3 px-5 rounded-lg border border-zinc-700 hover:scale-[1.01] transition-all uppercase tracking-wider"
          id="gmail-share-btn"
        >
          <Mail className="w-4 h-4 text-red-500 animate-pulse" />
          Dispatch via Gmail
        </button>
      </header>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className={`md:col-span-1 p-6 border rounded-xl text-center flex flex-col justify-center shadow-xl ${getScoreColor(competenceScore)}`}>
            <p className="text-xs font-bold uppercase tracking-widest opacity-70 mb-2">Competence Estimate</p>
            <p className="text-7xl font-black tracking-tighter">{competenceScore}<span className="text-4xl opacity-50">%</span></p>
        </div>
         <div className="md:col-span-2 p-6 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 rounded-xl flex items-center shadow-lg transition-colors">
            <div>
              <p className="text-xs font-bold text-red-600 uppercase tracking-wider mb-2 flex items-center gap-2"><Target className="w-4 h-4"/>Blunt AI Critique</p>
              <p className="font-bold text-base md:text-lg text-zinc-800 dark:text-zinc-200 leading-relaxed font-mono">"{bluntFeedback}"</p>
            </div>
        </div>
      </div>

      {/* AI Voice Explainer Panel */}
      <div className="p-6 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 rounded-2xl shadow-xl transition-all">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4 border-b border-zinc-100 dark:border-zinc-850 pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 text-[10px] font-bold font-mono px-2.5 py-1 rounded-full uppercase border border-red-200/20 mb-1.5">
              <Volume2 className="w-3.5 h-3.5 animate-pulse" />
              AI Speech Auditory Agent
            </div>
            <h3 className="text-lg font-black text-zinc-900 dark:text-white uppercase tracking-tight">Voice Explainer (Gaps & Strengths)</h3>
            <p className="text-zinc-500 text-xs font-mono">LATEST SYNTHESIZED VERIFICATION AUDIO NOTE</p>
          </div>
          
          <div className="flex items-center bg-zinc-100 dark:bg-zinc-950 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-850 self-end md:self-auto">
            <span className="text-[10px] font-bold font-mono text-zinc-500 uppercase flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-red-500" />
              English Only Mode
            </span>
          </div>
        </div>

        {isGeneratingSpeech ? (
          <div className="flex flex-col items-center justify-center py-8 space-y-3 font-mono text-xs text-zinc-500">
            <RefreshCw className="w-6 h-6 animate-spin text-red-600" />
            <span>AI generating customized auditory script in English...</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            {/* Visualizer and script reading section */}
            <div className="md:col-span-8 bg-zinc-50 dark:bg-zinc-950 p-4 rounded-xl border border-zinc-200 dark:border-zinc-850 flex flex-col justify-between h-36">
              <div className="text-zinc-700 dark:text-zinc-300 text-xs md:text-sm font-medium leading-relaxed overflow-y-auto max-h-20 italic">
                "{voiceScript ? voiceScript : 'Auditory scripts loaded. Click Play below.'}"
              </div>
              
              {/* Staggered visual equalizer wave animation */}
              <div className="flex items-end justify-center gap-1 h-6 mt-2">
                {[...Array(18)].map((_, i) => (
                  <div
                    key={i}
                    className={`w-1 rounded-full bg-red-600 transition-all duration-150 ${isPlaying ? 'animate-bounce' : 'opacity-30'}`}
                    style={{
                      height: isPlaying ? `${Math.floor(Math.random() * 100) + 10}%` : '4px',
                      animationDelay: `${i * 0.06}s`,
                      animationDuration: `${0.4 + (i % 3) * 0.1}s`
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Controls interface */}
            <div className="md:col-span-4 space-y-4">
              <div className="flex gap-2 justify-center md:justify-start">
                {/* Play/Pause Button */}
                <button
                  onClick={handlePlayVoice}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-black uppercase text-xs py-3.5 px-4 rounded-lg flex items-center justify-center gap-2 transition-all hover:scale-[1.02] shadow-lg shadow-red-600/10"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-4 h-4 fill-white" />
                      Pause AI Note
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-white" />
                      Play AI Note
                    </>
                  )}
                </button>

                {/* Stop Button */}
                <button
                  onClick={handleStopVoice}
                  disabled={!isPlaying}
                  className="px-4 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-750 text-zinc-800 dark:text-zinc-200 rounded-lg flex items-center justify-center transition-all disabled:opacity-40"
                >
                  <Square className="w-4 h-4 fill-current" />
                </button>
              </div>

              {/* Speech Speed Switcher */}
              <div className="flex items-center justify-between bg-zinc-50 dark:bg-zinc-950 p-2 rounded-lg border border-zinc-200 dark:border-zinc-850">
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono pl-1">Speech Speed:</span>
                <div className="flex gap-1">
                  {[1, 1.25, 1.5].map((speed) => (
                    <button
                      key={speed}
                      onClick={() => {
                        setSpeechSpeed(speed);
                        if (isPlaying) {
                          // Restart speech synthesis with new rate
                          window.speechSynthesis.cancel();
                          setTimeout(handlePlayVoice, 100);
                        }
                      }}
                      className={`px-2.5 py-1 text-[10px] font-bold font-mono rounded transition-all ${speechSpeed === speed ? 'bg-zinc-800 dark:bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-white'}`}
                    >
                      {speed}x
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* UPI / Premium INR Upgrade Banner */}
      {!user?.isPro ? (
        <div className="bg-gradient-to-r from-red-950/20 via-zinc-900/50 to-red-900/10 border-2 border-red-900/50 p-6 rounded-2xl flex flex-col md:flex-row justify-between items-center gap-6 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-red-600/5 rounded-full blur-2xl pointer-events-none"></div>
          <div className="space-y-2 text-center md:text-left">
            <div className="inline-flex items-center gap-1.5 bg-red-900/40 text-red-400 text-[10px] font-bold font-mono px-2.5 py-1 rounded-full uppercase border border-red-800/40">
              <Award className="w-3.5 h-3.5" />
              Verified Certificate Opportunity
            </div>
            <h3 className="text-lg md:text-xl font-black text-white uppercase tracking-tight">Unlock Certified MAARA STUDIO Audit Certificate</h3>
            <p className="text-zinc-400 text-xs md:text-sm max-w-xl">
              Gain official backing for your verified expertise with a high-contrast MAARA STUDIO Certificate, personalized 1-on-1 syllabus mapping, and permanent cloud log access.
            </p>
          </div>
          <div className="text-center md:text-right shrink-0">
            <p className="text-zinc-400 text-xs font-mono line-through">₹1,499 INR</p>
            <p className="text-3xl font-black text-white tracking-tight">₹499 <span className="text-xs text-red-500 font-mono">INR</span></p>
            <button 
              onClick={() => setIsPayModalOpen(true)}
              className="mt-3 bg-red-600 hover:bg-red-700 text-white font-bold text-xs py-3 px-6 rounded-lg uppercase tracking-wider shadow-[0_0_20px_rgba(220,38,38,0.4)] hover:scale-[1.02] active:scale-[0.98] transition-all"
              id="upgrade-pro-btn"
            >
              Get Certificate (₹499)
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-gradient-to-r from-emerald-950/20 to-zinc-900/30 border-2 border-emerald-900/40 p-6 rounded-2xl flex flex-col md:flex-row justify-between items-center gap-6 shadow-2xl">
          <div className="space-y-2 text-center md:text-left">
            <div className="inline-flex items-center gap-1.5 bg-emerald-950 text-emerald-400 text-xs font-bold font-mono px-3 py-1 rounded-full uppercase border border-emerald-800">
              <Award className="w-4 h-4" />
              MAARA STUDIO PRO MEMBER
            </div>
            <h3 className="text-xl font-black text-white uppercase tracking-tight">Your MAARA STUDIO Certificate is Unlocked!</h3>
            <p className="text-zinc-400 text-sm">
              You have verified this skill session. View or display your customized gold badge credential report now.
            </p>
          </div>
          <button 
            onClick={() => setShowCertificate(!showCertificate)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-3.5 px-6 rounded-lg uppercase tracking-wider transition-all"
            id="view-cert-btn"
          >
            {showCertificate ? 'Hide Certificate' : 'View Certificate'}
          </button>
        </div>
      )}

      {/* Interactive Certificate Showcase */}
      {showCertificate && user?.isPro && (
        <div className="p-8 border-4 border-double border-yellow-600/50 bg-zinc-950 text-white rounded-2xl shadow-2xl relative text-center max-w-2xl mx-auto space-y-6 animate-in zoom-in duration-300">
          <div className="absolute inset-0 border border-yellow-600/20 m-2 pointer-events-none"></div>
          
          <div className="flex justify-center">
            <Award className="w-16 h-16 text-yellow-500 animate-pulse" />
          </div>

          <div className="space-y-2">
            <p className="font-mono text-yellow-500 text-xs tracking-widest uppercase">MAARA STUDIO &bull; CERTIFICATE OF AUDIT</p>
            <h2 className="text-3xl font-serif font-black italic tracking-wide text-zinc-100">Credential of Competency</h2>
          </div>

          <div className="space-y-1">
            <p className="text-zinc-500 text-xs italic">This is proudly awarded to</p>
            <p className="text-2xl font-bold font-mono text-yellow-500 underline decoration-yellow-600/30 underline-offset-8 decoration-dashed">{user?.name || 'Valued Auditor'}</p>
          </div>

          <div className="max-w-md mx-auto text-sm text-zinc-400 leading-relaxed font-mono">
            for successfully executing a rigorous adaptive audit in <strong className="text-white uppercase">{topic}</strong> with a verified estimate of <strong className="text-yellow-400">{competenceScore}% Competence</strong> under the target role category of <strong className="text-white uppercase">{role}</strong>.
          </div>

          <div className="pt-6 border-t border-zinc-900 flex justify-between items-end text-left max-w-lg mx-auto font-mono text-[10px] text-zinc-500 uppercase">
            <div>
              <p>Verify ID: <span className="text-zinc-300">{Math.random().toString(36).substring(2, 10).toUpperCase()}</span></p>
              <p>System Version: <span className="text-zinc-300">GAP_CRUSHER v1.0</span></p>
            </div>
            <div className="text-right">
              <p className="font-bold text-zinc-400">MAARA STUDIO</p>
              <p className="text-[9px]">Santhosh &amp; Somu Board</p>
            </div>
          </div>
        </div>
      )}

      {/* Details Blocks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 rounded-xl shadow-lg transition-colors">
          <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4 flex items-center gap-2"><X className="w-4 h-4 text-red-500"/>Critical Gaps</h3>
          <ul className="space-y-3 text-sm text-zinc-800 dark:text-zinc-300">
            {criticalMissingKnowledge.map((gap, i) => (
              <li key={i} className="flex items-start gap-2 bg-zinc-50 dark:bg-zinc-950 p-2.5 rounded border border-zinc-200 dark:border-zinc-850">
                <span className="text-red-500 font-bold mt-0.5">&rarr;</span>
                <span>{gap}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="p-6 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 rounded-xl shadow-lg transition-colors">
          <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4 flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-yellow-500"/>Misconceptions</h3>
          <ul className="space-y-3 text-sm text-zinc-800 dark:text-zinc-300">
            {misconceptions.map((item, i) => (
              <li key={i} className="flex items-start gap-2 bg-zinc-50 dark:bg-zinc-950 p-2.5 rounded border border-zinc-200 dark:border-zinc-850">
                <span className="text-yellow-600 font-bold mt-0.5">&rarr;</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* 12-Hour Recovery Plan */}
      <div className="p-6 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 rounded-xl shadow-lg transition-colors">
        <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4 flex items-center gap-2"><Zap className="w-4 h-4 text-blue-500"/>12-Hour Fix Plan</h3>
        <ol className="space-y-3 text-sm font-mono text-zinc-800 dark:text-zinc-300">
          {fixPlan.map((step, i) => (
            <li key={i} className="flex gap-3 bg-blue-50/20 dark:bg-blue-950/5 p-3 rounded border border-blue-200/20">
              <span className="bg-red-600 text-white w-5 h-5 flex items-center justify-center rounded-full text-xs font-black shrink-0">{i + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* Question Breakdown */}
      <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 rounded-xl shadow-lg overflow-hidden transition-colors">
        <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider p-4 bg-zinc-50 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-2">
          <BookOpen className="w-4 h-4"/>Detailed Question Evaluation
        </h3>
        <div>
          {questionDetails.map((detail, index) => <QuestionDetail key={index} detail={detail} index={index} />)}
        </div>
      </div>

      {/* Footer Controls */}
      <div className="text-center pt-4">
        <button 
          onClick={onReset} 
          className="bg-red-600 hover:bg-red-700 text-white font-bold py-3.5 px-10 rounded-lg shadow-xl hover:scale-105 transition-all uppercase tracking-widest text-sm"
          id="new-assess-btn"
        >
          New Assessment
        </button>
      </div>

      {/* WORKSPACE COMPLIANT GMAIL MODAL */}
      {isMailModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-300">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-md p-6 relative shadow-2xl">
            <button 
              onClick={() => { setIsMailModalOpen(false); setMailStatus('idle'); }}
              className="absolute top-4 right-4 text-zinc-500 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-4">
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-red-950/40 text-red-500 border border-red-900 mb-2">
                  <Mail className="w-6 h-6 animate-pulse" />
                </div>
                <h3 className="text-lg font-black text-white uppercase font-mono">Gmail API Dispatch</h3>
                <p className="text-zinc-400 text-xs">Authorize report transmittal securely via Google OAuth.</p>
              </div>

              {mailStatus === 'idle' ? (
                <form onSubmit={handleSendGmail} className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Recipient Address</label>
                    <input 
                      type="email"
                      value={recipientEmail}
                      onChange={(e) => setRecipientEmail(e.target.value)}
                      placeholder="recipient@domain.com"
                      required
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-red-600 font-mono"
                    />
                  </div>

                  <div className="p-3 bg-red-950/20 border border-red-900/50 rounded-lg text-[11px] text-red-400 font-mono flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      Workspace Compliance: Sending will trigger a single email transmission. No silent background activities will execute.
                    </span>
                  </div>

                  <button 
                    type="submit"
                    disabled={isSendingMail}
                    className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-lg text-xs uppercase tracking-widest shadow-lg flex items-center justify-center gap-2"
                  >
                    {isSendingMail ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        Dispatched Pending...
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        Send Secured Email
                      </>
                    )}
                  </button>
                </form>
              ) : mailStatus === 'success' ? (
                <div className="text-center py-6 space-y-4 animate-in zoom-in">
                  <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                  <div>
                    <h4 className="font-bold text-emerald-500 font-mono uppercase text-sm">Dispatched Successfully</h4>
                    <p className="text-zinc-400 text-xs mt-1">MIME report dispatched to {recipientEmail}.</p>
                  </div>
                  <button 
                    onClick={() => setIsMailModalOpen(false)}
                    className="bg-zinc-900 border border-zinc-850 text-white py-2 px-6 rounded text-xs uppercase"
                  >
                    Dismiss
                  </button>
                </div>
              ) : (
                <div className="text-center py-6 space-y-4 animate-in zoom-in">
                  <X className="w-12 h-12 text-red-500 mx-auto" />
                  <div>
                    <h4 className="font-bold text-red-500 font-mono uppercase text-sm">Dispatch Failed</h4>
                    <p className="text-zinc-400 text-xs mt-1">{mailError}</p>
                  </div>
                  <button 
                    onClick={() => setMailStatus('idle')}
                    className="bg-red-600 text-white py-2 px-6 rounded text-xs uppercase"
                  >
                    Retry
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* INTERACTIVE INR PREMIUM UPGRADE MODAL */}
      {isPayModalOpen && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-300">
          <div className="bg-zinc-950 border-2 border-red-900 rounded-2xl w-full max-w-md p-6 relative shadow-2xl">
            <button 
              onClick={() => { setIsPayModalOpen(false); setPaymentSuccess(false); }}
              className="absolute top-4 right-4 text-zinc-500 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-4">
              <div className="text-center">
                <h3 className="text-xl font-black text-white uppercase tracking-tight">MAARA STUDIO PAYMENT TERMINAL</h3>
                <p className="text-zinc-500 text-xs font-mono">SECURED TRANSACTION ENVELOPE</p>
              </div>

              {!paymentSuccess ? (
                <form onSubmit={handleUpgradePayment} className="space-y-4">
                  <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl text-center">
                    <p className="text-zinc-500 text-xs font-mono">UPGRADE TIER AMOUNT</p>
                    <p className="text-4xl font-black text-white tracking-tight">₹499.00 <span className="text-sm text-red-500 font-mono">INR</span></p>
                  </div>

                  {/* Payment Method Switcher */}
                  <div className="grid grid-cols-2 gap-2">
                    <button 
                      type="button"
                      onClick={() => setPaymentMethod('upi')}
                      className={`py-2 px-3 rounded-lg border text-xs font-bold font-mono uppercase flex items-center justify-center gap-1.5 ${paymentMethod === 'upi' ? 'bg-red-950/20 border-red-600 text-red-500' : 'border-zinc-800 text-zinc-400'}`}
                    >
                      <QrCode className="w-4 h-4" />
                      UPI (GPay / Paytm)
                    </button>
                    <button 
                      type="button"
                      onClick={() => setPaymentMethod('card')}
                      className={`py-2 px-3 rounded-lg border text-xs font-bold font-mono uppercase flex items-center justify-center gap-1.5 ${paymentMethod === 'card' ? 'bg-red-950/20 border-red-600 text-red-500' : 'border-zinc-800 text-zinc-400'}`}
                    >
                      <CreditCard className="w-4 h-4" />
                      Debit/Credit Card
                    </button>
                  </div>

                  {paymentMethod === 'upi' ? (
                    <div className="text-center py-4 bg-zinc-900/50 border border-zinc-900 rounded-xl space-y-3">
                      {/* Interactive Simulated QR Code block */}
                      <div className="w-32 h-32 bg-white p-2 mx-auto rounded border border-zinc-800 flex items-center justify-center shadow-lg">
                        <svg className="w-full h-full text-zinc-950" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M3 3h6v6H3V3zm2 2v2h2V5H5zm8-2h6v6h-6V3zm2 2v2h2V5h-2zM3 13h6v6H3v-6zm2 2v2h2v-2H5zm13-2h4v2h-4v-2zm-2 2h2v4h-2v-4zm4 2h2v2h-2v-2zm-4 2h2v2h-2v-2zm4-6h2v2h-2v-2zm-6-2h2v2h-2v-2zm0 6h2v2h-2v-2zm2-2h2v2h-2v-2z" />
                        </svg>
                      </div>
                      <p className="text-[10px] text-zinc-500 font-mono">Scan code via GPay, PhonePe, or BHIM UPI apps</p>
                    </div>
                  ) : (
                    <div className="space-y-3 animate-in fade-in duration-300 text-left">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Cardholder Name</label>
                        <input 
                          type="text" 
                          required 
                          defaultValue={user?.name || ''} 
                          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-xs text-white focus:outline-none" 
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Card Number</label>
                        <div className="relative">
                          <CreditCard className="absolute left-3 top-3 w-4 h-4 text-zinc-600" />
                          <input 
                            type="text" 
                            required 
                            placeholder="4111 2222 3333 4444" 
                            value={cardNo} 
                            onChange={(e) => setCardNo(e.target.value.replace(/\D/g,'').substring(0,16))}
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-10 pr-3 py-3 text-xs text-white focus:outline-none font-mono" 
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Expiry MM/YY</label>
                          <input 
                            type="text" 
                            required 
                            placeholder="12/28" 
                            value={cardExpiry}
                            onChange={(e) => setCardExpiry(e.target.value.substring(0,5))}
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-xs text-white focus:outline-none font-mono" 
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">CVV</label>
                          <input 
                            type="password" 
                            required 
                            placeholder="***" 
                            value={cardCvv}
                            onChange={(e) => setCardCvv(e.target.value.replace(/\D/g,'').substring(0,3))}
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-xs text-white focus:outline-none font-mono" 
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-zinc-500 bg-zinc-900/30 p-2.5 rounded border border-zinc-800/50 text-[10px] font-mono leading-tight">
                    <Lock className="w-3.5 h-3.5 shrink-0 text-red-600" />
                    <span>UPI/Card transmission is executed under safe sandbox simulation.</span>
                  </div>

                  <button 
                    type="submit"
                    disabled={isProcessingPayment}
                    className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3.5 rounded-lg text-xs uppercase tracking-widest shadow-xl flex items-center justify-center gap-2"
                  >
                    {isProcessingPayment ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        Securing Sandbox Gateway...
                      </>
                    ) : (
                      <span>Execute Sandbox Payment (₹499)</span>
                    )}
                  </button>
                </form>
              ) : (
                <div className="text-center py-6 space-y-4 animate-in zoom-in">
                  <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto animate-bounce" />
                  <div>
                    <h4 className="font-bold text-emerald-500 font-mono uppercase text-base">Payment Authorized</h4>
                    <p className="text-zinc-400 text-xs mt-1">PRO Membership active under account {user?.email}.</p>
                  </div>
                  <button 
                    onClick={() => { setIsPayModalOpen(false); setPaymentSuccess(false); }}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-8 rounded text-xs uppercase"
                  >
                    View Credential
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default ResultsView;
