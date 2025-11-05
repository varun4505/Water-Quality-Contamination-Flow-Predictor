/**
 * Firebase Configuration
 * 
 * STUDENTS: Replace these placeholder values with your own Firebase project credentials
 * 
 * To get your Firebase config:
 * 1. Go to Firebase Console (https://console.firebase.google.com/)
 * 2. Select your project
 * 3. Click on Project Settings (gear icon)
 * 4. Scroll down to "Your apps" section
 * 5. Copy the firebaseConfig object
 */

export const firebaseConfig = {
  apiKey: "",
  authDomain: "",
  databaseURL: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: "",
  measurementId: ""
};

// Check if Firebase is configured
export const isFirebaseConfigured = firebaseConfig.apiKey !== "YOUR_API_KEY_HERE";

