import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  getAuth,
  setPersistence,
} from 'firebase/auth';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

/** No network or Firebase initialization until the project has been configured. */
export const configured = Object.values(config).every(
  (value) => typeof value === 'string' && value.length > 0,
);
export const app = configured ? initializeApp(config) : null;
export const auth = app ? getAuth(app) : null;
export const sessionReady = auth
  ? setPersistence(auth, browserLocalPersistence)
  : Promise.resolve();

/** Call right before signing in or creating an account. */
export function setSignInPersistence(sharedComputer: boolean): Promise<void> {
  if (!auth) return Promise.resolve();
  return setPersistence(
    auth,
    sharedComputer ? browserSessionPersistence : browserLocalPersistence,
  );
}
