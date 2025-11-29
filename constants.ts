import { ParticleType } from './types';

// Colors
export const COLORS = {
  [ParticleType.Deuterium]: '#3B82F6', // Blue-500
  [ParticleType.Tritium]: '#22C55E', // Green-500
  [ParticleType.Helium]: '#FCD34D', // Amber-300
  [ParticleType.Neutron]: '#E5E7EB', // Gray-200
  
  // Fission Colors
  [ParticleType.Uranium235]: '#059669', // Emerald-600
  [ParticleType.Krypton]: '#F97316', // Orange-500
  [ParticleType.Barium]: '#EC4899', // Pink-500

  background: '#0F172A', // Slate-900
  glow: '#F59E0B'
};

// Physics Simulation Constants
export const PHYSICS = {
  // Common
  BASE_SPEED: 0.5,
  WALL_DAMPING: 1.0,
  
  // Fusion Specific
  TEMP_MULTIPLIER: 0.15,
  FUSION_ENERGY_THRESHOLD: 1.0,
  REACTION_ENERGY_GAIN: 25.0,
  
  // Fission Specific
  NEUTRON_SPEED: 8.0,
  DAUGHTER_SPEED: 3.0,
  FISSION_REACTION_DISTANCE: 25, // Distance to trigger fission
  FISSION_ENERGY_GAIN: 200.0,
};

export const GRID = {
  CELL_SIZE: 20,
  DIFFUSION_RATE: 0.20,
  COOLING_RATE: 0.000,
  HEATER_RATE: 0.00,
  FUSION_HEAT_ADD: 4000,
  FISSION_HEAT_ADD: 8000, // Significantly hotter than fusion per event
  MAX_TEMP: 3000,
};

export const PARTICLE_PROPS = {
  // Fusion
  [ParticleType.Deuterium]: { radius: 8, mass: 2 }, 
  [ParticleType.Tritium]: { radius: 8, mass: 3 },
  [ParticleType.Helium]: { radius: 10, mass: 4 },
  [ParticleType.Neutron]: { radius: 3, mass: 1 },
  
  // Fission
  [ParticleType.Uranium235]: { radius: 18, mass: 235 }, // Heavy, large
  [ParticleType.Krypton]: { radius: 12, mass: 92 },
  [ParticleType.Barium]: { radius: 14, mass: 141 },
};