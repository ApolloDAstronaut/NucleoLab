import React, { useRef, useEffect, useCallback } from 'react';
import { Particle, ParticleType, SimulationConfig, SimulationStats } from '../types';
import { COLORS, PHYSICS, PARTICLE_PROPS, GRID } from '../constants';

interface FissionCanvasProps {
  config: SimulationConfig;
  onStatsUpdate: (stats: SimulationStats) => void;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  opacity: number;
}

const FissionCanvas: React.FC<FissionCanvasProps> = ({ config, onStatsUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const shockwavesRef = useRef<Shockwave[]>([]);
  
  const configRef = useRef(config);
  
  // Grid State for Heatmap
  const gridRef = useRef<Float32Array[]>([]);
  const nextGridRef = useRef<Float32Array[]>([]); 
  const rowsRef = useRef(0);
  const colsRef = useRef(0);

  const animationRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const frameCountRef = useRef<number>(0);
  
  const reactionCountRef = useRef(0);
  const lastFireTriggerRef = useRef(0);
  const lastRemoveNeutronsRef = useRef(0);
  const lastClearWasteRef = useRef(0);

  useEffect(() => {
    configRef.current = config;
  }, [config]);

  // Initialize Grid
  const initGrid = useCallback((width: number, height: number) => {
    const cols = Math.ceil(width / GRID.CELL_SIZE);
    const rows = Math.ceil(height / GRID.CELL_SIZE);
    rowsRef.current = rows;
    colsRef.current = cols;

    const newGrid: Float32Array[] = [];
    const newNextGrid: Float32Array[] = [];
    
    // Ambient Temp for Fission Lab (Room Temp-ish)
    const initialTemp = 20;

    for (let y = 0; y < rows; y++) {
      newGrid[y] = new Float32Array(cols).fill(initialTemp);
      newNextGrid[y] = new Float32Array(cols).fill(initialTemp);
    }
    gridRef.current = newGrid;
    nextGridRef.current = newNextGrid;
  }, []);

  // Initialize U-235 Atoms
  const initParticles = useCallback(() => {
    if (!canvasRef.current) return;
    const { width, height } = canvasRef.current;
    
    // Ensure grid is ready
    if (gridRef.current.length === 0) initGrid(width, height);

    const count = configRef.current.uraniumDensity;
    const newParticles: Particle[] = [];

    for (let i = 0; i < count; i++) {
      const type = ParticleType.Uranium235;
      const props = PARTICLE_PROPS[type];
      
      // Try to place without overlapping too much
      const x = Math.random() * (width - 40) + 20;
      const y = Math.random() * (height - 40) + 20;

      newParticles.push({
        id: i,
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 0.2, // Very slight jitter
        vy: (Math.random() - 0.5) * 0.2,
        radius: props.radius,
        mass: props.mass,
        type: type,
        color: COLORS[type]
      });
    }
    particlesRef.current = newParticles;
    shockwavesRef.current = [];
    reactionCountRef.current = 0;
  }, [initGrid]);

  // Handle Uranium Density Changes Dynamically
  useEffect(() => {
    const currentParticles = particlesRef.current;
    const u235Particles = currentParticles.filter(p => p.type === ParticleType.Uranium235);
    const diff = config.uraniumDensity - u235Particles.length;

    if (diff !== 0 && canvasRef.current) {
         const { width, height } = canvasRef.current;
         if (diff > 0) {
            for (let i = 0; i < diff; i++) {
                const props = PARTICLE_PROPS[ParticleType.Uranium235];
                particlesRef.current.push({
                    id: Date.now() + Math.random(),
                    x: Math.random() * (width - 40) + 20,
                    y: Math.random() * (height - 40) + 20,
                    vx: (Math.random() - 0.5) * 0.2,
                    vy: (Math.random() - 0.5) * 0.2,
                    radius: props.radius,
                    mass: props.mass,
                    type: ParticleType.Uranium235,
                    color: COLORS[ParticleType.Uranium235]
                });
            }
         } else if (diff < 0) {
             // Remove random U-235s
             let removed = 0;
             for (let i = particlesRef.current.length - 1; i >= 0; i--) {
                 if (particlesRef.current[i].type === ParticleType.Uranium235) {
                     particlesRef.current.splice(i, 1);
                     removed++;
                     if (removed >= -diff) break;
                 }
             }
         }
    }
  }, [config.uraniumDensity]);

  // Physics Loop
  const update = useCallback((timestamp: number) => {
    if (!canvasRef.current || !configRef.current.isRunning) {
        animationRef.current = requestAnimationFrame(update);
        return;
    }

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { alpha: false }); 
    if (!ctx) return;

    lastTimeRef.current = timestamp;
    const width = canvas.width;
    const height = canvas.height;
    
    // --- 1. Update Grid (Heat Diffusion) ---
    const grid = gridRef.current;
    const nextGrid = nextGridRef.current;
    const rows = rowsRef.current;
    const cols = colsRef.current;
    const ambientTemp = 20; // Fixed ambient temp for Fission lab
    
    let totalGridTemp = 0;

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        // Boundary Conditions: Walls stay cool (room temp)
        if (x === 0 || x === cols - 1 || y === 0 || y === rows - 1) {
          nextGrid[y][x] = ambientTemp;
          totalGridTemp += ambientTemp;
          continue;
        }

        const currentTemp = grid[y][x];

        // Laplacian
        const left = grid[y][x - 1];
        const right = grid[y][x + 1];
        const up = grid[y - 1][x];
        const down = grid[y + 1][x];

        const laplacian = left + right + up + down - 4 * currentTemp;
        
        // Diffusion step
        let newTemp = currentTemp + (GRID.DIFFUSION_RATE * laplacian);

        // Natural Cooling towards ambient
        newTemp -= (newTemp - ambientTemp) * 0.005;

        newTemp = Math.max(0, newTemp);
        nextGrid[y][x] = newTemp;
        totalGridTemp += newTemp;
      }
    }

    // Swap Buffers
    gridRef.current = nextGrid;
    nextGridRef.current = grid; 

    // --- 2. Draw Heatmap ---
    ctx.fillStyle = COLORS.background;
    ctx.fillRect(0, 0, width, height);
    
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const temp = gridRef.current[y][x]; 
        if (temp < 25) continue; // Don't draw if near ambient

        let r, g, b;
        if (temp < 50) {
           const t = (temp - 20) / 30;
           r = 15; g = 23; b = 42 + (t * 50); 
        } else if (temp < 100) {
           const t = (temp - 50) / 50;
           r = 15 + (t * 100); g = 23; b = 92 - (t * 40);
        } else if (temp < 300) {
           const t = (temp - 100) / 200;
           r = 115 + (t * 140); g = 23; b = 52 - (t * 52);
        } else if (temp < 1000) {
           const t = (temp - 300) / 700;
           r = 255; g = 23 + (t * 232); b = 0;
        } else {
           const t = Math.min(1, (temp - 1000) / 2000);
           r = 255; g = 255; b = t * 255;
        }
        
        ctx.fillStyle = `rgb(${Math.floor(r)},${Math.floor(g)},${Math.floor(b)})`;
        ctx.fillRect(x * GRID.CELL_SIZE, y * GRID.CELL_SIZE, GRID.CELL_SIZE, GRID.CELL_SIZE);
      }
    }

    // --- 3. Manage Triggers ---
    
    // Manual Fire Neutron
    if (configRef.current.neutronFireTrigger !== lastFireTriggerRef.current) {
        lastFireTriggerRef.current = configRef.current.neutronFireTrigger;
        const props = PARTICLE_PROPS[ParticleType.Neutron];
        const angle = -Math.PI / 2 + (Math.random() - 0.5); // Upwards mostly
        particlesRef.current.push({
            id: Date.now(),
            x: width / 2,
            y: height - 10,
            vx: Math.cos(angle) * PHYSICS.NEUTRON_SPEED,
            vy: Math.sin(angle) * PHYSICS.NEUTRON_SPEED,
            radius: props.radius,
            mass: props.mass,
            type: ParticleType.Neutron,
            color: COLORS[ParticleType.Neutron]
        });
    }

    // Remove All Neutrons
    if (configRef.current.removeNeutronsTrigger !== lastRemoveNeutronsRef.current) {
        lastRemoveNeutronsRef.current = configRef.current.removeNeutronsTrigger;
        particlesRef.current = particlesRef.current.filter(p => p.type !== ParticleType.Neutron);
    }

    // Clear Waste (Krypton, Barium)
    if (configRef.current.clearWasteTrigger !== lastClearWasteRef.current) {
        lastClearWasteRef.current = configRef.current.clearWasteTrigger;
        particlesRef.current = particlesRef.current.filter(p => 
            p.type !== ParticleType.Krypton && p.type !== ParticleType.Barium
        );
    }

    // --- 4. Update Particles ---
    const particles = particlesRef.current;
    const particlesToRemove: number[] = [];
    const particlesToAdd: Particle[] = [];

    let uCount = 0;
    let nCount = 0;

    // Movement & Wall Logic
    particles.forEach((p, idx) => {
      if (p.type === ParticleType.Uranium235) uCount++;
      if (p.type === ParticleType.Neutron) nCount++;

      p.x += p.vx;
      p.y += p.vy;

      // Bounce Walls
      if (p.x - p.radius < 0) { p.x = p.radius; p.vx *= -1; }
      if (p.x + p.radius > width) { p.x = width - p.radius; p.vx *= -1; }
      if (p.y - p.radius < 0) { p.y = p.radius; p.vy *= -1; }
      if (p.y + p.radius > height) { p.y = height - p.radius; p.vy *= -1; }
      
      // Control Rod Logic
      if (p.type === ParticleType.Neutron && configRef.current.neutronAbsorber > 0) {
          // Probability per frame
          const prob = (configRef.current.neutronAbsorber / 100) * 0.05;
          if (Math.random() < prob) {
              particlesToRemove.push(idx);
          }
      }
    });

    // Collision (Neutron-Uranium only)
    for (let i = 0; i < particles.length; i++) {
        if (particlesToRemove.includes(i)) continue;
        const p1 = particles[i];
        
        if (p1.type !== ParticleType.Neutron && p1.type !== ParticleType.Uranium235) continue;

        for (let j = i + 1; j < particles.length; j++) {
            if (particlesToRemove.includes(j)) continue;
            const p2 = particles[j];

            if ((p1.type === ParticleType.Neutron && p2.type === ParticleType.Uranium235) ||
                (p1.type === ParticleType.Uranium235 && p2.type === ParticleType.Neutron)) {
                
                const distSq = (p1.x - p2.x)**2 + (p1.y - p2.y)**2;
                const hitDist = p1.radius + p2.radius;
                
                if (distSq < hitDist * hitDist) {
                    // FISSION!
                    particlesToRemove.push(i, j);
                    reactionCountRef.current++;
                    
                    const u = p1.type === ParticleType.Uranium235 ? p1 : p2;

                    // Inject Heat into Grid
                    const gx = Math.min(cols - 1, Math.max(0, Math.floor(u.x / GRID.CELL_SIZE)));
                    const gy = Math.min(rows - 1, Math.max(0, Math.floor(u.y / GRID.CELL_SIZE)));
                    if(gx > 0 && gx < cols-1 && gy > 0 && gy < rows-1) {
                        gridRef.current[gy][gx] += GRID.FISSION_HEAT_ADD;
                    }
                    
                    // Create Daughters
                    const angle = Math.random() * Math.PI * 2;
                    // Krypton
                    particlesToAdd.push({
                        id: Date.now() + Math.random(),
                        x: u.x, y: u.y,
                        vx: Math.cos(angle) * PHYSICS.DAUGHTER_SPEED,
                        vy: Math.sin(angle) * PHYSICS.DAUGHTER_SPEED,
                        radius: PARTICLE_PROPS[ParticleType.Krypton].radius,
                        mass: PARTICLE_PROPS[ParticleType.Krypton].mass,
                        type: ParticleType.Krypton,
                        color: COLORS[ParticleType.Krypton]
                    });
                    // Barium
                    particlesToAdd.push({
                        id: Date.now() + Math.random() + 1,
                        x: u.x, y: u.y,
                        vx: Math.cos(angle + Math.PI) * PHYSICS.DAUGHTER_SPEED,
                        vy: Math.sin(angle + Math.PI) * PHYSICS.DAUGHTER_SPEED,
                        radius: PARTICLE_PROPS[ParticleType.Barium].radius,
                        mass: PARTICLE_PROPS[ParticleType.Barium].mass,
                        type: ParticleType.Barium,
                        color: COLORS[ParticleType.Barium]
                    });

                    // Emit Neutrons
                    const numNeutrons = Math.random() > 0.5 ? 2 : 3;
                    for (let n = 0; n < numNeutrons; n++) {
                        const nAngle = Math.random() * Math.PI * 2;
                        particlesToAdd.push({
                            id: Date.now() + Math.random() + 2 + n,
                            x: u.x, y: u.y,
                            vx: Math.cos(nAngle) * PHYSICS.NEUTRON_SPEED,
                            vy: Math.sin(nAngle) * PHYSICS.NEUTRON_SPEED,
                            radius: PARTICLE_PROPS[ParticleType.Neutron].radius,
                            mass: PARTICLE_PROPS[ParticleType.Neutron].mass,
                            type: ParticleType.Neutron,
                            color: COLORS[ParticleType.Neutron]
                        });
                    }

                    // Shockwave
                    shockwavesRef.current.push({
                        x: u.x, y: u.y, radius: 10, opacity: 1.0
                    });
                }
            }
        }
    }

    // Apply Removals and Adds
    const uniqueRemove = [...new Set(particlesToRemove)].sort((a, b) => b - a);
    uniqueRemove.forEach(idx => particles.splice(idx, 1));
    particles.push(...particlesToAdd);


    // Draw Particles
    particles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.shadowBlur = p.type === ParticleType.Uranium235 ? 0 : 2;
      ctx.shadowColor = p.color;
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fill();
      
      if (p.type === ParticleType.Uranium235) {
          ctx.fillStyle = 'rgba(255,255,255,0.4)';
          ctx.font = '10px Arial';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('235', p.x, p.y);
      }
    });

    // Draw Shockwaves
    if (shockwavesRef.current.length > 0) {
        ctx.lineWidth = 3;
        shockwavesRef.current.forEach(sw => {
            sw.radius += 2.5;
            sw.opacity -= 0.02;
            if (sw.opacity > 0) {
                ctx.beginPath();
                ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
                ctx.strokeStyle = `rgba(255, 100, 50, ${sw.opacity})`;
                ctx.stroke();
            }
        });
        shockwavesRef.current = shockwavesRef.current.filter(sw => sw.opacity > 0);
    }

    // Stats
    frameCountRef.current++;
    if (frameCountRef.current % 10 === 0) {
        const avgTemp = totalGridTemp / (rows * cols);
        onStatsUpdate({
            mode: 'fission',
            uraniumCount: uCount,
            neutronCount: nCount,
            fissionCount: reactionCountRef.current,
            // Pass temp as averageTemperature
            averageTemperature: avgTemp,
            totalAtoms: 0,
            averageAtomicNumber: 0,
            reactionCount: 0,
            energyOutput: 0
        });
    }

    animationRef.current = requestAnimationFrame(update);
  }, [onStatsUpdate]);

  // Resize
  useEffect(() => {
    const resizeCanvas = () => {
        if (canvasRef.current && canvasRef.current.parentElement) {
            const parent = canvasRef.current.parentElement;
            canvasRef.current.width = parent.clientWidth;
            canvasRef.current.height = parent.clientHeight;
            initGrid(parent.clientWidth, parent.clientHeight);
            initParticles();
        }
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, [initParticles, initGrid]);

  useEffect(() => {
    animationRef.current = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animationRef.current);
  }, [update]);

  return (
    <div className="w-full h-full bg-slate-950 relative">
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
};

export default FissionCanvas;