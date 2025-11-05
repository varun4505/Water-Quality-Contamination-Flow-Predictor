# 💧 Water Quality Contamination Flow Predictor

A full-stack web application that visualizes a rainfall-weighted contamination-flow prediction model for IoT water-quality sensor networks.

## 📁 Project Structure

```
HeavyMetalDetection/
├── index.html                          # Main HTML file
├── README.md                           # Project documentation
├── water-quality-predictor.html        # Single-file version (legacy)
└── src/
    ├── css/
    │   └── styles.css                  # All application styles
    ├── js/
    │   ├── app.js                      # Application entry point
    │   ├── state.js                    # Global state management
    │   ├── utils.js                    # Utility functions
    │   ├── dataManager.js              # Data generation & adjacency
    │   ├── mapVisualization.js         # Leaflet map operations
    │   ├── chartVisualization.js       # Chart.js time series
    │   ├── parameterEstimator.js       # Parameter estimation (D, γ)
    │   ├── predictionEngine.js         # Diffusion prediction model
    │   └── firebaseService.js          # Firebase CRUD operations
    └── config/
        └── firebase.config.js          # Firebase configuration
```

## 🚀 Getting Started

### Prerequisites
- Modern web browser (Chrome, Firefox, Safari, Edge)
- Firebase account (optional, for cloud persistence)
- Local web server (optional, for development)

### Installation

1. **Clone or download this repository**
   ```bash
   cd HeavyMetalDetection
   ```

2. **Configure Firebase (Optional)**
   - Open `src/config/firebase.config.js`
   - Replace placeholder values with your Firebase project credentials
   - Get credentials from [Firebase Console](https://console.firebase.google.com/)

3. **Run the application**
   
   **Option A: Direct file opening (for demo mode)**
   - Simply open `index.html` in your web browser
   
   **Option B: Local server (recommended for Firebase)**
   ```bash
   # Using Python
   python -m http.server 8000
   
   # Using Node.js
   npx http-server
   
   # Using VS Code Live Server extension
   # Right-click index.html → Open with Live Server
   ```
   
   Then navigate to `http://localhost:8000`

## 🧪 IoT Simulation: ESP32 + Python Firebase Bridge

This repository includes three ESP32 sketches that output JSON lines to Serial once per second, plus a Python bridge that forwards those readings to Firebase Realtime Database.

### 1) Flash the ESP32 nodes (3 boards or run individually)

Files are under `sketch/nodes/`:

- `Node_01.ino` – Baseline values
- `Node_02.ino` – Slightly higher pH and TDS
- `Node_03.ino` – More acidic and higher heavy-metal values

Each sketch uses:
- DHT22 on pin 15 (temperature + humidity used as rainfall proxy)
- Three potentiometers on ADC pins 34/35/32 (pH, TDS, heavy metal)

Steps (Arduino IDE):
1. Board: ESP32 Dev Module; Port: COMx matching your device
2. Open each sketch and upload to a separate ESP32
3. Open Serial Monitor for each at 115200 baud to verify lines like:
   `{ "node_id":"Node_01", "lat":28.6189, "lon":77.2140, ... }`

Note: The legacy `sketch/sketch.ino` posts directly to Firebase. For this demo, prefer the three `nodes/*.ino` sketches that print to Serial and let the Python bridge upload.

### Using Wokwi locally (optional, no hardware)

You can run the ESP32 nodes in Wokwi locally. There are two ways to integrate with this project:

1) Simpler (recommended for Wokwi): push directly to Firebase from each node

- In each of `sketch/nodes/Node_0X.ino`, set `#define USE_HTTP_PUSH 1`.
- Set `FIREBASE_DB_URL` to your full regional database URL (e.g., `https://cloud-project-5f525-default-rtdb.asia-southeast1.firebasedatabase.app/`).
- Build and run the sketch in Wokwi (the default SSID `Wokwi-GUEST` works).
- Each simulated ESP32 will PUT directly to `/nodes/Node_0X` every second.
- The web dashboard will reflect updates in real time.

2) Advanced: use the Python bridge with Wokwi

- Wokwi’s built-in Serial Monitor does not expose a Windows COM port by default. To use the Python bridge as-is, you’ll need either:
   - Real ESP32 hardware (recommended), or
   - A virtual serial port/TCP-to-serial bridge that maps the Wokwi serial output to a local COM port.
- If you have a tool that streams the Wokwi serial output to stdout/TCP, we can extend the bridge to read from stdin/TCP on request.

#### Wokwi node indicators (LEDs + OLED)

Each Wokwi node now includes simple on-device indicators:

- Three LEDs wired to the ESP32 to show status at a glance:
   - Green (GPIO5) = Safe
   - Yellow (GPIO4) = Warning
   - Red (GPIO2) = Contaminated

- A 0.96" SSD1306 OLED (I2C at 0x3C) showing the current status and key readings (pH, TDS, heavy metal, temperature).
   - Wired to SDA=GPIO21, SCL=GPIO22, VCC=3V3, GND=GND
   - Libraries used: Adafruit GFX + Adafruit SSD1306

If you rebuild firmware via `build_wokwi_firmware.bat`, the script will automatically install the required libraries and generate the firmware used by the Wokwi simulator.
### 2) Create Firebase Realtime Database (test mode)

1. In Firebase Console → Realtime Database → Create Database → Test mode
2. Rules (for demo/testing only):
   ```json
   { "rules": { ".read": true, ".write": true } }
   ```
3. Expected tree:
   ```
   /nodes/
     ├─ Node_01/
     ├─ Node_02/
     └─ Node_03/
   ```

### 3) Run the Python Bridge on Windows

Requirements: Python 3.9+ on PATH

Install dependencies:

```powershell
pip install pyserial requests
```

Run the bridge (replace ports and database url):

```powershell
python .\firebase_bridge.py --database-url https://cloud-project-5f525-default-rtdb.asia-southeast1.firebasedatabase.app/ --ports COM5 COM6 COM7 --baud 115200
```

Tips:
- If you only have one board, provide a single port; you can run multiple instances for multiple boards.
- You can also set environment variables in PowerShell:
  ```powershell
   setx FIREBASE_DATABASE_URL "https://cloud-project-5f525-default-rtdb.asia-southeast1.firebasedatabase.app/"
  setx SERIAL_PORTS "COM5,COM6,COM7"
  ```

### 4) Configure the Web Dashboard

1. Open `src/config/firebase.config.js` and paste your web app config (and ensure `databaseURL` is set).
2. Start a local web server (examples above) and open `index.html`.
3. The dashboard will auto-subscribe to `/nodes` and show the three markers with colors:
   - Green = Safe
   - Yellow = Warning
   - Red = Contaminated

You’ll also see a Nodes Overview panel with pH/TDS/Heavy Metal/Rainfall and the last-updated time. Click a marker to see details and a time-series chart.

### Optional: Rainfall Spike Simulation

Use the “Simulate Rainfall Spike” button to temporarily increase rainfall locally on the UI for ~15 seconds. This helps visualize predicted contamination impact without altering the database (bridge updates may overwrite DB writes every second).

## 📖 How to Use

### Basic Workflow

1. **Generate Data**
   - Click "🎲 Generate Synthetic Data" to create random sensor nodes
   - Adjust "Number of Nodes" (5-50) before generating
   - Nodes appear on the map with connecting edges

2. **Estimate Parameters**
   - Click "📈 Estimate Parameters" to calculate:
     - **D** (Diffusion Coefficient)
     - **γ** (Rainfall Coefficient)
   - Values are computed using linear regression on the discrete diffusion model

3. **Run Prediction**
   - Click "🚀 Run Prediction" to simulate one time-step
   - Node colors update based on contamination levels:
     - 🟢 **Green** = Safe (< threshold)
     - 🟡 **Yellow** = Warning (threshold to 1.5×)
     - 🔴 **Red** = Contaminated (> 1.5× threshold)

4. **Analyze Results**
   - Click any node to view detailed information
   - Time series chart shows concentration history
   - Adjust parameters and re-run predictions

5. **Save to Firebase**
   - Click "💾 Save to Firebase" to persist data
   - Data is saved to `/nodes/` and `/predictions/` paths

## 🔬 Model Details

### Diffusion + Rainfall Model

The application implements a discrete diffusion model with rainfall contribution:

```
C_next = C + Δt [ D * Σ_j w_ij (C_j − C_i) + γ * R_i * C_i ]
```

Where:
- **C_i** = Concentration at node i (mg/L)
- **D** = Diffusion coefficient
- **w_ij** = Inverse distance weight between nodes i and j
- **γ** = Rainfall coefficient
- **R_i** = Rainfall at node i (mm)
- **Δt** = Time step

### Adjacency Graph

- Each node connects to its **3 nearest neighbors**
- Weights are calculated using **inverse distance**: `w_ij = 1 / (distance + 0.1)`
- Distance computed using **Haversine formula** for geographical accuracy

### Parameter Estimation

Simple linear regression approach:
- **D**: Estimated from spatial concentration gradients
- **γ**: Estimated from rainfall-concentration correlation
- Both normalized and scaled for numerical stability

## 🛠️ Module Descriptions

### `app.js`
Application entry point. Initializes all modules and coordinates the workflow.

### `state.js`
Centralized state management. Contains:
- Node data array
- Adjacency list
- Model parameters (D, γ)
- Map and chart instances
- Time series data

### `utils.js`
Helper functions:
- Distance calculations (Haversine)
- Color mapping for risk levels
- Status message display
- Input/output utilities

### `dataManager.js`
Data generation and graph creation:
- Synthetic node generation
- K-nearest neighbor adjacency
- Random parameter assignment

### `mapVisualization.js`
Leaflet map operations:
- Map initialization
- Node marker creation
- Edge line drawing
- Interactive popups

### `chartVisualization.js`
Chart.js time series:
- Line chart initialization
- Dynamic data updates
- Node selection handling

### `parameterEstimator.js`
Parameter estimation:
- Linear regression for D and γ
- Weighted averaging
- Gradient calculations

### `predictionEngine.js`
Prediction model implementation:
- Diffusion computation
- Rainfall contribution
- Concentration updates
- Non-negativity constraints

### `firebaseService.js`
Firebase integration:
- Connection initialization
- Data persistence to `/nodes/`
- Prediction storage to `/predictions/`
- Error handling

## 🎨 Customization

### Adjust Model Parameters
Edit values in the control panel:
- **Δt**: Time step size (default: 0.1)
- **Threshold**: Contamination threshold in mg/L (default: 5.0)
- **Number of Nodes**: Node count for generation (default: 10)

### Modify Color Scheme
Edit `src/css/styles.css`:
```css
.legend-color.safe { background: #38ef7d; }      /* Green */
.legend-color.warning { background: #ffd700; }    /* Yellow */
.legend-color.contaminated { background: #f5576c; } /* Red */
```

### Change Map Location
Edit `src/js/mapVisualization.js`:
```javascript
state.map = L.map('map').setView([YOUR_LAT, YOUR_LON], ZOOM);
```

### Adjust Adjacency (k-neighbors)
Edit `src/js/dataManager.js`:
```javascript
const k = 3; // Change to desired number of neighbors
```

## 🔥 Firebase Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project or select existing
3. Add a web app to your project
4. Enable Realtime Database
5. Set database rules (for testing):
   ```json
   {
     "rules": {
       ".read": true,
       ".write": true
     }
   }
   ```
6. Copy config to `src/config/firebase.config.js`

## 📊 Data Structure

### Node Object
```javascript
{
  id: "node_0",
  lat: 28.6139,
  lon: 77.2090,
  ph: "7.23",
  tds: "345",
  heavyMetal_mgL: "3.45",
  rainfall: "23.4",
  timestamp: "2025-11-03T10:30:00.000Z"
}
```

### Prediction Object
```javascript
{
  concentration: "3.45",
  risk: "safe",
  timestamp: "2025-11-03T10:30:00.000Z",
  diffusionCoeff: 0.1234,
  rainfallCoeff: 0.000567
}
```


## 📝 License

This project is open source and available for educational purposes.

## 👥 Contributing

Contributions are welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 🐛 Troubleshooting

### Map not loading?
- Check console for errors
- Ensure internet connection (for tile layers)
- Try refreshing the page

### Firebase not connecting?
- Verify config in `firebase.config.js`
- Check Firebase console for project status
- Review database rules

### Buttons disabled?
- Follow the workflow: Generate → Estimate → Predict
- Check console for error messages

## 📞 Support

For issues or questions:
- Check browser console for error messages
- Review this README
- Check Firebase documentation at https://firebase.google.com/docs

---
