import { expect, test } from 'vitest'
import { tileOrigin } from '../src/components/tv/tileOrigin'

test('tileOrigin points at the centre of the tile', () => {
  expect(tileOrigin(0, 0)).toBe('10.0% 25.0%')
  expect(tileOrigin(4, 4)).toBe('90.0% 91.7%')
  expect(tileOrigin(2, 2)).toBe('50.0% 58.3%')
})
