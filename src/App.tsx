import { HostGame } from './screens/HostGame'
import { et } from './strings/et'

type View = 'launcher' | 'host' | 'tv'

function getView(): View {
  const v = new URLSearchParams(window.location.search).get('view')
  return v === 'host' || v === 'tv' ? v : 'launcher'
}

export default function App() {
  const view = getView()

  if (view === 'host') return <HostGame />
  if (view === 'tv') return <Placeholder text={et.views.tv} />

  return (
    <main className="flex h-full flex-col items-center justify-center gap-8">
      <h1 className="text-gold text-7xl font-bold">{et.title}</h1>
      <div className="flex gap-4">
        <a className="bg-xmas-red rounded px-6 py-3 font-semibold" href="?view=host" target="kv-host">
          {et.launcher.openHost}
        </a>
        <a className="bg-xmas-green rounded px-6 py-3 font-semibold" href="?view=tv" target="kv-tv">
          {et.launcher.openTv}
        </a>
      </div>
    </main>
  )
}

function Placeholder({ text }: { text: string }) {
  return (
    <main className="flex h-full items-center justify-center">
      <h1 className="text-gold text-5xl font-bold">{text}</h1>
    </main>
  )
}
