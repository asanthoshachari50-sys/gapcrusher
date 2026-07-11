
import React from 'react';
import type { AnalysisReport } from '../types';

interface ReportViewProps {
  report: AnalysisReport;
  topic: string;
  selfRatedSkill: number;
  onReset: () => void;
}

const ReportView: React.FC<ReportViewProps> = ({ report, topic, selfRatedSkill, onReset }) => {
  const { competenceEstimate, criticalMissingKnowledge, misconceptions, fixPlan } = report;

  const getCompetenceColor = (score: number) => {
    if (score < 30) return 'bg-red-600';
    if (score < 60) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  const ReportSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <div className="bg-gray-800/50 p-6 rounded-lg border border-gray-700">
      <h3 className="text-lg font-bold text-cyan-400 mb-4 tracking-wider">{title}</h3>
      {children}
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <header className="bg-gray-800 p-6 rounded-lg border border-gray-700">
        <h2 className="text-2xl sm:text-3xl font-bold text-white">Analysis Complete: {topic}</h2>
        <div className="mt-4 flex items-baseline space-x-4">
            <p className="text-gray-400">Self-Rated Skill: <span className="text-white font-bold text-lg">{selfRatedSkill}/10</span></p>
        </div>
        <div className="mt-4">
            <p className="text-gray-400 mb-2">Competence Estimate:</p>
            <div className="flex items-center">
                <div className="w-full bg-gray-700 rounded-full h-6">
                    <div
                    className={`${getCompetenceColor(competenceEstimate)} h-6 rounded-full flex items-center justify-center text-white font-bold`}
                    style={{ width: `${competenceEstimate}%` }}
                    >
                    {competenceEstimate}%
                    </div>
                </div>
            </div>
        </div>
      </header>

      <ReportSection title="Misconceptions to Correct">
        <ul className="list-disc list-inside space-y-2 text-red-300">
          {misconceptions.map((item, index) => <li key={index}>{item}</li>)}
        </ul>
      </ReportSection>

      <ReportSection title="Critical Missing Knowledge">
        <ul className="list-disc list-inside space-y-2 text-yellow-300">
          {criticalMissingKnowledge.map((item, index) => <li key={index}>{item}</li>)}
        </ul>
      </ReportSection>

      <ReportSection title="12-Hour Fix Plan">
        <div className="space-y-4">
          <div>
            <h4 className="font-semibold text-gray-300">Hours 0-3: Foundation Repair</h4>
            <p className="text-gray-400 pl-4 border-l-2 border-cyan-700 mt-1">{fixPlan.hours_0_3}</p>
          </div>
          <div>
            <h4 className="font-semibold text-gray-300">Hours 3-6: Core Concepts</h4>
            <p className="text-gray-400 pl-4 border-l-2 border-cyan-700 mt-1">{fixPlan.hours_3_6}</p>
          </div>
          <div>
            <h4 className="font-semibold text-gray-300">Hours 6-9: Practical Application</h4>
            <p className="text-gray-400 pl-4 border-l-2 border-cyan-700 mt-1">{fixPlan.hours_6_9}</p>
          </div>
          <div>
            <h4 className="font-semibold text-gray-300">Hours 9-12: Advanced Topics</h4>
            <p className="text-gray-400 pl-4 border-l-2 border-cyan-700 mt-1">{fixPlan.hours_9_12}</p>
          </div>
        </div>
      </ReportSection>

      <div className="text-center pt-4">
        <button
          onClick={onReset}
          className="bg-cyan-600 text-white font-bold py-3 px-8 rounded-md hover:bg-cyan-500 transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-opacity-75"
        >
          Run New Assessment
        </button>
      </div>
    </div>
  );
};

export default ReportView;
