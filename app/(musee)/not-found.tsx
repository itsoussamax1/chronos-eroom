import type { Metadata } from 'next'
import { ContenuIntrouvable } from '../not-found'

export const metadata: Metadata = {
  title: 'Salle introuvable',
}

/**
 * 404 d'une salle ou d'une exposition inconnue : affichée dans l'enveloppe du musée, qui fournit déjà
 * l'en-tête, le lien d'évitement et l'unique `<main id="contenu">`.
 */
export default function MuseeNotFound() {
  return <ContenuIntrouvable />
}
