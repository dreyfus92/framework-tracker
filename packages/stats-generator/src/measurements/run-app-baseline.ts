import { AppBaselineBenchmark } from '@framework-performance/results/benchmark-schemas'
import { measurementsConfig } from '@framework-performance/results/measurements-config'
import { runBrowserBaseline } from '../benchmarks/browser-baseline/run-browser-baseline.ts'
import {
  getBenchmarkContext,
  requireMeasurements,
} from '../utils/benchmark-context.ts'
import { writeJsonFile } from '../utils/files.ts'
import { benchmarkOutputPath } from '../utils/paths.ts'

async function main() {
  const { packageName, framework, projectConfig, frameworkVersion } =
    getBenchmarkContext({ project: 'app' })
  requireMeasurements(framework, ['appBaseline'])

  const appBaseline = AppBaselineBenchmark.parse({
    project: 'app',
    name: 'appBaseline',
    ...(await runBrowserBaseline(
      projectConfig,
      measurementsConfig.ssrInitialLoad.path,
    )),
  })

  const outputPath = benchmarkOutputPath(packageName, 'appBaseline-stats.json')
  writeJsonFile(outputPath, { frameworkVersion, appBaseline })
  console.info(`\n✓ Saved app baseline stats to ${outputPath}`)
}

main().catch((error) => {
  console.error('App baseline scan failed:', error)
  process.exitCode = 1
})
