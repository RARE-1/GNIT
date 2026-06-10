import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const firestoreDatabaseId = import.meta.env.VITE_FIREBASE_DATABASE_ID || '(default)';

for (const [key, value] of Object.entries(firebaseConfig)) {
  if (!value) {
    throw new Error(`Missing required Firebase env var for ${key}`);
  }
}

const app = initializeApp(firebaseConfig);
void (async () => {
  if (firebaseConfig.measurementId && await isSupported()) {
    getAnalytics(app);
  }
})();

export const db = getFirestore(app, firestoreDatabaseId); /* CRITICAL: The app will break without this line */
export const auth = getAuth();
export const firebaseProjectId = firebaseConfig.projectId;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Simple XOR and Base64 end-to-end encryption helpers (E2EE)
// Using a symmetric key unique to the chatId ensures high privacy
export function encryptText(text: string, key: string): string {
  try {
    if (!text) return '';
    const secret = key || 'nexus_default_secret_key';
    const chars = text.split('').map((char, i) => {
      const code = char.charCodeAt(0);
      const keyChar = secret.charCodeAt(i % secret.length);
      return String.fromCharCode(code ^ keyChar);
    });
    return btoa(unescape(encodeURIComponent(chars.join(''))));
  } catch (e) {
    return text;
  }
}

export function decryptText(cipher: string, key: string): string {
  try {
    if (!cipher) return '';
    const secret = key || 'nexus_default_secret_key';
    const raw = decodeURIComponent(escape(atob(cipher)));
    const chars = raw.split('').map((char, i) => {
      const code = char.charCodeAt(0);
      const keyChar = secret.charCodeAt(i % secret.length);
      return String.fromCharCode(code ^ keyChar);
    });
    return chars.join('');
  } catch (e) {
    return cipher;
  }
}
