

export enum AppState {
  IDLE = 'IDLE',
  GENERATING_QUESTIONS = 'GENERATING_QUESTIONS',
  QUIZ = 'QUIZ',
  ANALYZING = 'ANALYZING',
  RESULTS = 'RESULTS'
}

export enum ViewState {
  LANDING = 'LANDING',
  AUTH = 'AUTH',
  APP = 'APP',
  PROFILE = 'PROFILE',
  HISTORY = 'HISTORY',
  SETTINGS = 'SETTINGS',
  ADMIN = 'ADMIN'
}

export interface QuestionAnalysis {
  question: string;
  userAnswer: string;
  critique: string;
  modelAnswer: string;
}

export interface AnalysisResult {
  competenceScore: number;
  bluntFeedback: string;
  criticalMissingKnowledge: string[];
  misconceptions: string[];
  fixPlan: string[];
  questionDetails: QuestionAnalysis[];
}

export interface HistoryEntry {
  id: string;
  date: string;
  topic: string;
  level: number;
  score: number;
  result: AnalysisResult;
}

export interface UserProfile {
  uid?: string;
  name: string;
  email: string;
  age?: number;
  role?: string;
  isPro?: boolean;
}

// FIX: Added missing types that were causing import errors in unused legacy files.
export interface QaPair {
  question: string;
  answer: string;
}

export interface AnalysisReport {
  competenceEstimate: number;
  criticalMissingKnowledge: string[];
  misconceptions: string[];
  fixPlan: {
    hours_0_3: string;
    hours_3_6: string;
    hours_6_9: string;
    hours_9_12: string;
  };
}
