// File: js/firebase-config.js
// Konfigurasi Firebase SDK v10 (ES Modules via CDN — 100% tanpa build tools / Node.js)
// Ganti seluruh nilai di dalam firebaseConfig dengan milik proyek Firebase Anda.

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js';

const firebaseConfig = {
  apiKey: "AIzaSyBpASg2BMFcGADTs7yujJ4fNYVDXzZnOdo",
  authDomain: "skm-polinema.firebaseapp.com",
  projectId: "skm-polinema",
  storageBucket: "skm-polinema.firebasestorage.app",
  messagingSenderId: "358945049012",
  appId: "1:358945049012:web:eb6c63d79c82c90dcb0ae1"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export function isFirebaseConfigured() {
  return (
    Boolean(firebaseConfig.apiKey) &&
    !firebaseConfig.apiKey.startsWith('GANTI_DENGAN_') &&
    Boolean(firebaseConfig.projectId) &&
    !firebaseConfig.projectId.startsWith('GANTI_DENGAN_')
  );
}

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
