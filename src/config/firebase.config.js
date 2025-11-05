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
  apiKey: "AIzaSyBZT3_GpR6RMIS8Wexbv_qSv8hCc6zSAi8",
  authDomain: "cloud-project-5f525.firebaseapp.com",
  databaseURL: "https://cloud-project-5f525-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "cloud-project-5f525",
  storageBucket: "cloud-project-5f525.firebasestorage.app",
  messagingSenderId: "221218555434",
  appId: "1:221218555434:web:90de5d73e7d885e5a52553",
  measurementId: "G-F0E6R23327"
};

// Check if Firebase is configured
export const isFirebaseConfigured = firebaseConfig.apiKey !== "YOUR_API_KEY_HERE";
