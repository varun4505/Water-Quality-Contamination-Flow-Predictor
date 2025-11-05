// Node_03: More acidic and higher heavy-metal values
// Outputs one JSON line per second to Serial
// Fields: { node_id, lat, lon, ph, tds, heavyMetal_mgL, rainfall_mm, temperature, status, timestamp }

#include <Arduino.h>
#include "DHT.h"

// Optional: push directly to Firebase over WiFi (useful for Wokwi local)
#define USE_HTTP_PUSH 1

#if USE_HTTP_PUSH
  #include <WiFi.h>
  #include <HTTPClient.h>
  const char* WIFI_SSID = "Wokwi-GUEST";
  const char* WIFI_PASS = "";
  const char* FIREBASE_DB_URL = "https://cloud-project-5f525-default-rtdb.asia-southeast1.firebasedatabase.app/";
  String FIREBASE_URL = String(FIREBASE_DB_URL);
#endif

#define DHTPIN 15
#define DHTTYPE DHT22
DHT dht(DHTPIN, DHTTYPE);

const int PH_PIN = 34;
const int TDS_PIN = 35;
const int HEAVY_PIN = 32;

const char* NODE_ID = "Node_03";
const float LAT = 28.6139f - 0.010f; // position offset
const float LON = 77.2090f - 0.008f;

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
  analogReadResolution(12);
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
  int rawPH = analogRead(PH_PIN);
  int rawTDS = analogRead(TDS_PIN);
  int rawHM = analogRead(HEAVY_PIN);

  // Node_03: more acidic (lower pH) and higher heavy metal band
  float ph = constrain(mapf(rawPH, 0, 4095, 5.2, 7.0), 0, 14);
  float tds = constrain(mapf(rawTDS, 0, 4095, 180, 600), 0, 3000);            // ppm
  float heavy = constrain(mapf(rawHM, 0, 4095, 0.010, 0.045), 0.0, 0.5);      // mg/L

  float humidity = dht.readHumidity();
  float temperature = dht.readTemperature();
  if (isnan(humidity)) humidity = 60.0f;
  if (isnan(temperature)) temperature = 29.0f;
  float rainfall = constrain(mapf(humidity, 0, 100, 0, 100), 0, 150);

  String status = classify(ph, tds, heavy, rainfall);
  unsigned long ts = millis();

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
