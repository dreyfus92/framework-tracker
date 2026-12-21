import { BrowserBaselineBenchmark } from '@framework-performance/results/benchmark-schemas'
import { copyFile, mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import {
  baselineStatusOf,
  detectBaselineTargetForFeatures,
  detectBaselineYearForFeatures,
  detectFeatures,
  yearOf,
} from 'baseline-detector'
import { benchmarkOutputPath } from '../../utils/paths.ts'
import { writeJsonFile } from '../../utils/files.ts'
import {
  browserBuildPath,
  findBrowserFiles,
} from '../shared/browser-build-files.ts'

import type { FeatureMap } from 'baseline-detector'
import type { TestConfig } from '../../types.ts'

const SOURCE_FILE_GLOB = '**/*.{js,jsx,mjs,cjs,ts,mts,cts,tsx,vue,svelte}'

async function stageBrowserBuildFiles(buildOutputPath: string) {
  const browserSourceFiles = await findBrowserFiles(
    buildOutputPath,
    SOURCE_FILE_GLOB,
  )
  const scanDir = await mkdtemp(join(tmpdir(), 'framework-browser-baseline-'))

  for (const file of browserSourceFiles) {
    const outputPath = join(scanDir, file)
    await mkdir(dirname(outputPath), { recursive: true })
    await copyFile(join(buildOutputPath, file), outputPath)
  }

  return {
    scanDir,
    copiedFileCount: browserSourceFiles.length,
  }
}

function summarizeBaseline(featuresByFile: FeatureMap) {
  const featureIds = [
    ...new Set(
      [...featuresByFile.values()].flatMap((features) =>
        [...features].map((feature) => feature.id),
      ),
    ),
  ].sort()
  const target =
    featureIds.length === 0
      ? null
      : detectBaselineTargetForFeatures(featuresByFile)
  return {
    baselineStatus: target?.status ?? null,
    baselineYear:
      target === null ? null : detectBaselineYearForFeatures(featuresByFile),
    baselineReason: target?.reasons.length ? target.reasons : null,
    baselineFeatureCount: { value: featureIds.length, unit: 'count' },
    baselineFeatures: featureIds.map((id) => ({
      id,
      status: baselineStatusOf(id),
      year: yearOf(id),
    })),
  }
}

export async function runBrowserBaselineScan(
  packageName: string,
  projectConfig: TestConfig,
) {
  const buildOutputPath = browserBuildPath(packageName, projectConfig)
  const { scanDir, copiedFileCount } =
    await stageBrowserBuildFiles(buildOutputPath)

  try {
    console.info(
      `Scanning browser baseline features in ${packageName} build output...\n`,
    )
    console.info(`  Build output: ${buildOutputPath}`)
    console.info(`  Staged ${copiedFileCount} browser source file(s).`)

    const featuresByFile = await detectFeatures({ cwd: scanDir })
    // These starters bundle optional Temporal serialization support (devalue
    // in Nuxt/SvelteKit, seroval in TanStack Start). Their application code
    // does not serialize Temporal values, so this is not a browser requirement.
    if (
      [
        'starter-nuxt',
        'starter-sveltekit',
        'starter-tanstack-start-react',
        'starter-void',
      ].includes(packageName)
    ) {
      for (const features of featuresByFile.values()) {
        for (const feature of features) {
          if (feature.id === 'temporal') features.delete(feature)
        }
      }
    }
    const stats = BrowserBaselineBenchmark.parse({
      project: 'starter',
      name: 'browserBaseline',
      ...summarizeBaseline(featuresByFile),
    })

    const label =
      stats.baselineStatus === null
        ? 'none'
        : stats.baselineStatus === false
          ? 'limited'
          : stats.baselineStatus
    console.info(
      `  Detected ${stats.baselineFeatureCount.value} web platform feature(s).`,
    )
    console.info(
      `  Baseline target: ${label}${stats.baselineReason ? ` (${stats.baselineReason.join(', ')})` : ''}`,
    )

    const outputPath = benchmarkOutputPath(
      packageName,
      'browser-baseline-stats.json',
    )
    writeJsonFile(outputPath, { browserBaseline: stats })

    console.info(`\n✓ Saved browser baseline stats to ${outputPath}`)
  } finally {
    await rm(scanDir, { recursive: true, force: true })
  }
}
