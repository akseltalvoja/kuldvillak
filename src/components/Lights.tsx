const BULBS = ['bg-xmas-red', 'bg-gold', 'bg-xmas-green', 'bg-xmas-blue'] as const
const COUNT = 28

/** String of Christmas lights along the top edge. Twinkling is CSS and is disabled for reduced motion. */
export function Lights({ compact = false }: { compact?: boolean }) {
  return (
    <div aria-hidden className={`pointer-events-none fixed inset-x-0 top-0 z-10 flex justify-between px-[2vw] ${compact ? 'h-1.5' : 'h-[1.6vh]'}`}>
      <div className="absolute inset-x-0 top-0 h-px bg-white/20" />
      {Array.from({ length: COUNT }, (_, i) => (
        <span
          key={i}
          className={`bulb ${BULBS[i % BULBS.length]} ${compact ? 'h-1.5 w-1.5' : 'h-[1.6vh] w-[1.6vh]'} rounded-full`}
          style={{ animationDelay: `${(i * 0.37) % 2.4}s` }}
        />
      ))}
    </div>
  )
}
