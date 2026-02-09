import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-analytics.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBsmG5iHVKUzoSuGiCYqOJMTVFFc41JNYI",
  authDomain: "klasemen-minisoccer.firebaseapp.com",
  projectId: "klasemen-minisoccer",
  storageBucket: "klasemen-minisoccer.firebasestorage.app",
  messagingSenderId: "439532168956",
  appId: "1:439532168956:web:7c075b969f4b07c36b5979",
  measurementId: "G-0GJYGSNXX7"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

try {
  getAnalytics(app);
} catch (error) {
  console.warn("Analytics disabled:", error);
}

export { app, db };