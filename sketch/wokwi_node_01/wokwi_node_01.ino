// Wokwi project for Node_01
// Copied from sketch/nodes/Node_01.ino

#include <Arduino.h>
#include "DHT.h"
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

#define USE_HTTP_PUSH 1

#if USE_HTTP_PUSH
  #include <WiFi.h>
  #include <HTTPClient.h>
  const char* WIFI_SSID = "Wokwi_GUEST";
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

// Status LEDs (wired in Wokwi): Red->GPIO2, Yellow->GPIO4, Green->GPIO5
const int LED_RED = 2;
const int LED_YELLOW = 4;
const int LED_GREEN = 5;

// OLED display (SSD1306 128x64 on I2C 0x3C)
#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);

const char* NODE_ID = "Node_01";
const float LAT = 28.6139f + 0.005f;
const float LON = 77.2090f + 0.005f;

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
  pinMode(LED_RED, OUTPUT);
  pinMode(LED_YELLOW, OUTPUT);
  pinMode(LED_GREEN, OUTPUT);
  digitalWrite(LED_RED, LOW);
  digitalWrite(LED_YELLOW, LOW);
  digitalWrite(LED_GREEN, LOW);

  // Init I2C and OLED (SDA=21, SCL=22)
  Wire.begin(21, 22);
  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    // If display init fails, continue without it.
  } else {
    display.clearDisplay();
    display.setTextSize(1);
    display.setTextColor(SSD1306_WHITE);
    display.setCursor(0, 0);
    display.println("Node_01 Ready");
    display.display();
  }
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

  float ph = constrain(mapf(rawPH, 0, 4095, 6.5, 7.8), 0, 14);
  float tds = constrain(mapf(rawTDS, 0, 4095, 120, 450), 0, 2000);
  float heavy = constrain(mapf(rawHM, 0, 4095, 0.002, 0.015), 0.0, 0.2);

  float humidity = dht.readHumidity();
  float temperature = dht.readTemperature();
  if (isnan(humidity)) humidity = 45.0f;
  if (isnan(temperature)) temperature = 27.5f;
  float rainfall = constrain(mapf(humidity, 0, 100, 0, 100), 0, 150);

  String status = classify(ph, tds, heavy, rainfall);
  unsigned long ts = millis();

  // Drive LEDs based on status
  digitalWrite(LED_RED, LOW);
  digitalWrite(LED_YELLOW, LOW);
  digitalWrite(LED_GREEN, LOW);
  if (status == "Safe") {
    digitalWrite(LED_GREEN, HIGH);
  } else if (status == "Warning") {
    digitalWrite(LED_YELLOW, HIGH);
  } else {
    digitalWrite(LED_RED, HIGH);
  }

  // Update OLED with key info
  if (display.width() > 0) {
    display.clearDisplay();
    display.setCursor(0, 0);
    display.print(NODE_ID);
    display.print(" ");
    display.println(status);
    display.setCursor(0, 16);
    display.print("pH:"); display.print(ph, 1);
    display.print(" TDS:"); display.print(tds, 0);
    display.setCursor(0, 32);
    display.print("HM:"); display.print(heavy, 3); display.print("mg/L");
    display.setCursor(0, 48);
    display.print("T:"); display.print(temperature, 1); display.print("C ");
    display.display();
  }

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
