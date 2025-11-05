/**
 * Prediction Engine Module
 * 
 * Implements the diffusion + rainfall prediction model:
 * C_next = C + Δt [ D * Σ_j w_ij (C_j − C_i) + γ * R_i * C_i ]
 */

import { state, getNodeById, updateNodeConcentration, addTimeSeriesPoint } from './state.js';
import { calculateDistance, showStatus, getInputValue } from './utils.js';
import { updateNodeColors } from './mapVisualization.js';
import { updateTimeSeriesChart } from './chartVisualization.js';

/**
 * Run one time-step of the prediction model
 */
export function runPrediction() {
    if (state.D === null || state.gamma === null) {
        showStatus("Please estimate parameters first.", "error");
        return;
    }
    
    const dt = getInputValue('timeStep');
    const threshold = getInputValue('threshold');
    
    // Calculate next concentrations
    const newConcentrations = {};
    
    state.nodes.forEach(node => {
        const neighbors = state.adjacencyList[node.id] || [];
        const C_i = parseFloat(node.heavyMetal_mgL);
        const R_i = parseFloat(node.rainfall);
        
        let diffusionTerm = 0;
        let totalWeight = 0;
        
        neighbors.forEach(neighborId => {
            const neighbor = getNodeById(neighborId);
            const C_j = parseFloat(neighbor.heavyMetal_mgL);
            const dist = calculateDistance(node.lat, node.lon, neighbor.lat, neighbor.lon);
            const w_ij = 1 / (dist + 0.1);
            
            diffusionTerm += w_ij * (C_j - C_i);
            totalWeight += w_ij;
        });
        
        // Normalize diffusion term
        if (totalWeight > 0) {
            diffusionTerm /= totalWeight;
        }
        
        // Rainfall term
        const rainfallTerm = state.gamma * R_i * C_i;
        
        // Update concentration: C_next = C + Δt * [D * diffusion + rainfall]
        const dC = dt * (state.D * diffusionTerm + rainfallTerm);
        let C_next = C_i + dC;
        
        // Ensure non-negative
        C_next = Math.max(0, C_next);
        
        newConcentrations[node.id] = C_next;
    });
    
    // Update node concentrations and time series
    state.nodes.forEach(node => {
        const newConc = newConcentrations[node.id];
        updateNodeConcentration(node.id, newConc);
        addTimeSeriesPoint(node.id, newConc);
    });
    
    // Update visualizations
    updateNodeColors();
    
    // Update chart if a node is selected
    if (state.selectedNodeId) {
        updateTimeSeriesChart();
    }
    
    showStatus("Prediction completed! Node colors updated.", "success");
}
