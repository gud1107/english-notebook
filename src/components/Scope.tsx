import { useEffect, useRef } from 'react'
import { scopePanel } from '../lib/scope.js'

/** What is recorded, since when and where. Drawn by scope.js, which the four study sites share. */
export function Scope(props: Parameters<typeof scopePanel>[0]) {
  const at = useRef<HTMLDivElement>(null)
  useEffect(() => at.current?.replaceChildren(scopePanel(props)))
  return <div ref={at} />
}
