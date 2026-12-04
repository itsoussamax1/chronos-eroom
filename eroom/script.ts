import { eroomBoot } from './boot'
import { EROOM_CONFIG } from './config'

/** Script inline du <head> (app/layout.tsx) : s'exécute pendant l'analyse du HTML, avant toute ressource lourde. */
export const EROOM_INLINE_SCRIPT = `(${eroomBoot.toString()})(${JSON.stringify(EROOM_CONFIG)})`
