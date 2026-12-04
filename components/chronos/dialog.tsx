'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'
import type { ReactNode, RefObject } from 'react'
import { createPortal } from 'react-dom'
import { useReducedMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'

export type DialogProps = {
  open: boolean
  onClose(): void
  /** id de l'élément qui nomme le dialogue (prioritaire sur `label`). */
  labelledBy?: string
  /** Nom accessible lorsqu'aucun titre visible n'est référencé. */
  label?: string
  /** Élément à focaliser à l'ouverture ; sinon le premier élément focalisable. */
  initialFocus?: RefObject<HTMLElement | null>
  children: ReactNode
}

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'summary',
  '[contenteditable="true"]',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

// Pile des dialogues ouverts : seul le plus haut gère le clavier.
const stack: HTMLElement[] = []
// Verrou de défilement partagé (plusieurs dialogues empilés).
let scrollLocks = 0
let savedOverflow = ''
// Éléments de <body> ignorés lors de la mise en inert (annonceur de route Next, scripts…).
const INERT_SKIP = new Set(['SCRIPT', 'STYLE', 'LINK', 'NEXT-ROUTE-ANNOUNCER', 'NEXTJS-PORTAL'])

const noopSubscribe = () => () => {}
const useIsClient = () =>
  useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  )

function focusables(root: HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => !el.closest('[hidden],[inert]') && el.getAttribute('aria-hidden') !== 'true',
  )
}

export function Dialog({ open, onClose, labelledBy, label, initialFocus, children }: DialogProps) {
  const isClient = useIsClient()
  const reduced = useReducedMotion()
  const overlayRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  const initialFocusRef = useRef(initialFocus)
  useEffect(() => {
    onCloseRef.current = onClose
    initialFocusRef.current = initialFocus
  })

  const visible = open && isClient

  useEffect(() => {
    if (!visible) return
    const overlay = overlayRef.current
    const panel = panelRef.current
    if (!overlay || !panel) return

    // Déclencheur à qui rendre le focus.
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    stack.push(overlay)

    // Verrouillage du scroll, restauré à la fermeture.
    if (scrollLocks++ === 0) savedOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    // Reste de la page inerte (seul ce que nous avons rendu inerte est restauré).
    const madeInert: Element[] = []
    for (const el of Array.from(document.body.children)) {
      if (el === overlay || INERT_SKIP.has(el.tagName) || el.hasAttribute('inert')) continue
      el.setAttribute('inert', '')
      madeInert.push(el)
    }

    const target = initialFocusRef.current?.current ?? focusables(panel)[0] ?? panel
    target.focus()

    const isTop = () => stack[stack.length - 1] === overlay

    const onKeyDown = (e: KeyboardEvent) => {
      if (!isTop()) return
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        onCloseRef.current()
        return
      }
      if (e.key !== 'Tab') return
      const items = focusables(panel)
      if (items.length === 0) {
        e.preventDefault()
        panel.focus()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      const inside = active instanceof Node && panel.contains(active)
      if (e.shiftKey && (active === first || active === panel || !inside)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && (active === last || !inside)) {
        e.preventDefault()
        first.focus()
      }
    }

    // Filet de sécurité : si le focus s'échappe malgré l'inert, on le ramène.
    const onFocusIn = (e: FocusEvent) => {
      if (!isTop()) return
      if (e.target instanceof Node && !overlay.contains(e.target)) {
        const items = focusables(panel)
        ;(items[0] ?? panel).focus()
      }
    }

    document.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('focusin', onFocusIn)

    return () => {
      document.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('focusin', onFocusIn)
      const i = stack.indexOf(overlay)
      if (i >= 0) stack.splice(i, 1)
      for (const el of madeInert) el.removeAttribute('inert')
      if (--scrollLocks === 0) document.body.style.overflow = savedOverflow
      if (opener && opener.isConnected) opener.focus()
    }
  }, [visible])

  if (!visible) return null

  if (process.env.NODE_ENV !== 'production' && !labelledBy && !label) {
    console.warn('Dialog : fournir `labelledBy` ou `label` (nom accessible requis).')
  }

  return createPortal(
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[70] overflow-y-auto bg-void/95 backdrop-blur-lg"
      onClick={(e) => {
        if (e.target === e.currentTarget || e.target === panelRef.current) onClose()
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-label={labelledBy ? undefined : label}
        tabIndex={-1}
        className={cn('min-h-full outline-none', !reduced && 'animate-enter')}
      >
        {children}
      </div>
    </div>,
    document.body,
  )
}
