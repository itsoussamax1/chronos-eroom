import { describe, expect, it } from 'vitest'
import { ARCHIVES, getArchive } from '@/lib/museum-data'
import {
  CHALLENGE_TYPES,
  CHALLENGE_TYPE_LABELS,
  archivesWithoutChallenge,
  correctAnswer,
  countByType,
  emptyAnswer,
  evaluate,
  isAnswerComplete,
  isChallengeSolved,
  presentationOrder,
  seededShuffle,
  type Challenge,
  type DecisionChallenge,
  type FactOrFictionChallenge,
  type FragmentsChallenge,
  type InnovationChallenge,
  type TimelineChallenge,
} from '@/lib/challenges'
import {
  CHALLENGES,
  archivesMissingChallenge,
  getChallenge,
  getChallengesForArchive,
  getPrimaryChallenge,
} from '@/lib/challenge-data'

const FICTION_MARKER = /fiction|imaginé|futur possible/i

/** Toutes les chaînes d'un objet, hors identifiants et références techniques. */
function textsOf(value: unknown, key = ''): string[] {
  if (typeof value === 'string') {
    return ['id', 'archiveId', 'ref', 'optionId', 'criterionId'].includes(key) ? [] : [value]
  }
  if (Array.isArray(value)) {
    if (key === 'sourceArchiveIds') return []
    return value.flatMap((v) => textsOf(v, key))
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([k, v]) => textsOf(v, k))
  }
  return []
}

function fullText(c: Challenge): string[] {
  const texts = textsOf(c)
  // Les clés des tables `solution` sont des identifiants, pas du texte : déjà exclues (valeurs d'id comprises)
  return texts.filter((s) => typeof s === 'string' && s.length > 0)
}

/** Réponse volontairement fausse (mais complète et lisible) pour chaque type. */
function wrongAnswers(c: Challenge): unknown[] {
  switch (c.type) {
    case 'fact-or-fiction':
      return [Object.fromEntries(c.statements.map((s) => [s.id, s.verdict === 'fait' ? 'fiction' : 'fait']))]
    case 'fragments':
    case 'innovation': {
      const keys = Object.keys(c.solution)
      const values = keys.map((k) => c.solution[k] as string)
      const rotated = values.slice(1).concat(values[0] as string)
      return [Object.fromEntries(keys.map((k, i) => [k, rotated[i]]))]
    }
    case 'timeline':
      return [(correctAnswer(c) as string[]).slice().reverse()]
    case 'decision': {
      const bad = c.options.find((o) => !o.defensible)
      const out: unknown[] = []
      if (bad) out.push({ optionId: bad.id, criterionId: c.criteria[0]?.id })
      const mismatched = c.options.find(
        (o) => o.defensible && c.criteria.some((k) => !o.strengths.includes(k.id)),
      )
      if (mismatched) {
        const crit = c.criteria.find((k) => !mismatched.strengths.includes(k.id))
        out.push({ optionId: mismatched.id, criterionId: crit?.id })
      }
      return out
    }
  }
}

const byType = <T extends Challenge>(type: T['type']): T[] => CHALLENGES.filter((c): c is T => c.type === type)

describe('couverture et structure du contenu', () => {
  it('couvre les 20 archives, et le test lit ARCHIVES', () => {
    expect(ARCHIVES.length).toBeGreaterThanOrEqual(20)
    const missing = ARCHIVES.filter((a) => getChallengesForArchive(a.id).length === 0).map((a) => a.id)
    expect(missing).toEqual([])
    expect(archivesMissingChallenge(ARCHIVES.map((a) => a.id))).toEqual([])
    expect(archivesWithoutChallenge(CHALLENGES, ARCHIVES.map((a) => a.id))).toEqual([])
    expect(archivesWithoutChallenge(CHALLENGES, ['archive-inconnue'])).toEqual(['archive-inconnue'])
  })

  it('compte au moins 24 défis, et chaque archive a un défi principal', () => {
    expect(CHALLENGES.length).toBeGreaterThanOrEqual(24)
    for (const a of ARCHIVES) {
      const primary = getPrimaryChallenge(a.id)
      expect(primary, a.id).toBeDefined()
      expect(primary?.archiveId).toBe(a.id)
      expect(getChallengesForArchive(a.id)[0]).toBe(primary)
    }
  })

  it('utilise les cinq types, chacun plusieurs fois', () => {
    const counts = countByType(CHALLENGES)
    for (const type of CHALLENGE_TYPES) {
      expect(counts[type], type).toBeGreaterThanOrEqual(3)
      expect(CHALLENGE_TYPE_LABELS[type].label).not.toBe('')
      expect(CHALLENGE_TYPE_LABELS[type].instruction).not.toBe('')
    }
    const primaryTypes = new Set(ARCHIVES.map((a) => getPrimaryChallenge(a.id)?.type))
    expect(primaryTypes.size).toBe(CHALLENGE_TYPES.length)
  })

  it('a des identifiants uniques et stables (archiveId--type)', () => {
    const ids = CHALLENGES.map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const c of CHALLENGES) {
      expect(c.id).toBe(`${c.archiveId}--${c.type}`)
      expect(getChallenge(c.id)).toBe(c)
    }
    expect(getChallenge('inconnu')).toBeUndefined()
  })

  it('référence uniquement des archives existantes', () => {
    for (const c of CHALLENGES) {
      expect(getArchive(c.archiveId), c.id).toBeDefined()
      expect(c.sourceArchiveIds).toContain(c.archiveId)
      for (const id of c.sourceArchiveIds) expect(getArchive(id), `${c.id} -> ${id}`).toBeDefined()
    }
  })

  it('renseigne énoncé, indice et explication, courts et non vides', () => {
    for (const c of CHALLENGES) {
      expect(c.prompt.trim().length, c.id).toBeGreaterThan(20)
      expect(c.hint.trim().length, c.id).toBeGreaterThan(20)
      expect(c.explanation.trim().length, c.id).toBeGreaterThan(40)
      expect(c.prompt.length, `${c.id} énoncé trop long`).toBeLessThanOrEqual(420)
    }
  })

  it('a des identifiants d’éléments uniques dans chaque défi', () => {
    const unique = (ids: string[]) => new Set(ids).size === ids.length
    for (const c of CHALLENGES) {
      switch (c.type) {
        case 'fact-or-fiction':
          expect(unique(c.statements.map((s) => s.id)), c.id).toBe(true)
          break
        case 'fragments': {
          const blanks = c.segments.flatMap((s) => (s.kind === 'blank' ? [s.id] : []))
          expect(unique(blanks), c.id).toBe(true)
          expect(unique(c.fragments.map((f) => f.id)), c.id).toBe(true)
          break
        }
        case 'timeline':
          expect(unique(c.events.map((e) => e.id)), c.id).toBe(true)
          break
        case 'innovation':
          expect(unique([...c.components, ...c.roles].map((x) => x.id)), c.id).toBe(true)
          break
        case 'decision':
          expect(unique(c.options.map((o) => o.id)), c.id).toBe(true)
          expect(unique(c.criteria.map((o) => o.id)), c.id).toBe(true)
          break
      }
    }
  })
})

describe('cohérence interne par type', () => {
  it('fait ou fiction : au moins 3 affirmations, des faits ET des fictions, explication par élément', () => {
    for (const c of byType<FactOrFictionChallenge>('fact-or-fiction')) {
      expect(c.statements.length, c.id).toBeGreaterThanOrEqual(4)
      expect(c.statements.some((s) => s.verdict === 'fait'), c.id).toBe(true)
      expect(c.statements.some((s) => s.verdict === 'fiction'), c.id).toBe(true)
      for (const s of c.statements) expect(s.explanation.length, `${c.id}/${s.id}`).toBeGreaterThan(10)
    }
  })

  it('fragments : trous et solution concordent, fragments injectifs, au moins un leurre', () => {
    for (const c of byType<FragmentsChallenge>('fragments')) {
      const blanks = c.segments.flatMap((s) => (s.kind === 'blank' ? [s.id] : []))
      expect(blanks.length, c.id).toBeGreaterThanOrEqual(3)
      expect(Object.keys(c.solution).sort(), c.id).toEqual([...blanks].sort())
      const solved = Object.values(c.solution)
      expect(new Set(solved).size, c.id).toBe(solved.length)
      const fragmentIds = c.fragments.map((f) => f.id)
      for (const v of solved) expect(fragmentIds, c.id).toContain(v)
      expect(c.fragments.length, c.id).toBeGreaterThan(blanks.length)
      // l'ordre déclaré des fragments n'est pas l'ordre des trous
      expect(fragmentIds, c.id).not.toEqual(blanks.map((b) => c.solution[b]).concat(fragmentIds.filter((f) => !solved.includes(f))))
    }
  })

  it('fil du temps : au moins 3 jalons, années distinctes, cohérents avec les archives, ordre déclaré mélangé', () => {
    for (const c of byType<TimelineChallenge>('timeline')) {
      expect(c.events.length, c.id).toBeGreaterThanOrEqual(3)
      expect(new Set(c.events.map((e) => e.year)).size, c.id).toBe(c.events.length)
      for (const e of c.events) {
        const a = getArchive(e.ref)
        expect(a, `${c.id}/${e.id}`).toBeDefined()
        expect(e.year, `${c.id}/${e.id}`).toBe(a?.year)
        expect(e.status, `${c.id}/${e.id}`).toBe(a?.status)
        expect(c.sourceArchiveIds, c.id).toContain(e.ref)
        if (e.status === 'fiction') expect(e.text.toLowerCase(), `${c.id}/${e.id}`).toContain('fiction')
      }
      expect(c.events.some((e) => e.status === 'fiction'), c.id).toBe(true)
      expect(c.events.map((e) => e.id), c.id).not.toEqual(correctAnswer(c))
    }
  })

  it('innovation : composants et rôles concordent, rôles injectifs, au moins un rôle leurre, ordre mélangé', () => {
    for (const c of byType<InnovationChallenge>('innovation')) {
      expect(c.components.length, c.id).toBeGreaterThanOrEqual(3)
      expect(Object.keys(c.solution).sort(), c.id).toEqual(c.components.map((x) => x.id).sort())
      const solved = Object.values(c.solution)
      expect(new Set(solved).size, c.id).toBe(solved.length)
      for (const v of solved) expect(c.roles.map((r) => r.id), c.id).toContain(v)
      expect(c.roles.length, c.id).toBeGreaterThan(c.components.length)
      // ni l'ordre des composants, ni celui des rôles ne trahit la solution
      const aligned = c.components.every((comp, i) => c.roles[i]?.id === c.solution[comp.id])
      expect(aligned, c.id).toBe(false)
    }
  })

  it('décision : au moins deux options défendables avec compromis, au moins une non défendable', () => {
    for (const c of byType<DecisionChallenge>('decision')) {
      const defensible = c.options.filter((o) => o.defensible)
      expect(defensible.length, c.id).toBeGreaterThanOrEqual(2)
      expect(c.options.some((o) => !o.defensible), c.id).toBe(true)
      expect(c.criteria.length, c.id).toBeGreaterThanOrEqual(3)
      const criteriaIds = c.criteria.map((k) => k.id)
      for (const o of c.options) {
        expect(o.tradeoff.length, `${c.id}/${o.id}`).toBeGreaterThan(30)
        for (const s of o.strengths) expect(criteriaIds, `${c.id}/${o.id}`).toContain(s)
        if (o.defensible) expect(o.strengths.length, `${c.id}/${o.id}`).toBeGreaterThan(0)
        else expect(o.strengths, `${c.id}/${o.id}`).toEqual([])
      }
      // pas de bonne réponse unique : les options défendables n'ont pas toutes la même justification
      expect(new Set(defensible.map((o) => o.strengths.join('|'))).size, c.id).toBeGreaterThan(1)
    }
  })
})

describe('intégrité éditoriale', () => {
  it('présente toute archive de fiction comme une fiction (énoncé et explication)', () => {
    const fictionIds = ARCHIVES.filter((a) => a.status === 'fiction').map((a) => a.id)
    expect(fictionIds.length).toBeGreaterThan(0)
    for (const id of fictionIds) {
      const list = getChallengesForArchive(id)
      expect(list.length, id).toBeGreaterThan(0)
      for (const c of list) {
        expect(c.prompt, c.id).toMatch(FICTION_MARKER)
        expect(c.explanation, c.id).toMatch(FICTION_MARKER)
      }
    }
  })

  it('signale la fiction dans tout défi qui mélange faits et fiction', () => {
    for (const c of CHALLENGES) {
      const usesFiction = c.sourceArchiveIds.some((id) => getArchive(id)?.status === 'fiction')
      if (usesFiction) {
        expect(`${c.prompt} ${c.explanation}`, c.id).toMatch(FICTION_MARKER)
      }
    }
  })

  it('ne classe jamais comme fait une affirmation située dans le futur ou dite imaginée', () => {
    for (const c of byType<FactOrFictionChallenge>('fact-or-fiction')) {
      for (const s of c.statements) {
        // une année cible (« d’ici 2030 », « pour 2030 ») n’est pas un événement futur
        const years = (s.text.match(/(?<!d’ici |pour |Agenda )\b(20\d{2})\b/g) ?? []).map(Number)
        if (years.some((y) => y >= 2027)) expect(s.verdict, `${c.id}/${s.id}`).toBe('fiction')
        if (/scénario|imaginé|futur possible/i.test(s.text)) {
          expect(s.verdict, `${c.id}/${s.id}`).toBe('fiction')
        }
        if (s.verdict === 'fiction') expect(s.explanation, `${c.id}/${s.id}`).toMatch(/fiction du musée/i)
        else expect(s.explanation, `${c.id}/${s.id}`).toMatch(/fait sourcé/i)
      }
    }
  })

  it('n’emploie aucun guillemet de citation (aucune citation attribuée à une personne réelle)', () => {
    for (const c of CHALLENGES) {
      for (const text of fullText(c)) expect(text, c.id).not.toMatch(/[«»“”"]/)
    }
  })

  it('n’introduit aucun nombre absent des fiches utilisées (pas de fait ni de chiffre nouveau)', () => {
    for (const c of CHALLENGES) {
      const corpus = c.sourceArchiveIds.map((id) => JSON.stringify(getArchive(id))).join(' ')
      for (const text of fullText(c)) {
        for (const num of text.match(/\d+(?:[.,]\d+)*/g) ?? []) {
          expect(corpus, `${c.id} : nombre ${num} dans « ${text.slice(0, 60)}… »`).toContain(num)
        }
      }
    }
  })

  it('écrit en français soigné : espaces simples, apostrophes typographiques, pas de texte vide', () => {
    for (const c of CHALLENGES) {
      for (const text of fullText(c)) {
        expect(text, c.id).not.toMatch(/ {2}/)
        expect(text, c.id).not.toMatch(/'/)
        expect(text, c.id).not.toMatch(/^\s{2,}|\s{2,}$/)
        expect(text.trim().length, c.id).toBeGreaterThan(0)
      }
    }
  })

  it('n’emploie ni ton punitif ni formulation culpabilisante dans les explications', () => {
    for (const c of CHALLENGES) {
      const text = [c.explanation, ...(c.type === 'decision' ? c.options.map((o) => o.tradeoff) : [])].join(' ')
      expect(text, c.id).not.toMatch(/\b(faux|nul|raté|échec|perdu|mauvaise réponse|erreur)\b/i)
    }
  })
})

describe('evaluate : chaque défi est résoluble', () => {
  it.each(CHALLENGES.map((c) => [c.id, c] as const))('%s : la réponse correcte est reconnue', (_id, c) => {
    const answer = correctAnswer(c)
    const r = evaluate(c, answer)
    expect(r.correct).toBe(true)
    expect(r.valid).toBe(true)
    expect(r.explanation.trim().length).toBeGreaterThan(20)
    expect(r.hint).toBeUndefined()
    expect(r.score.right).toBe(r.score.total)
    expect(isChallengeSolved(c, answer)).toBe(true)
    expect(isAnswerComplete(c, answer)).toBe(true)
    if (c.type === 'decision') {
      expect(r.tradeoffs?.length).toBe(c.options.length)
      expect(r.tradeoffs?.some((t) => t.defensible)).toBe(true)
    }
  })

  it('accepte plusieurs réponses justes pour une décision (pas de réponse unique)', () => {
    for (const c of byType<DecisionChallenge>('decision')) {
      let accepted = 0
      for (const o of c.options) {
        for (const k of c.criteria) {
          if (evaluate(c, { optionId: o.id, criterionId: k.id }).correct) accepted += 1
        }
      }
      expect(accepted, c.id).toBeGreaterThanOrEqual(3)
    }
  })

  it('un jalon de même année peut être permuté (comparaison par année)', () => {
    const c: TimelineChallenge = {
      id: 'x--timeline',
      archiveId: 'x',
      sourceArchiveIds: ['x'],
      type: 'timeline',
      prompt: 'p',
      hint: 'h',
      explanation: 'e',
      events: [
        { id: 'a', text: 'A', year: 2000, status: 'historique', ref: 'x' },
        { id: 'b', text: 'B', year: 2000, status: 'historique', ref: 'x' },
        { id: 'c', text: 'C', year: 2010, status: 'historique', ref: 'x' },
      ],
    }
    expect(evaluate(c, ['b', 'a', 'c']).correct).toBe(true)
    expect(evaluate(c, ['a', 'b', 'c']).correct).toBe(true)
    expect(evaluate(c, ['c', 'a', 'b']).correct).toBe(false)
  })
})

describe('evaluate : mauvaises réponses et essais illimités', () => {
  it.each(CHALLENGES.map((c) => [c.id, c] as const))('%s : une mauvaise réponse est expliquée avec un indice', (_id, c) => {
    const wrong = wrongAnswers(c)
    expect(wrong.length).toBeGreaterThan(0)
    for (const answer of wrong) {
      const r = evaluate(c, answer)
      expect(r.valid).toBe(true)
      expect(r.correct).toBe(false)
      expect(r.explanation.trim().length).toBeGreaterThan(20)
      expect(r.explanation).toMatch(/essais sont illimités et sans pénalité/)
      expect(r.hint).toBe(c.hint)
      expect(r.score.right).toBeLessThan(r.score.total)
      expect(r.items).toBeDefined()
      expect(isChallengeSolved(c, answer)).toBe(false)
    }
  })

  it('autorise un nombre illimité d’essais : un échec n’influence jamais l’essai suivant', () => {
    for (const c of CHALLENGES) {
      const good = correctAnswer(c)
      const before = evaluate(c, good)
      for (let i = 0; i < 25; i += 1) {
        for (const w of wrongAnswers(c)) expect(evaluate(c, w).correct).toBe(false)
        expect(evaluate(c, undefined).correct).toBe(false)
      }
      expect(evaluate(c, good)).toEqual(before)
    }
  })

  it('une réponse partiellement juste indique les éléments justes et les éléments à revoir', () => {
    const c = getChallenge('crispr--innovation') as InnovationChallenge
    const answer = { ...correctAnswer(c) } as Record<string, string>
    answer['c-guide'] = 'r-coupe'
    answer['c-cas9'] = 'r-repere'
    const r = evaluate(c, answer)
    expect(r.correct).toBe(false)
    expect(r.score).toEqual({ right: 1, total: 3 })
    expect(r.items?.['c-cellule']?.ok).toBe(true)
    expect(r.items?.['c-guide']?.ok).toBe(false)
  })

  it('décision : option non défendable ou justification inadaptée expliquées sans punir', () => {
    const c = getChallenge('canopee-sahelienne--decision') as DecisionChallenge
    const bad = evaluate(c, { optionId: 'o-secret', criterionId: 'cooperer' })
    expect(bad.correct).toBe(false)
    expect(bad.explanation).toContain('personne ne peut vérifier')
    const mismatch = evaluate(c, { optionId: 'o-ouvert', criterionId: 'respecter' })
    expect(mismatch.correct).toBe(false)
    expect(mismatch.valid).toBe(true)
    expect(mismatch.explanation).toMatch(/se défend/)
    const ok = evaluate(c, { optionId: 'o-local', criterionId: 'agir-vite' })
    expect(ok.correct).toBe(true)
    expect(ok.explanation).toContain('compromis')
    expect(ok.tradeoffs?.find((t) => t.optionId === 'o-secret')?.defensible).toBe(false)
  })
})

describe('evaluate : entrées invalides, sans exception', () => {
  const garbage: unknown[] = [
    undefined,
    null,
    42,
    NaN,
    'texte',
    true,
    [],
    {},
    [[]],
    () => 1,
    Symbol('x'),
    { __proto__: { polluted: true } },
    JSON.parse('{"__proto__": "x"}'),
    { constructor: 'x', toString: 'y' },
    ['inconnu', 'inconnu', 'inconnu'],
    { inconnu: 'fait' },
    { optionId: 1, criterionId: 2 },
    { optionId: 'a', criterionId: 'b', extra: 'c' },
    new Date(0),
    new Map(),
  ]

  it.each(CHALLENGES.map((c) => [c.id, c] as const))('%s : refuse toute réponse illisible sans lever d’exception', (_id, c) => {
    for (const g of garbage) {
      const r = evaluate(c, g)
      expect(r.correct).toBe(false)
      expect(r.valid).toBe(false)
      expect(r.explanation.trim().length).toBeGreaterThan(10)
      expect(r.hint).toBe(c.hint)
      expect(isAnswerComplete(c, g)).toBe(false)
    }
  })

  it('refuse une réponse incomplète, inconnue ou en doublon', () => {
    const ff = getChallenge('cadre-kunming-montreal--fact-or-fiction') as FactOrFictionChallenge
    const full = correctAnswer(ff) as Record<string, string>
    const partial = { ...full }
    delete partial['s-cadre']
    expect(evaluate(ff, partial).valid).toBe(false)
    expect(evaluate(ff, { ...full, 's-cadre': 'peut-etre' }).valid).toBe(false)
    expect(evaluate(ff, { ...full, extra: 'fait' }).valid).toBe(false)

    const fr = getChallenge('grande-muraille-verte--fragments') as FragmentsChallenge
    const dup = { vision: 'f-mosaique', methode: 'f-mosaique', objectif: 'f-100' }
    const dupResult = evaluate(fr, dup)
    expect(dupResult.valid).toBe(false)
    expect(dupResult.explanation).toMatch(/qu’une seule fois/)

    const tl = getChallenge('accord-de-paris--timeline') as TimelineChallenge
    expect(evaluate(tl, ['e-paris', 'e-paris', 'e-fusion']).valid).toBe(false)
    expect(evaluate(tl, ['e-paris', 'e-fusion']).valid).toBe(false)
    expect(evaluate(tl, ['e-paris', 'e-fusion', 'e-inconnu']).valid).toBe(false)
    expect(evaluate(tl, ['e-paris', 'e-fusion', 7]).valid).toBe(false)
  })

  it('refuse un défi malformé sans lever d’exception', () => {
    const bad = [undefined, null, 3, 'x', {}, { type: 'inconnu' }, { type: 'fragments' }, { type: 'decision', options: 3 }]
    for (const b of bad) {
      const r = evaluate(b as unknown as Challenge, {})
      expect(r.correct).toBe(false)
      expect(r.valid).toBe(false)
      expect(r.explanation.length).toBeGreaterThan(10)
    }
  })

  it('emptyAnswer fournit un point de départ lisible mais jamais juste', () => {
    for (const c of CHALLENGES) {
      const empty = emptyAnswer(c)
      expect(isChallengeSolved(c, empty), c.id).toBe(false)
      expect(isAnswerComplete(c, empty), c.id).toBe(false)
    }
  })
})

describe('déterminisme et pureté', () => {
  it('donne exactement le même résultat pour la même entrée', () => {
    for (const c of CHALLENGES) {
      for (const a of [correctAnswer(c), ...wrongAnswers(c), undefined]) {
        expect(evaluate(c, a)).toEqual(evaluate(c, a))
      }
    }
  })

  it('ne modifie ni le défi ni la réponse', () => {
    for (const c of CHALLENGES) {
      const frozenChallenge = structuredClone(c)
      deepFreeze(frozenChallenge)
      for (const a of [correctAnswer(c), ...wrongAnswers(c)]) {
        const frozenAnswer = structuredClone(a)
        deepFreeze(frozenAnswer)
        expect(() => evaluate(frozenChallenge, frozenAnswer), c.id).not.toThrow()
        expect(evaluate(frozenChallenge, frozenAnswer)).toEqual(evaluate(c, a))
      }
      expect(frozenChallenge).toEqual(c)
    }
  })

  it('seededShuffle : permutation stable pour une graine, sans mutation', () => {
    const items = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
    const copy = items.slice()
    const one = seededShuffle(items, 'graine-1')
    expect(items).toEqual(copy)
    expect(seededShuffle(items, 'graine-1')).toEqual(one)
    expect([...one].sort()).toEqual(copy)
    expect(seededShuffle(items, 42)).toEqual(seededShuffle(items, 42))
    const others = ['x', 'y', 'z', 'w', 'v'].map((s) => seededShuffle(items, s).join(''))
    expect(new Set([one.join(''), ...others]).size).toBeGreaterThan(1)
    expect(seededShuffle([], 'x')).toEqual([])
    expect(seededShuffle(['seul'], 'x')).toEqual(['seul'])
  })

  it('presentationOrder : ordre déclaré par défaut, mélange déterministe avec graine, mêmes éléments', () => {
    for (const c of CHALLENGES) {
      const base = presentationOrder(c)
      expect(presentationOrder(c)).toEqual(base)
      const seeded = presentationOrder(c, 'visite-1')
      expect(presentationOrder(c, 'visite-1')).toEqual(seeded)
      expect(Object.keys(seeded).sort()).toEqual(Object.keys(base).sort())
      for (const group of Object.keys(base)) {
        expect([...(seeded[group] ?? [])].sort(), `${c.id}/${group}`).toEqual([...(base[group] ?? [])].sort())
      }
    }
  })

  it('le module du moteur n’emploie ni aléa ni horloge', async () => {
    const { readFile } = await import('node:fs/promises')
    const src = await readFile(new URL('../lib/challenges.ts', import.meta.url), 'utf8')
    const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
    expect(code).not.toMatch(/Math\.random|Date\.now|new Date|performance\.now|from 'react'|localStorage/)
  })
})

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const v of Object.values(value as Record<string, unknown>)) deepFreeze(v)
  }
  return value
}
