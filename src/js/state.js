/**
 * Global Application State
 * 
 * Centralized state management for the water quality prediction application.
 * Contains all data structures and state variables used across modules.
 */

export const state = {
    // Core data
    nodes: [],                  // Array of sensor nodes with location and measurements
    adjacencyList: {},          // Graph structure: { nodeId: [neighborIds] }
    
    // Model parameters
    D: null,                    // Diffusion coefficient
    gamma: null,                // Rainfall coefficient
    
    // Visualization
    map: null,                  // Leaflet map instance
    nodeMarkers: {},            // Map of nodeId to Leaflet marker
    edgeLines: [],              // Array of Leaflet polylines
    chart: null,                // Chart.js instance
    
    // Time series data
    timeSeriesData: {},         // Map of nodeId to array of concentration values
    selectedNodeId: null,       // Currently selected node for chart display
};

/**
 * Reset the application state (except map and chart instances)
 */
export function resetState() {
    state.nodes = [];
    state.adjacencyList = {};
    state.D = null;
    state.gamma = null;
    state.nodeMarkers = {};
    state.edgeLines = [];
    state.timeSeriesData = {};
    state.selectedNodeId = null;
}

/**
 * Get a node by ID
 */
export function getNodeById(nodeId) {
    return state.nodes.find(n => n.id === nodeId);
}

/**
 * Update a node's concentration
 */
export function updateNodeConcentration(nodeId, concentration) {
    const node = getNodeById(nodeId);
    if (node) {
        node.heavyMetal_mgL = concentration.toFixed(2);
        node.timestamp = new Date().toISOString();
    }
}

/**
 * Add time series data point for a node
 */
export function addTimeSeriesPoint(nodeId, value) {
    if (!state.timeSeriesData[nodeId]) {
        state.timeSeriesData[nodeId] = [];
    }
    state.timeSeriesData[nodeId].push(value);
}
