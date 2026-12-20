import type { ReactNode } from 'react'
import { LazyMotion, MotionConfig, domAnimation } from 'framer-motion'

/** Envolve apenas chunks lazy (LessonPlayer / FamilyProfilesModal), zerando framer-motion no boot inicial. */
export function MotionShell({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  )
}
