/**
 * Chart Visualization Module
 * 
 * Handles Chart.js time series visualization for node concentration history.
 */

import { state } from './state.js';

/**
 * Initialize the Chart.js time series chart
 */
export function initializeChart() {
    const ctx = document.getElementById('timeSeriesChart').getContext('2d');
    state.chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Heavy Metal Concentration (mg/L)',
                data: [],
                borderColor: '#667eea',
                backgroundColor: 'rgba(102, 126, 234, 0.1)',
                borderWidth: 3,
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                },
                title: {
                    display: true,
                    text: 'Select a node on the map to view its concentration history'
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Concentration (mg/L)'
                    }
                },
                x: {
                    title: {
                        display: true,
                        text: 'Time Step'
                    }
                }
            }
        }
    });
}

/**
 * Update the time series chart with selected node data
 */
export function updateTimeSeriesChart() {
    if (!state.selectedNodeId || !state.timeSeriesData[state.selectedNodeId]) return;
    
    const data = state.timeSeriesData[state.selectedNodeId];
    const labels = data.map((_, index) => `T${index}`);
    
    state.chart.data.labels = labels;
    state.chart.data.datasets[0].data = data;
    state.chart.options.plugins.title.text = `Concentration History - ${state.selectedNodeId}`;
    state.chart.update();
}
