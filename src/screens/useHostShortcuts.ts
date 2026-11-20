import { useEffect } from 'react'
import { resolveShortcut } from '../game/shortcuts'
import type { Action, GameState } from '../game/types'
import { et } from '../strings/et'

function isEditable(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
}

export function useHostShortcuts(game: GameState, dispatch: (action: Action) => void): void {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.repeat) return
      const shortcut = resolveShortcut(game, {
        // Not `{ ...event }`: KeyboardEvent properties are prototype getters and would not be copied.
        key: event.key,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        shiftKey: event.shiftKey,
        altKey: event.altKey,
        editableTarget: isEditable(event.target),
      })
      if (!shortcut) return
      event.preventDefault()
      // A focused button would otherwise also "click" on Space and could award points by accident.
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()

      if (shortcut.kind === 'dispatch') dispatch(shortcut.action)
      else if (!shortcut.needsConfirm || window.confirm(et.host.confirmCancelClue)) dispatch({ type: 'cancelClue' })
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [game, dispatch])
}
