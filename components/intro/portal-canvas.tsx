'use client'

import { useEffect, useRef } from 'react'
import {
  CRACKS,
  CRACK_MS,
  IMPACT,
  SHARDS,
  afterglowAt,
  apertureAt,
  earthRect,
  hash01,
  lockAt,
  ringAlpha,
  ringDepth,
  ringRadius,
  shardAlpha,
  shardProgress,
  signalSample,
  travelAt,
  tunnelSpeed,
} from './cinema'
import { markTargets } from './particle-field'
import { SCENE_MS, sceneProgress, type AutoScene, type Scene } from './timeline'

/** Image de la séquence à l'instant courant : scène et horloge de la séquence (ms). */
export type Frame = { t: number; scene: Scene }

type Props = {
  /** Lue à chaque image : la séquence reste la seule horloge (pause, attente du visiteur, saut). */
  getFrame: () => Frame
  /** Gèle la boucle (pause du visiteur). */
  paused: boolean
  /** Scène courante : relance la synchronisation de la boucle (arrivée, saut) quand elle change. */
  scene: Scene
}

const CYAN = '#54E6E7'
const GOLD = '#E9C77B'
const HOPE = '#50C99A'
const INK = '#F4F5F7'
const ANOMALY = '#F87171'
const RING_FRACTIONS = [0.2, 0.33, 0.47]
const TWO_PI = Math.PI * 2

type Dot = { x: number; y: number; tx: number; ty: number; z: number; c: string; s: number; a: number; ring: number }
type Streak = { a: number; u: number; k: number; kind: number }
type Frag = { x: number; y: number; z: number; rot: number; vr: number; kind: number; size: number; text: string }
type Mote = { x: number; y: number; z: number; s: number; ph: number; c: string }
type Debris = { x: number; y: number; vx: number; vy: number; rot: number; size: number; c: string }

const FRAG_TEXTS = ['2046', '12.02.2046', '04:17:09']

/**
 * Canevas du portail : une seule boucle, dessinée selon la scène de la séquence.
 * awaken : la marque se forme ; transmission : signal qui se verrouille, fragments de futur, parasites sobres ;
 * warp : tunnel d'anneaux en perspective, accélération, aberration chromatique légère, ouverture chaude ;
 * future : poussière d'aube ; anomaly : éclats de la fracture ; mission : poussière immobile.
 * Plafonds : résolution (dpr), nombre d'éléments réduit sur mobile ; boucle stoppée en pause et onglet masqué.
 */
export function PortalCanvas({ getFrame, paused, scene: currentScene }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const frameRef = useRef(getFrame)
  const pausedRef = useRef(paused)
  const controllerRef = useRef<{ sync: () => void } | null>(null)

  useEffect(() => {
    frameRef.current = getFrame
    pausedRef.current = paused
    controllerRef.current?.sync()
  }, [getFrame, paused, currentScene])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return
    const ctx: CanvasRenderingContext2D = context

    const small = window.innerWidth < 640
    const dprCap = small ? 1.25 : 1.5
    const nDots = small ? 240 : 520
    const nStreaks = small ? 80 : 170
    const nRings = small ? 8 : 11
    const nFrags = small ? 6 : 14
    const nMotes = small ? 36 : 84
    const nDebris = small ? 26 : 56
    const monoFont = getComputedStyle(canvas).getPropertyValue('--font-mono').trim() || 'monospace'

    let w = 0
    let h = 0
    let raf = 0
    let last = 0
    let phase = 0
    let running = false
    let scene: Scene | null = null
    let placed = false
    let earthImg: HTMLImageElement | null = null

    const dots: Dot[] = Array.from({ length: nDots }, (_, i) => ({
      x: 0, y: 0, tx: 0, ty: 0, z: Math.random(), c: INK, s: Math.random() * 1.4 + 0.4, a: Math.random() * TWO_PI, ring: i % RING_FRACTIONS.length,
    }))
    const streaks: Streak[] = Array.from({ length: nStreaks }, () => ({
      a: Math.random() * TWO_PI, u: Math.random(), k: 0.6 + Math.random() * 0.9, kind: Math.floor(Math.random() * 3),
    }))
    const frags: Frag[] = []
    const motes: Mote[] = []
    const debris: Debris[] = []

    const initFrags = () => {
      frags.length = 0
      for (let i = 0; i < nFrags; i++) {
        frags.push({
          x: Math.random() * w,
          y: Math.random() * h * 0.9,
          z: 0.35 + Math.random() * 0.65,
          rot: Math.random() * TWO_PI,
          vr: (Math.random() - 0.5) * 0.0006,
          kind: i % 3 === 0 ? 3 : i % 3,
          size: 12 + Math.random() * 26,
          text: FRAG_TEXTS[i % FRAG_TEXTS.length],
        })
      }
    }
    const initMotes = (palette: string[]) => {
      motes.length = 0
      for (let i = 0; i < nMotes; i++) {
        motes.push({ x: Math.random() * w, y: Math.random() * h, z: Math.random(), s: 0.6 + Math.random() * 1.8, ph: Math.random() * TWO_PI, c: palette[i % palette.length] })
      }
    }
    const initDebris = () => {
      const r = earthRect(w, h)
      const ox = r.x + (IMPACT.x / 100) * r.w
      const oy = r.y + (IMPACT.y / 100) * r.h
      debris.length = 0
      for (let i = 0; i < nDebris; i++) {
        const a = Math.random() * TWO_PI
        const v = 0.04 + Math.random() * 0.16
        debris.push({
          x: ox, y: oy, vx: Math.cos(a) * v * Math.max(w, h) * 0.006, vy: Math.sin(a) * v * Math.max(w, h) * 0.006,
          rot: Math.random() * TWO_PI, size: 3 + Math.random() * 9, c: [ANOMALY, GOLD, CYAN][i % 3],
        })
      }
    }

    const layout = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap)
      const nw = canvas.clientWidth
      const nh = canvas.clientHeight
      if (nw === 0 || nh === 0) return
      w = nw
      h = nh
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const R = Math.min(w, h) * 0.18
      const targets = markTargets(nDots, w / 2, h / 2 - R * 0.25, R)
      dots.forEach((p, i) => {
        p.tx = targets[i].x
        p.ty = targets[i].y
        p.c = targets[i].c
        if (!placed) {
          p.x = Math.random() * w
          p.y = Math.random() * h
        }
      })
      if (!placed) {
        initFrags()
        initMotes([GOLD, INK, HOPE])
      }
      placed = true
      ctx.clearRect(0, 0, w, h)
      if (!running) draw(16)
    }

    const enterScene = (s: Scene) => {
      ctx.clearRect(0, 0, w, h)
      if (s === 'future') {
        initMotes([GOLD, INK, GOLD, HOPE])
      } else if (s === 'anomaly') {
        earthImg = canvas.closest('main')?.querySelector<HTMLImageElement>('[data-earth] img') ?? null
        initDebris()
      } else if (s === 'mission') {
        initMotes([GOLD, CYAN, HOPE, INK])
      }
    }

    // --- Dessin par scène -----------------------------------------------------------------------

    const drawPortalRings = (cx: number, cy: number, base: number, lock: number, fade: number) => {
      ctx.lineWidth = 1
      RING_FRACTIONS.forEach((f, i) => {
        const pulse = 1 + Math.sin(phase / 500 + i) * 0.012
        const r = base * f * pulse
        // Anneau complet très discret + arc lumineux qui se referme avec le verrouillage du signal.
        ctx.strokeStyle = CYAN
        ctx.globalAlpha = 0.07 * fade
        ctx.beginPath()
        ctx.arc(cx, cy, r, 0, TWO_PI)
        ctx.stroke()
        const dir = i % 2 ? -1 : 1
        const start = (phase / 2600) * dir * (1 + i * 0.35) + i * 2
        ctx.globalAlpha = (0.16 + 0.26 * lock) * fade
        ctx.beginPath()
        ctx.arc(cx, cy, r, start, start + TWO_PI * (0.18 + 0.82 * lock))
        ctx.stroke()
      })
      // Anneau de graduations : une horloge qui tourne, le temps comme matière du portail.
      const rt = base * RING_FRACTIONS[1] * 1.045
      const spin = phase / 9000
      ctx.globalAlpha = (0.12 + 0.2 * lock) * fade
      ctx.strokeStyle = GOLD
      ctx.beginPath()
      for (let i = 0; i < 60; i++) {
        const a = spin + (i / 60) * TWO_PI
        const len = i % 15 === 0 ? 11 : i % 5 === 0 ? 6 : 3
        ctx.moveTo(cx + Math.cos(a) * rt, cy + Math.sin(a) * rt)
        ctx.lineTo(cx + Math.cos(a) * (rt + len), cy + Math.sin(a) * (rt + len))
      }
      ctx.stroke()
      ctx.globalAlpha = 1
    }

    const drawWaveform = (lock: number, alpha: number) => {
      const baseY = h - Math.max(64, h * 0.1)
      const amp = Math.min(w, h) * 0.05
      const n = Math.max(40, Math.floor(w / 7))
      ctx.lineWidth = 1.25
      for (let pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = pass ? GOLD : CYAN
        ctx.globalAlpha = (pass ? 0.12 : 0.5) * alpha
        ctx.beginPath()
        for (let i = 0; i <= n; i++) {
          const x01 = i / n
          const y = baseY + signalSample(x01, phase + pass * 260, lock) * amp * (pass ? 0.7 : 1)
          if (i) ctx.lineTo(x01 * w, y)
          else ctx.moveTo(0, y)
        }
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }

    const drawFragments = (dt: number, alpha: number, pull: number, cx: number, cy: number) => {
      for (const f of frags) {
        f.x -= dt * 0.012 * f.z
        f.y += Math.sin(phase / 1800 + f.rot) * 0.05
        f.rot += f.vr * dt
        if (f.x < -60) {
          f.x = w + 40
          f.y = Math.random() * h * 0.9
        }
        if (pull > 0) {
          f.x += (cx - f.x) * pull * 0.06
          f.y += (cy - f.y) * pull * 0.06
        }
        const tw = 0.7 + 0.3 * Math.sin(phase / 1300 + f.rot * 3)
        const tint = f.kind === 1 ? HOPE : f.kind === 2 ? CYAN : GOLD
        ctx.save()
        ctx.translate(f.x, f.y)
        ctx.rotate(f.rot)
        ctx.globalAlpha = 0.38 * f.z * tw * alpha
        ctx.strokeStyle = tint
        ctx.fillStyle = tint
        if (f.kind === 3) {
          ctx.font = `${Math.round(9 + f.z * 4)}px ${monoFont}`
          ctx.fillText(f.text, 0, 0)
        } else {
          const s = f.size * f.z
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(-s * 0.5, -s * 0.2)
          ctx.lineTo(s * 0.1, -s * 0.6)
          ctx.lineTo(s * 0.55, s * 0.15)
          ctx.lineTo(-s * 0.1, s * 0.5)
          ctx.closePath()
          ctx.stroke()
          ctx.globalAlpha *= 0.12
          ctx.fill()
        }
        ctx.restore()
      }
      ctx.globalAlpha = 1
    }

    /** Parasites sobres : quelques grains et, de temps à autre, une bande fine décalée (jamais plein écran). */
    const drawNoise = (strength: number) => {
      const bucket = Math.floor(phase / 90)
      ctx.fillStyle = CYAN
      ctx.globalAlpha = 0.16 * strength
      for (let i = 0; i < 26; i++) {
        const x = hash01(bucket * 7 + i * 3.1) * w
        const y = hash01(bucket * 5 + i * 1.7 + 9) * h
        ctx.fillRect(x, y, 2 + hash01(i + bucket) * 3, 1)
      }
      // Une bande environ toutes les 1,1 s, visible 90 ms.
      const slot = Math.floor(phase / 1100)
      const inSlot = phase - slot * 1100
      if (inSlot < 90) {
        const y = hash01(slot * 3.7) * h
        const x = hash01(slot * 1.3) * w * 0.7
        ctx.globalAlpha = 0.14 * strength
        ctx.fillRect(x, y, w * (0.15 + hash01(slot) * 0.25), 2)
        ctx.globalAlpha = 0.08 * strength
        ctx.fillStyle = GOLD
        ctx.fillRect(x + 6, y + 3, w * 0.12, 1)
      }
      ctx.globalAlpha = 1
    }

    const drawTunnel = (cx: number, cy: number, sp: number, dt: number) => {
      const reach = (Math.hypot(w, h) / 2) * (1 + 0.12 * sp) // changement d'échelle : la caméra avance
      const lead = Math.min(1, sp * 5)
      const trav = travelAt(sp, SCENE_MS.warp)
      ctx.globalCompositeOperation = 'lighter'
      for (let i = 0; i < nRings; i++) {
        const u = ringDepth(i, nRings, trav)
        const r = ringRadius(u, reach)
        if (r < 2) continue
        const a = ringAlpha(u) * (0.14 + 0.4 * sp) * lead
        const ca = r * (0.004 + 0.014 * sp) // aberration chromatique : cyan vers l'extérieur, or vers l'intérieur
        ctx.lineWidth = 0.6 + u * u * 3.2 * (0.6 + sp)
        ctx.strokeStyle = CYAN
        ctx.globalAlpha = a
        ctx.beginPath()
        ctx.arc(cx, cy, r + ca, 0, TWO_PI)
        ctx.stroke()
        ctx.strokeStyle = GOLD
        ctx.globalAlpha = a * 0.65
        ctx.beginPath()
        ctx.arc(cx, cy, Math.max(1, r - ca), 0, TWO_PI)
        ctx.stroke()
      }
      // Lignes de fuite : traits radiaux dont la longueur suit la vitesse.
      const dtSec = dt / 1000
      const v = tunnelSpeed(sp)
      const kinds = [CYAN, INK, GOLD]
      for (const s of streaks) {
        const du = v * s.k * dtSec * 0.55
        const u1 = s.u + du
        const len = 0.03 + 0.1 * sp * s.k
        const r0 = ringRadius(Math.max(0, s.u - len), reach)
        const r1 = ringRadius(s.u, reach)
        s.u = u1 > 1 ? 0.02 + Math.random() * 0.1 : u1
        if (r1 < 6) continue
        const ca = Math.cos(s.a)
        const sa = Math.sin(s.a)
        ctx.strokeStyle = kinds[s.kind]
        ctx.globalAlpha = (0.1 + 0.5 * Math.min(1, s.u * 1.6)) * (0.35 + 0.65 * sp) * lead
        ctx.lineWidth = 0.5 + s.u * 1.5
        ctx.beginPath()
        ctx.moveTo(cx + ca * r0, cy + sa * r0)
        ctx.lineTo(cx + ca * r1, cy + sa * r1)
        ctx.stroke()
      }
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 1
    }

    const drawGlow = (cx: number, cy: number, alpha: number, radius: number) => {
      if (alpha <= 0.004) return
      const r = Math.min(w, h) * radius
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
      g.addColorStop(0, `rgba(255,246,230,${alpha.toFixed(3)})`)
      g.addColorStop(0.4, `rgba(255,214,150,${(alpha * 0.5).toFixed(3)})`)
      g.addColorStop(1, 'rgba(255,214,150,0)')
      // Additif : la lumière s'ajoute à la scène au lieu de la ternir (pas de voile boueux).
      ctx.globalCompositeOperation = 'lighter'
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'source-over'
    }

    const drawMotes = (dt: number, still: boolean, alpha: number) => {
      for (const m of motes) {
        if (!still) {
          m.y -= dt * 0.012 * (0.3 + m.z)
          m.x += Math.sin(phase / 2600 + m.ph) * 0.12 + dt * 0.002
          if (m.y < -4) m.y = h + 4
          if (m.x > w + 4) m.x = -4
        }
        ctx.globalAlpha = (0.12 + 0.3 * m.z * (0.6 + 0.4 * Math.sin(phase / 1700 + m.ph))) * alpha
        ctx.fillStyle = m.c
        ctx.fillRect(m.x, m.y, m.s, m.s)
      }
      ctx.globalAlpha = 1
    }

    /** La Terre se fracture : l'image intacte est redessinée en fragments qui se dispersent depuis le point d'impact. */
    const drawShards = (ms: number) => {
      const img = earthImg
      const r = earthRect(w, h)
      const px = (x: number) => r.x + (x / 100) * r.w
      const py = (y: number) => r.y + (y / 100) * r.h
      const ox = px(IMPACT.x)
      const oy = py(IMPACT.y)
      if (img && img.complete && img.naturalWidth > 0) {
        SHARDS.forEach((sh, i) => {
          const p = shardProgress(i, ms)
          const e = p * p * p * 3 // départ lent, fin rapide
          ctx.save()
          ctx.translate(ox + (sh.move[0] / 100) * r.w * e, oy + (sh.move[1] / 100) * r.h * e)
          ctx.rotate(((sh.rot * Math.PI) / 180) * e)
          ctx.translate(-ox, -oy)
          ctx.beginPath()
          sh.points.forEach(([x, y], k) => (k ? ctx.lineTo(px(x), py(y)) : ctx.moveTo(px(x), py(y))))
          ctx.closePath()
          ctx.clip()
          ctx.globalAlpha = shardAlpha(p)
          ctx.drawImage(img, r.x, r.y, r.w, r.h)
          ctx.restore()
        })
      }
      // Fissures rouges : tracées en 0,3 s depuis l'impact, puis estompées.
      const drawn = Math.min(1, ms / (CRACK_MS * 0.22))
      const fade = ms < CRACK_MS * 0.22 ? 1 : Math.max(0, 1 - (ms - CRACK_MS * 0.22) / (CRACK_MS * 0.78))
      ctx.strokeStyle = ANOMALY
      ctx.lineWidth = 1.6
      ctx.lineJoin = 'round'
      ctx.globalAlpha = 0.9 * fade
      for (const crack of CRACKS) {
        const pts = crack.map(([x, y]) => [px(x), py(y)] as const)
        const len = pts.slice(1).reduce((sum, q, k) => sum + Math.hypot(q[0] - pts[k][0], q[1] - pts[k][1]), 0)
        let left = len * drawn
        ctx.beginPath()
        ctx.moveTo(pts[0][0], pts[0][1])
        for (let k = 1; k < pts.length && left > 0; k++) {
          const seg = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])
          const f = Math.min(1, left / seg)
          ctx.lineTo(pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * f, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * f)
          left -= seg
        }
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }

    const drawDebris = (dt: number, sp: number) => {
      const fade = 1 - sp * sp
      for (const d of debris) {
        d.x += d.vx * dt * 0.06
        d.y += d.vy * dt * 0.06
        d.vx *= 0.985
        d.vy *= 0.985
        d.rot += 0.004 * dt
        ctx.save()
        ctx.translate(d.x, d.y)
        ctx.rotate(d.rot)
        ctx.globalAlpha = 0.6 * fade
        ctx.strokeStyle = d.c
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(-d.size * 0.5, d.size * 0.3)
        ctx.lineTo(0, -d.size * 0.6)
        ctx.lineTo(d.size * 0.5, d.size * 0.3)
        ctx.closePath()
        ctx.stroke()
        ctx.restore()
      }
      ctx.globalAlpha = 1
      // Quelques bandes de brouillage rouge, discrètes et espacées (≈ 2 par seconde au plus).
      const slot = Math.floor(phase / 480)
      if (phase - slot * 480 < 80) {
        ctx.fillStyle = ANOMALY
        ctx.globalAlpha = 0.1
        ctx.fillRect(0, hash01(slot * 2.3) * h, w, 1 + Math.floor(hash01(slot) * 3))
        ctx.globalAlpha = 1
      }
    }

    const moveDots = (mode: 'form' | 'orbit', cx: number, cy: number, base: number) => {
      for (const p of dots) {
        if (mode === 'form') {
          p.x += (p.tx - p.x) * 0.035
          p.y += (p.ty - p.y) * 0.035
        } else {
          const dir = p.ring % 2 ? -1 : 1
          p.a += dir * (0.0035 + p.ring * 0.0014)
          const rr = base * RING_FRACTIONS[p.ring] * (1 + (p.z - 0.5) * 0.04)
          p.x += (cx + Math.cos(p.a) * rr - p.x) * 0.05
          p.y += (cy + Math.sin(p.a) * rr - p.y) * 0.05
        }
        ctx.globalAlpha = 0.5 + p.z * 0.5
        ctx.fillStyle = p.c
        ctx.fillRect(p.x, p.y, p.s, p.s)
      }
      ctx.globalAlpha = 1
    }

    const fadeTrail = (amount: number) => {
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = `rgba(0,0,0,${amount})`
      ctx.fillRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'source-over'
    }

    function draw(dt: number) {
      const frame = frameRef.current()
      if (frame.scene !== scene) {
        scene = frame.scene
        enterScene(scene)
      }
      phase += dt
      const cx = w / 2
      const cy = h / 2
      const base = Math.min(w, h)
      const sp = scene === 'mission' ? 1 : sceneProgress(frame.t, scene as AutoScene)

      if (scene === 'awaken') {
        fadeTrail(0.35)
        moveDots('form', cx, cy, base)
      } else if (scene === 'transmission') {
        fadeTrail(0.35)
        const lock = lockAt(sp)
        drawWaveform(lock, 0.4 + 0.6 * Math.min(1, sp * 3))
        drawFragments(dt, Math.min(1, sp * 2.5), 0, cx, cy)
        drawNoise(1 - lock * 0.65)
        drawPortalRings(cx, cy, base, lock, 1)
        moveDots('orbit', cx, cy, base)
      } else if (scene === 'warp') {
        fadeTrail(0.4)
        const out = Math.max(0, 1 - sp * 5)
        if (out > 0) {
          drawFragments(dt, out, 1, cx, cy)
          drawPortalRings(cx, cy, base, 1, out)
          moveDots('orbit', cx, cy, base)
        }
        drawTunnel(cx, cy, sp, dt)
        const ap = apertureAt(sp)
        drawGlow(cx, cy, ap.alpha, ap.radius)
      } else if (scene === 'future') {
        ctx.clearRect(0, 0, w, h)
        drawGlow(cx, cy, afterglowAt(sp), apertureAt(1).radius)
        drawMotes(dt, false, 1)
      } else if (scene === 'anomaly') {
        ctx.clearRect(0, 0, w, h)
        drawShards(sp * SCENE_MS.anomaly)
        drawDebris(dt, sp)
      } else {
        ctx.clearRect(0, 0, w, h)
        drawMotes(0, true, 0.8)
      }
    }

    const loop = (now: number) => {
      if (!running) return
      const dt = Math.min(now - last, 50)
      last = now
      draw(dt)
      // À l'arrivée, dernière image (poussière immobile) puis la boucle s'arrête.
      if (scene === 'mission') running = false
      else raf = requestAnimationFrame(loop)
    }

    /** Boucle active seulement si la séquence tourne : ni en pause, ni onglet masqué, ni à l'arrivée (image fixe). */
    const sync = () => {
      if (frameRef.current().scene === 'mission') {
        running = false
        cancelAnimationFrame(raf)
        if (scene !== 'mission') draw(16)
        return
      }
      const wantRun = !pausedRef.current && !document.hidden
      if (wantRun === running) return
      running = wantRun
      cancelAnimationFrame(raf)
      if (wantRun) {
        last = performance.now()
        raf = requestAnimationFrame(loop)
      }
    }

    const onVisibility = () => sync()
    document.addEventListener('visibilitychange', onVisibility)
    controllerRef.current = { sync }
    layout()
    sync()
    const ro = new ResizeObserver(layout)
    ro.observe(canvas)
    return () => {
      controllerRef.current = null
      running = false
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', onVisibility)
      ro.disconnect()
    }
  }, [])

  return <canvas ref={canvasRef} className="absolute inset-0 z-[6] h-full w-full" aria-hidden="true" />
}
