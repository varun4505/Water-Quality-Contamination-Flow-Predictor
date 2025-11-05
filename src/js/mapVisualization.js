/**
 * Map Visualization Module
 * 
 * Handles all Leaflet map operations including node markers and edge lines.
 */

import { state, getNodeById } from './state.js';
import { getNodeColor, getInputValue } from './utils.js';
import { updateTimeSeriesChart } from './chartVisualization.js';

/**
 * Initialize the Leaflet map
 */
export function initializeMap() {
    // Initialize Leaflet map centered on a default location
    state.map = L.map('map').setView([28.6139, 77.2090], 13); // Delhi, India as default

    // Add OpenStreetMap tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19
    }).addTo(state.map);
}

/**
 * Clear all map elements (markers and edges)
 */
export function clearMapElements() {
    // Remove all markers
    Object.values(state.nodeMarkers).forEach(marker => state.map.removeLayer(marker));
    state.nodeMarkers = {};
    
    // Remove all edges
    state.edgeLines.forEach(line => state.map.removeLayer(line));
    state.edgeLines = [];
}

/**
 * Visualize nodes on the map
 */
export function visualizeNodes() {
    const threshold = getInputValue('threshold');
    
    state.nodes.forEach(node => {
        const color = getNodeColor(parseFloat(node.heavyMetal_mgL), threshold);
        
        const marker = L.circleMarker([node.lat, node.lon], {
            radius: 10,
            fillColor: color,
            color: '#333',
            weight: 2,
            opacity: 1,
            fillOpacity: 0.8,
            className: 'node-marker'
        });
        
        // Create popup with node information
        const popupContent = buildPopup(node);
        marker.bindPopup(popupContent);
        
        // Click handler to show time series
        marker.on('click', () => {
            state.selectedNodeId = node.id;
            updateNodeInfo(node);
            updateTimeSeriesChart();
        });
        
        marker.addTo(state.map);
        state.nodeMarkers[node.id] = marker;
    });
}

/**
 * Visualize adjacency edges on the map
 */
export function visualizeEdges() {
    Object.keys(state.adjacencyList).forEach(nodeId => {
        const node = getNodeById(nodeId);
        const neighbors = state.adjacencyList[nodeId];
        
        neighbors.forEach(neighborId => {
            const neighbor = getNodeById(neighborId);
            
            const line = L.polyline(
                [[node.lat, node.lon], [neighbor.lat, neighbor.lon]],
                {
                    color: '#999',
                    weight: 1,
                    opacity: 0.5,
                    dashArray: '5, 5'
                }
            );
            
            line.addTo(state.map);
            state.edgeLines.push(line);
        });
    });
}

/**
 * Update node marker colors
 */
export function updateNodeColors() {
    const threshold = getInputValue('threshold');
    
    state.nodes.forEach(node => {
        const marker = state.nodeMarkers[node.id];
        if (marker) {
            const color = getNodeColor(parseFloat(node.heavyMetal_mgL), threshold);
            marker.setStyle({
                fillColor: color
            });
            
            // Add pulse animation
            const element = marker.getElement();
            if (element) {
                element.classList.add('node-pulse');
                setTimeout(() => element.classList.remove('node-pulse'), 1000);
            }
            // Update popup with latest values
            marker.setPopupContent(buildPopup(node));
        }
    });
}

/**
 * Update selected node information panel
 */
function updateNodeInfo(node) {
    const panel = document.getElementById('nodeInfoPanel');
    const infoDiv = document.getElementById('nodeInfo');
    
    panel.style.display = 'block';
    infoDiv.innerHTML = `
        <div class="space-y-2">
            <div class="flex justify-between">
                <span class="font-medium">ID:</span>
                <span class="text-muted-foreground">${node.id}</span>
            </div>
            <div class="flex justify-between">
                <span class="font-medium">Concentration:</span>
                <span class="text-muted-foreground">${node.heavyMetal_mgL} mg/L</span>
            </div>
            <div class="flex justify-between">
                <span class="font-medium">pH:</span>
                <span class="text-muted-foreground">${node.ph}</span>
            </div>
            <div class="flex justify-between">
                <span class="font-medium">TDS:</span>
                <span class="text-muted-foreground">${node.tds} ppm</span>
            </div>
            <div class="flex justify-between">
                <span class="font-medium">Rainfall:</span>
                <span class="text-muted-foreground">${node.rainfall} mm</span>
            </div>
            <div class="flex justify-between">
                <span class="font-medium">Location:</span>
                <span class="text-muted-foreground">${node.lat.toFixed(4)}, ${node.lon.toFixed(4)}</span>
            </div>
        </div>
    `;
}

/**
 * Build HTML content for marker popup
 */
function buildPopup(node) {
    const lastUpdated = node.timestamp ? new Date(node.timestamp).toLocaleString() : '—';
    const status = node.status ? node.status : '—';
    const temperature = (node.temperature !== undefined && node.temperature !== null) ? `${node.temperature} °C` : '—';
    return `
        <strong>Node ID:</strong> ${node.id}<br>
        <strong>Status:</strong> ${status}<br>
        <strong>Heavy Metal:</strong> ${node.heavyMetal_mgL} mg/L<br>
        <strong>pH:</strong> ${node.ph}<br>
        <strong>TDS:</strong> ${node.tds} ppm<br>
        <strong>Rainfall:</strong> ${node.rainfall} mm<br>
        <strong>Temp:</strong> ${temperature}<br>
        <strong>Location:</strong> ${node.lat.toFixed(4)}, ${node.lon.toFixed(4)}<br>
        <strong>Last Updated:</strong> ${lastUpdated}
    `;
}

/**
 * Sync map markers with current state.nodes (create/update/remove)
 */
export function syncMarkersFromState() {
    const threshold = getInputValue('threshold');
    const currentIds = new Set(state.nodes.map(n => n.id));

    // Remove markers that no longer exist
    Object.keys(state.nodeMarkers).forEach(id => {
        if (!currentIds.has(id)) {
            const m = state.nodeMarkers[id];
            if (m) state.map.removeLayer(m);
            delete state.nodeMarkers[id];
        }
    });

    // Upsert markers
    state.nodes.forEach(node => {
        const existing = state.nodeMarkers[node.id];
        const color = getNodeColor(parseFloat(node.heavyMetal_mgL), threshold);
        if (!existing) {
            const marker = L.circleMarker([node.lat, node.lon], {
                radius: 10,
                fillColor: color,
                color: '#333',
                weight: 2,
                opacity: 1,
                fillOpacity: 0.8,
                className: 'node-marker'
            });
            marker.bindPopup(buildPopup(node));
            marker.on('click', () => {
                state.selectedNodeId = node.id;
                updateNodeInfo(node);
                updateTimeSeriesChart();
            });
            marker.addTo(state.map);
            state.nodeMarkers[node.id] = marker;
        } else {
            existing.setStyle({ fillColor: color });
            existing.setPopupContent(buildPopup(node));
        }
    });

    // Fit bounds if first time markers were added
    if (Object.keys(state.nodeMarkers).length > 0 && state.map) {
        const bounds = Object.values(state.nodeMarkers).map(m => m.getLatLng());
        if (bounds.length >= 2) state.map.fitBounds(bounds, { padding: [40, 40] });
    }
}

/**
 * Render a small side panel listing current values per node
 */
export function renderNodesOverview() {
    const container = document.getElementById('nodesOverview');
    if (!container) return;
    const rows = state.nodes
        .slice()
        .sort((a, b) => a.id.localeCompare(b.id))
        .map(n => {
            const lastUpdated = n.timestamp ? new Date(n.timestamp).toLocaleTimeString() : '—';
            return `
                <div class="node-row">
                    <div class="node-row__title">
                        <span class="node-dot" style="background:${getNodeColor(parseFloat(n.heavyMetal_mgL), getInputValue('threshold'))}"></span>
                        ${n.id}
                    </div>
                    <div class="node-row__metrics">
                        <span>pH ${n.ph}</span>
                        <span>TDS ${n.tds} ppm</span>
                        <span>HM ${n.heavyMetal_mgL} mg/L</span>
                        <span>Rain ${n.rainfall} mm</span>
                        <span class="node-row__time">${lastUpdated}</span>
                    </div>
                </div>
            `;
        }).join('');
    container.innerHTML = rows || '<div class="text-sm text-muted-foreground">No nodes yet.</div>';
}
