/**
 * Inicialización de Firebase Admin (Firestore y Auth)
 *
 * Opciones de credenciales admitidas (prioridad de arriba hacia abajo):
 * 1) `FIREBASE_SERVICE_ACCOUNT` con el JSON del Service Account
 * 2) `FIREBASE_SERVICE_ACCOUNT_BASE64` con el mismo JSON en base64
 * 3) Application Default Credentials (ADC): `GOOGLE_APPLICATION_CREDENTIALS` o entorno del runtime
 *
 * Exporta:
 * - `db`: instancia de Firestore
 * - `adminAuth`: instancia de Auth Admin
 */
import { initializeApp, applicationDefault, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import dotenv from 'dotenv';

dotenv.config({ quiet: true });

/**
 * Intenta leer el Service Account desde `FIREBASE_SERVICE_ACCOUNT` (JSON directo).
 */
function parseServiceAccountFromJsonEnv() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) return null;
  try {
    const obj = JSON.parse(raw);
    if (obj.private_key && obj.private_key.includes('\n')) {
      obj.private_key = obj.private_key.replace(/\n/g, '\n');
    }
    return obj;
  } catch {
    console.error('[Firebase] Configuración JSON inválida');
    return null;
  }
}

/**
 * Intenta leer el Service Account desde `FIREBASE_SERVICE_ACCOUNT_BASE64`.
 */
function parseServiceAccountFromBase64Env() {
  const b64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  if (!b64) return null;
  try {
    const json = Buffer.from(b64, 'base64').toString('utf8');
    const obj = JSON.parse(json);
    if (obj.private_key && obj.private_key.includes('\n')) {
      obj.private_key = obj.private_key.replace(/\n/g, '\n');
    }
    return obj;
  } catch {
    console.error('[Firebase] Configuración base64 inválida');
    return null;
  }
}

let initialized = false;

// 1) Preferimos credencial explícita por env (JSON o Base64)
const serviceAccount = parseServiceAccountFromJsonEnv() || parseServiceAccountFromBase64Env();
if (serviceAccount) {
  initializeApp({ credential: cert(serviceAccount) });
  initialized = true;
  console.log('[Firebase] Inicializado con credenciales desde variables de entorno');
}

// 2) Si no hay nada en env, usamos ADC (GOOGLE_APPLICATION_CREDENTIALS o entorno del runtime)
if (!initialized) {
  try {
    initializeApp({ credential: applicationDefault() });
    initialized = true;
    console.log('[Firebase] Inicializado con Application Default Credentials');
  } catch {
    throw new Error('No se pudo inicializar Firebase Admin.');
  }
}

export const db = getFirestore();
export const adminAuth = getAuth();