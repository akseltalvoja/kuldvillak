import type { PublicView, TileRef } from '../../sync/protocol'

export function TvBoard({ categories, highlight }: { categories: PublicView['categories']; highlight: TileRef | null }) {
  return (
    <div
      className="fade-in grid h-full gap-[0.8vw]"
      style={{ gridTemplateColumns: `repeat(${categories.length}, minmax(0, 1fr))` }}
    >
      {categories.map((category, c) => (
        <div key={c} className="flex min-h-0 flex-col gap-[0.8vw]">
          <div className="tile-header text-tv-category flex h-[14%] items-center justify-center px-[0.5vw] text-center leading-tight font-bold break-words hyphens-auto uppercase">
            {category.name}
          </div>
          {category.values.map((value, i) => (
            <div
              key={i}
              className={`tile tile-value text-tv-value flex min-h-0 flex-1 items-center justify-center font-bold transition-opacity duration-300 ${category.used[i] ? 'opacity-10' : ''} ${highlight?.categoryIndex === c && highlight.clueIndex === i ? 'tile-selected' : ''}`}
            >
              {category.used[i] ? '' : value}
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
