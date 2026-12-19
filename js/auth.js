// File: js/auth.js
// Modul Autentikasi & Penjagaan Hak Akses (Super Admin & Admin Unit)

import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js';
import {
  doc,
  getDoc
} from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js';
import { auth, db, isFirebaseConfigured } from './firebase-config.js';

export function mapFirebaseAuthError(code) {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email atau kata sandi tidak sesuai.';
    case 'auth/invalid-email':
      return 'Format alamat email tidak valid.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan login. Silakan tunggu beberapa saat.';
    case 'auth/network-request-failed':
      return 'Koneksi internet bermasalah. Periksa jaringan Anda.';
    default:
      return 'Gagal masuk. Periksa email, kata sandi, dan konfigurasi Firebase Anda.';
  }
}

export async function getUserProfile(uid) {
  const userRef = doc(db, 'users', uid);
  const snap = await getDoc(userRef);
  if (!snap.exists()) {
    return null;
  }
  return { uid, ...snap.data() };
}

export async function loginAdmin(email, password) {
  if (!isFirebaseConfigured()) {
    throw new Error('Konfigurasi Firebase di js/firebase-config.js belum diisi.');
  }
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  const profile = await getUserProfile(credential.user.uid);
  if (!profile) {
    await signOut(auth);
    throw new Error('Akun login valid, tetapi profil role belum terdaftar di koleksi Firestore "users".');
  }
  return profile;
}

export async function logoutAdmin() {
  await signOut(auth);
  window.location.href = 'login.html';
}

export function requireAuth(onAuthenticated) {
  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      window.location.href = 'login.html';
      return;
    }
    try {
      const profile = await getUserProfile(user.uid);
      if (!profile) {
        await signOut(auth);
        window.location.href = 'login.html?reason=no-profile';
        return;
      }
      onAuthenticated(profile);
    } catch (error) {
      console.error('Gagal membaca profil pengguna:', error);
      window.location.href = 'login.html?reason=error';
    }
  });
}
