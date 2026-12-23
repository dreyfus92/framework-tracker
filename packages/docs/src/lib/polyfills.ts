import type { PolyfillsBenchmark } from '@framework-performance/results/benchmark-schemas'
import type { z } from 'astro/zod'
import { features } from 'web-features'
import { formatFirstName } from './utils.ts'

type PolyfillFile = z.output<typeof PolyfillsBenchmark>['files'][number]

/** Turns `api.URL.canParse_static` into `URL.canParse` */
function polyfillName(compatKey: string) {
  if (compatKey.startsWith('javascript.builtins.')) {
    return compatKey.slice('javascript.builtins.'.length)
  }
  if (compatKey.startsWith('api.')) {
    return compatKey.slice('api.'.length).replace(/_static$/, '')
  }
  return compatKey.split('.').at(-1)!.replaceAll('_', ' ')
}

function isWidelyAvailable(featureId: string, compatKey: string) {
  const feature = features[featureId]
  return (
    feature?.kind === 'feature' &&
    feature.status.by_compat_key?.[compatKey]?.baseline === 'high'
  )
}

function polyfillNames(
  files: PolyfillFile[],
  include: (featureId: string, compatKey: string) => boolean = () => true,
) {
  const names = files.flatMap((file) =>
    file.features.flatMap(({ id, compatKeys }) =>
      compatKeys.filter((key) => include(id, key)).map(polyfillName),
    ),
  )
  return [...new Set(names)].sort((a, b) => a.localeCompare(b))
}

export function preparePolyfills(files: PolyfillFile[]) {
  const everyBrowser = files.filter((file) => !file.oldBrowsersOnly)
  const oldBrowsers = files.filter((file) => file.oldBrowsersOnly)

  return {
    likelyUnneeded: polyfillNames(everyBrowser, isWidelyAvailable),
    stillNeeded: polyfillNames(
      everyBrowser,
      (id, key) => !isWidelyAvailable(id, key),
    ),
    oldBrowsersOnly: polyfillNames(oldBrowsers),
  }
}

export function formatPolyfillCells(files: PolyfillFile[] | undefined) {
  if (files == null) {
    return { everyBrowser: '—', likelyUnneeded: '—', oldBrowsersOnly: '—' }
  }
  const { likelyUnneeded, stillNeeded, oldBrowsersOnly } =
    preparePolyfills(files)
  const count = likelyUnneeded.length + stillNeeded.length

  return {
    everyBrowser:
      formatFirstName([...likelyUnneeded, ...stillNeeded]) || 'None',
    likelyUnneeded: count === 0 ? '—' : `${likelyUnneeded.length} of ${count}`,
    oldBrowsersOnly:
      oldBrowsersOnly.length === 0 ? 'None' : String(oldBrowsersOnly.length),
  }
}
