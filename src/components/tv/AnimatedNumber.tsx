import { animate, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'

type Change = { amount: number; id: number }

/**
 * Counts up or down to the new value. Gains flash green with a rising "+N", losses flash red with a
 * sinking "−N", so the direction is obvious. With reduced motion it jumps straight there, no extras.
 */
export function AnimatedNumber({ value }: { value: number }) {
  const reduce = useReducedMotion()
  const [shown, setShown] = useState(value)
  const [previous, setPrevious] = useState(value)
  const [change, setChange] = useState<Change | null>(null)
  const current = useRef(value)

  // Derived during render (not in an effect) so the flash starts in the same frame as the new score.
  if (value !== previous) {
    setPrevious(value)
    setChange({ amount: value - previous, id: (change?.id ?? 0) + 1 })
  }

  useEffect(() => {
    if (reduce) return
    const controls = animate(current.current, value, {
      duration: 0.8,
      ease: 'easeOut',
      onUpdate: (v) => {
        current.current = v
        setShown(Math.round(v))
      },
    })
    return () => controls.stop()
  }, [value, reduce])

  if (reduce) return <>{value}</>

  const up = (change?.amount ?? 0) > 0
  return (
    <>
      <span key={change?.id ?? 0} className={change ? (up ? 'score-flash-up' : 'score-flash-down') : ''}>
        {shown}
      </span>
      {change && (
        <span key={`chip-${change.id}`} aria-hidden className={`score-chip ${up ? 'score-chip-up' : 'score-chip-down'}`} onAnimationEnd={() => setChange(null)}>
          {up ? '+' : '−'}
          {Math.abs(change.amount)}
        </span>
      )}
    </>
  )
}
