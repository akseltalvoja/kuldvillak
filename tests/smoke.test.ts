import { expect, test } from 'vitest'
import { et } from '../src/strings/et'

test('title is set', () => {
  expect(et.title).toBe('Kuldvillak')
})
