import { getFirestore, type Firestore } from 'firebase-admin/firestore'

/**
 * Base Firestore dédiée de CHRONOS. Seul point d'accès aux données : aucun repli sur la base par défaut du projet,
 * qui appartient aux autres applications de `limam-prod`. Un test interdit tout autre appel à `getFirestore`.
 */
export const DATABASE_ID = 'chronos'

export function db(): Firestore {
  return getFirestore(DATABASE_ID)
}
