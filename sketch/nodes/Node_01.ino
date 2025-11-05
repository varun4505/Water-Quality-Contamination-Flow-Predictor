// Node_01: Baseline values
// Outputs one JSON line per second to Serial
// Fields: { node_id, lat, lon, ph, tds, heavyMetal_mgL, rainfall_mm, temperature, status, timestamp }
// Hardware: DHT22 + 3x potentiometers on ADC for pH, TDS, Heavy Metal

#include <Arduino.h>
#include "DHT.h"

// Optional: push directly to Firebase over WiFi (useful for Wokwi local)
// Set to 1 to enable HTTP PUT to Firebase in addition to Serial output
#define USE_HTTP_PUSH 1

#if USE_HTTP_PUSH
  #include <WiFi.h>
  #include <HTTPClient.h>
  // WiFi (Wokwi local default)
  const char* WIFI_SSID = "Wokwi-GUEST";
  const char* WIFI_PASS = "";
  // Use full Firebase DB URL (regional endpoints supported). Include trailing slash.
  const char* FIREBASE_DB_URL = "https://cloud-project-5f525-default-rtdb.asia-southeast1.firebasedatabase.app/";
  String FIREBASE_URL = String(FIREBASE_DB_URL);
#endif

// ----- DHT22 -----
#define DHTPIN 15
#define DHTTYPE DHT22
DHT dht(DHTPIN, DHTTYPE);

// ----- Analog pins (potentiometers) -----
const int PH_PIN = 34;         // Potentiometer 1
const int TDS_PIN = 35;        // Potentiometer 2
const int HEAVY_PIN = 32;      // Potentiometer 3

// ----- Node identity & location (Delhi vicinity) -----
const char* NODE_ID = "Node_01";
const float LAT = 28.6139f + 0.005f;  // baseline
const float LON = 77.2090f + 0.005f;

// ----- Helpers -----
float mapf(float x, float in_min, float in_max, float out_min, float out_max) {
  return (x - in_min) * (out_max - out_min) / (in_max - in_min) + out_min;
}

String classify(float ph, float tds, float heavy, float rain) {
  if ((ph < 6.5 || ph > 8.5) || tds > 500 || heavy > 0.02 || rain > 80)
    return "Contaminated";
  else if (tds > 300 || heavy > 0.01)
    return "Warning";
  else
    return "Safe";
}

void setup() {
  Serial.begin(115200);
  dht.begin();
  analogReadResolution(12); // ESP32: 0-4095
  // Stable start
  delay(1000);

#if USE_HTTP_PUSH
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  unsigned long wifiStart = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - wifiStart < 15000) {
    delay(250);
  }
#endif
}

void loop() {
  // Read pots and map to ranges
  int rawPH = analogRead(PH_PIN);
  int rawTDS = analogRead(TDS_PIN);
  int rawHM = analogRead(HEAVY_PIN);

  // Baseline mapping (Node_01: nominal ranges)
  float ph = constrain(mapf(rawPH, 0, 4095, 6.5, 7.8), 0, 14);
  float tds = constrain(mapf(rawTDS, 0, 4095, 120, 450), 0, 2000);            // ppm
  float heavy = constrain(mapf(rawHM, 0, 4095, 0.002, 0.015), 0.0, 0.2);      // mg/L

  // DHT as proxy for rainfall + temperature
  float humidity = dht.readHumidity();
  float temperature = dht.readTemperature();
  if (isnan(humidity)) humidity = 45.0f; // fallback
  if (isnan(temperature)) temperature = 27.5f;

  // Convert humidity to rainfall proxy (0-100mm)
  float rainfall = constrain(mapf(humidity, 0, 100, 0, 100), 0, 150);

  String status = classify(ph, tds, heavy, rainfall);

  // Timestamp (ms since boot)
  unsigned long ts = millis();

  // Emit compact JSON line
  String json;
  json.reserve(256);
  json += "{\"node_id\":\""; json += NODE_ID; json += "\",";
  json += "\"lat\":"; json += String(LAT, 6); json += ",";
  json += "\"lon\":"; json += String(LON, 6); json += ",";
  json += "\"ph\":"; json += String(ph, 2); json += ",";
  json += "\"tds\":"; json += String(tds, 0); json += ",";
  json += "\"heavyMetal_mgL\":"; json += String(heavy, 3); json += ",";
  json += "\"rainfall_mm\":"; json += String(rainfall, 1); json += ",";
  json += "\"temperature\":"; json += String(temperature, 1); json += ",";
  json += "\"status\":\""; json += status; json += "\",";
  json += "\"timestamp\":"; json += String(ts); json += "}";

  Serial.println(json);

#if USE_HTTP_PUSH
  static unsigned long lastHttp = 0;
  if (millis() - lastHttp > 1000 && WiFi.status() == WL_CONNECTED) {
    String url = FIREBASE_URL + "nodes/" + NODE_ID + ".json";
    HTTPClient http;
    http.begin(url);
    http.addHeader("Content-Type", "application/json");
    int code = http.PUT(json);
    http.end();
    lastHttp = millis();
  }
#endif

  delay(1000);
}
