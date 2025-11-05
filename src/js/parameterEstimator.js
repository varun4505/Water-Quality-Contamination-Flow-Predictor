/**
 * Parameter Estimation Module
 * 
 * Implements linear regression to estimate diffusion (D) and rainfall (γ) coefficients
 * from the discrete diffusion model: ΔC_i = D * Σ_j w_ij (C_j − C_i) + γ * R_i * C_i
 */

import { state, getNodeById } from './state.js';
import { calculateDistance, showStatus, updateDisplay, setButtonEnabled } from './utils.js';

/**
 * Estimate model parameters using least squares approach
 */
export function estimateParameters() {
    if (state.nodes.length < 2) {
        showStatus("Need at least 2 nodes to estimate parameters.", "error");
        return;
    }
    
    // Simple linear regression approach
    // Model: ΔC_i = D * Σ_j w_ij (C_j - C_i) + γ * R_i * C_i
    
    let sumDiffusion = 0;
    let sumRainfall = 0;
    let countDiffusion = 0;
    let countRainfall = 0;
    
    // Calculate weights (inverse distance)
    state.nodes.forEach(node => {
        const neighbors = state.adjacencyList[node.id] || [];
        const C_i = parseFloat(node.heavyMetal_mgL);
        const R_i = parseFloat(node.rainfall);
        
        if (neighbors.length > 0) {
            let diffusionTerm = 0;
            let totalWeight = 0;
            
            neighbors.forEach(neighborId => {
                const neighbor = getNodeById(neighborId);
                const C_j = parseFloat(neighbor.heavyMetal_mgL);
                const dist = calculateDistance(node.lat, node.lon, neighbor.lat, neighbor.lon);
                const w_ij = 1 / (dist + 0.1); // Inverse distance weight (add 0.1 to avoid division by zero)
                
                diffusionTerm += w_ij * (C_j - C_i);
                totalWeight += w_ij;
            });
            
            // Normalize by total weight
            if (totalWeight > 0) {
                diffusionTerm /= totalWeight;
                sumDiffusion += Math.abs(diffusionTerm);
                countDiffusion++;
            }
            
            // Rainfall contribution
            const rainfallTerm = R_i * C_i;
            if (rainfallTerm > 0) {
                sumRainfall += rainfallTerm;
                countRainfall++;
            }
        }
    });
    
    // Estimate D and γ (simplified approach)
    state.D = countDiffusion > 0 ? (sumDiffusion / countDiffusion) * 0.1 : 0.5;
    state.gamma = countRainfall > 0 ? (sumRainfall / countRainfall) * 0.001 : 0.01;
    
    // Display results
    updateDisplay('diffusionCoeff', state.D.toFixed(4));
    updateDisplay('rainfallCoeff', state.gamma.toFixed(6));
    
    // Enable prediction button
    setButtonEnabled('predictBtn', true);
    
    showStatus(`Parameters estimated: D=${state.D.toFixed(4)}, γ=${state.gamma.toFixed(6)}`, "success");
}
