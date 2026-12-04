// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { CommunityMuseum } from '@/components/community/community-museum'
import { demoActive } from '@/lib/community/api'

afterEach(() => { cleanup(); sessionStorage.clear() })

describe('Les bâtisseurs de demain', () => {
  it('reste utile sans backend et ne fabrique aucun contenu', async () => {
    render(<CommunityMuseum />)
    await waitFor(() => expect(screen.getByText(/L’agora en ligne est momentanément silencieuse/)).toBeTruthy())
    expect(screen.getByRole('heading', { name: /Les bâtisseurs/ })).toBeTruthy()
    expect(screen.getByRole('link', { name: /capsule privée/ }).getAttribute('href')).toBe('/capsule')
    expect(screen.getByText('Aucune capsule approuvée pour le moment.')).toBeTruthy()
    expect(screen.queryByText(/visiteurs en ligne/i)).toBeNull()
  })

  it('détecte le mode démonstration séparé de la progression réelle', () => {
    expect(demoActive()).toBe(false)
    sessionStorage.setItem('chronos-2046:demo:v1', JSON.stringify({ v: 1, restored: [] }))
    expect(demoActive()).toBe(true)
    render(<CommunityMuseum />)
    expect(screen.getByText(/consultation seulement, aucune écriture réseau/i)).toBeTruthy()
  })

  it('exige un consentement explicite dans chaque formulaire public', () => {
    render(<CommunityMuseum />)
    expect(screen.getAllByRole('checkbox')).toHaveLength(3)
    for (const checkbox of screen.getAllByRole('checkbox')) expect((checkbox as HTMLInputElement).required).toBe(true)
  })
})
