import NextLink from 'next/link'
import type { ComponentProps } from 'react'

/**
 * Lien du site, sans préchargement par défaut (EROOM) : Next préchargeait les pages de chaque lien visible
 * (15 à 73 Ko mesurés par page, pour des pages que le visiteur n'ouvrira pas). On ne télécharge que ce qui est demandé.
 */
export default function Link({ prefetch = false, ...props }: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={prefetch} {...props} />
}
