
import React, { useState } from 'react';
import { ArrowRightIcon } from './Icons';

interface InitialFormProps {
  onStart: (topic: string, skillLevel: number) => void;
}

const InitialForm: React.FC<InitialFormProps> = ({ onStart }) => {
  const [topic, setTopic] = useState('');
  const [skillLevel, setSkillLevel] = useState(5);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (topic.trim()) {
      onStart(topic.trim(), skillLevel);
    }
  };

  return (
    <div className="bg-gray-800 border border-cyan-500/30 p-6 sm:p-8 rounded-lg shadow-2xl shadow-cyan-900/20">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label htmlFor="topic" className="block text-sm font-medium text-cyan-300 mb-2">
            TOPIC OF ASSESSMENT
          </label>
          <input
            id="topic"
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g., 'React Hooks', 'Quantum Mechanics', 'SQL Joins'"
            className="w-full bg-gray-900 border border-gray-600 rounded-md py-3 px-4 text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:border-cyan-400"
            required
          />
        </div>
        <div>
          <label htmlFor="skill-level" className="block text-sm font-medium text-cyan-300 mb-2">
            SELF-RATED SKILL LEVEL: <span className="font-bold text-white text-base">{skillLevel}/10</span>
          </label>
          <input
            id="skill-level"
            type="range"
            min="1"
            max="10"
            value={skillLevel}
            onChange={(e) => setSkillLevel(Number(e.target.value))}
            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-cyan-500"
          />
           <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>Beginner</span>
            <span>Expert</span>
          </div>
        </div>
        <button
          type="submit"
          disabled={!topic.trim()}
          className="w-full flex items-center justify-center bg-cyan-600 text-white font-bold py-3 px-4 rounded-md hover:bg-cyan-500 transition-colors disabled:bg-gray-600 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-opacity-75"
        >
          Begin Assessment
          <ArrowRightIcon className="ml-2 h-5 w-5" />
        </button>
      </form>
    </div>
  );
};

export default InitialForm;
