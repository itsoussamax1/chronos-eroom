'use client'

import { useEffect } from 'react'
import { progressActions, type MissionId } from '@/lib/progress'

export function MissionTracker({ mission }: { mission: MissionId }) {
  useEffect(() => {
    progressActions.completeMission(mission)
  }, [mission])
  return null
}

export function RoomVisitTracker({ slug }: { slug: string }) {
  useEffect(() => {
    progressActions.visitRoom(slug)
  }, [slug])
  return null
}
