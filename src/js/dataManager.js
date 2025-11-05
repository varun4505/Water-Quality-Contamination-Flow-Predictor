/**
 * Data Manager Module
 * 
 * Handles generation of synthetic sensor node data and adjacency graph creation.
 */

import { state, resetState, addTimeSeriesPoint } from './state.js';
import { calculateDistance, showStatus, getInputValue, setButtonEnabled } from './utils.js';
import { visualizeNodes, visualizeEdges, clearMapElements } from './mapVisualization.js';

/**
 * Generate synthetic sensor node data
 */
export function generateSyntheticData() {
    const numNodes = parseInt(getInputValue('numNodes'));
    
    // Clear existing data
    resetState();
    
    // Clear map markers and edges
    clearMapElements();
    
    // Define bounding box (small area around Delhi, India)
    const centerLat = 28.6139;
    const centerLon = 77.2090;
    const latRange = 0.05; // ~5km
    const lonRange = 0.05;
    
    // Generate random nodes
    for (let i = 0; i < numNodes; i++) {
        const node = {
            id: `node_${i}`,
            lat: centerLat + (Math.random() - 0.5) * latRange,
            lon: centerLon + (Math.random() - 0.5) * lonRange,
            ph: (6 + Math.random() * 2).toFixed(2), // pH 6-8
            tds: (100 + Math.random() * 400).toFixed(0), // TDS 100-500 ppm
            heavyMetal_mgL: (Math.random() * 10).toFixed(2), // 0-10 mg/L
            rainfall: (Math.random() * 50).toFixed(1), // 0-50 mm
            timestamp: new Date().toISOString()
        };
        state.nodes.push(node);
        
        // Initialize time series for this node
        addTimeSeriesPoint(node.id, parseFloat(node.heavyMetal_mgL));
    }
    
    // Create adjacency based on geographical distance
    createAdjacencyGraph();
    
    // Visualize on map
    visualizeNodes();
    visualizeEdges();
    
    // Fit map to show all nodes
    if (state.nodes.length > 0) {
        const bounds = state.nodes.map(n => [n.lat, n.lon]);
        state.map.fitBounds(bounds, { padding: [50, 50] });
    }
    
    // Enable analysis buttons
    setButtonEnabled('estimateBtn', true);
    setButtonEnabled('saveBtn', true);
    
    // Reset parameter display
    document.getElementById('diffusionCoeff').textContent = 'Not calculated';
    document.getElementById('rainfallCoeff').textContent = 'Not calculated';
    
    showStatus(`Generated ${numNodes} synthetic nodes with random data.`, "success");
}

/**
 * Create adjacency graph based on k-nearest neighbors
 */
function createAdjacencyGraph() {
    state.adjacencyList = {};
    const k = 3; // Connect to k nearest neighbors
    
    // Calculate distances between all pairs
    for (let i = 0; i < state.nodes.length; i++) {
        const node = state.nodes[i];
        const distances = [];
        
        for (let j = 0; j < state.nodes.length; j++) {
            if (i !== j) {
                const neighbor = state.nodes[j];
                const dist = calculateDistance(node.lat, node.lon, neighbor.lat, neighbor.lon);
                distances.push({ neighborId: neighbor.id, distance: dist });
            }
        }
        
        // Sort by distance and take k nearest
        distances.sort((a, b) => a.distance - b.distance);
        state.adjacencyList[node.id] = distances.slice(0, k).map(d => d.neighborId);
    }
}
