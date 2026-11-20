import { useReducedMotion } from 'framer-motion'
import { useRef } from 'react'
import { useCanvasAnimation } from './useCanvasAnimation'

const COLORS = ['#f5c542', '#c8102e', '#1b7a43', '#4dabf7', '#c77dff', '#ffffff']

type Piece = { x: number; y: number; w: number; h: number; vy: number; vx: number; angle: number; spin: number; color: string }

function setup(width: number, height: number) {
  const make = (y: number): Piece => ({
    x: Math.random() * width,
    y,
    w: 8 + Math.random() * 8,
    h: 5 + Math.random() * 6,
    vy: 160 + Math.random() * 200,
    vx: -30 + Math.random() * 60,
    angle: Math.random() * Math.PI,
    spin: -4 + Math.random() * 8,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
  })
  const pieces = Array.from({ length: 160 }, () => make(-Math.random() * height * 0.25))
  return (ctx: CanvasRenderingContext2D, dt: number) => {
    for (const p of pieces) {
      p.y += p.vy * dt
      p.x += p.vx * dt
      p.angle += p.spin * dt
      if (p.y > height + 20) Object.assign(p, make(-20))
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.angle)
      ctx.fillStyle = p.color
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h)
      ctx.restore()
    }
  }
}

/** Winner celebration. Not rendered with reduced motion. */
export function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduce = useReducedMotion() ?? false
  useCanvasAnimation(ref, setup, 30, !reduce)
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-30 h-full w-full" />
}
