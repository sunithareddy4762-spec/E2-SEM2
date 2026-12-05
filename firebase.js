
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";

import { 
  getAuth 
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

import { 
  getFirestore 
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

// Replace these values with your Firebase Web App config
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAgdgKknwu8-_6qsbDkL2tmL8ro1TeMXX8",
  authDomain: "e2-sem2.firebaseapp.com",
  projectId: "e2-sem2",
  storageBucket: "e2-sem2.firebasestorage.app",
  messagingSenderId: "429980116545",
  appId: "1:429980116545:web:559d8f323c557b8ca108c0",
  measurementId: "G-N5RYHE09HH"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
