import { describe, expect, it } from 'vitest'
import { clientIp, configuredFromEnd } from '../src/client-ip.js'

describe('IP client derrière Cloud Run', () => {
  it('lit la dernière entrée (non falsifiable) par défaut', () => {
    expect(clientIp('9.9.9.9, 203.0.113.7', '10.0.0.1', 1)).toBe('203.0.113.7')
  })
  it('ne se laisse pas piloter par les entrées ajoutées par le client en tête de liste', () => {
    const real = '203.0.113.7'
    const keys = new Set(['1.1.1.1', '2.2.2.2, 3.3.3.3', 'fe80::1'].map((spoof) => clientIp(`${spoof}, ${real}`, '10.0.0.1', 1)))
    expect([...keys]).toEqual([real])
  })
  it('permet de reculer d’un saut si l’infrastructure ajoute une entrée après le client', () => {
    expect(clientIp('203.0.113.7, 10.8.0.2', '10.0.0.1', 2)).toBe('203.0.113.7')
  })
  it('repli sur le socket sans en-tête, ou si l’entrée visée est invalide ou absente', () => {
    expect(clientIp(undefined, '198.51.100.4', 1)).toBe('198.51.100.4')
    expect(clientIp('pas-une-ip', '::ffff:198.51.100.4', 1)).toBe('198.51.100.4')
    expect(clientIp('203.0.113.7', '198.51.100.4', 2)).toBe('198.51.100.4')
    expect(clientIp(undefined, undefined, 1)).toBe('unknown')
  })
  it('refuse une configuration hors bornes', () => {
    expect(configuredFromEnd(undefined)).toBe(1)
    expect(configuredFromEnd('2')).toBe(2)
    for (const bad of ['0', '6', 'x', '1.5', '-1']) expect(configuredFromEnd(bad)).toBe(1)
  })
})
