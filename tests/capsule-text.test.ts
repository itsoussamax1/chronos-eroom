import { describe, expect, it } from 'vitest'
import {
  ANONYMOUS,
  CEREMONY_MS,
  CEREMONY_STARTS,
  CEREMONY_STEPS,
  EMPTY_DRAFT,
  RETENTION_NOTE,
  SYMBOLIC_NOTE,
  buildCapsule,
  ceremonyPhase,
  excerpt,
  exportFileName,
  fillProgress,
  formatCapsuleText,
  generateCapsuleCode,
  missingAnswers,
  openingDate,
  personalLine,
  sealAnnouncement,
  stepOfPhase,
} from '@/components/capsule/capsule-text'

const draft = { problem: 'Un problème', innovation: 'Une innovation', action: 'Créer un club scientifique', signature: 'Awa, Dakar' }

describe('capsule : séquence en 5 temps', () => {
  it('compte 5 temps, de l’écriture à la confirmation', () => {
    expect(CEREMONY_STEPS.map((s) => s.id)).toEqual(['ecriture', 'assemblage', 'scellement', 'transmission', 'confirmation'])
  })

  it('les phases animées durent ≈ 4–5 s au total et s’enchaînent dans l’ordre', () => {
    expect(CEREMONY_MS).toBeGreaterThanOrEqual(4000)
    expect(CEREMONY_MS).toBeLessThanOrEqual(5000)
    expect([...CEREMONY_STARTS]).toEqual([...CEREMONY_STARTS].sort((a, b) => a - b))
    expect(ceremonyPhase(0)).toBe(0)
    expect(ceremonyPhase(CEREMONY_STARTS[1] - 1)).toBe(0)
    expect(ceremonyPhase(CEREMONY_STARTS[1])).toBe(1)
    expect(ceremonyPhase(CEREMONY_STARTS[2])).toBe(2)
    expect(ceremonyPhase(CEREMONY_MS + 10_000)).toBe(2)
  })

  it('l’étape affichée suit la phase (l’écriture, étape 1, est déjà faite)', () => {
    expect([0, 1, 2].map((p) => stepOfPhase(p as 0 | 1 | 2))).toEqual([2, 3, 4])
  })

  it('l’annonce unique donne le code, le stockage local et décrit les étapes seulement si la séquence est animée', () => {
    const animated = sealAnnouncement('CHR-ABCD-2046', true, true)
    expect(animated).toContain('CHR-ABCD-2046')
    expect(animated).toContain('enregistrée sur cet appareil')
    expect(animated).toContain("n'a été envoyée à personne")
    for (const w of ['assemblage', 'scellement', 'transmission symbolique', 'confirmation', 'passer']) expect(animated).toContain(w)
    const direct = sealAnnouncement('CHR-ABCD-2046', false, true)
    expect(direct).not.toContain('assemblage')
    expect(sealAnnouncement('CHR-ABCD-2046', false, false)).toContain('stockage local est indisponible')
  })

  it('les textes d’honnêteté ne promettent ni conservation permanente ni livraison', () => {
    const all = [RETENTION_NOTE, SYMBOLIC_NOTE, ...CEREMONY_STEPS.map((s) => s.text)].join(' ')
    expect(RETENTION_NOTE).toMatch(/tant que celui-ci conserve ses données/)
    expect(RETENTION_NOTE).toMatch(/Exportez-la/)
    expect(SYMBOLIC_NOTE).toMatch(/symbolique/)
    expect(SYMBOLIC_NOTE).toMatch(/aucune livraison/)
    expect(all).not.toMatch(/pour toujours|à jamais|garantie|sera livrée|vous sera envoyée/i)
  })
})

describe('fillProgress', () => {
  it('0 sur un brouillon vide, espaces seuls ignorés', () => {
    expect(fillProgress(EMPTY_DRAFT)).toEqual({ segments: [0, 0, 0], filled: 0, ratio: 0 })
    expect(fillProgress({ ...EMPTY_DRAFT, problem: '     ' }).filled).toBe(0)
  })

  it('compte les réponses écrites et borne chaque part à 1', () => {
    const p = fillProgress({ ...EMPTY_DRAFT, problem: 'x'.repeat(500), innovation: 'court' })
    expect(p.filled).toBe(2)
    expect(p.segments[0]).toBe(1)
    expect(p.segments[1]).toBeGreaterThan(0)
    expect(p.segments[1]).toBeLessThan(1)
    expect(p.segments[2]).toBe(0)
    expect(p.ratio).toBeGreaterThan(0.33)
    expect(p.ratio).toBeLessThan(1)
  })

  it('la signature ne compte pas dans le remplissage', () => {
    expect(fillProgress({ ...EMPTY_DRAFT, signature: 'Awa' }).filled).toBe(0)
  })
})

describe('excerpt', () => {
  it('laisse intact un texte court et normalise les espaces', () => {
    expect(excerpt('  un   texte\n court ', 90)).toBe('un texte court')
  })

  it('coupe à la limite d’un mot avec une ellipse, sans dépasser la longueur', () => {
    const e = excerpt('Créer un club scientifique dans mon lycée pour toutes et tous', 30)
    expect(e.endsWith('…')).toBe(true)
    expect(e.length).toBeLessThanOrEqual(31)
    expect(e).toBe('Créer un club scientifique…')
  })

  it('coupe sèchement un mot unique trop long et ne renvoie jamais de balise interprétée', () => {
    const e = excerpt('x'.repeat(200), 20)
    expect(e).toBe('x'.repeat(20) + '…')
    expect(excerpt('<b>gras</b>', 90)).toBe('<b>gras</b>') // texte brut : React l'échappe au rendu
  })
})

describe('personalLine', () => {
  it('reprend la signature et les mots de l’action', () => {
    const c = buildCapsule(draft, '2026-12-02T10:00:00.000Z')
    expect(personalLine(c)).toEqual({ who: 'Awa, Dakar', quote: 'Créer un club scientifique' })
  })

  it('anonyme : pas de nom, et retombe sur le problème si l’action est vide', () => {
    const c = buildCapsule({ ...draft, signature: '' }, '2026-12-02T10:00:00.000Z')
    expect(c.signature).toBe(ANONYMOUS)
    expect(personalLine(c).who).toBeNull()
    expect(personalLine({ signature: ANONYMOUS, action: '', problem: 'Le froid' }).quote).toBe('Le froid')
  })
})

describe('fonctions existantes', () => {
  it('missingAnswers, code, dates, export et nom de fichier restent cohérents', () => {
    expect(missingAnswers(EMPTY_DRAFT)).toEqual(['problem', 'innovation', 'action'])
    expect(missingAnswers(draft)).toEqual([])
    expect(generateCapsuleCode()).toMatch(/^CHR-[A-HJ-NP-Z2-9]{4}-2046$/)

    const c = buildCapsule(draft, '2026-12-02T10:00:00.000Z')
    expect(openingDate(c.sealedAt)).toBe('02 décembre 2046')
    expect(openingDate('pas une date')).toBe('2046')
    const text = formatCapsuleText(c)
    expect(text).toContain(`Code : ${c.code}`)
    expect(text).toContain('Signée : Awa, Dakar')
    expect(text).toContain('Cette capsule a été écrite et enregistrée uniquement sur votre appareil')
    expect(exportFileName({ ...c, code: '"><img src=x>' })).toBe('capsule-imgsrcx.txt')
  })
})
