'use client'

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Dialog } from '@/components/chronos/dialog'
import { Eyebrow } from '@/components/chronos/primitives'
import { progressActions, useProgress } from '@/lib/progress'
import { useReducedMotion } from '@/lib/motion'
import type { Capsule } from '@/lib/progress'
import { SealingCeremony } from './capsule-ceremony'
import { CapsuleForm } from './capsule-form'
import { CapsuleView } from './capsule-view'
import { EMPTY_DRAFT, MAX_ANSWER, buildCapsule, missingAnswers, sealAnnouncement, type AnswerKey, type Draft } from './capsule-text'

type Mode = 'idle' | 'composing' | 'ceremony'

const fieldLabels: Record<AnswerKey, string> = { problem: 'première', innovation: 'deuxième', action: 'troisième' }

let storageProbe: boolean | undefined
/** Le stockage local est-il utilisable en écriture ? (navigation privée, quota, stockage bloqué). Résultat mis en cache. */
function probeStorage() {
  if (storageProbe === undefined) {
    try {
      const k = 'chronos-2046:probe'
      window.localStorage.setItem(k, '1')
      window.localStorage.removeItem(k)
      storageProbe = true
    } catch {
      storageProbe = false
    }
  }
  return storageProbe
}
const noopSubscribe = () => () => {}
const useStorageAvailable = () => useSyncExternalStore(noopSubscribe, probeStorage, () => true)

export function TimeCapsule() {
  const { capsule } = useProgress()
  const reduced = useReducedMotion()
  const storageOk = useStorageAvailable()

  const [mode, setMode] = useState<Mode>('idle')
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT)
  const [errors, setErrors] = useState<AnswerKey[]>([])
  const [sealed, setSealed] = useState<Capsule | null>(null)
  const [fresh, setFresh] = useState(false) // la capsule vient d'être scellée : le focus va au résultat
  const [confirmErase, setConfirmErase] = useState(false)
  const [announcement, setAnnouncement] = useState({ text: '', n: 0 })
  const [formFocusTick, setFormFocusTick] = useState(0)

  const formHeadingRef = useRef<HTMLHeadingElement>(null)
  const viewHeadingRef = useRef<HTMLHeadingElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)

  // Zone role=status unique de la page : toutes les annonces y passent (jamais de rafale).
  const announce = useCallback((text: string) => setAnnouncement((a) => ({ text, n: a.n + 1 })), [])

  // Après un retour au formulaire (nouvelle capsule, effacement), le déclencheur a disparu : le focus va au titre du formulaire.
  useEffect(() => {
    if (formFocusTick > 0) formHeadingRef.current?.focus()
  }, [formFocusTick])

  const onChange = (key: keyof Draft, value: string) => {
    if (key !== 'signature') {
      const before = MAX_ANSWER - draft[key].length
      const after = MAX_ANSWER - value.length
      // Compteur non verbeux : annonce uniquement au franchissement de 50 restants, puis à la limite.
      if (after === 0 && before > 0) announce(`Réponse ${fieldLabels[key]} : limite de ${MAX_ANSWER} caractères atteinte.`)
      else if (after <= 50 && before > 50) announce(`Réponse ${fieldLabels[key]} : plus que 50 caractères.`)
      if (errors.includes(key) && value.trim() !== '') setErrors((e) => e.filter((k) => k !== key))
    }
    setDraft((d) => ({ ...d, [key]: value }))
  }

  const finish = () => {
    setFresh(true)
    setMode('idle')
  }

  const seal = () => {
    const missing = missingAnswers(draft)
    setErrors(missing)
    if (missing.length > 0) {
      document.getElementById(`capsule-${missing[0]}`)?.focus()
      announce(
        missing.length === 1 ? 'Une réponse obligatoire est vide.' : `${missing.length} réponses obligatoires sont vides.`,
      )
      return
    }
    // Enregistrement immédiat : la capsule et la mission « capsule » ne dépendent pas de l'animation.
    const c = buildCapsule(draft)
    progressActions.sealCapsule(c)
    setSealed(c)
    setDraft(EMPTY_DRAFT)
    announce(sealAnnouncement(c.code, !reduced, storageOk))
    if (reduced) finish()
    else setMode('ceremony')
  }

  const startNew = () => {
    setFresh(false)
    setDraft(EMPTY_DRAFT)
    setErrors([])
    setMode('composing')
    setFormFocusTick((t) => t + 1)
  }

  const cancelNew = () => {
    setErrors([])
    setDraft(EMPTY_DRAFT)
    setFresh(true) // retour sur la capsule existante : le focus reste dans la page
    setMode('idle')
  }

  const erase = () => {
    progressActions.clearCapsule() // archives, salles et autres missions sont conservées
    setConfirmErase(false)
    setSealed(null)
    setFresh(false)
    setErrors([])
    setMode('idle')
    setFormFocusTick((t) => t + 1)
    announce('Capsule effacée de cet appareil. Vous pouvez écrire une nouvelle capsule.')
  }

  const shown = mode === 'idle' ? capsule : null

  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-24 md:px-8">
      <div role="status" className="sr-only">
        {announcement.text}
        {announcement.n % 2 ? ' ' : ''}
      </div>

      <section className="pt-12 text-center md:pt-16">
        <Eyebrow className="justify-center">Salle 09 · Capsule temporelle</Eyebrow>
        <h1 className="mx-auto mt-4 max-w-4xl font-display text-5xl font-bold leading-[0.95] tracking-tight text-balance md:text-8xl">
          Écrivez à <span className="text-cyan">2046</span>
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-mist">
          Trois questions, une lettre scellée sur cet appareil. Elle n&apos;est envoyée nulle part : le voyage vers 2046 est symbolique, et c&apos;est à
          vous de la garder.
        </p>
      </section>

      {!storageOk && (
        <p className="mx-auto mt-8 max-w-2xl border border-anomaly/40 bg-anomaly/10 px-4 py-3 text-sm text-ink">
          Le stockage local de ce navigateur est indisponible (navigation privée ou stockage bloqué). Vous pouvez écrire et exporter votre capsule,
          mais elle ne sera conservée que jusqu&apos;à la fermeture de la page.
        </p>
      )}

      <div className="relative mt-14">
        {mode === 'ceremony' && sealed ? (
          <SealingCeremony capsule={sealed} onDone={finish} />
        ) : shown ? (
          <CapsuleView
            capsule={shown}
            focusOnMount={fresh}
            headingRef={viewHeadingRef}
            announce={announce}
            onNew={startNew}
            onErase={() => setConfirmErase(true)}
          />
        ) : (
          <CapsuleForm
            draft={draft}
            errors={errors}
            replacing={mode === 'composing' && capsule ? capsule.code : null}
            headingRef={formHeadingRef}
            onChange={onChange}
            onSubmit={seal}
            onCancel={mode === 'composing' && capsule ? cancelNew : undefined}
          />
        )}
      </div>

      <Dialog open={confirmErase} onClose={() => setConfirmErase(false)} labelledBy="capsule-effacer-titre" initialFocus={cancelRef}>
        <div className="flex min-h-dvh items-center justify-center p-4">
          <div className="w-full max-w-md border border-white/15 bg-deep p-6 sm:p-8">
            <h2 id="capsule-effacer-titre" className="font-display text-2xl font-bold">
              Effacer votre capsule ?
            </h2>
            <p className="mt-4 text-mist">
              Votre capsule sera supprimée de cet appareil. Vos archives restaurées, vos salles visitées et vos autres missions sont conservées.
              Cette action est définitive : exportez d&apos;abord votre capsule si vous voulez la garder.
            </p>
            <div className="mt-8 flex flex-wrap justify-end gap-3">
              <button
                ref={cancelRef}
                type="button"
                onClick={() => setConfirmErase(false)}
                className="min-h-11 border border-white/20 px-4 py-2.5 font-mono text-xs uppercase tracking-wider text-ink hover:border-cyan hover:text-cyan"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={erase}
                className="min-h-11 bg-anomaly px-4 py-2.5 font-mono text-xs uppercase tracking-wider text-void hover:bg-ink"
              >
                Effacer la capsule
              </button>
            </div>
          </div>
        </div>
      </Dialog>
    </div>
  )
}
