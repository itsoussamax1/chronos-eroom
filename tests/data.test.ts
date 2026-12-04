import { describe, expect, it } from 'vitest'
import {
  ARCHIVES,
  HUMAN_STORIES,
  ROOMS,
  TEXT_STORIES,
  TOTAL_ARCHIVES,
  formatCoords,
  roomTotal,
  type RoomSlug,
} from '@/lib/museum-data'

const SLUGS: RoomSlug[] = ['gaia', 'energia', 'vita', 'nexus', 'humania', 'aqua']
const COORDS_RE = /^\d{1,2}\.\d{2}°[NS] · \d{1,3}\.\d{2}°[EO]$/
const HEX_RE = /^#[0-9A-F]{6}$/i

// docs/04-DESIGN-SYSTEM.md § Couleurs des salles (décision du 2026-12-02)
const ROOM_COLORS: Record<RoomSlug, string> = {
  gaia: '#86C26B',
  energia: '#F2A541',
  vita: '#2EC4B6',
  nexus: '#6EA8FE',
  humania: '#C8734A',
  aqua: '#3FA7D6',
}
// Couleurs sémantiques réservées : mémoire, temps, avenir, anomalie.
const SEMANTIC_COLORS = ['#E9C77B', '#54E6E7', '#50C99A', '#F87171']

describe('salles', () => {
  it('contient exactement les six salles attendues, sans doublon', () => {
    expect(ROOMS.map((r) => r.slug).sort()).toEqual([...SLUGS].sort())
    expect(new Set(ROOMS.map((r) => r.slug)).size).toBe(ROOMS.length)
  })

  it('applique les couleurs de docs/04, toutes distinctes', () => {
    for (const r of ROOMS) {
      expect(r.accent, r.slug).toMatch(HEX_RE)
      expect(r.accent.toUpperCase(), r.slug).toBe(ROOM_COLORS[r.slug])
    }
    const colors = ROOMS.map((r) => r.accent.toUpperCase())
    expect(new Set(colors).size).toBe(ROOMS.length)
  })

  it('ne réutilise aucune couleur sémantique pour une salle', () => {
    for (const r of ROOMS) expect(SEMANTIC_COLORS, r.slug).not.toContain(r.accent.toUpperCase())
  })

  it('exprime les coordonnées au format DD.DD°N|S · DD.DD°E|O, sans signe négatif', () => {
    for (const r of ROOMS) {
      expect(r.coords, r.slug).toMatch(COORDS_RE)
      expect(r.coords, r.slug).not.toContain('-')
    }
    expect(ROOMS.find((r) => r.slug === 'aqua')!.coords).toBe('33.92°S · 18.42°E')
    expect(ROOMS.find((r) => r.slug === 'nexus')!.coords).toBe('1.29°S · 36.82°E')
  })

  it('formatCoords produit le format unique', () => {
    expect(formatCoords(-33.92, 18.42)).toBe('33.92°S · 18.42°E')
    expect(formatCoords(17.24, -15.61)).toBe('17.24°N · 15.61°O')
    expect(formatCoords(-1.29, 36.82)).toBe('1.29°S · 36.82°E')
    expect(formatCoords(48.84, 2.31)).toBe('48.84°N · 2.31°E')
    expect(formatCoords(-33.92, 18.42)).toMatch(COORDS_RE)
  })

  it('chaque salle a au moins une archive réelle et une fiction', () => {
    for (const slug of SLUGS) {
      const list = ARCHIVES.filter((a) => a.room === slug)
      expect(list.filter((a) => a.status === 'historique').length, `${slug} réelle`).toBeGreaterThanOrEqual(1)
      expect(list.filter((a) => a.status === 'fiction').length, `${slug} fiction`).toBeGreaterThanOrEqual(1)
    }
  })
})

describe('archives', () => {
  it('a des identifiants uniques, stables (kebab-case) et non vides', () => {
    const ids = ARCHIVES.map((a) => a.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  })

  it('référence des salles existantes', () => {
    for (const a of ARCHIVES) expect(SLUGS, a.id).toContain(a.room)
  })

  it('ne fait référence qu’à des archives existantes (relations valides, sans auto-référence ni doublon)', () => {
    const ids = new Set(ARCHIVES.map((a) => a.id))
    for (const a of ARCHIVES) {
      expect(a.related.length, `${a.id} related`).toBeGreaterThan(0)
      expect(new Set(a.related).size, `${a.id} doublons`).toBe(a.related.length)
      for (const r of a.related) {
        expect(ids.has(r), `${a.id} -> ${r}`).toBe(true)
        expect(r, `${a.id} auto-référence`).not.toBe(a.id)
      }
    }
  })

  it('a des années entre 2006 et 2046 ; historique ≤ 2026, fiction > 2026', () => {
    for (const a of ARCHIVES) {
      expect(Number.isInteger(a.year), a.id).toBe(true)
      expect(a.year, a.id).toBeGreaterThanOrEqual(2006)
      expect(a.year, a.id).toBeLessThanOrEqual(2046)
      if (a.status === 'historique') expect(a.year, a.id).toBeLessThanOrEqual(2026)
      else expect(a.year, a.id).toBeGreaterThan(2026)
    }
  })

  it('a des coordonnées géographiques valides', () => {
    for (const a of ARCHIVES) {
      expect(a.lat, a.id).toBeGreaterThanOrEqual(-90)
      expect(a.lat, a.id).toBeLessThanOrEqual(90)
      expect(a.lon, a.id).toBeGreaterThanOrEqual(-180)
      expect(a.lon, a.id).toBeLessThanOrEqual(180)
      expect(formatCoords(a.lat, a.lon), a.id).toMatch(COORDS_RE)
    }
  })

  it('a un statut connu et des champs éditoriaux non vides', () => {
    for (const a of ARCHIVES) {
      expect(['historique', 'fiction'], a.id).toContain(a.status)
      for (const k of ['title', 'summary', 'problem', 'discovery', 'contributors', 'impact', 'place'] as const) {
        expect(a[k].trim().length, `${a.id}.${k}`).toBeGreaterThan(0)
      }
      expect(a.mechanism.length, `${a.id}.mechanism`).toBeGreaterThan(0)
      expect(a.actions.length, `${a.id}.actions`).toBeGreaterThan(0)
    }
  })

  it('chaque archive historique a au moins une source https ; chaque autre archive est une fiction', () => {
    for (const a of ARCHIVES) {
      if (a.status === 'historique') {
        expect(a.sources?.length ?? 0, `${a.id} sources`).toBeGreaterThanOrEqual(1)
        for (const s of a.sources!) {
          expect(s.label.trim().length, a.id).toBeGreaterThan(0)
          const url = new URL(s.url)
          expect(url.protocol, `${a.id} ${s.url}`).toBe('https:')
          if (s.consultedOn) expect(s.consultedOn, `${a.id} consultedOn`).toMatch(/^\d{4}-\d{2}-\d{2}$/)
        }
      } else {
        expect(a.status, a.id).toBe('fiction')
      }
    }
  })

  it('déclare explicitement la fiction (résumé « Scénario imaginé » ou mention « fictif »)', () => {
    for (const a of ARCHIVES.filter((x) => x.status === 'fiction')) {
      const text = `${a.summary} ${a.contributors} ${a.impact}`.toLowerCase()
      expect(/imaginé|fictif|futur possible|dans ce futur/.test(text), a.id).toBe(true)
    }
  })
})

describe('totaux dérivés (contrat figé)', () => {
  it('TOTAL_ARCHIVES === ARCHIVES.length', () => {
    expect(TOTAL_ARCHIVES).toBe(ARCHIVES.length)
  })

  it('la somme des totaux par salle égale le total', () => {
    const sum = SLUGS.reduce((acc, s) => acc + roomTotal(s), 0)
    expect(sum).toBe(TOTAL_ARCHIVES)
    for (const s of SLUGS) expect(roomTotal(s), s).toBe(ARCHIVES.filter((a) => a.room === s).length)
  })

  it('respecte le minimum P0 de 12 archives (au moins 2 par salle)', () => {
    expect(TOTAL_ARCHIVES).toBeGreaterThanOrEqual(12)
    for (const s of SLUGS) expect(roomTotal(s), s).toBeGreaterThanOrEqual(2)
  })
})

describe('intégrité éditoriale : pas de citation inventée', () => {
  const FORBIDDEN = /la persévérance est aussi une technologie/i

  it('la citation attribuée à Katalin Karikó est retirée partout', () => {
    const everything = JSON.stringify({ ROOMS, ARCHIVES, HUMAN_STORIES, TEXT_STORIES })
    expect(everything).not.toMatch(FORBIDDEN)
    expect(everything).not.toMatch(/Pendant des années, personne ne croyait/i)
  })

  it('les citations des salles sont des témoignages explicitement fictifs', () => {
    for (const r of ROOMS) {
      expect(r.story.fictional, r.slug).toBe(true)
      expect(r.story.role.toLowerCase(), r.slug).toContain('témoignage fictif')
      expect(r.story.author, r.slug).not.toMatch(/inspiré du parcours/i)
    }
  })

  it('aucune citation n’est attribuée à une personne réelle (archives humaines)', () => {
    for (const s of HUMAN_STORIES) {
      if (s.status === 'historique') expect(s.quote, s.id).toBeUndefined()
      if (s.quote) expect(s.status, s.id).toBe('fiction')
    }
    const kariko = HUMAN_STORIES.find((s) => s.id === 'kariko')!
    expect(kariko.body).toMatch(/d'après/i)
    expect(kariko.body).not.toMatch(/[«»"]/)
    expect(kariko.sources?.length ?? 0).toBeGreaterThanOrEqual(1)
  })

  it('les récits textuels historiques ont une source et sans guillemets de citation', () => {
    for (const t of TEXT_STORIES.filter((x) => x.status === 'historique')) {
      expect(t.sources?.length ?? 0, t.name).toBeGreaterThanOrEqual(1)
      expect(t.text, t.name).not.toMatch(/[«»"]/)
    }
  })

  it('les récits humains historiques ont une source', () => {
    for (const s of HUMAN_STORIES.filter((x) => x.status === 'historique')) {
      expect(s.sources?.length ?? 0, s.id).toBeGreaterThanOrEqual(1)
    }
  })
})

describe('illustrations : mention visible et texte alternatif', () => {
  const images = [
    ...ROOMS.map((r) => ({ id: r.slug, src: r.image, alt: r.imageAlt, kind: r.imageKind, note: r.imageNote })),
    ...HUMAN_STORIES.map((s) => ({ id: s.id, src: s.image, alt: s.imageAlt, kind: s.imageKind, note: s.imageNote })),
  ]

  it('chaque image a un alt, un type et, si non photo, une mention visible', () => {
    for (const i of images) {
      expect(i.src, i.id).toMatch(/^\/images\/.+\.png$/)
      expect(i.alt.trim().length, `${i.id} alt`).toBeGreaterThan(10)
      expect(['photo', 'illustration', 'generated'], i.id).toContain(i.kind)
      if (i.kind !== 'photo') {
        expect(i.note, `${i.id} note`).toMatch(/^Illustration (générée|artistique|abstraite)/)
      }
    }
  })

  it('une personne réelle n’est jamais présentée par une image générée comme son portrait', () => {
    const kariko = HUMAN_STORIES.find((s) => s.id === 'kariko')!
    expect(kariko.status).toBe('historique')
    expect(kariko.imageKind).not.toBe('photo')
    expect(kariko.imageNote).toMatch(/ne représente pas Katalin Karikó/)
    expect(kariko.image).not.toMatch(/portrait-scientist/)
    // l'illustration ne montre aucune personne : l'alt décrit un motif abstrait
    expect(kariko.imageAlt).toMatch(/abstraite/)
  })

  it('les illustrations de personnes fictives sont signalées comme telles', () => {
    for (const s of HUMAN_STORIES.filter((x) => x.status === 'fiction')) {
      expect(s.imageNote.toLowerCase(), s.id).toMatch(/fictif/)
    }
  })
})
