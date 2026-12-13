
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.5.0/firebase-app.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/12.5.0/firebase-firestore.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/12.5.0/firebase-auth.js";

import { getStorage } from "https://www.gstatic.com/firebasejs/12.5.0/firebase-storage.js";

// Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyCrd7jgMb08VUs5aCDGUy7d75mMyRwB28M",
    authDomain: "streetfoodmw.firebaseapp.com",
    projectId: "streetfoodmw",
    storageBucket: "streetfoodmw.firebasestorage.app",
    messagingSenderId: "475642738805",
    appId: "1:475642738805:web:0400700967d0d276f5a03c"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize services
export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);

console.log("Firebase connected successfully!");
