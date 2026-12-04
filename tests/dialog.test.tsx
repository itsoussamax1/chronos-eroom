// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useRef, useState } from 'react'
import { Dialog } from '@/components/chronos/dialog'
import { useReducedMotion } from '@/lib/motion'

afterEach(() => {
  cleanup()
  document.body.style.overflow = ''
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function Harness({ withInitial = false, onCloseSpy }: { withInitial?: boolean; onCloseSpy?: () => void }) {
  const [open, setOpen] = useState(false)
  const second = useRef<HTMLButtonElement>(null)
  return (
    <div>
      <div id="app">
        <button onClick={() => setOpen(true)}>Ouvrir</button>
      </div>
      <Dialog
        open={open}
        onClose={() => {
          onCloseSpy?.()
          setOpen(false)
        }}
        labelledBy="t"
        initialFocus={withInitial ? second : undefined}
      >
        <h2 id="t">Mon dialogue</h2>
        <button>Premier</button>
        <button ref={second}>Deuxième</button>
        <a href="#x">Dernier</a>
      </Dialog>
    </div>
  )
}

function openDialog() {
  const trigger = screen.getByText('Ouvrir')
  trigger.focus()
  fireEvent.click(trigger)
  return trigger
}

describe('Dialog', () => {
  it('ne rend rien quand il est fermé', () => {
    render(<Harness />)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('s’ouvre via un portail avec role, aria-modal et nom accessible', () => {
    const { container } = render(<Harness />)
    openDialog()
    const dialog = screen.getByRole('dialog', { name: 'Mon dialogue' })
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(container.contains(dialog)).toBe(false)
    expect(document.body.contains(dialog)).toBe(true)
  })

  it('accepte un nom accessible via label', () => {
    render(
      <Dialog open onClose={() => {}} label="Navigation">
        <button>Ok</button>
      </Dialog>,
    )
    expect(screen.getByRole('dialog', { name: 'Navigation' })).toBeTruthy()
  })

  it('focalise le premier élément, ou initialFocus', () => {
    render(<Harness />)
    openDialog()
    expect(document.activeElement).toBe(screen.getByText('Premier'))
    cleanup()
    render(<Harness withInitial />)
    openDialog()
    expect(document.activeElement).toBe(screen.getByText('Deuxième'))
  })

  it('Échap ferme et restitue le focus au déclencheur', () => {
    const spy = vi.fn()
    render(<Harness onCloseSpy={spy} />)
    const trigger = openDialog()
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(spy).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(trigger)
  })

  it('un clic sur le fond ferme, un clic dans le contenu non', () => {
    render(<Harness />)
    openDialog()
    fireEvent.click(screen.getByText('Premier'))
    expect(screen.queryByRole('dialog')).not.toBeNull()
    fireEvent.click(screen.getByRole('dialog').parentElement!)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('piège le focus : Tab sur le dernier revient au premier, Maj+Tab inverse', () => {
    render(<Harness />)
    openDialog()
    const first = screen.getByText('Premier')
    const last = screen.getByText('Dernier')
    last.focus()
    fireEvent.keyDown(last, { key: 'Tab' })
    expect(document.activeElement).toBe(first)
    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(last)
  })

  it('ramène le focus dans le dialogue s’il en est sorti', () => {
    render(<Harness />)
    openDialog()
    ;(document.activeElement as HTMLElement).blur()
    fireEvent.keyDown(document.body, { key: 'Tab' })
    expect(document.activeElement).toBe(screen.getByText('Premier'))
  })

  it('rend le reste de la page inerte, puis le restaure', () => {
    const { container } = render(<Harness />)
    openDialog()
    expect(container.hasAttribute('inert')).toBe(true)
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(container.hasAttribute('inert')).toBe(false)
  })

  it('verrouille le scroll du body et restaure la valeur précédente', () => {
    document.body.style.overflow = 'scroll'
    render(<Harness />)
    openDialog()
    expect(document.body.style.overflow).toBe('hidden')
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(document.body.style.overflow).toBe('scroll')
  })

  it('restaure tout au démontage', () => {
    const { unmount } = render(<Harness />)
    openDialog()
    unmount()
    expect(document.body.style.overflow).toBe('')
    expect(document.querySelector('[inert]')).toBeNull()
  })

  it('seul le dialogue du dessus réagit à Échap (empilés)', () => {
    const outer = vi.fn()
    const inner = vi.fn()
    render(
      <>
        <Dialog open onClose={outer} label="Externe">
          <button>A</button>
        </Dialog>
        <Dialog open onClose={inner} label="Interne">
          <button>B</button>
        </Dialog>
      </>,
    )
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(inner).toHaveBeenCalledTimes(1)
    expect(outer).not.toHaveBeenCalled()
  })
})

describe('useReducedMotion', () => {
  function Probe() {
    return <p>{useReducedMotion() ? 'reduit' : 'normal'}</p>
  }

  it('retourne false sans matchMedia (jsdom / SSR)', () => {
    render(<Probe />)
    expect(screen.getByText('normal')).toBeTruthy()
  })

  it('suit prefers-reduced-motion', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({
      matches: q.includes('reduce'),
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    render(<Probe />)
    expect(screen.getByText('reduit')).toBeTruthy()
  })
})
