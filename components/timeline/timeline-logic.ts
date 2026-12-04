import { ARCHIVES, getArchive, type Archive, type ArchiveStatus, type RoomSlug } from '@/lib/museum-data'

/** Bornes de la timeline (docs/03 CHR-05). */
export const FIRST_YEAR = 2006
export const LAST_YEAR = 2046
/** Année du « présent » du musée : au-delà, ce sont des scénarios fictifs. */
export const PRESENT_YEAR = 2026

export type StatusFilter = 'tous' | ArchiveStatus
export type Phase = 'passe' | 'present' | 'futur'

export const YEARS: number[] = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i)
export const PAST_YEARS = YEARS.filter((y) => y <= PRESENT_YEAR)
export const FUTURE_YEARS = YEARS.filter((y) => y > PRESENT_YEAR)

export function phaseOf(year: number): Phase {
  return year > PRESENT_YEAR ? 'futur' : year === PRESENT_YEAR ? 'present' : 'passe'
}

/** Avancement 0–1 dans la plage 2006–2046 (bornes incluses, valeurs hors plage écrêtées). */
export function progressOf(year: number): number {
  return Math.min(1, Math.max(0, (year - FIRST_YEAR) / (LAST_YEAR - FIRST_YEAR)))
}

/** Archives retenues : aucun filtre de salle = toutes les salles. */
export function filterArchives(
  archives: readonly Archive[],
  themes: readonly RoomSlug[],
  status: StatusFilter,
): Archive[] {
  return archives.filter(
    (a) => (themes.length === 0 || themes.includes(a.room)) && (status === 'tous' || a.status === status),
  )
}

/** Regroupe par année, dans l'ordre chronologique, puis par identifiant (ordre stable). */
export function groupByYear(archives: readonly Archive[]): Map<number, Archive[]> {
  const map = new Map<number, Archive[]>()
  for (const a of [...archives].sort((x, y) => x.year - y.year || x.id.localeCompare(y.id))) {
    map.set(a.year, [...(map.get(a.year) ?? []), a])
  }
  return map
}

/** Lien d'exposition d'une archive (l'identifiant provient toujours des données). */
export const expositionHref = (a: Pick<Archive, 'id'>) => `/exposition/${a.id}`

/** Connexions ou identifiants référencés qui n'existent pas dans les données (liste vide attendue). */
export function brokenLinks(archives: readonly Archive[] = ARCHIVES): string[] {
  const broken: string[] = []
  for (const a of archives) {
    if (!getArchive(a.id)) broken.push(a.id)
    for (const id of a.related) if (!getArchive(id)) broken.push(`${a.id} -> ${id}`)
  }
  return broken
}

/** Texte de l'état annoncé (zone role=status) après un changement de filtre. */
export function countLabel(shown: number, total: number): string {
  if (shown === 0) return `Aucune archive ne correspond à ces filtres (sur ${total}).`
  return `${shown} ${shown > 1 ? 'archives affichées' : 'archive affichée'} sur ${total}.`
}
