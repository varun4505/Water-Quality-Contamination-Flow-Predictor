/**
 * Utility Functions
 * 
 * Collection of helper functions used throughout the application.
 */

/**
 * Calculate Haversine distance between two lat/lon points (in km)
 * 
 * @param {number} lat1 - Latitude of first point
 * @param {number} lon1 - Longitude of first point
 * @param {number} lat2 - Latitude of second point
 * @param {number} lon2 - Longitude of second point
 * @returns {number} Distance in kilometers
 */
export function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

/**
 * Get color based on concentration level and threshold
 * 
 * @param {number} concentration - Current concentration value
 * @param {number} threshold - Contamination threshold
 * @returns {string} Hex color code
 */
export function getNodeColor(concentration, threshold) {
    if (concentration < threshold) {
        return '#38ef7d'; // Safe - green
    } else if (concentration < threshold * 1.5) {
        return '#ffd700'; // Warning - yellow
    } else {
        return '#f5576c'; // Contaminated - red
    }
}

/**
 * Get risk level based on concentration
 * 
 * @param {number} concentration - Current concentration value
 * @param {number} threshold - Contamination threshold
 * @returns {string} Risk level: 'safe', 'warning', or 'contaminated'
 */
export function getRiskLevel(concentration, threshold) {
    if (concentration < threshold) return "safe";
    if (concentration < threshold * 1.5) return "warning";
    return "contaminated";
}

/**
 * Display status message to user
 * 
 * @param {string} message - Message to display
 * @param {string} type - Message type: 'success', 'error', or 'info'
 */
export function showStatus(message, type) {
    const container = document.getElementById('statusContainer');
    const statusDiv = document.createElement('div');
    statusDiv.className = `status-message status-${type}`;
    
    // Add icon based on type
    const iconMap = {
        success: 'check-circle',
        error: 'alert-circle',
        info: 'info'
    };
    
    statusDiv.innerHTML = `
        <div class="flex items-center gap-2">
            <i data-lucide="${iconMap[type]}" class="w-4 h-4"></i>
            <span>${message}</span>
        </div>
    `;
    
    container.innerHTML = '';
    container.appendChild(statusDiv);
    
    // Initialize icons
    if (window.lucide) {
        lucide.createIcons();
    }
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        statusDiv.remove();
    }, 5000);
}

/**
 * Get value from input element
 * 
 * @param {string} elementId - ID of the input element
 * @returns {number} Parsed number value
 */
export function getInputValue(elementId) {
    return parseFloat(document.getElementById(elementId).value);
}

/**
 * Update parameter display
 * 
 * @param {string} elementId - ID of the display element
 * @param {number|string} value - Value to display
 */
export function updateDisplay(elementId, value) {
    document.getElementById(elementId).textContent = value;
}

/**
 * Enable or disable a button
 * 
 * @param {string} buttonId - ID of the button element
 * @param {boolean} enabled - Whether to enable the button
 */
export function setButtonEnabled(buttonId, enabled) {
    document.getElementById(buttonId).disabled = !enabled;
}

/**
 * Generate random number within range
 * 
 * @param {number} min - Minimum value
 * @param {number} max - Maximum value
 * @returns {number} Random number
 */
export function randomInRange(min, max) {
    return min + Math.random() * (max - min);
}
