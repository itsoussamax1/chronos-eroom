'use client'

import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useEffect, useState, type CSSProperties } from 'react'
import { eroom, kb, useEroomLevel } from './use-eroom'
import WEIGHTS from './image-weights.json'

type Variant = { src: string; bytes: number; width: number; avif: string; webp: string; fallback: string }
const VARIANTS = WEIGHTS as Record<string, Variant>
/** Export statique (Firebase Hosting) : pas d'optimiseur Next, le niveau 0 sert les variantes pré-générées. */
const STATIC_IMAGES = process.env.NEXT_PUBLIC_STATIC_IMAGES === '1'

type Props = {
  /** Image source (PNG de public/images) : servie par l'optimiseur Next au niveau 0. */
  src: string
  alt: string
  /** decor : illustration d'ambiance (supprimée dès le niveau 2) ; content : image porteuse de sens (à la demande au niveau 3+). */
  role: 'decor' | 'content'
  sizes: string
  className?: string
  style?: CSSProperties
  priority?: boolean
  eager?: boolean
}

type Mode = 'show' | 'ask' | 'none'

/**
 * Image adaptée au niveau de sobriété EROOM (toujours en mode « fill » : le parent fixe la taille).
 * - niveau 0 : rendu d'origine (next/image, AVIF/WebP responsive ; en export statique, <picture> sur les variantes
 *   AVIF/WebP pré-générées 640 / 960 / pleine largeur) ;
 * - niveau 1 (décor) / 1-2 (contenu) : variante AVIF 640 px pré-générée, poids exact connu (eroom/image-weights.json),
 *   chargée seulement si elle tient dans le budget restant de la page ;
 * - sinon : décor supprimé, contenu remplacé par son texte alternatif et un bouton « Afficher l'image (≈ X Ko) ».
 */
export function EroomImage(props: Props) {
  const level = useEroomLevel()
  // Rendu serveur / hydratation : niveau inconnu, aucune image émise (pas de téléchargement avant la décision).
  if (level === null) return null
  if (level === 0) {
    const { src, alt, sizes, className = '', style, priority, eager } = props
    const v = VARIANTS[src]
    if (STATIC_IMAGES && v) {
      return (
        <picture>
          <source type="image/avif" srcSet={v.avif} sizes={sizes} />
          <img
            src={v.fallback}
            srcSet={v.webp}
            sizes={sizes}
            alt={alt}
            decoding="async"
            loading={priority || eager ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
            className={`absolute inset-0 h-full w-full ${className}`}
            style={style}
          />
        </picture>
      )
    }
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        loading={eager ? 'eager' : undefined}
        className={className}
        style={style}
      />
    )
  }
  return <SoberImage key={level} level={level} {...props} />
}

function SoberImage({ level, src, alt, role, className = '', style }: Props & { level: number }) {
  const variant = VARIANTS[src]
  const path = usePathname()
  // Décision prise une fois, au montage, d'après le budget restant ; les octets sont réservés AU MOMENT de la décision,
  // pour que deux images d'une même page ne puissent pas dépasser ensemble le budget.
  const [state, setState] = useState<{ mode: Mode; release: () => void }>(() => {
    const autoMax = role === 'decor' ? 1 : 2
    const api = eroom()
    if (variant && api && level <= autoMax && api.remaining(path) >= variant.bytes) {
      return { mode: 'show', release: api.hold(variant.bytes, path) }
    }
    return { mode: role === 'decor' ? 'none' : 'ask', release: () => {} }
  })
  const { mode, release } = state
  useEffect(() => release, [release])

  if (mode === 'show' && variant) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- variante statique au poids connu, hors optimiseur
      <img
        src={variant.src}
        alt={alt}
        decoding="async"
        onLoad={release}
        onError={release}
        className={`absolute inset-0 h-full w-full ${className}`}
        style={style}
      />
    )
  }
  if (mode === 'ask') return <AskImage alt={alt} variant={variant} onShow={() => setState({ mode: 'show', release: eroom()?.hold(variant?.bytes ?? 0, path) ?? (() => {}) })} />
  return null
}

function AskImage({ alt, variant, onShow }: { alt: string; variant?: Variant; onShow: () => void }) {
  const path = usePathname()
  const remaining = eroom()?.remaining(path) ?? Infinity
  const over = !!variant && variant.bytes > remaining
  return (
    <div className="absolute inset-0 flex flex-col items-start justify-center gap-3 border border-white/10 bg-deep p-6">
      <p className="text-sm leading-relaxed text-ink/80">{alt}</p>
      {variant && (
        <button
          type="button"
          onClick={onShow}
          className="min-h-11 border border-hope/60 px-4 py-2 font-mono text-[11px] uppercase tracking-widest text-hope hover:bg-hope hover:text-void"
        >
          Afficher l&apos;image (≈ {kb(variant.bytes)})
          {over && <span className="ml-2 normal-case tracking-normal text-anomaly">dépasse le budget restant de la page</span>}
        </button>
      )}
      <p className="font-mono text-[10px] uppercase tracking-widest text-mist">Sobriété EROOM : image chargée à la demande</p>
    </div>
  )
}
