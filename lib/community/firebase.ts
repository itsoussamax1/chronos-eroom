'use client'

type FirebasePublicConfig = {
  apiKey: string
  authDomain: string
  projectId: string
  appId: string
}

let appCheckInstance: Awaited<ReturnType<typeof import('firebase/app-check')['initializeAppCheck']>> | null = null

function config(): FirebasePublicConfig | null {
  const value = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  }
  return Object.values(value).every(Boolean) ? value as FirebasePublicConfig : null
}

async function app() {
  const cfg = config()
  if (!cfg) return null
  const firebase = await import('firebase/app')
  return firebase.getApps()[0] ?? firebase.initializeApp(cfg, 'chronos-community')
}

export async function securityTokens() {
  const instance = await app()
  if (!instance) return {}
  const [{ getAuth }, appCheckModule] = await Promise.all([import('firebase/auth'), import('firebase/app-check')])
  const auth = getAuth(instance)
  const authorization = auth.currentUser ? `Bearer ${await auth.currentUser.getIdToken()}` : undefined
  const siteKey = process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY
  let appCheck: string | undefined
  if (siteKey) {
    const provider = process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_PROVIDER === 'v3'
      ? new appCheckModule.ReCaptchaV3Provider(siteKey)
      : new appCheckModule.ReCaptchaEnterpriseProvider(siteKey)
    try {
      appCheckInstance ??= appCheckModule.initializeAppCheck(instance, { provider, isTokenAutoRefreshEnabled: true })
      appCheck = (await appCheckModule.getToken(appCheckInstance)).token
    } catch { /* Hors ligne : l’API refusera proprement une écriture sans jeton. */ }
  }
  return { authorization, appCheck }
}

export async function signInModerator(email: string, password: string) {
  const instance = await app()
  if (!instance) throw new Error('La configuration Firebase de modération est absente.')
  const { getAuth, signInWithEmailAndPassword } = await import('firebase/auth')
  await signInWithEmailAndPassword(getAuth(instance), email, password)
}

export function firebaseConfigured() { return Boolean(config()) }
