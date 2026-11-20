import { useState } from 'react'
import { assetUrl } from '../content/loader'
import { et } from '../strings/et'

/** Use with key={path} so the failed state resets between clues. */
export function ClueImage({ path, className = 'max-h-72' }: { path: string; className?: string }) {
  const [failed, setFailed] = useState(false)
  if (failed) {
    return (
      <div className="rounded border border-dashed border-white/40 p-4 text-white/60">
        {et.clue.imageMissing}: {path}
      </div>
    )
  }
  return <img src={assetUrl(path)} alt="" onError={() => setFailed(true)} className={`${className} rounded object-contain`} />
}
