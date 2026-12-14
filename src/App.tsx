import { ThemeDecor } from './components/ThemeDecor'
import { ThemeSwitch } from './components/ThemeSwitch'
import { HostGame } from './screens/HostGame'
import { TvGame } from './screens/TvGame'
import { et } from './strings/et'
import { usesBrowserSync } from './sync/channel'

type View = 'launcher' | 'host' | 'tv'

function getView(): View {
  const v = new URLSearchParams(window.location.search).get('view')
  return v === 'host' || v === 'tv' ? v : 'launcher'
}

export default function App() {
  const view = getView()

  if (view === 'host') {
    return (
      <>
        <ThemeDecor compact />
        <HostGame />
      </>
    )
  }
  if (view === 'tv') return <TvGame />

  return (
    <main className="fade-in flex h-full flex-col items-center justify-center gap-8">
      <ThemeDecor compact />
      <h1 className="font-display text-gold text-8xl font-bold tracking-wide uppercase">{et.title}</h1>
      <div className="flex gap-4">
        <a className="btn btn-gold px-6 py-3 text-lg" href="?view=host" target="kv-host">
          {et.launcher.openHost}
        </a>
        <a className="btn px-6 py-3 text-lg" href="?view=tv" target="kv-tv">
          {et.launcher.openTv}
        </a>
      </div>
      <ThemeSwitch />
      <section className="panel max-w-xl space-y-2 p-5 text-white/80">
        <h2 className="font-semibold text-white">{et.launcher.hintTitle}</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>{usesBrowserSync ? et.launcher.hintSameBrowser : et.launcher.hintSameNetwork}</li>
          <li>{et.launcher.hintMoveTv}</li>
          <li>{et.launcher.hintSound}</li>
        </ul>
      </section>
    </main>
  )
}
