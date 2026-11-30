import { expect, test } from 'vitest'
import { tileOrigin } from '../src/components/tv/tileOrigin'

test('tileOrigin points at tile centres on five- and six-category boards', () => {
  expect(tileOrigin(0, 0, 5)).toBe('10.0% 25.0%')
  expect(tileOrigin(4, 4, 5)).toBe('90.0% 91.7%')
  expect(tileOrigin(2, 2, 5)).toBe('50.0% 58.3%')
  expect(tileOrigin(0, 0, 6)).toBe('8.3% 25.0%')
  expect(tileOrigin(5, 4, 6)).toBe('91.7% 91.7%')
})
