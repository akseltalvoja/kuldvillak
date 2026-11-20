import type { PublicView } from '../../sync/protocol'

export function TvBoard({ categories }: { categories: PublicView['categories'] }) {
  return (
    <div className="grid h-full grid-cols-5 gap-[0.8vw]">
      {categories.map((category, c) => (
        <div key={c} className="flex min-h-0 flex-col gap-[0.8vw]">
          <div className="bg-board text-tv-category flex h-[14%] items-center justify-center rounded px-[0.5vw] text-center leading-tight font-bold break-words hyphens-auto uppercase">
            {category.name}
          </div>
          {category.values.map((value, i) => (
            <div
              key={i}
              className={`bg-board text-gold text-tv-value flex min-h-0 flex-1 items-center justify-center rounded font-bold ${category.used[i] ? 'opacity-10' : ''}`}
            >
              {category.used[i] ? '' : value}
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
