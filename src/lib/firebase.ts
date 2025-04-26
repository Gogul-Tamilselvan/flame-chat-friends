
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyBn3kC7P-At9fYJdstKMgNK1DBdJQUZCIE",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "flamechat-demo.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "flamechat-demo",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "flamechat-demo.appspot.com",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "175304918421",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:175304918421:web:b4c6abc4f9a45d65720a95"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;
