import { useReducedMotion } from 'framer-motion'
import { useRef } from 'react'
import { useCanvasAnimation } from './useCanvasAnimation'

type Flake = { x: number; y: number; r: number; speed: number; phase: number }

function setup(width: number, height: number) {
  const count = Math.round(Math.min(160, Math.max(50, (width * height) / 14000)))
  const flakes: Flake[] = Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: 1 + Math.random() * 2.6,
    speed: 25 + Math.random() * 45,
    phase: Math.random() * Math.PI * 2,
  }))
  let time = 0
  return (ctx: CanvasRenderingContext2D, dt: number) => {
    time += dt
    ctx.fillStyle = 'rgba(255,255,255,0.75)'
    for (const f of flakes) {
      f.y += f.speed * dt
      if (f.y > height + 4) {
        f.y = -4
        f.x = Math.random() * width
      }
      ctx.beginPath()
      ctx.arc(f.x + Math.sin(time + f.phase) * 12, f.y, f.r, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

/** Decorative and capped at 20 fps so it can never lag the UI. Not rendered with reduced motion. */
export function Snow() {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduce = useReducedMotion() ?? false
  useCanvasAnimation(ref, setup, 20, !reduce)
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-20 h-full w-full" />
}
