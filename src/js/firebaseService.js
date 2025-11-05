/**
 * Firebase Service Module
 * 
 * Handles all Firebase Realtime Database operations including
 * initialization, reading from /nodes/, and writing to /predictions/.
 */

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import { getDatabase, ref, set, get, child, onValue } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js';
import { firebaseConfig, isFirebaseConfigured } from '../config/firebase.config.js';
import { state, addTimeSeriesPoint } from './state.js';
import { showStatus, getInputValue, getRiskLevel } from './utils.js';
import { syncMarkersFromState, updateNodeColors, renderNodesOverview } from './mapVisualization.js';

let firebaseApp = null;
let database = null;

/**
 * Initialize Firebase connection
 */
export function initializeFirebase() {
    try {
        if (isFirebaseConfigured) {
            firebaseApp = initializeApp(firebaseConfig);
            database = getDatabase(firebaseApp);
            updateFirebaseStatus(true);
            return true;
        } else {
            updateFirebaseStatus(false);
            return false;
        }
    } catch (error) {
        console.error("Firebase initialization error:", error);
        updateFirebaseStatus(false);
        return false;
    }
}

/**
 * Update Firebase status indicator in UI
 */
function updateFirebaseStatus(connected) {
    const statusDiv = document.getElementById('firebaseStatus');
    if (connected) {
        statusDiv.className = 'badge badge-success';
        statusDiv.innerHTML = `
            <i data-lucide="check-circle" class="w-3 h-3"></i>
            Connected to Firebase
        `;
    } else {
        statusDiv.className = 'badge badge-destructive';
        statusDiv.innerHTML = `
            <i data-lucide="x-circle" class="w-3 h-3"></i>
            Not Connected (Demo Mode)
        `;
    }
    
    // Initialize icons
    if (window.lucide) {
        lucide.createIcons();
    }
}

/**
 * Save nodes and predictions to Firebase
 */
export async function saveToFirebase() {
    if (state.nodes.length === 0) {
        showStatus("No data to save. Generate data first.", "error");
        return;
    }
    
    if (!isFirebaseConfigured) {
        showStatus("Firebase not configured. Running in demo mode.", "info");
        return;
    }
    
    try {
        const threshold = getInputValue('threshold');
        
        // Prepare data for Firebase
        const nodesData = {};
        const predictions = {};
        
        state.nodes.forEach(node => {
            nodesData[node.id] = node;
            predictions[node.id] = {
                concentration: node.heavyMetal_mgL,
                risk: getRiskLevel(parseFloat(node.heavyMetal_mgL), threshold),
                timestamp: node.timestamp,
                diffusionCoeff: state.D,
                rainfallCoeff: state.gamma
            };
        });
        
        // Save to Firebase
        const nodesRef = ref(database, 'nodes');
        const predictionsRef = ref(database, 'predictions');
        
        await set(nodesRef, nodesData);
        await set(predictionsRef, predictions);
        
        showStatus("Data saved to Firebase successfully!", "success");
    } catch (error) {
        showStatus("Error saving to Firebase: " + error.message, "error");
        console.error("Firebase save error:", error);
    }
}

/**
 * Load nodes from Firebase
 */
export async function loadFromFirebase() {
    if (!isFirebaseConfigured) {
        showStatus("Firebase not configured. Use 'Generate Synthetic Data' instead.", "info");
        return null;
    }
    
    try {
        const dbRef = ref(database);
        const snapshot = await get(child(dbRef, 'nodes'));
        
        if (snapshot.exists()) {
            showStatus("Data loaded from Firebase successfully!", "success");
            return snapshot.val();
        } else {
            showStatus("No data found in Firebase.", "info");
            return null;
        }
    } catch (error) {
        showStatus("Error loading from Firebase: " + error.message, "error");
        console.error("Firebase load error:", error);
        return null;
    }
}

/**
 * Load predictions from Firebase
 */
export async function loadPredictionsFromFirebase() {
    if (!isFirebaseConfigured) {
        return null;
    }
    
    try {
        const dbRef = ref(database);
        const snapshot = await get(child(dbRef, 'predictions'));
        
        if (snapshot.exists()) {
            return snapshot.val();
        }
        return null;
    } catch (error) {
        console.error("Error loading predictions:", error);
        return null;
    }
}

/**
 * Subscribe to real-time updates on /nodes and reflect on map + UI
 */
export function subscribeToRealtimeNodes() {
    if (!isFirebaseConfigured || !database) return;

    const nodesRef = ref(database, 'nodes');
    onValue(nodesRef, (snapshot) => {
        const val = snapshot.val() || {};
        // Convert to array of nodes with id field
        const nodes = Object.entries(val).map(([id, data]) => ({
            id,
            ...data
        }));

        // Update state
        state.nodes = nodes.map(n => ({
            id: n.node_id || n.id,
            lat: Number(n.lat),
            lon: Number(n.lon),
            ph: Number(n.ph).toFixed(2),
            tds: Number(n.tds).toFixed(0),
            heavyMetal_mgL: Number(n.heavyMetal_mgL).toFixed(2),
            rainfall: Number(n.rainfall_mm).toFixed(1),
            temperature: n.temperature !== undefined ? Number(n.temperature).toFixed(1) : undefined,
            status: n.status || undefined,
            timestamp: n.timestamp || new Date().toISOString()
        }));

        // Update time series with latest point
        state.nodes.forEach(n => {
            const v = parseFloat(n.heavyMetal_mgL);
            if (!isNaN(v)) addTimeSeriesPoint(n.id, v);
        });

        // Sync map markers and colors
        syncMarkersFromState();
        updateNodeColors();

        // Update overview panel
        renderNodesOverview();
    }, (error) => {
        console.error('Realtime subscription error:', error);
        showStatus('Error subscribing to Firebase updates: ' + error.message, 'error');
    });
}

/**
 * Optional: local-only rainfall spike simulation for demo purposes.
 * Multiplies rainfall for all nodes temporarily and updates visualization.
 */
export function simulateRainfallSpike(multiplier = 2, durationMs = 15000) {
    if (state.nodes.length === 0) {
        showStatus('No nodes to simulate. Wait for Firebase data or generate synthetic data.', 'info');
        return;
    }
    const original = state.nodes.map(n => ({ id: n.id, rainfall: Number(n.rainfall) }));
    state.nodes.forEach(n => {
        const bumped = Number(n.rainfall) * multiplier;
        n.rainfall = bumped.toFixed(1);
    });
    updateNodeColors();
    renderNodesOverview();
    showStatus(`Simulated rainfall spike x${multiplier} for ${Math.round(durationMs/1000)}s`, 'success');

    setTimeout(() => {
        // Restore
        original.forEach(o => {
            const node = state.nodes.find(n => n.id === o.id);
            if (node) node.rainfall = o.rainfall.toFixed(1);
        });
        updateNodeColors();
        renderNodesOverview();
        showStatus('Rainfall spike ended', 'info');
    }, durationMs);
}
