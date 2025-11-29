import { GoogleGenAI } from "@google/genai";
import { SimulationStats } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getSimulationExplanation = async (stats: SimulationStats): Promise<string> => {
  try {
    let prompt = "";

    if (stats.mode === 'fusion') {
        prompt = `
        You are an expert physics teacher guiding a student through a NUCLEAR FUSION simulation.
        
        Current State:
        - Temperature: ${stats.averageTemperature.toFixed(1)} MK
        - Total Atoms: ${stats.totalAtoms}
        - Reactions: ${stats.reactionCount}
        - Energy: ${stats.energyOutput.toFixed(0)} MeV

        Explain the efficiency of fusion given this temperature (Coulomb barrier) and density. 
        Keep it concise (max 3 sentences) and encouraging.
        `;
    } else {
        prompt = `
        You are an expert physics teacher guiding a student through a NUCLEAR FISSION simulation.
        
        Current State:
        - U-235 Remaining: ${stats.uraniumCount}
        - Active Neutrons: ${stats.neutronCount}
        - Fission Events: ${stats.fissionCount}
        
        Explain the concept of a Chain Reaction based on these numbers. Are the neutrons finding targets or escaping?
        Keep it concise (max 3 sentences) and encouraging.
        `;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "Simulation data unavailable. Try adjusting parameters.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "The teaching assistant is currently offline. Please check your network connection.";
  }
};
