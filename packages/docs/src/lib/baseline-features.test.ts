import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatBaselineFeatures } from './baseline-features.ts'

const feature = (id: string, year: number | null) => ({
  id,
  year,
  status: year == null ? (false as const) : ('high' as const),
})

test('shows the features from the newest year', () => {
  assert.equal(
    formatBaselineFeatures({
      baselineYear: 2022,
      baselineFeatures: [feature('spread', 2020), feature('streams', 2022)],
    }),
    'streams',
  )
})

test('shows the features without a year when the result is limited', () => {
  assert.equal(
    formatBaselineFeatures({
      baselineYear: null,
      baselineFeatures: [feature('spread', 2020), feature('temporal', null)],
    }),
    'temporal',
  )
})

test('counts the features after the first one', () => {
  assert.equal(
    formatBaselineFeatures({
      baselineYear: 2020,
      baselineFeatures: ['a', 'b', 'c', 'd'].map((id) => feature(id, 2020)),
    }),
    'a +3 more',
  )
})

test('shows a dash when there are no features', () => {
  assert.equal(
    formatBaselineFeatures({ baselineYear: null, baselineFeatures: [] }),
    '—',
  )
  assert.equal(formatBaselineFeatures(undefined), '—')
})
