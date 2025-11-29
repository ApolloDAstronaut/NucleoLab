import React, { useState, useCallback, useRef } from 'react';
import FusionCanvas from './components/SimulationCanvas';
import FissionCanvas from './components/FissionCanvas';
import ControlPanel from './components/ControlPanel';
import StatsPanel from './components/StatsPanel';
import TeacherAssistant from './components/TeacherAssistant';
import { SimulationConfig, SimulationStats, SimulationMode } from './types';

const App: React.FC = () => {
  const [mode, setMode] = useState<SimulationMode>('fusion');
  
  const [config, setConfig] = useState<SimulationConfig>({
    mode: 'fusion',
    // Fusion defaults
    fusionTemperature: 20,
    fusionDensity: 50,
    // Fission defaults
    uraniumDensity: 40,
    neutronAbsorber: 0,
    neutronFireTrigger: 0,
    removeNeutronsTrigger: 0,
    clearWasteTrigger: 0,
    
    isRunning: true
  });

  const [stats, setStats] = useState<SimulationStats>({
    mode: 'fusion',
    totalAtoms: 50,
    averageTemperature: 20,
    averageAtomicNumber: 1.0,
    reactionCount: 0,
    energyOutput: 0,
    uraniumCount: 0,
    fissionCount: 0,
    neutronCount: 0
  });

  const [resetKey, setResetKey] = useState(0);
  const lastUpdateRef = useRef(0);

  const handleStatsUpdate = useCallback((newStats: SimulationStats) => {
    const now = Date.now();
    if (now - lastUpdateRef.current > 100) { 
      lastUpdateRef.current = now;
      setStats(newStats);
    }
  }, []);

  const handleReset = () => {
    setConfig(prev => ({
      ...prev,
      // Reset only current mode defaults? Or all? Let's reset all.
      fusionTemperature: 20,
      fusionDensity: 50,
      uraniumDensity: 40,
      neutronAbsorber: 0,
      isRunning: true
    }));
    setStats(prev => ({ ...prev, reactionCount: 0, fissionCount: 0, energyOutput: 0 }));
    setResetKey(prev => prev + 1);
  };
  
  const handleModeSwitch = (newMode: SimulationMode) => {
      setMode(newMode);
      setConfig(prev => ({ ...prev, mode: newMode }));
      // Optional: Reset when switching? No, persistence is nice usually, 
      // but stats might need clearing visually.
  };

  return (
    <div className="h-screen bg-slate-900 text-slate-100 flex flex-col font-sans overflow-hidden">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 py-3 px-6 flex justify-between items-center shadow-md z-10 shrink-0">
        <div className="flex items-center gap-3">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-white transition-colors duration-500 ${mode === 'fusion' ? 'bg-gradient-to-br from-blue-500 to-green-500' : 'bg-gradient-to-br from-green-600 to-orange-500'}`}>
            {mode === 'fusion' ? 'Fu' : 'Fi'}
          </div>
          <h1 className="text-xl font-bold tracking-tight">NucleoLab: <span className={mode === 'fusion' ? 'text-blue-400' : 'text-orange-400'}>{mode === 'fusion' ? 'Fusion Reactor' : 'Fission Chamber'}</span></h1>
        </div>
        <div className="text-sm text-slate-400">Physics Simulation v2.0</div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        
        {/* Left: Simulation Viewport */}
        <div className="flex-1 p-2 lg:p-4 relative flex flex-col h-full overflow-hidden">
          <div className="flex-1 relative z-0 min-h-0 rounded-lg overflow-hidden border border-slate-700 shadow-inner bg-black">
             {mode === 'fusion' ? (
                 <FusionCanvas 
                    key={`fusion-${resetKey}`} 
                    config={config} 
                    onStatsUpdate={handleStatsUpdate} 
                 />
             ) : (
                 <FissionCanvas
                    key={`fission-${resetKey}`}
                    config={config}
                    onStatsUpdate={handleStatsUpdate}
                 />
             )}
          </div>
        </div>

        {/* Right: Controls & Data */}
        <div className="w-full lg:w-80 bg-slate-900 border-l border-slate-700 flex flex-col overflow-y-auto custom-scrollbar p-4 gap-4 z-10 shadow-2xl shrink-0">
          
          <ControlPanel 
            config={config} 
            setConfig={setConfig} 
            onReset={handleReset}
            onModeSwitch={handleModeSwitch}
          />

          <StatsPanel stats={stats} />

          <TeacherAssistant stats={stats} />
        </div>

      </main>
    </div>
  );
};

export default App;