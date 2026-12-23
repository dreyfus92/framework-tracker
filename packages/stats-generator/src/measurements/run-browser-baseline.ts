import { BrowserBaselineBenchmark } from '@framework-performance/results/benchmark-schemas'
import { runBrowserBaseline } from '../benchmarks/browser-baseline/run-browser-baseline.ts'
import {
  getBenchmarkContext,
  requireMeasurements,
} from '../utils/benchmark-context.ts'
import { writeJsonFile } from '../utils/files.ts'
import { benchmarkOutputPath } from '../utils/paths.ts'

async function main() {
  const { packageName, projectConfig, framework } = getBenchmarkContext({
    project: 'starter',
  })
  requireMeasurements(framework, ['browserBaseline'])
  const browserBaseline = BrowserBaselineBenchmark.parse({
    project: 'starter',
    name: 'browserBaseline',
    ...(await runBrowserBaseline(projectConfig)),
  })

  const outputPath = benchmarkOutputPath(
    packageName,
    'browser-baseline-stats.json',
  )
  writeJsonFile(outputPath, { browserBaseline })
  console.info(`\n✓ Saved browser baseline stats to ${outputPath}`)
}

main().catch((error) => {
  console.error('Browser baseline scan failed:', error)
  process.exitCode = 1
})
