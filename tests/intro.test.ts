import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ANOMALY_TEXT, FUTURE, MISSION, TITLES, TRANSMISSION, WARP_TEXT, formatCoordinates } from '@/components/intro/narrative'
import {
  AUTO_SCENES,
  AUTO_TOTAL_MS,
  GATE_MS,
  LINE_AT_MS,
  MAX_AUTO_MS,
  ORDER,
  SCENE_MS,
  START_MS,
  linesAt,
  sceneAt,
  yearAt,
} from '@/components/intro/timeline'
import {
  CRACKS,
  MAX_GLOW_ALPHA,
  SHARDS,
  afterglowAt,
  apertureAt,
  earthRect,
  EARTH_RATIO,
  lockAt,
  polygonArea,
  ringAlpha,
  ringDepth,
  ringRadius,
  shardAlpha,
  shardProgress,
  signalSample,
  travelAt,
  tunnelSpeed,
} from '@/components/intro/cinema'
import { StaticIntro } from '@/components/intro/intro-panels'
import { TOTAL_ARCHIVES } from '@/lib/museum-data'

describe('portail : durée de la séquence automatique (CHR-01)', () => {
  it('la somme des scènes automatiques tient dans 15 s', () => {
    const sum = AUTO_SCENES.reduce((acc, s) => acc + SCENE_MS[s], 0)
    expect(sum).toBe(AUTO_TOTAL_MS)
    expect(AUTO_TOTAL_MS).toBeLessThanOrEqual(MAX_AUTO_MS)
    expect(AUTO_TOTAL_MS).toBeGreaterThan(10_000) // une séquence cinématographique, pas un simple flash
  })

  it('les scènes s’enchaînent sans trou ni chevauchement', () => {
    let at = 0
    for (const s of AUTO_SCENES) {
      expect(START_MS[s]).toBe(at)
      at += SCENE_MS[s]
    }
    expect(START_MS.mission).toBe(at)
    expect(ORDER).toEqual([...AUTO_SCENES, 'mission'])
  })

  it('toutes les lignes de transmission apparaissent avant la fin de la scène', () => {
    expect(LINE_AT_MS).toHaveLength(TRANSMISSION.length)
    expect(LINE_AT_MS[LINE_AT_MS.length - 1]).toBeLessThan(SCENE_MS.transmission)
    expect([...LINE_AT_MS]).toEqual([...LINE_AT_MS].sort((a, b) => a - b))
  })
})

describe('portail : scène à l’instant t', () => {
  it('suit l’ordre des scènes une fois le portail activé', () => {
    expect(sceneAt(0, true)).toBe('awaken')
    for (const s of AUTO_SCENES) {
      expect(sceneAt(START_MS[s], true)).toBe(s)
      expect(sceneAt(START_MS[s] + SCENE_MS[s] - 1, true)).toBe(s)
    }
    expect(sceneAt(AUTO_TOTAL_MS, true)).toBe('mission')
    expect(sceneAt(AUTO_TOTAL_MS + 60_000, true)).toBe('mission')
  })

  it('reste sur la transmission tant que le visiteur n’a pas activé le portail', () => {
    expect(sceneAt(GATE_MS - 1, false)).toBe('transmission')
    expect(sceneAt(GATE_MS, false)).toBe('transmission')
    expect(sceneAt(AUTO_TOTAL_MS * 5, false)).toBe('transmission')
    expect(sceneAt(GATE_MS, true)).toBe('warp')
  })

  it('compte les lignes de transmission', () => {
    expect(linesAt(0)).toBe(0)
    expect(linesAt(START_MS.transmission + LINE_AT_MS[0])).toBe(1)
    expect(linesAt(START_MS.transmission + SCENE_MS.transmission)).toBe(TRANSMISSION.length)
  })

  it('l’année monte de 2026 à 2046 puis retombe à 2026, de façon monotone', () => {
    expect(yearAt(START_MS.warp, 'warp')).toBe(2026)
    expect(yearAt(START_MS.future - 1, 'warp')).toBeGreaterThanOrEqual(2045)
    expect(yearAt(START_MS.future, 'future')).toBe(2046)
    expect(yearAt(START_MS.anomaly, 'anomaly')).toBe(2046)
    expect(yearAt(AUTO_TOTAL_MS, 'anomaly')).toBe(2026)
    let prev = 0
    for (let t = START_MS.warp; t < START_MS.future; t += 50) {
      const y = yearAt(t, 'warp')
      expect(y).toBeGreaterThanOrEqual(prev)
      prev = y
    }
  })
})

describe('portail : contenu', () => {
  it('le nombre d’archives vient des données, jamais d’une valeur codée en dur', () => {
    expect(MISSION.body).toContain(`${TOTAL_ARCHIVES} archives`)
  })

  it('coordonnées au format du design system : valeur absolue et hémisphère', () => {
    expect(formatCoordinates(18.0735, -15.9582)).toBe('18.07°N · 15.96°O')
    expect(formatCoordinates(-33.8688, 151.2093)).toBe('33.87°S · 151.21°E')
    expect(formatCoordinates(18.0735, -15.9582)).not.toMatch(/-/)
  })

  it('l’alternative statique contient tout le contenu narratif', () => {
    const html = renderToStaticMarkup(createElement(StaticIntro))
    const text = html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&gt;/g, '>').replace(/\s+/g, ' ')
    const norm = (s: string) => s.replace(/\s+/g, ' ')
    for (const l of TRANSMISSION) expect(text).toContain(norm(l))
    for (const s of [WARP_TEXT, FUTURE.body, ANOMALY_TEXT, MISSION.body, MISSION.statement, TITLES.transmission, TITLES.warp, TITLES.anomaly]) {
      expect(text).toContain(norm(s))
    }
    expect(html).not.toContain('animation')
    expect(html).toContain('href="/musee"')
  })
})

describe('portail : mise en scène (cinema.ts)', () => {
  const FPS = 60

  it('la lueur de l’ouverture reste bornée et monte sans saut (pas de flash)', () => {
    let maxStep = 0
    let prev = apertureAt(0).alpha
    for (let ms = 0; ms <= SCENE_MS.warp; ms += 1000 / FPS) {
      const a = apertureAt(ms / SCENE_MS.warp).alpha
      expect(a).toBeLessThanOrEqual(MAX_GLOW_ALPHA)
      maxStep = Math.max(maxStep, Math.abs(a - prev))
      prev = a
    }
    // Variation maximale d'une image à l'autre : bien en dessous d'un clignotement perceptible.
    expect(maxStep).toBeLessThan(0.03)
    expect(MAX_GLOW_ALPHA).toBeLessThanOrEqual(0.6)
  })

  it('la lueur de la révélation prolonge exactement celle de l’ouverture, puis s’éteint', () => {
    expect(afterglowAt(0)).toBeCloseTo(apertureAt(1).alpha, 6)
    expect(afterglowAt(1)).toBe(0)
    let prev = afterglowAt(0)
    for (let ms = 0; ms <= SCENE_MS.future; ms += 1000 / FPS) {
      const a = afterglowAt(ms / SCENE_MS.future)
      expect(a).toBeLessThanOrEqual(prev + 1e-9)
      expect(prev - a).toBeLessThan(0.03)
      prev = a
    }
  })

  it('le tunnel accélère sans dépasser la vitesse d’échantillonnage (pas d’effet de roue de chariot)', () => {
    expect(tunnelSpeed(0)).toBeLessThan(tunnelSpeed(0.5))
    expect(tunnelSpeed(0.5)).toBeLessThan(tunnelSpeed(1))
    // Avec 8 anneaux (mobile), le déplacement par image doit rester sous la moitié de l’espacement.
    for (const rings of [8, 11]) expect(tunnelSpeed(1) / FPS).toBeLessThan(1 / rings / 2)
    // La distance parcourue est l’intégrale de la vitesse.
    let acc = 0
    const n = 2000
    for (let i = 0; i < n; i++) acc += tunnelSpeed((i + 0.5) / n) * (SCENE_MS.warp / 1000 / n)
    expect(travelAt(1, SCENE_MS.warp)).toBeCloseTo(acc, 3)
    expect(travelAt(0, SCENE_MS.warp)).toBe(0)
  })

  it('les anneaux naissent et meurent en douceur, rayon croissant avec la proximité', () => {
    expect(ringAlpha(0)).toBe(0)
    expect(ringAlpha(1)).toBe(0)
    expect(ringAlpha(0.5)).toBe(1)
    expect(ringRadius(0.2, 100)).toBeLessThan(ringRadius(0.8, 100))
    for (const i of [0, 3, 7]) {
      const u = ringDepth(i, 8, 12.37)
      expect(u).toBeGreaterThanOrEqual(0)
      expect(u).toBeLessThan(1)
    }
  })

  it('le signal est brouillé au début et net une fois verrouillé, de façon déterministe', () => {
    const energy = (lock: number) => {
      let e = 0
      for (let i = 0; i < 200; i++) e += Math.abs(signalSample(i / 200, 1234, lock) - signalSample(i / 200 + 0.0025, 1234, lock))
      return e
    }
    expect(energy(0)).toBeGreaterThan(energy(1) * 3)
    expect(signalSample(0.3, 500, 0.4)).toBe(signalSample(0.3, 500, 0.4))
    expect(lockAt(0)).toBe(0)
    expect(lockAt(1)).toBe(1)
  })

  it('les fragments de la Terre pavent exactement la scène (aucun trou, aucun recouvrement)', () => {
    expect(SHARDS.length).toBeGreaterThanOrEqual(6)
    expect(SHARDS.reduce((sum, s) => sum + polygonArea(s.points), 0)).toBeCloseTo(100 * 100, 4)
    expect(CRACKS).toHaveLength(SHARDS.length)
    for (const c of CRACKS) expect(c).toHaveLength(3)
  })

  it('la dispersion des fragments tient dans la scène d’anomalie et s’éteint sans à-coup', () => {
    for (let i = 0; i < SHARDS.length; i++) {
      expect(shardProgress(i, 0)).toBe(0)
      expect(shardProgress(i, SCENE_MS.anomaly)).toBe(1)
    }
    let prev = shardAlpha(0)
    for (let p = 0; p <= 1; p += 1 / 120) {
      const a = shardAlpha(p)
      expect(a).toBeLessThanOrEqual(prev + 1e-9)
      expect(prev - a).toBeLessThan(0.05)
      prev = a
    }
    expect(shardAlpha(1)).toBeCloseTo(0, 9)
  })

  it('le cadrage de la Terre couvre l’écran sur desktop comme sur mobile', () => {
    for (const [w, h] of [
      [1440, 900],
      [390, 844],
      [320, 640],
    ]) {
      const r = earthRect(w, h)
      expect(r.w / r.h).toBeCloseTo(EARTH_RATIO, 6)
      expect(r.x).toBeLessThanOrEqual(0.0001)
      expect(r.y).toBeLessThanOrEqual(0.0001)
      expect(r.x + r.w).toBeGreaterThanOrEqual(w - 0.0001)
      expect(r.y + r.h).toBeGreaterThanOrEqual(h - 0.0001)
    }
  })
})
