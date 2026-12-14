
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyAzsBThpLiOhykIUQX4h-G5rWWU7NlF9TI",
  authDomain: "movielinkbd-b443c.firebaseapp.com",
  projectId: "movielinkbd-b443c",
  storageBucket: "movielinkbd-b443c.firebasestorage.app",
  messagingSenderId: "339490003842",
  appId: "1:339490003842:web:66bf2eecdbb81a34f0cd9b",
  measurementId: "G-2EL1HC4JZG"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

export { app, db, auth };
