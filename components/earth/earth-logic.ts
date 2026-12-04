/**
 * Logique pure de « Terre 2046 » SANS les textes des constats : c'est ce module que le client charge
 * (filtres, groupes, marqueurs, texte du curseur, navigation par région). Les constats (`earth-data.ts`)
 * sont rendus côté serveur et n'alourdissent pas le JavaScript de la route.
 */
import { ARCHIVES, type Archive, type Continent } from '@/lib/museum-data'

export type RegionId = 'mauritanie' | 'afrique' | 'europe' | 'ameriques' | 'asie' | 'oceanie'

export type RegionNav = {
  id: RegionId
  label: string
  /** Rotation d3 [lambda, phi] pour centrer le globe sur la région. */
  rot: [number, number]
  /** Continent de la liste d'archives ouvert avec la région (la Mauritanie est en Afrique). */
  continent: Continent
}

/** Navigation par région (doit rester identique aux id, libellés et rotations de REGIONS : testé). */
export const REGION_NAV: RegionNav[] = [
  { id: 'mauritanie', label: 'Mauritanie', rot: [10.5, -20], continent: 'Afrique' },
  { id: 'afrique', label: 'Afrique', rot: [-18, -5], continent: 'Afrique' },
  { id: 'europe', label: 'Europe', rot: [-10, -48], continent: 'Europe' },
  { id: 'ameriques', label: 'Amériques', rot: [85, -20], continent: 'Amériques' },
  { id: 'asie', label: 'Asie', rot: [-95, -30], continent: 'Asie' },
  { id: 'oceanie', label: 'Océanie', rot: [-140, 25], continent: 'Océanie' },
]

export const DEFAULT_REGION: RegionId = 'mauritanie'

export const getRegionNav = (id: RegionId): RegionNav => REGION_NAV.find((r) => r.id === id) ?? REGION_NAV[0]

// ---------------------------------------------------------------------------
// Lentille temporelle
// ---------------------------------------------------------------------------

/**
 * Valeur 0–100 du curseur : part du globe révélée en 2046 (0 = 2026 seul, 100 = 2046 seul).
 * Texte lu par les lecteurs d'écran (aria-valuetext).
 */
export function lensValueText(value: number): string {
  const v = Math.max(0, Math.min(100, Math.round(value)))
  if (v === 0) return '2026 seulement : le globe montre le monde réel d’aujourd’hui'
  if (v === 100) return '2046 seulement : le globe montre un futur imaginé, scénario fictif'
  return `${v} % du globe en 2046, scénario fictif, et ${100 - v} % en 2026, monde réel`
}

// ---------------------------------------------------------------------------
// Archives : filtres, groupes (liste alternative) et marqueurs
// ---------------------------------------------------------------------------

export type ArchiveFilter = { room: string | 'all'; maxYear: number }

export function filterArchives(archives: readonly Archive[], f: ArchiveFilter): Archive[] {
  return archives.filter((a) => (f.room === 'all' || a.room === f.room) && a.year <= f.maxYear)
}

export const CONTINENT_ORDER: Continent[] = ['Afrique', 'Europe', 'Amériques', 'Asie', 'Océanie', 'Monde']

export type ArchiveGroup = { continent: Continent; archives: Archive[] }

/** Tous les continents, même vides, dans un ordre stable ; archives triées par année. */
export function groupByContinent(archives: readonly Archive[]): ArchiveGroup[] {
  return CONTINENT_ORDER.map((continent) => ({
    continent,
    archives: archives.filter((a) => a.continent === continent).sort((a, b) => a.year - b.year),
  }))
}

export type Marker = { id: string; lat: number; lon: number; status: Archive['status'] }

/** Marqueurs du globe : strictement dérivés des archives (coordonnées de museum-data). */
export function markersFor(archives: readonly Archive[]): Marker[] {
  return archives.map((a) => ({ id: a.id, lat: a.lat, lon: a.lon, status: a.status }))
}

/** Archives portées par une région de la lentille (la Mauritanie est un pays d'Afrique). */
export function archivesInRegion(id: RegionId, archives: readonly Archive[] = ARCHIVES): Archive[] {
  if (id === 'mauritanie') return archives.filter((a) => a.country === 'Mauritanie')
  const continent: Record<Exclude<RegionId, 'mauritanie'>, Continent> = {
    afrique: 'Afrique',
    europe: 'Europe',
    ameriques: 'Amériques',
    asie: 'Asie',
    oceanie: 'Océanie',
  }
  return archives.filter((a) => a.continent === continent[id])
}

/** Description textuelle du globe, équivalente aux marqueurs (alternative à l'image). */
export function globeDescription(archives: readonly Archive[]): string {
  const groups = groupByContinent(archives).filter((g) => g.archives.length > 0)
  const parts = groups.map((g) => `${g.continent} : ${g.archives.length}`)
  return `Globe terrestre décoratif. ${archives.length} archives affichées (${parts.join(' ; ') || 'aucune'}). La liste des archives sous le globe donne les mêmes informations.`
}
