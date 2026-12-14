/**
 * Firebase Admin SDK (server only). Uses the same environment variables as the earlier app:
 * FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY.
 *
 * Local development can use the Auth emulator instead (FIREBASE_AUTH_EMULATOR_HOST, read by the
 * Admin SDK itself) with only FIREBASE_PROJECT_ID set.
 */
import { cert, getApps, initializeApp, type App } from 'firebase-admin/app'
import { getAuth, type Auth } from 'firebase-admin/auth'
import { getFirestore, type Firestore } from 'firebase-admin/firestore'
import { getStorage } from 'firebase-admin/storage'

const APP_NAME = 'seo-tools-admin'

function privateKey(): string | undefined {
  // Vercel stores multi-line keys with literal "\n"; some dashboards keep surrounding quotes.
  return process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n').replace(/^"|"$/g, '') || undefined
}

const usingEmulator = !!process.env.FIREBASE_AUTH_EMULATOR_HOST

/** True when the server can verify sign-ins and use Firestore. */
export function adminConfigured(): boolean {
  if (!process.env.FIREBASE_PROJECT_ID) return false
  if (usingEmulator) return true
  return !!(process.env.FIREBASE_CLIENT_EMAIL && privateKey()?.includes('BEGIN PRIVATE KEY'))
}

let app: App | null = null

function adminApp(): App {
  if (app) return app
  const existing = getApps().find((a) => a.name === APP_NAME)
  if (existing) return (app = existing)
  if (!adminConfigured()) throw new Error('Firebase Admin is not configured: set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY.')
  const projectId = process.env.FIREBASE_PROJECT_ID!
  app = usingEmulator
    ? initializeApp({ projectId }, APP_NAME)
    : initializeApp({ credential: cert({ projectId, clientEmail: process.env.FIREBASE_CLIENT_EMAIL!, privateKey: privateKey()! }), projectId, storageBucket: process.env.FIREBASE_STORAGE_BUCKET ?? process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET }, APP_NAME)
  return app
}

export const adminAuth = (): Auth => getAuth(adminApp())
export const adminDb = (): Firestore => getFirestore(adminApp())

/**
 * Firestore is usable when we have real credentials, or the Firestore emulator is running.
 * (With only the Auth emulator, user profiles simply aren't stored.)
 */
export function firestoreAvailable(): boolean {
  if (!adminConfigured()) return false
  return !usingEmulator || !!process.env.FIRESTORE_EMULATOR_HOST
}

const bucketName = () => process.env.FIREBASE_STORAGE_BUCKET || process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || null

/** Cloud Storage bucket for long-lived files (unlocked reports), or null when not configured. */
export function adminBucket() {
  const name = bucketName()
  if (!name || usingEmulator || !adminConfigured()) return null
  return getStorage(adminApp()).bucket(name)
}
