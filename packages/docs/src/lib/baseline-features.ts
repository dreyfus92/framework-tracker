import type { BrowserBaselineBenchmark } from '@framework-performance/results/benchmark-schemas'
import type { z } from 'astro/zod'

type Baseline = Pick<
  z.output<typeof BrowserBaselineBenchmark>,
  'baselineYear' | 'baselineFeatures'
>

/** The features that set the year, or the ones without a year when it is limited */
export function formatBaselineFeatures(baseline: Baseline | undefined) {
  const ids = (baseline?.baselineFeatures ?? [])
    .filter(({ year }) => year === baseline?.baselineYear)
    .map(({ id }) => id)
  if (ids.length === 0) return '—'

  const [first, ...rest] = ids
  return rest.length > 0 ? `${first} +${rest.length} more` : first
}
