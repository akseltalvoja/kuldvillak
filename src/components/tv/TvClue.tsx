import { motion } from 'framer-motion'
import type { PublicClue } from '../../sync/protocol'
import { et } from '../../strings/et'
import { ClueImage } from '../ClueImage'
import { tileOrigin } from './tileOrigin'

/** Renders only what the public view carries; the answer exists here only after the host revealed it. */
export function TvClue({ clue, categoryCount }: { clue: PublicClue; categoryCount: number }) {
  return (
    <motion.div
      // Keyed by position so revealing the answer does not replay the zoom.
      key={`${clue.categoryIndex}-${clue.clueIndex}`}
      initial={{ scale: 0.15, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
      style={{ transformOrigin: tileOrigin(clue.categoryIndex, clue.clueIndex, categoryCount) }}
      className="flex h-full flex-col gap-[1.5vh]"
    >
      <div className="font-display text-gold text-tv-category font-bold tracking-wide uppercase">
        {clue.categoryName} · {clue.value}
      </div>
      <div className="panel-board flex min-h-0 flex-1 flex-col items-center justify-center gap-[2vh] p-[2vw] text-center">
        <p className="text-tv-clue leading-snug font-semibold">{clue.question}</p>
        {clue.image && <ClueImage key={clue.image} path={clue.image} className="max-h-[35vh]" />}
      </div>
      {clue.answer !== undefined && (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="bg-answer rounded-xl p-[1.5vw] text-center shadow-[0_0_0_0.15vw_var(--color-gold)]"
        >
          <div className="font-display text-gold text-tv-label font-bold tracking-widest uppercase">{et.clue.answer}</div>
          <p className="text-tv-clue leading-snug font-bold">{clue.answer}</p>
        </motion.div>
      )}
    </motion.div>
  )
}
