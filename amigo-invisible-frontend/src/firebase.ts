// Firebase client SDK initialization for the frontend
// Reads config from Vite env vars (prefix VITE_*)

import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';

type FirebaseConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
};

function readFirebaseConfigOrNull(): FirebaseConfig | null {
  const env: Record<string, string | undefined> = import.meta.env;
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

try {
  const cfg = readFirebaseConfigOrNull();
  if (!cfg) {
    firebaseInitError = 'Faltan variables VITE_FIREBASE_* en .env';
  } else {
    const app: FirebaseApp = getApps().length > 0 ? getApp() : initializeApp(cfg);
    auth = getAuth(app);
    const emulator = import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_URL;
    const loopback = ['localhost', '127.0.0.1', '[::1]'];
    if (emulator && loopback.includes(window.location.hostname) && cfg.projectId.startsWith('demo-')) {
      const endpoint = new URL(emulator);
      if (endpoint.protocol === 'http:' && loopback.includes(endpoint.hostname)) {
        connectAuthEmulator(auth, endpoint.origin, { disableWarnings: true });
      }
    }
    googleProvider = new GoogleAuthProvider();
  }
} catch (error) {
  firebaseInitError = error instanceof Error ? error.message : 'Error inicializando Firebase';
}
