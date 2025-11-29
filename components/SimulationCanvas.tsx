import React, { useRef, useEffect, useCallback } from 'react';
import { Particle, ParticleType, SimulationConfig, SimulationStats } from '../types';
import { COLORS, PHYSICS, PARTICLE_PROPS, GRID } from '../constants';

interface SimulationCanvasProps {
  config: SimulationConfig;
  onStatsUpdate: (stats: SimulationStats) => void;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  opacity: number;
}

const FusionCanvas: React.FC<SimulationCanvasProps> = ({ config, onStatsUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const shockwavesRef = useRef<Shockwave[]>([]);
  
  // Keep track of config in a ref to avoid dependency cycles that trigger resets
  const configRef = useRef(config);
  
  // Grid State: Double buffering for correct diffusion simulation
  const gridRef = useRef<Float32Array[]>([]);
  const nextGridRef = useRef<Float32Array[]>([]); 
  const rowsRef = useRef(0);
  const colsRef = useRef(0);

  const animationRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const frameCountRef = useRef<number>(0);
  
  const reactionCountRef = useRef(0);
  const energyOutputRef = useRef(0);

  // Update the ref whenever config changes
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
    
    // Initial temp from current config
    const initialTemp = configRef.current.fusionTemperature;

    for (let y = 0; y < rows; y++) {
      newGrid[y] = new Float32Array(cols).fill(initialTemp);
      newNextGrid[y] = new Float32Array(cols).fill(initialTemp);
    }
    gridRef.current = newGrid;
    nextGridRef.current = newNextGrid;
  }, []);

  // Initialize Particles (Reset simulation state)
  const initParticles = useCallback(() => {
    if (!canvasRef.current) return;
    const { width, height } = canvasRef.current;
    
    // Ensure grid is ready
    if (gridRef.current.length === 0) initGrid(width, height);

    const count = configRef.current.fusionDensity;
    const newParticles: Particle[] = [];
    const currentTemp = configRef.current.fusionTemperature;

    for (let i = 0; i < count; i++) {
      const isDeuterium = Math.random() > 0.5;
      const type = isDeuterium ? ParticleType.Deuterium : ParticleType.Tritium;
      const props = PARTICLE_PROPS[type];
      
      const speed = PHYSICS.BASE_SPEED + (currentTemp * PHYSICS.TEMP_MULTIPLIER);
      const angle = Math.random() * Math.PI * 2;

      newParticles.push({
        id: i,
        x: Math.random() * (width - 20) + 10,
        y: Math.random() * (height - 20) + 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: props.radius,
        mass: props.mass,
        type: type,
        color: COLORS[type]
      });
    }
    particlesRef.current = newParticles;
    shockwavesRef.current = [];
    
    // Reset Stats
    reactionCountRef.current = 0;
    energyOutputRef.current = 0;
  }, [initGrid]);

  // Handle Density Changes Dynamically
  useEffect(() => {
    const currentParticles = particlesRef.current;
    
    const diff = config.fusionDensity - currentParticles.length;
    if (Math.abs(diff) > 0 && canvasRef.current && currentParticles.length > 0) {
        if (diff > 0) {
             const { width, height } = canvasRef.current;
             for (let i = 0; i < diff; i++) {
                const isDeuterium = Math.random() > 0.5;
                const type = isDeuterium ? ParticleType.Deuterium : ParticleType.Tritium;
                const props = PARTICLE_PROPS[type];
                const speed = PHYSICS.BASE_SPEED; 
                const angle = Math.random() * Math.PI * 2;
                currentParticles.push({
                    id: Date.now() + i,
                    x: Math.random() * (width - 20) + 10,
                    y: Math.random() * (height - 20) + 10,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    radius: props.radius,
                    mass: props.mass,
                    type: type,
                    color: COLORS[type]
                });
             }
        } else {
            // When removing, try to remove unreacted fuel first if possible, otherwise just from end
            currentParticles.splice(0, -diff);
        }
    }
  }, [config.fusionDensity]);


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
    
    // --- 1. Update Grid (True Diffusion) ---
    const grid = gridRef.current;
    const nextGrid = nextGridRef.current;
    const rows = rowsRef.current;
    const cols = colsRef.current;
    const currentTargetTemp = configRef.current.fusionTemperature;
    
    let totalGridTemp = 0;

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        // Boundary Conditions: Edges are tied to ambient temp
        if (x === 0 || x === cols - 1 || y === 0 || y === rows - 1) {
          nextGrid[y][x] = currentTargetTemp;
          totalGridTemp += currentTargetTemp;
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

        // Ambient Influence (Heaters)
        newTemp += (currentTargetTemp - newTemp) * GRID.HEATER_RATE;

        // Natural Cooling
        newTemp -= newTemp * GRID.COOLING_RATE;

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
        if (temp < 5) continue;

        let r, g, b;
        if (temp < 20) {
           const t = temp / 20;
           r = 15; g = 23; b = 42 + (t * 100); 
        } else if (temp < 50) {
           const t = (temp - 20) / 30;
           r = 15 + (t * 100); g = 23; b = 142 - (t * 40);
        } else if (temp < 100) {
           const t = (temp - 50) / 50;
           r = 115 + (t * 140); g = 23; b = 102 - (t * 102);
        } else if (temp < 250) {
           const t = (temp - 100) / 150;
           r = 255; g = 23 + (t * 232); b = 0;
        } else {
           const t = Math.min(1, (temp - 250) / 200);
           r = 255; g = 255; b = t * 255;
        }
        
        ctx.fillStyle = `rgb(${Math.floor(r)},${Math.floor(g)},${Math.floor(b)})`;
        ctx.fillRect(x * GRID.CELL_SIZE, y * GRID.CELL_SIZE, GRID.CELL_SIZE, GRID.CELL_SIZE);
      }
    }


    // --- 3. Update Particles ---
    const particles = particlesRef.current;
    const particlesToRemove: number[] = [];
    const particlesToAdd: Particle[] = [];
    const activeGrid = gridRef.current;

    let atomCount = 0;
    let totalZ = 0;

    particles.forEach(p => {
      // Stats Calculation
      if (p.type !== ParticleType.Neutron) {
        atomCount++;
        if (p.type === ParticleType.Deuterium || p.type === ParticleType.Tritium) {
            totalZ += 1;
        } else if (p.type === ParticleType.Helium) {
            totalZ += 2;
        }
      }

      // Map particle to grid cell
      const gx = Math.min(cols - 1, Math.max(0, Math.floor(p.x / GRID.CELL_SIZE)));
      const gy = Math.min(rows - 1, Math.max(0, Math.floor(p.y / GRID.CELL_SIZE)));
      const localTemp = activeGrid[gy][gx];

      // Thermal interaction
      if (p.type === ParticleType.Deuterium || p.type === ParticleType.Tritium) {
         const targetSpeed = PHYSICS.BASE_SPEED + (localTemp * PHYSICS.TEMP_MULTIPLIER);
         const currentSpeed = Math.hypot(p.vx, p.vy);
         
         if (currentSpeed > 0) {
             const speedDiff = targetSpeed - currentSpeed;
             p.vx += (p.vx / currentSpeed) * speedDiff * 0.1;
             p.vy += (p.vy / currentSpeed) * speedDiff * 0.1;
         }
      }

      p.x += p.vx;
      p.y += p.vy;

      // Bounce Walls
      if (p.x - p.radius < 0) { p.x = p.radius; p.vx *= -1; }
      if (p.x + p.radius > width) { p.x = width - p.radius; p.vx *= -1; }
      if (p.y - p.radius < 0) { p.y = p.radius; p.vy *= -1; }
      if (p.y + p.radius > height) { p.y = height - p.radius; p.vy *= -1; }
    });

    // Collision Detection & Fusion
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const p1 = particles[i];
        const p2 = particles[j];

        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const distSq = dx * dx + dy * dy;
        const minDist = p1.radius + p2.radius;

        if (distSq < minDist * minDist) {
           const vRelSq = (p1.vx - p2.vx)**2 + (p1.vy - p2.vy)**2;
           const isFusionPair = (p1.type === ParticleType.Deuterium && p2.type === ParticleType.Tritium) || 
                                (p1.type === ParticleType.Tritium && p2.type === ParticleType.Deuterium);
           
           const energyFactor = vRelSq * 0.05; 
           
           if (isFusionPair && energyFactor > PHYSICS.FUSION_ENERGY_THRESHOLD && !particlesToRemove.includes(i) && !particlesToRemove.includes(j)) {
             // FUSION EVENT
             particlesToRemove.push(i, j);
             reactionCountRef.current += 1;
             energyOutputRef.current += PHYSICS.REACTION_ENERGY_GAIN;
             
             const cx = (p1.x + p2.x) / 2;
             const cy = (p1.y + p2.y) / 2;

             // Create Products
             particlesToAdd.push({
               id: Date.now() + Math.random(),
               x: cx,
               y: cy,
               vx: (p1.vx + p2.vx) / 2, 
               vy: (p1.vy + p2.vy) / 2,
               radius: PARTICLE_PROPS[ParticleType.Helium].radius,
               mass: PARTICLE_PROPS[ParticleType.Helium].mass,
               type: ParticleType.Helium,
               color: COLORS[ParticleType.Helium]
             });

             const neutronAngle = Math.random() * Math.PI * 2;
             const neutronSpeed = 15; 
             particlesToAdd.push({
               id: Date.now() + Math.random() + 1,
               x: cx,
               y: cy,
               vx: Math.cos(neutronAngle) * neutronSpeed,
               vy: Math.sin(neutronAngle) * neutronSpeed,
               radius: PARTICLE_PROPS[ParticleType.Neutron].radius,
               mass: PARTICLE_PROPS[ParticleType.Neutron].mass,
               type: ParticleType.Neutron,
               color: COLORS[ParticleType.Neutron]
             });

             // Inject Heat
             const gx = Math.min(cols - 1, Math.max(0, Math.floor(cx / GRID.CELL_SIZE)));
             const gy = Math.min(rows - 1, Math.max(0, Math.floor(cy / GRID.CELL_SIZE)));
             if(gx > 0 && gx < cols-1 && gy > 0 && gy < rows-1) {
                gridRef.current[gy][gx] += GRID.FUSION_HEAT_ADD;
             }

             // Add Shockwave
             shockwavesRef.current.push({
                x: cx,
                y: cy,
                radius: 5,
                opacity: 1.0
             });

           } else {
             // Elastic bounce
             const angle = Math.atan2(dy, dx);
             const targetDist = minDist + 0.5;
             const ax = Math.cos(angle) * targetDist;
             const ay = Math.sin(angle) * targetDist;
             
             const totalMass = p1.mass + p2.mass;
             const m1Ratio = p2.mass / totalMass;
             const m2Ratio = p1.mass / totalMass;

             p1.x -= ax * m1Ratio * 0.1; 
             p1.y -= ay * m1Ratio * 0.1;
             p2.x += ax * m2Ratio * 0.1;
             p2.y += ay * m2Ratio * 0.1;

             const tempVx = p1.vx;
             const tempVy = p1.vy;
             p1.vx = p2.vx;
             p1.vy = p2.vy;
             p2.vx = tempVx;
             p2.vy = tempVy;
           }
        }
      }
    }

    particlesToRemove.sort((a, b) => b - a).forEach(idx => {
      particles.splice(idx, 1);
    });
    particles.push(...particlesToAdd);

    // Draw Particles
    particles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fill();

      if (p.radius > 6) {
          ctx.fillStyle = 'rgba(0,0,0,0.8)'; 
          ctx.font = 'bold 9px Arial';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          let label = '';
          if(p.type === ParticleType.Deuterium) label = 'D';
          if(p.type === ParticleType.Tritium) label = 'T';
          if(p.type === ParticleType.Helium) label = 'He';
          ctx.fillText(label, p.x, p.y);
      }
    });

    // Draw Shockwaves
    if (shockwavesRef.current.length > 0) {
        ctx.lineWidth = 2;
        shockwavesRef.current.forEach(sw => {
            sw.radius += 1.5;
            sw.opacity -= 0.015;

            if (sw.opacity > 0) {
                ctx.beginPath();
                ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
                ctx.strokeStyle = `rgba(255, 255, 255, ${sw.opacity})`;
                ctx.stroke();
            }
        });
        shockwavesRef.current = shockwavesRef.current.filter(sw => sw.opacity > 0);
    }

    // Stats Updates
    frameCountRef.current++;
    if (frameCountRef.current % 10 === 0) { // Throttle calculations slightly
        const avgTemp = totalGridTemp / (rows * cols);
        const avgZ = atomCount > 0 ? totalZ / atomCount : 0;
        onStatsUpdate({
            mode: 'fusion',
            totalAtoms: atomCount,
            averageTemperature: avgTemp,
            averageAtomicNumber: avgZ,
            reactionCount: reactionCountRef.current,
            energyOutput: energyOutputRef.current,
            // Null fission stats
            uraniumCount: 0,
            fissionCount: 0,
            neutronCount: 0
        });
    }

    animationRef.current = requestAnimationFrame(update);
  }, [onStatsUpdate]);

  // Resize Handler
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

export default FusionCanvas;