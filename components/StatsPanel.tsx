import React from 'react';
import { SimulationStats } from '../types';

interface StatsPanelProps {
  stats: SimulationStats;
}

const StatsPanel: React.FC<StatsPanelProps> = ({ stats }) => {
  return (
    <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 shadow-lg space-y-4">
      <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider border-b border-slate-700 pb-2">
        {stats.mode === 'fusion' ? 'Fusion Monitor' : 'Geiger Counter'}
      </h2>
      
      <div className="space-y-3">
        
        {stats.mode === 'fusion' ? (
        <>
            {/* FUSION STATS */}
            <div className="bg-slate-900 p-3 rounded-lg border border-slate-700 flex justify-between items-center">
            <div>
                <div className="text-xs text-slate-400 font-medium uppercase">Total Atoms</div>
                <div className="text-xs text-slate-500">(D + T + He)</div>
            </div>
            <div className="text-2xl font-mono text-blue-400">{stats.totalAtoms}</div>
            </div>

            <div className="bg-slate-900 p-3 rounded-lg border border-slate-700 flex justify-between items-center">
            <div>
                <div className="text-xs text-slate-400 font-medium uppercase">Avg Temp</div>
                <div className="text-xs text-slate-500">Grid Average</div>
            </div>
            <div className="text-2xl font-mono text-yellow-500">
                {stats.averageTemperature.toFixed(1)} <span className="text-sm text-yellow-700">MK</span>
            </div>
            </div>

            <div className="bg-slate-900 p-3 rounded-lg border border-slate-700 flex justify-between items-center">
            <div>
                <div className="text-xs text-slate-400 font-medium uppercase">Avg Atomic #</div>
                <div className="text-xs text-slate-500">Protons / Atom</div>
            </div>
            <div className="text-2xl font-mono text-green-400">{stats.averageAtomicNumber.toFixed(2)}</div>
            </div>
        </>
        ) : (
        <>
            {/* FISSION STATS */}
            <div className="bg-slate-900 p-3 rounded-lg border border-slate-700 flex justify-between items-center">
            <div>
                <div className="text-xs text-slate-400 font-medium uppercase">U-235 Left</div>
                <div className="text-xs text-slate-500">Intact Nuclei</div>
            </div>
            <div className="text-2xl font-mono text-emerald-500">{stats.uraniumCount}</div>
            </div>

            <div className="bg-slate-900 p-3 rounded-lg border border-slate-700 flex justify-between items-center">
            <div>
                <div className="text-xs text-slate-400 font-medium uppercase">Neutrons</div>
                <div className="text-xs text-slate-500">Active Projectiles</div>
            </div>
            <div className="text-2xl font-mono text-gray-300">{stats.neutronCount}</div>
            </div>

             <div className="bg-slate-900 p-3 rounded-lg border border-slate-700 flex justify-between items-center">
            <div>
                <div className="text-xs text-slate-400 font-medium uppercase">Fissions</div>
                <div className="text-xs text-slate-500">Split Events</div>
            </div>
            <div className="text-2xl font-mono text-orange-500">{stats.fissionCount}</div>
            </div>
        </>
        )}

         {/* Common Stats */}
        {stats.mode === 'fusion' && (
            <div className="bg-slate-900 p-3 rounded-lg border border-slate-700 flex justify-between items-center">
                <div>
                    <div className="text-xs text-slate-400 font-medium uppercase">Reactions</div>
                    <div className="text-xs text-slate-500">Total Fusions</div>
                </div>
                <div className="text-2xl font-mono text-orange-400">{stats.reactionCount}</div>
            </div>
        )}

         {/* Energy Output (Fusion) / Temperature (Fission) */}
        {stats.mode === 'fusion' ? (
          <div className="bg-slate-900 p-3 rounded-lg border border-slate-700 flex justify-between items-center">
             <div>
              <div className="text-xs text-slate-400 font-medium uppercase">Energy</div>
              <div className="text-xs text-slate-500">Simulated MeV</div>
            </div>
            <div className="text-2xl font-mono text-purple-400">{stats.energyOutput.toFixed(0)}</div>
          </div>
        ) : (
          <div className="bg-slate-900 p-3 rounded-lg border border-slate-700 flex justify-between items-center">
             <div>
              <div className="text-xs text-slate-400 font-medium uppercase">Avg Temp</div>
              <div className="text-xs text-slate-500">React Core Temp</div>
            </div>
            <div className="text-2xl font-mono text-red-500">{stats.averageTemperature.toFixed(0)} <span className="text-sm text-red-800">°C</span></div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StatsPanel;