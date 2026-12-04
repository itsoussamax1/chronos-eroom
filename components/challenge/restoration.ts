/**
 * Animation de restauration d'archive (≈ 2,6 s) : le fragment restauré quitte le panneau de résultat, rejoint le
 * compteur de mémoire (en-tête du musée, ou compteur de la salle sur mobile), qui reçoit deux anneaux de lumière.
 *
 * Contraintes : un seul déclenchement par restauration (c'est l'appelant qui le garantit), jamais bloquant
 * (`pointer-events: none`, `aria-hidden`, aucun focus, retiré à la fin ou à l'annulation), aucune dépendance
 * d'animation (API Web Animations native). En mouvement réduit l'appelant n'appelle pas cette fonction : l'équivalent
 * statique (sceau « Archive rallumée », compteurs mis à jour) est affiché immédiatement.
 */
export const RESTORATION_MS = 2600
const MEMORY_GOLD = '#E9C77B'

function counterRect(): DOMRect | null {
  for (const selector of ['header a[href="/passeport"]', '[data-testid="exhibit-room-count"]']) {
    const el = document.querySelector(selector)
    const rect = el?.getBoundingClientRect()
    if (rect && rect.width > 0 && rect.height > 0) return rect
  }
  return null
}

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)

export function playRestorationFlight(from: Element | null, accent: string): () => void {
  if (typeof document === 'undefined' || typeof Element.prototype.animate !== 'function') return () => {}
  const vw = window.innerWidth
  const vh = window.innerHeight
  const origin = from?.getBoundingClientRect()
  const sx = origin ? clamp(origin.left + Math.min(origin.width, 80) / 2, 24, vw - 24) : vw / 2
  const sy = origin ? clamp(origin.top + 24, 24, vh - 24) : vh / 2
  const target = counterRect()
  const tx = target ? clamp(target.left + target.width / 2, 16, vw - 16) : vw / 2
  const ty = target ? clamp(target.top + target.height / 2, 16, vh - 16) : 24

  const layer = document.createElement('div')
  layer.setAttribute('aria-hidden', 'true')
  layer.dataset.testid = 'restoration-flight'
  layer.style.cssText = 'position:fixed;inset:0;z-index:60;pointer-events:none;overflow:hidden'
  const animations: Animation[] = []

  const spark = document.createElement('div')
  spark.style.cssText = `position:absolute;left:-9px;top:-9px;width:18px;height:18px;background:${MEMORY_GOLD};box-shadow:0 0 18px ${MEMORY_GOLD};opacity:0;will-change:transform`
  const mx = (sx + tx) / 2
  const my = Math.min(sy, ty) - 70
  const at = (x: number, y: number, scale: number) => `translate(${x}px, ${y}px) rotate(45deg) scale(${scale})`
  animations.push(
    spark.animate(
      [
        { transform: at(sx, sy, 0.4), opacity: 0, offset: 0 },
        { transform: at(sx, sy - 24, 1.5), opacity: 1, offset: 0.18 },
        { transform: at(mx, my, 1.1), opacity: 1, offset: 0.6 },
        { transform: at(tx, ty, 0.5), opacity: 1, offset: 0.95 },
        { transform: at(tx, ty, 0.2), opacity: 0, offset: 1 },
      ],
      { duration: 1500, delay: 350, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'both' },
    ),
  )
  layer.append(spark)

  for (const [i, color] of [MEMORY_GOLD, accent].entries()) {
    const ring = document.createElement('div')
    ring.style.cssText = `position:absolute;left:${tx - 18}px;top:${ty - 18}px;width:36px;height:36px;border-radius:50%;border:2px solid ${color};opacity:0`
    animations.push(
      ring.animate(
        [
          { transform: 'scale(0.4)', opacity: 0.95 },
          { transform: 'scale(2.6)', opacity: 0 },
        ],
        { duration: 750, delay: 1750 + i * 180, easing: 'ease-out', fill: 'both' },
      ),
    )
    layer.append(ring)
  }

  document.body.append(layer)
  const timer = window.setTimeout(() => layer.remove(), RESTORATION_MS)
  return () => {
    window.clearTimeout(timer)
    for (const a of animations) a.cancel()
    layer.remove()
  }
}
