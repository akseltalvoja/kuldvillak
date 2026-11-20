import { useEffect, type RefObject } from 'react'

/**
 * Runs a throttled canvas animation that sizes itself to the window and stops on unmount.
 * `setup` receives the canvas size and returns a function that draws one frame.
 * Pass enabled=false (e.g. reduced motion) to draw nothing.
 */
export function useCanvasAnimation(
  ref: RefObject<HTMLCanvasElement | null>,
  setup: (width: number, height: number) => (ctx: CanvasRenderingContext2D, dt: number) => void,
  fps: number,
  enabled: boolean,
): void {
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || !enabled) return

    let frame = 0
    let draw = setup(0, 0)
    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
      draw = setup(canvas.width, canvas.height)
    }
    resize()
    window.addEventListener('resize', resize)

    const interval = 1000 / fps
    let last = performance.now()
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const elapsed = now - last
      if (elapsed < interval) return
      last = now
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      draw(ctx, Math.min(elapsed, 100) / 1000)
    }
    frame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
    }
  }, [ref, setup, fps, enabled])
}
