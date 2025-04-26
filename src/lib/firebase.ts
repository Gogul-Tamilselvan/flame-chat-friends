
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyDxwq8egjCfV61KW6SRR0MqmR_AZ05nYDY",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "chatting-ap-ca044.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "chatting-ap-ca044",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "chatting-ap-ca044.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "449176777801",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:449176777801:web:cc804c82a6388abe14fb98",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-4Z64KPSS8X"
};

// Initialize Firebase only if no apps exist
const app = !getApps().length ? initializeApp(firebaseConfig) : getApps()[0];
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;
