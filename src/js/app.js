/**
 * Main Application Entry Point
 * 
 * Initializes all modules and coordinates the application flow.
 */

import { initializeMap } from './mapVisualization.js';
import { initializeChart } from './chartVisualization.js';
import { initializeFirebase } from './firebaseService.js';
import { showStatus } from './utils.js';

// Import modules and make them globally accessible for HTML onclick handlers
import * as dataManagerModule from './dataManager.js';
import * as parameterEstimatorModule from './parameterEstimator.js';
import * as predictionEngineModule from './predictionEngine.js';
import * as firebaseServiceModule from './firebaseService.js';

/**
 * Initialize the application
 */
function initializeApp() {
    // Initialize Firebase
    const fbReady = initializeFirebase();
    
    // Initialize map
    initializeMap();
    
    // Initialize chart
    initializeChart();
    
    // Show welcome message
    showStatus("Application ready! Click 'Generate Synthetic Data' to start.", "info");
    
    console.log("✓ Water Quality Prediction Application initialized successfully!");

    // If Firebase is configured, subscribe to realtime node updates
    if (fbReady) {
        window.firebaseService.subscribeToRealtimeNodes();
    }
}

// Make modules globally accessible for HTML onclick handlers
window.dataManager = dataManagerModule;
window.parameterEstimator = parameterEstimatorModule;
window.predictionEngine = predictionEngineModule;
window.firebaseService = firebaseServiceModule;

// Initialize when DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeApp);
} else {
    initializeApp();
}
