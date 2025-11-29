import React from 'react';
import { SimulationConfig, SimulationMode } from '../types';

interface ControlPanelProps {
  config: SimulationConfig;
  setConfig: React.Dispatch<React.SetStateAction<SimulationConfig>>;
  onReset: () => void;
  onModeSwitch: (mode: SimulationMode) => void;
}

const ControlPanel: React.FC<ControlPanelProps> = ({ config, setConfig, onReset, onModeSwitch }) => {
  
  const handlePreset = (key: keyof SimulationConfig, value: number) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };
  
  const triggerFire = () => {
      setConfig(prev => ({...prev, neutronFireTrigger: prev.neutronFireTrigger + 1}));
  };
  
  const triggerRemoveNeutrons = () => {
      setConfig(prev => ({...prev, removeNeutronsTrigger: prev.removeNeutronsTrigger + 1}));
  };

  const triggerClearWaste = () => {
      setConfig(prev => ({...prev, clearWasteTrigger: prev.clearWasteTrigger + 1}));
  };

  return (
    <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-lg space-y-6">
      
      {/* Tab Switcher */}
      <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-700">
          <button 
             onClick={() => onModeSwitch('fusion')}
             className={`flex-1 py-2 text-sm font-bold rounded-md transition-all ${config.mode === 'fusion' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
          >
             Fusion
          </button>
          <button 
             onClick={() => onModeSwitch('fission')}
             className={`flex-1 py-2 text-sm font-bold rounded-md transition-all ${config.mode === 'fission' ? 'bg-orange-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
          >
             Fission
          </button>
      </div>

      <div className="flex justify-between items-center border-b border-slate-700 pb-2">
         <h2 className={`text-lg font-bold ${config.mode === 'fusion' ? 'text-blue-400' : 'text-orange-400'}`}>Controls</h2>
         <button
          onClick={onReset}
          className="text-xs px-2 py-1 bg-slate-700 hover:bg-slate-600 rounded text-slate-300 transition-colors"
        >
          Reset
        </button>
      </div>
      
      {/* Play/Pause */}
      <button
        onClick={() => setConfig(prev => ({ ...prev, isRunning: !prev.isRunning }))}
        className={`w-full py-3 px-4 rounded font-bold uppercase tracking-wide transition-all shadow-md ${
          config.isRunning 
            ? 'bg-red-500/90 hover:bg-red-600 text-white' 
            : 'bg-emerald-500/90 hover:bg-emerald-600 text-white'
        }`}
      >
        {config.isRunning ? 'Pause Simulation' : 'Resume Simulation'}
      </button>

      {/* --- FUSION CONTROLS --- */}
      {config.mode === 'fusion' && (
      <>
        {/* Temperature Control */}
        <div className="space-y-3 pt-2">
            <div className="flex justify-between items-end">
            <label className="text-sm font-bold text-slate-300">Ambient Temp (MK)</label>
            <input 
                type="number" 
                value={config.fusionTemperature}
                onChange={(e) => setConfig(prev => ({ ...prev, fusionTemperature: Math.min(100, Math.max(0, Number(e.target.value))) }))}
                className="w-16 bg-slate-900 border border-slate-600 rounded px-2 py-1 text-right text-yellow-400 text-sm focus:outline-none focus:border-blue-500"
            />
            </div>
            <input
            type="range"
            min="0"
            max="100"
            value={config.fusionTemperature}
            onChange={(e) => setConfig(prev => ({ ...prev, fusionTemperature: Number(e.target.value) }))}
            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
            <div className="flex gap-2">
            {[0, 20, 50, 80, 100].map(val => (
                <button 
                    key={val}
                    onClick={() => handlePreset('fusionTemperature', val)}
                    className="flex-1 py-1 text-xs bg-slate-700 hover:bg-slate-600 rounded text-slate-300 transition-colors"
                >
                    {val}
                </button>
            ))}
            </div>
        </div>

        {/* Density Control */}
        <div className="space-y-3 pt-2 border-t border-slate-700/50">
            <div className="flex justify-between items-end">
            <label className="text-sm font-bold text-slate-300">Fuel Density</label>
            <input 
                type="number" 
                value={config.fusionDensity}
                onChange={(e) => setConfig(prev => ({ ...prev, fusionDensity: Math.min(200, Math.max(0, Number(e.target.value))) }))}
                className="w-16 bg-slate-900 border border-slate-600 rounded px-2 py-1 text-right text-green-400 text-sm focus:outline-none focus:border-green-500"
            />
            </div>
            <input
            type="range"
            min="10"
            max="150"
            value={config.fusionDensity}
            onChange={(e) => setConfig(prev => ({ ...prev, fusionDensity: Number(e.target.value) }))}
            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-green-500"
            />
            <div className="flex gap-2">
            {[20, 50, 100, 150].map(val => (
                <button 
                    key={val}
                    onClick={() => handlePreset('fusionDensity', val)}
                    className="flex-1 py-1 text-xs bg-slate-700 hover:bg-slate-600 rounded text-slate-300 transition-colors"
                >
                    {val}
                </button>
            ))}
            </div>
        </div>
      </>
      )}

      {/* --- FISSION CONTROLS --- */}
      {config.mode === 'fission' && (
      <>
        {/* Fire Neutron */}
        <div className="pt-2">
            <button 
                onClick={triggerFire}
                className="w-full py-4 bg-orange-600 hover:bg-orange-500 text-white font-bold rounded-lg shadow-lg border-b-4 border-orange-800 active:border-b-0 active:translate-y-1 transition-all"
            >
                FIRE NEUTRON
            </button>
        </div>
        
        {/* Cleanup Controls */}
        <div className="flex gap-2">
            <button 
                onClick={triggerRemoveNeutrons}
                className="flex-1 py-2 bg-slate-700 hover:bg-slate-600 text-xs text-slate-200 font-bold rounded border border-slate-600 transition-all"
            >
                REMOVE NEUTRONS
            </button>
            <button 
                onClick={triggerClearWaste}
                className="flex-1 py-2 bg-slate-700 hover:bg-slate-600 text-xs text-slate-200 font-bold rounded border border-slate-600 transition-all"
            >
                CLEAR WASTE
            </button>
        </div>

        {/* Uranium Density */}
        <div className="space-y-3 pt-2 border-t border-slate-700/50">
            <div className="flex justify-between items-end">
            <label className="text-sm font-bold text-slate-300">U-235 Amount</label>
            <input 
                type="number" 
                value={config.uraniumDensity}
                onChange={(e) => setConfig(prev => ({ ...prev, uraniumDensity: Math.min(100, Math.max(0, Number(e.target.value))) }))}
                className="w-16 bg-slate-900 border border-slate-600 rounded px-2 py-1 text-right text-green-400 text-sm focus:outline-none focus:border-green-500"
            />
            </div>
            <input
            type="range"
            min="10"
            max="100"
            value={config.uraniumDensity}
            onChange={(e) => setConfig(prev => ({ ...prev, uraniumDensity: Number(e.target.value) }))}
            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-green-600"
            />
        </div>

        {/* Control Rods */}
        <div className="space-y-3 pt-2 border-t border-slate-700/50">
            <div className="flex justify-between items-end">
            <label className="text-sm font-bold text-slate-300">Control Rods</label>
            <span className="text-xs text-slate-400">Neutron Absorption %</span>
            </div>
            <input
            type="range"
            min="0"
            max="100"
            value={config.neutronAbsorber}
            onChange={(e) => setConfig(prev => ({ ...prev, neutronAbsorber: Number(e.target.value) }))}
            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-gray-500"
            />
            <div className="flex justify-between text-xs text-slate-400 px-1">
                <span>0%</span>
                <span>{config.neutronAbsorber}%</span>
                <span>100%</span>
            </div>
        </div>
      </>
      )}

      {/* Legend */}
      <div className="pt-4 mt-2 border-t border-slate-700 flex flex-wrap gap-3 text-xs justify-center">
        {config.mode === 'fusion' ? (
             <>
                <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-blue-500"></div> <span className="text-slate-400">D</span></div>
                <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-green-500"></div> <span className="text-slate-400">T</span></div>
                <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-yellow-400"></div> <span className="text-slate-400">He</span></div>
             </>
        ) : (
             <>
                <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-emerald-600"></div> <span className="text-slate-400">U-235</span></div>
                <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-orange-500"></div> <span className="text-slate-400">Kr</span></div>
                <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-pink-500"></div> <span className="text-slate-400">Ba</span></div>
             </>
        )}
        <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-gray-300"></div> <span className="text-slate-400">n</span></div>
      </div>
    </div>
  );
};

export default ControlPanel;