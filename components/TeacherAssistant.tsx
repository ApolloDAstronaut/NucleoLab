import React, { useState, useEffect } from 'react';
import { getSimulationExplanation } from '../services/geminiService';
import { SimulationStats } from '../types';

interface TeacherAssistantProps {
  stats: SimulationStats;
}

const TeacherAssistant: React.FC<TeacherAssistantProps> = ({ stats }) => {
  const [explanation, setExplanation] = useState<string>("Initializing Teacher Assistant...");
  const [loading, setLoading] = useState(false);
  
  // Auto-analyze when mode changes to reset context
  useEffect(() => {
     setExplanation(stats.mode === 'fusion' 
        ? "Ready to analyze your Fusion reactor efficiency." 
        : "Ready to analyze your Fission chain reaction.");
  }, [stats.mode]);

  const handleAnalyze = async () => {
    setLoading(true);
    const text = await getSimulationExplanation(stats);
    setExplanation(text);
    setLoading(false);
  };

  return (
    <div className="bg-indigo-900/30 p-6 rounded-xl border border-indigo-500/50 shadow-lg mt-4 relative overflow-hidden">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-bold text-indigo-300 flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.356-.257l4-1.714a1 1 0 11.788 1.838L7.667 9.088l1.94.831a1 1 0 00.787 0l7-3a1 1 0 000-1.838l-7-3zM3.31 9.397L5 10.12v4.102a8.969 8.969 0 00-1.05-.174 1 1 0 01-.89-.89 11.115 11.115 0 01.25-3.762zM9.3 16.573A9.026 9.026 0 007 14.935v-3.957l1.818.78a3 3 0 002.364 0l5.503-2.358c.214.092.43.201.643.33a1 1 0 01.442.923c-.128 3.5-1.558 6.432-3.805 7.842a1 1 0 01-1.164-.006c-1.3-.807-2.617-1.46-3.5-1.916z" />
          </svg>
          AI Teacher Assistant
        </h2>
        <button
          onClick={handleAnalyze}
          disabled={loading}
          className="text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1 rounded-full transition disabled:opacity-50"
        >
          {loading ? 'Thinking...' : 'Analyze Now'}
        </button>
      </div>
      
      <div className="prose prose-invert prose-sm max-w-none">
        <p className="text-slate-200 leading-relaxed italic">
          "{explanation}"
        </p>
      </div>

      <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-indigo-500 blur-[50px] opacity-20 pointer-events-none"></div>
    </div>
  );
};

export default TeacherAssistant;
