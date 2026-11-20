import { et } from '../strings/et'

export function TvStatus({ connected }: { connected: boolean }) {
  return (
    <span className={`text-sm font-semibold whitespace-nowrap ${connected ? 'text-green-400' : 'text-amber-300'}`} role="status">
      {connected ? et.host.tvConnected : et.host.tvDisconnected}
    </span>
  )
}
