import type { ReactNode } from 'react'
import { et } from '../strings/et'

export function ContentError({ errors, children }: { errors: string[]; children?: ReactNode }) {
  return (
    <main className="flex h-full flex-col items-center justify-center gap-6 p-8">
      <h1 className="font-display text-bad text-5xl font-bold uppercase">{et.content.errorTitle}</h1>
      <ul className="max-w-3xl list-disc space-y-2 panel p-6 pl-10 text-lg">
        {errors.map((message, i) => (
          <li key={i}>{message}</li>
        ))}
      </ul>
      <p className="text-white/70">{et.content.errorHint}</p>
      {children}
    </main>
  )
}
