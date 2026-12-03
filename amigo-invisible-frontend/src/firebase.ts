// Firebase client SDK initialization for the frontend
// Reads config from Vite env vars (prefix VITE_*)

import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

type FirebaseConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
};

function readFirebaseConfigOrNull(): FirebaseConfig | null {
  const env: Record<string, string | undefined> = (import.meta as any).env ?? {};
  const apiKey = env.VITE_FIREBASE_API_KEY as string | undefined;
  const authDomain = env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined;
  const projectId = env.VITE_FIREBASE_PROJECT_ID as string | undefined;
  const appId = env.VITE_FIREBASE_APP_ID as string | undefined;
  if (!apiKey || !authDomain || !projectId || !appId) return null;
  return { apiKey, authDomain, projectId, appId };
}

export let firebaseInitError: string | null = null;
export let auth: Auth | null = null;
export let googleProvider: GoogleAuthProvider | null = null;
export let db: Firestore | null = null;

try {
  const cfg = readFirebaseConfigOrNull();
  if (!cfg) {
    firebaseInitError = 'Faltan variables VITE_FIREBASE_* en .env';
  } else {
    const app: FirebaseApp = getApps().length > 0 ? getApp() : initializeApp(cfg);
    auth = getAuth(app);
    googleProvider = new GoogleAuthProvider();
    db = getFirestore(app);
  }
} catch (e: any) {
  firebaseInitError = e?.message || 'Error inicializando Firebase';
}
