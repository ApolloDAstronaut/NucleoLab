export enum ParticleType {
  // Fusion
  Deuterium = 'D',
  Tritium = 'T',
  Helium = 'He',
  Neutron = 'n',
  // Fission
  Uranium235 = 'U-235',
  Krypton = 'Kr',
  Barium = 'Ba'
}

export type SimulationMode = 'fusion' | 'fission';

export interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  type: ParticleType;
  mass: number;
  color: string;
}

export interface SimulationStats {
  mode: SimulationMode;
  // Fusion Stats
  totalAtoms: number;
  averageTemperature: number;
  averageAtomicNumber: number;
  reactionCount: number;
  energyOutput: number;
  // Fission Stats
  uraniumCount: number;
  neutronCount: number;
  fissionCount: number;
}

export interface SimulationConfig {
  mode: SimulationMode;
  isRunning: boolean;
  
  // Fusion Settings
  fusionTemperature: number; // 0-100
  fusionDensity: number; // 10-200

  // Fission Settings
  uraniumDensity: number; // 10-100
  neutronAbsorber: number; // 0-100% (Control Rods)
  neutronFireTrigger: number; // Counter to trigger manual fire
  removeNeutronsTrigger: number; // Counter to clear neutrons
  clearWasteTrigger: number; // Counter to clear daughter products
}