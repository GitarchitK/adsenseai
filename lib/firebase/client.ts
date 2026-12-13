'use client'

/**
 * Firebase client SDK (browser only): sign-in and sign-out. The server never trusts the client's
 * auth state directly; it verifies an ID token once and issues its own session cookie.
 */
import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth'

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}

/** Local development can point at the Firebase Auth emulator, e.g. "127.0.0.1:9099". */
const EMULATOR = process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST

export const firebaseConfigured = !!(config.apiKey && config.authDomain && config.projectId)

let app: FirebaseApp | null = null
let auth: Auth | null = null

export function clientAuth(): Auth | null {
  if (!firebaseConfigured) return null
  if (!auth) {
    app = getApps().length ? getApp() : initializeApp(config)
    auth = getAuth(app)
    if (EMULATOR) connectAuthEmulator(auth, `http://${EMULATOR}`, { disableWarnings: true })
  }
  return auth
}
