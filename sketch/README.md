# HeavyMetalDetection on Wokwi (ESP32)

This project simulates an ESP32-based water quality node in Wokwi. It reads three analog inputs (pH, TDS, heavy metals via potentiometers), a DHT22 sensor, drives 3 LEDs + buzzer, and optionally sends data to Firebase.

The Wokwi diagram targets an ESP32-DevKitC V4 and is configured via `diagram.json` and `wokwi.toml`.

## Build the firmware (Arduino CLI, Windows PowerShell)

Prereqs:
- Install Arduino CLI: https://arduino.github.io/arduino-cli/latest/installation/
- Ensure the ESP32 core and required libraries are installed.

From the project folder (`sketch`):

```powershell
# 1) One-time: install ESP32 core
arduino-cli core update-index ; arduino-cli core install esp32:esp32

# 2) One-time: install libraries required by the sketch
arduino-cli lib install "DHT sensor library" ; arduino-cli lib install "Adafruit Unified Sensor" ; arduino-cli lib install ArduinoJson

# 3) Compile to the local build/ folder (produces sketch.ino.bin and sketch.ino.elf)
arduino-cli compile --fqbn esp32:esp32:esp32 --output-dir build .
```

Notes:
- The `wokwi.toml` expects the build artifacts at:
  - `build/sketch.ino.bin`
  - `build/sketch.ino.elf`
- If your ESP32 board variant differs, adjust the FQBN after `--fqbn` (e.g., `esp32:esp32:esp32da`).

## Run the Wokwi simulation
- In VS Code, open the Command Palette and run: "Wokwi: Start Simulator".
- Or click the Wokwi play button in the status bar.
- The simulator uses the compiled firmware path from `wokwi.toml`.

## Wi-Fi and Firebase
- The sketch defaults to the simulated SSID `Wokwi-GUEST` with empty password.
- Set your Firebase URL in `sketch.ino`:
  - `FIREBASE_URL = "https://your-project-id.firebaseio.com/"` (replace with your project)

## Troubleshooting
- Error: `Wokwi: firmware binary build/cloudproj.ino.bin not found`:
  - Fixed by updating `wokwi.toml` to point to `build/sketch.ino.bin` (done in this repo).
  - Make sure you compiled with Arduino CLI so the `build/` folder exists.
- If `DHT` compile errors occur, ensure both "DHT sensor library" and "Adafruit Unified Sensor" are installed.
- If compile fails on FQBN, list boards with `arduino-cli board listall esp32` and pick the appropriate one.

## Folder contents
- `sketch.ino` – main Arduino sketch
- `diagram.json` – Wokwi hardware diagram (ESP32-DevKitC V4 + sensors/LEDs)
- `wokwi.toml` – Wokwi simulator config, points to build outputs
