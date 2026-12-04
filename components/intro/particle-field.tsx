'use client'

import { useEffect, useRef } from 'react'

/**
 * Champ de particules des écrans fixes (version texte, visiteur de retour). La séquence animée a son propre
 * canevas (portal-canvas.tsx). form : les particules s'assemblent en marque CHRONOS ; stars : dérive calme.
 */
export type FieldMode = 'form' | 'stars'

type P = {
  x: number
  y: number
  tx: number
  ty: number
  z: number
  c: string
  s: number
}

export function markTargets(n: number, cx: number, cy: number, R: number) {
  const pts: { x: number; y: number; c: string }[] = []
  const arcN = Math.floor(n * 0.45)
  for (let i = 0; i < arcN; i++) {
    const a = (35 + (i / arcN) * 290) * (Math.PI / 180)
    const j = (Math.random() - 0.5) * R * 0.05
    pts.push({ x: cx + Math.cos(a) * (R + j), y: cy + Math.sin(a) * (R + j), c: '#F4F5F7' })
  }
  const ringN = Math.floor(n * 0.25)
  for (let i = 0; i < ringN; i++) {
    const a = (i / ringN) * Math.PI * 2
    pts.push({ x: cx + Math.cos(a) * R * 0.55, y: cy + Math.sin(a) * R * 0.55, c: '#54E6E7' })
  }
  while (pts.length < n) {
    const t = Math.random()
    const dir = Math.random() < 0.5 ? -1 : 1
    const halfWidth = R * 0.26 * t
    pts.push({ x: cx + (Math.random() * 2 - 1) * halfWidth, y: cy + dir * t * R * 0.36, c: '#E9C77B' })
  }
  return pts
}

type Props = {
  mode: FieldMode
  /** Mouvement réduit : une seule image fixe, aucune boucle d'animation. */
  reduced: boolean
  /** Gèle la boucle. */
  paused?: boolean
}

type Controller = { setRunning: (run: boolean) => void }

export function ParticleField({ mode, reduced, paused = false }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const modeRef = useRef(mode)
  const controllerRef = useRef<Controller | null>(null)
  const pausedRef = useRef(paused)

  useEffect(() => {
    modeRef.current = mode
  }, [mode])

  useEffect(() => {
    pausedRef.current = paused
    controllerRef.current?.setRunning(!paused && !reduced)
  }, [paused, reduced])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const small = window.innerWidth < 640
    const count = small ? 380 : 760
    const dprCap = small ? 1.5 : 2
    let w = 0
    let h = 0
    let raf = 0
    let running = false

    const particles: P[] = Array.from({ length: count }, () => ({
      x: 0,
      y: 0,
      tx: 0,
      ty: 0,
      z: Math.random(),
      c: '#F4F5F7',
      s: Math.random() * 1.4 + 0.4,
    }))
    let placed = false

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
      const targets = markTargets(count, w / 2, h / 2 - R * 0.25, R)
      particles.forEach((p, i) => {
        p.tx = targets[i].x
        p.ty = targets[i].y
        p.c = targets[i].c
        if (!placed) {
          p.x = reduced ? p.tx : Math.random() * w
          p.y = reduced ? p.ty : Math.random() * h
        }
      })
      placed = true
      ctx.fillStyle = '#080D16'
      ctx.fillRect(0, 0, w, h)
      if (reduced || !running) draw()
    }

    const draw = () => {
      const m = modeRef.current
      ctx.fillStyle = 'rgba(8,13,22,0.35)'
      ctx.fillRect(0, 0, w, h)

      for (const p of particles) {
        if (m === 'form') {
          p.x += (p.tx - p.x) * 0.035
          p.y += (p.ty - p.y) * 0.035
        } else {
          p.x += (p.tx - p.x) * 0.002 + (Math.random() - 0.5) * 0.15
          p.y += (p.ty - p.y) * 0.002 + (Math.random() - 0.5) * 0.15 - 0.05 * p.z
          if (p.y < 0) p.y = h
        }
        ctx.globalAlpha = 0.5 + p.z * 0.5
        ctx.fillStyle = p.c
        ctx.fillRect(p.x, p.y, p.s, p.s)
      }
      ctx.globalAlpha = 1
    }

    const loop = () => {
      if (!running) return
      draw()
      raf = requestAnimationFrame(loop)
    }

    const setRunning = (run: boolean) => {
      if (run === running) return
      running = run
      cancelAnimationFrame(raf)
      if (run) {
        raf = requestAnimationFrame(loop)
      }
    }

    layout()
    if (reduced) {
      // Image fixe : les particules sont placées sur la marque, on laisse converger quelques images.
      for (let i = 0; i < 3; i++) draw()
    } else {
      controllerRef.current = { setRunning }
      setRunning(!pausedRef.current)
    }

    const ro = new ResizeObserver(layout)
    ro.observe(canvas)
    return () => {
      controllerRef.current = null
      running = false
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [reduced])

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />
}
