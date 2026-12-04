import { ROOMS, type Archive, type ArchiveStatus, type RoomSlug } from '@/lib/museum-data'
import { PRESENT_YEAR, phaseOf, type Phase } from '@/components/timeline/timeline-logic'

export type CleTri = 'annee' | 'salle' | 'statut'
export type FiltreStatut = 'tous' | ArchiveStatus

export type Groupe = {
  cle: string
  titre: string
  legende: string
  /** Teinte du titre : passé (or), futur (vert), présent (cyan) ou neutre pour les salles. */
  ton: Phase | 'neutre'
  items: Archive[]
}

/** Sans accents ni majuscules : « gaia », « Gaïa » et « GAÏA » se valent. */
export function normaliser(texte: string): string {
  return texte.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
}

const salleIndex = new Map<RoomSlug, number>(ROOMS.map((r, i) => [r.slug, i]))

/** Texte interrogeable, calculé une fois par archive : titre, lieu, pays et résumé. */
const cache = new WeakMap<Archive, string>()
function meule(a: Archive): string {
  let v = cache.get(a)
  if (v === undefined) {
    v = normaliser(`${a.title} ${a.place} ${a.country} ${a.summary}`)
    cache.set(a, v)
  }
  return v
}

export function filtrer(
  archives: readonly Archive[],
  { statut, salles, recherche }: { statut: FiltreStatut; salles: readonly RoomSlug[]; recherche: string },
): Archive[] {
  const mots = normaliser(recherche).split(/\s+/).filter(Boolean)
  return archives.filter(
    (a) =>
      (statut === 'tous' || a.status === statut) &&
      (salles.length === 0 || salles.includes(a.room)) &&
      mots.every((m) => meule(a).includes(m)),
  )
}

const parAnnee = (a: Archive, b: Archive) => a.year - b.year || a.title.localeCompare(b.title, 'fr')

export function trier(archives: readonly Archive[], tri: CleTri): Archive[] {
  const copie = [...archives]
  if (tri === 'salle') {
    return copie.sort((a, b) => salleIndex.get(a.room)! - salleIndex.get(b.room)! || parAnnee(a, b))
  }
  if (tri === 'statut') {
    const rang = (s: ArchiveStatus) => (s === 'historique' ? 0 : 1)
    return copie.sort((a, b) => rang(a.status) - rang(b.status) || parAnnee(a, b))
  }
  return copie.sort(parAnnee)
}

/** Regroupe une liste déjà triée en sections successives : période, salle ou statut selon le tri. */
export function grouper(archives: readonly Archive[], tri: CleTri): Groupe[] {
  const groupes: Groupe[] = []
  for (const a of archives) {
    const g = descripteur(a, tri)
    const dernier = groupes[groupes.length - 1]
    if (dernier && dernier.cle === g.cle) dernier.items.push(a)
    else groupes.push({ ...g, items: [a] })
  }
  return groupes
}

function descripteur(a: Archive, tri: CleTri): Omit<Groupe, 'items'> {
  if (tri === 'salle') {
    const r = ROOMS.find((x) => x.slug === a.room)!
    return { cle: `salle-${r.slug}`, titre: r.name, legende: r.domain, ton: 'neutre' }
  }
  if (tri === 'statut') {
    return a.status === 'historique'
      ? { cle: 'statut-historique', titre: 'Faits historiques', legende: 'Établis et sourcés', ton: 'passe' }
      : { cle: 'statut-fiction', titre: 'Scénarios fictifs', legende: 'Futurs imaginés, pas des prédictions', ton: 'futur' }
  }
  const phase = phaseOf(a.year)
  if (phase === 'futur') {
    return { cle: 'periode-futur', titre: 'Futur imaginé', legende: `Après ${PRESENT_YEAR} · scénarios fictifs`, ton: 'futur' }
  }
  if (phase === 'present') {
    return { cle: 'periode-present', titre: 'Présent', legende: String(PRESENT_YEAR), ton: 'present' }
  }
  return { cle: 'periode-passe', titre: 'Passé vérifié', legende: `Jusqu’en ${PRESENT_YEAR} · faits historiques`, ton: 'passe' }
}

/** « 20 expositions affichées sur 20 » (accord au singulier pour 0 et 1). */
export function compteurLabel(affichees: number, total: number): string {
  const mot = affichees > 1 ? 'expositions affichées' : 'exposition affichée'
  return `${affichees} ${mot} sur ${total}`
}
